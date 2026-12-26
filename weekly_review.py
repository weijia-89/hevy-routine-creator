#!/usr/bin/env python3
"""Weekly review: grade last week's Hevy logs and propose the next program block.

Reads workouts from a fixture or GET /v1/workouts. Fills last-session fields
only from logged working sets. Calls the JS engine for progression. Does not
POST a routine.

Educational example only -- not medical or training advice.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import create_routine

REPO = Path(__file__).resolve().parent
ENGINE_CLI = REPO / "app" / "engine-cli.js"
LIABILITY = (
    "Not medical or training advice. Persistent or worsening symptoms route to a "
    "qualified professional; the engine never assesses injuries."
)
WINDOW_DAYS = 7
LOAD_UNIT = "kilograms"
LAST_SESSION_FIELDS = ("lastReps", "lastRir", "lastLoad", "prevReps", "prevLoad", "appliedFrom")


def _tz(tz_name: str | None):
    if not tz_name or tz_name == "local":
        return datetime.now().astimezone().tzinfo
    if tz_name == "UTC":
        return timezone.utc
    return ZoneInfo(tz_name)


def parse_start(value: str) -> datetime:
    text = str(value).replace("Z", "+00:00")
    stamp = datetime.fromisoformat(text)
    if stamp.tzinfo is None:
        stamp = stamp.replace(tzinfo=timezone.utc)
    return stamp


def local_date(value: str, tz) -> date:
    return parse_start(value).astimezone(tz).date()


def parse_as_of(value: str | None, tz) -> date:
    if value:
        return date.fromisoformat(value)
    return datetime.now(tz).date()


def workouts_from_payload(payload: dict[str, Any] | list[Any]) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return [row for row in payload if isinstance(row, dict)]
    rows = payload.get("workouts") if isinstance(payload, dict) else None
    return [row for row in (rows or []) if isinstance(row, dict)]


def in_window(workout: dict[str, Any], as_of: date, tz, days: int = WINDOW_DAYS) -> bool:
    start = workout.get("start_time")
    if not start:
        return False
    day = local_date(str(start), tz)
    first = as_of - timedelta(days=days - 1)
    return first <= day <= as_of


def working_sets(exercise: dict[str, Any]) -> list[dict[str, Any]]:
    sets = exercise.get("sets") or []
    return [row for row in sets if isinstance(row, dict) and row.get("type") != "warmup"]


def whole_rir_from_rpe(working: list[dict[str, Any]]) -> int | None:
    mapped: list[int] = []
    for row in working:
        rpe = row.get("rpe")
        if not isinstance(rpe, (int, float)):
            return None
        rir = 10 - float(rpe)
        if rir != int(rir):
            return None
        value = int(rir)
        if value < 0 or value > 5:
            return None
        mapped.append(value)
    if not mapped or len(set(mapped)) != 1:
        return None
    return mapped[0]


def shared_weight(working: list[dict[str, Any]]) -> float | None:
    weights: list[float] = []
    for row in working:
        weight = row.get("weight_kg")
        if not isinstance(weight, (int, float)):
            return None
        weights.append(float(weight))
    if not weights or len(set(weights)) != 1:
        return None
    return weights[0]


def rep_list(working: list[dict[str, Any]]) -> list[int] | None:
    reps: list[int] = []
    for row in working:
        value = row.get("reps")
        if not isinstance(value, (int, float)) or int(value) != value:
            return None
        number = int(value)
        if number < 0 or number > 600:
            return None
        reps.append(number)
    return reps


def program_exercises(program: dict[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for session in program.get("sessions") or []:
        for exercise in session.get("exercises") or []:
            out.append(exercise)
    return out


def sessions_planned(program: dict[str, Any]) -> int:
    planned = program.get("sessionsPerWeek")
    if isinstance(planned, int) and planned > 0:
        return planned
    sessions = program.get("sessions") or []
    return len(sessions) if sessions else 0


def call_engine(tool: str, arguments: dict[str, Any]) -> Any:
    proc = subprocess.run(
        ["node", str(ENGINE_CLI)],
        input=json.dumps({"tool": tool, "arguments": arguments}),
        text=True,
        capture_output=True,
        cwd=str(REPO),
        timeout=20,
        check=False,
    )
    if proc.returncode != 0 and not proc.stdout:
        raise RuntimeError(proc.stderr.strip() or "Engine CLI failed.")
    payload = json.loads(proc.stdout)
    if not payload.get("ok"):
        raise RuntimeError(payload.get("error") or "Engine CLI failed.")
    return payload["result"]


def fill_program(
    program: dict[str, Any],
    window_workouts: list[dict[str, Any]],
) -> tuple[dict[str, Any], list[str], list[str]]:
    filled = json.loads(json.dumps(program))
    gaps: list[str] = []
    notes: list[str] = []
    names = {create_routine._norm(str(ex.get("name", ""))) for ex in program_exercises(filled)}

    logs_by_name: dict[str, list[dict[str, Any]]] = {}
    unmatched_hevy: set[str] = set()
    for workout in window_workouts:
        for exercise in workout.get("exercises") or []:
            title = str(exercise.get("title") or "")
            key = create_routine._norm(title)
            if not key:
                continue
            if key not in names:
                unmatched_hevy.add(title)
                continue
            logs_by_name.setdefault(key, []).append(exercise)

    for title in sorted(unmatched_hevy):
        gaps.append(f"Unmatched Hevy title: {title}")

    matched_program: set[str] = set()
    used_logs: dict[str, int] = {}
    for exercise in program_exercises(filled):
        for field in LAST_SESSION_FIELDS:
            exercise.pop(field, None)
        name = str(exercise.get("name") or "")
        key = create_routine._norm(name)
        logs = logs_by_name.get(key) or []
        used = used_logs.get(key, 0)
        if not logs:
            gaps.append(f"Unmatched program exercise: {name}")
            continue
        if used >= len(logs):
            gaps.append(f"No unused log left for program exercise: {name}")
            continue
        matched_program.add(key)
        planned = int(exercise.get("sets") or 0)
        last_index = len(logs) - 1 - used
        last_log = logs[last_index]
        prev_log = logs[last_index - 1] if last_index > 0 else None
        used_logs[key] = used + 1
        last_working = working_sets(last_log)
        if len(last_working) != planned:
            gaps.append(
                f"{name}: logged working-set count {len(last_working)} differs from planned sets {planned}."
            )
            continue
        reps = rep_list(last_working)
        if reps is None:
            gaps.append(f"{name}: a working set is missing a whole-number rep count.")
            continue
        exercise["lastReps"] = reps
        weight = shared_weight(last_working)
        if weight is not None:
            exercise["lastLoad"] = weight
        elif any(row.get("weight_kg") is not None for row in last_working):
            gaps.append(f"{name}: working-set loads in kilograms are incomplete or mixed.")
        rir = whole_rir_from_rpe(last_working)
        if rir is not None:
            exercise["lastRir"] = rir
            tag = f"{name}: lastRir {rir} [inferred:RPE-to-RIR]"
            if tag not in notes:
                notes.append(tag)
        if prev_log is not None:
            prev_working = working_sets(prev_log)
            if len(prev_working) == planned:
                prev_reps = rep_list(prev_working)
                if prev_reps is not None:
                    exercise["prevReps"] = prev_reps
                    prev_weight = shared_weight(prev_working)
                    if prev_weight is not None:
                        exercise["prevLoad"] = prev_weight

    return filled, gaps, notes


def review_week(
    program: dict[str, Any],
    workouts_payload: dict[str, Any] | list[Any],
    as_of: str | None = None,
    tz_name: str | None = "UTC",
) -> dict[str, Any]:
    tz = _tz(tz_name)
    as_of_date = parse_as_of(as_of, tz)
    call_engine("audit_program", {"program": program})
    workouts = workouts_from_payload(workouts_payload)
    window = [row for row in workouts if in_window(row, as_of_date, tz)]
    window.sort(key=lambda row: str(row.get("start_time") or ""))
    planned = sessions_planned(program)
    logged = len(window)
    unlogged = max(0, planned - logged)
    filled, gaps, notes = fill_program(program, window)
    proposed = call_engine("apply_progression", {"program": filled})
    first = as_of_date - timedelta(days=WINDOW_DAYS - 1)
    return {
        "windowDays": WINDOW_DAYS,
        "window": {"start": first.isoformat(), "end": as_of_date.isoformat()},
        "workoutsInWindow": [
            {"id": row.get("id"), "title": row.get("title"), "start_time": row.get("start_time")}
            for row in window
        ],
        "adherence": {
            "workoutsLogged": logged,
            "sessionsPlanned": planned,
            "unloggedSessions": unlogged,
            "note": (
                f"{logged} logged workout{'s' if logged != 1 else ''} in the last {WINDOW_DAYS} days; "
                f"the program plans {planned} session{'s' if planned != 1 else ''} this week."
            ),
        },
        "gaps": gaps,
        "notes": notes,
        "loadUnit": LOAD_UNIT,
        "filledProgram": filled,
        "proposedProgram": proposed,
        "posted": False,
        "nextStep": "Keep or import the proposed program JSON. Creating a Hevy routine stays a separate --apply step.",
        "liability": LIABILITY,
    }


def load_live_workouts(as_of: date, tz) -> dict[str, Any]:
    api_key = create_routine._get_api_key()
    collected: list[dict[str, Any]] = []
    page = 1
    while True:
        payload = create_routine.fetch_workouts_page(api_key, page)
        batch = payload.get("workouts") or []
        collected.extend(batch)
        page_count = int(payload.get("page_count") or page)
        if page >= page_count or not batch:
            break
        page += 1
    windowed = [row for row in collected if in_window(row, as_of, tz)]
    return {"workouts": windowed}


def main() -> int:
    parser = argparse.ArgumentParser(description="Grade last week's Hevy logs and propose the next program block.")
    parser.add_argument("--program", required=True, help="Path to a hevy-routine-program/1 JSON file.")
    parser.add_argument("--workouts-fixture", help="Offline workouts JSON. Omit to GET /v1/workouts.")
    parser.add_argument("--as-of", help="Window end date YYYY-MM-DD. Default: today.")
    parser.add_argument("--tz", default="local", help="Timezone for local dates. Use UTC in tests.")
    args = parser.parse_args()
    try:
        program = json.loads(Path(args.program).read_text(encoding="utf-8"))
        tz_name = "UTC" if args.tz == "UTC" else args.tz
        tz = _tz(None if tz_name == "local" else tz_name)
        as_of_date = parse_as_of(args.as_of, tz)
        if args.workouts_fixture:
            payload = json.loads(Path(args.workouts_fixture).read_text(encoding="utf-8"))
        else:
            payload = load_live_workouts(as_of_date, tz)
        result = review_week(program, payload, as_of=as_of_date.isoformat(), tz_name=tz_name if tz_name != "local" else None)
        json.dump(result, sys.stdout, indent=2)
        sys.stdout.write("\n")
        return 0
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
