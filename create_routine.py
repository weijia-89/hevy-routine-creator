#!/usr/bin/env python3
"""Create a superset-style workout routine in Hevy via REST API v1 (stdlib-only).

Ships with an example 8-exercise home upper-body template (3 supersets +
finisher, 22 sets). The routine title, notes, and exercises are all editable
in this file or via CLI flags -- see README.md.

Safety defaults:
- Reads HEVY_API_KEY strictly from os.environ (never printed or logged).
- Enforces HTTPS-only API host, pageSize=10, GET-only HTTP 429 backoff, and 150-set cap.
- Defaults to --dry-run (preview only); requires --apply to POST /v1/routines.
- Always creates a NEW routine so existing routines are never overwritten.

Educational example only -- not medical or training advice.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

API_BASE = "https://api.hevyapp.com"
MAX_SETS = 150
PAGE_SIZE = 10
DEFAULT_TITLE = "Home Upper A (Medium)"
DEFAULT_NOTES = (
    "Superset pairs to keep rest windows short. "
    "Stop sets at 1-2 RIR. Run one superset pair, rest, repeat."
)

# Each entry maps desired workout block -> ordered template-search candidates.
EXERCISES: list[dict[str, Any]] = [
    {
        "label": "Dumbbell Floor Press",
        "candidates": ["Floor Press (Dumbbell)", "Dumbbell Floor Press", "Floor Press", "Push Up"],
        "superset_id": 1,
        "rest_seconds": 75,
        "notes": "Pair A (scapular plane, elbows 30-45 deg forward; floor caps bottom extension). Fallback: band-resisted push-up.",
        "sets": [{"type": "normal", "rep_range": {"start": 10, "end": 15}} for _ in range(3)],
    },
    {
        "label": "Single-Arm Dumbbell Row",
        "candidates": ["Dumbbell Row", "Single Arm Dumbbell Row", "Bent Over One Arm Row (Dumbbell)", "One Arm Row (Dumbbell)"],
        "superset_id": 1,
        "rest_seconds": 75,
        "notes": "Pair A (support hand on counter/bench for zero lower-back shear). 12-15 reps/side.",
        "sets": [{"type": "normal", "rep_range": {"start": 12, "end": 15}} for _ in range(3)],
    },
    {
        "label": "Dumbbell Lateral Raise",
        "candidates": ["Lateral Raise (Dumbbell)", "Dumbbell Lateral Raise", "Side Lateral Raise"],
        "superset_id": 2,
        "rest_seconds": 60,
        "notes": "Pair B (scapular plane, 30-45 deg forward; 1-2 RIR, smooth eccentric).",
        "sets": [{"type": "normal", "rep_range": {"start": 12, "end": 20}} for _ in range(3)],
    },
    {
        "label": "Band Pull-Apart",
        "candidates": ["Band Pull Apart", "Band Pull-Apart", "Face Pull (Band)", "Face Pull"],
        "superset_id": 2,
        "rest_seconds": 60,
        "notes": "Pair B (rear delts/mid-traps; optional slow DB shrug pause on last round).",
        "sets": [{"type": "normal", "rep_range": {"start": 15, "end": 20}} for _ in range(3)],
    },
    {
        "label": "Overhead Triceps Extension (DB or Band)",
        "candidates": ["Triceps Extension (Dumbbell)", "Overhead Triceps Extension (Dumbbell)", "Triceps Extension (Band)", "Skullcrusher (Dumbbell)"],
        "superset_id": 3,
        "rest_seconds": 45,
        "notes": "Pair C (overhead, elbows angled forward; crossbody extension is a comfortable alternative).",
        "sets": [{"type": "normal", "rep_range": {"start": 12, "end": 15}} for _ in range(3)],
    },
    {
        "label": "Wrist Roller",
        "candidates": ["Wrist Roller", "Wrist Curl (Dumbbell)", "Reverse Wrist Curl (Dumbbell)", "Forearm Roller"],
        "superset_id": 3,
        "rest_seconds": 45,
        "notes": "Pair C (45-60 s slow controlled up/down rolls for forearms).",
        "sets": [{"type": "normal", "duration_seconds": 50} for _ in range(3)],
    },
    {
        "label": "Isometric Chest Squeeze",
        "candidates": ["Chest Squeeze", "Isometric Chest Squeeze", "Svend Press", "Chest Press (Band)", "Pec Deck"],
        "superset_id": None,
        "rest_seconds": 45,
        "notes": "Standalone finisher (controlled tempo; NEVER snap spring bar back).",
        "sets": [{"type": "normal", "rep_range": {"start": 12, "end": 15}} for _ in range(2)],
    },
    {
        "label": "4-Way Banded Neck Isometric",
        "candidates": ["Neck Isometric", "4-Way Neck Isometric", "Neck Flexion", "Isometric Neck"],
        "superset_id": None,
        "rest_seconds": 30,
        "notes": "Optional bonus (gentle, zero axial load; 15-20 s hold each direction: front, back, left, right).",
        "sets": [{"type": "normal", "duration_seconds": 20} for _ in range(2)],
    },
]


def _norm(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def _scrub(text: str, secret: str | None) -> str:
    if not secret:
        return text
    return text.replace(secret, "[REDACTED]")


def _check_https(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or parsed.hostname != "api.hevyapp.com":
        raise ValueError(f"Blocked non-HTTPS or unexpected host: {url}")


def _get_api_key() -> str:
    key = os.environ.get("HEVY_API_KEY", "").strip()
    if not key:
        print(
            "Error: HEVY_API_KEY is not set in environment.\n"
            "Set it safely without saving to history — bash:\n"
            "  read -rsp 'Hevy API key: ' HEVY_API_KEY; echo; export HEVY_API_KEY\n"
            "zsh:\n"
            "  read -rs '?Hevy API key: ' HEVY_API_KEY; echo; export HEVY_API_KEY",
            file=sys.stderr,
        )
        sys.exit(2)
    return key


def api_request(
    method: str,
    path: str,
    api_key: str,
    body: dict[str, Any] | None = None,
    max_retries: int = 4,
) -> dict[str, Any]:
    url = f"{API_BASE}{path}"
    _check_https(url)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {
        "api-key": api_key,
        "Accept": "application/json",
    }
    if data is not None:
        headers["Content-Type"] = "application/json"

    for attempt in range(max_retries + 1):
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read().decode("utf-8")
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            err_body = _scrub(exc.read().decode("utf-8", errors="replace")[:400], api_key)
            if method != "POST" and exc.code == 429 and attempt < max_retries:
                wait = min(30.0, 2.0 * (2**attempt))
                print(f"HTTP 429 rate-limited; backing off {wait:.0f}s...", file=sys.stderr)
                time.sleep(wait)
                continue
            if method != "POST" and exc.code in (500, 502, 503, 504) and attempt < max_retries:
                wait = min(20.0, 1.5 * (2**attempt))
                print(f"HTTP {exc.code}; retrying in {wait:.1f}s...", file=sys.stderr)
                time.sleep(wait)
                continue
            raise RuntimeError(f"HTTP {exc.code} on {method} {path}: {err_body}") from None
        except urllib.error.URLError as exc:
            raise RuntimeError(f"Network error on {method} {path}: {_scrub(str(exc.reason), api_key)}") from None
    raise RuntimeError(f"Exhausted retries for {method} {path}")


def fetch_all_templates(api_key: str) -> list[dict[str, Any]]:
    templates: list[dict[str, Any]] = []
    page = 1
    while True:
        res = api_request("GET", f"/v1/exercise_templates?page={page}&pageSize={PAGE_SIZE}", api_key)
        batch = res.get("exercise_templates") or []
        templates.extend(batch)
        page_count = int(res.get("page_count") or page)
        if page >= page_count or not batch:
            break
        page += 1
    return templates


def fetch_workouts_page(api_key: str, page: int = 1) -> dict[str, Any]:
    if page < 1:
        raise ValueError("Workout page must be 1 or greater.")
    return api_request("GET", f"/v1/workouts?page={page}&pageSize={PAGE_SIZE}", api_key)


def fetch_workouts(api_key: str) -> list[dict[str, Any]]:
    workouts: list[dict[str, Any]] = []
    page = 1
    while True:
        res = fetch_workouts_page(api_key, page)
        batch = res.get("workouts") or []
        workouts.extend(batch)
        page_count = int(res.get("page_count") or page)
        if page >= page_count or not batch:
            break
        page += 1
    return workouts


def resolve_template(
    candidates: list[str],
    templates: list[dict[str, Any]],
) -> tuple[str | None, str | None, str]:
    by_norm = {_norm(str(t.get("title", ""))): t for t in templates if t.get("id") and t.get("title")}
    # 1. Exact normalized match
    for cand in candidates:
        hit = by_norm.get(_norm(cand))
        if hit:
            return str(hit["id"]), str(hit["title"]), "exact"
    # 2. Substring fallback match
    for cand in candidates:
        nc = _norm(cand)
        for nt, t in by_norm.items():
            if nc and (nc in nt or nt in nc):
                return str(t["id"]), str(t["title"]), "fuzzy"
    return None, None, "missing"


def build_payload(
    templates: list[dict[str, Any]],
    overrides: dict[str, str] | None = None,
    title: str = DEFAULT_TITLE,
    notes: str = DEFAULT_NOTES,
) -> tuple[dict[str, Any], list[dict[str, Any]], list[str]]:
    overrides = overrides or {}
    resolved_rows: list[dict[str, Any]] = []
    missing: list[str] = []
    exercises_out: list[dict[str, Any]] = []
    total_sets = 0

    for spec in EXERCISES:
        label = spec["label"]
        if label in overrides:
            tid, matched_title, mode = overrides[label], "(manual override)", "override"
        else:
            tid, matched_title, mode = resolve_template(spec["candidates"], templates)

        resolved_rows.append(
            {
                "label": label,
                "template_id": tid,
                "title": matched_title,
                "match": mode,
                "superset_id": spec["superset_id"],
                "rest_seconds": spec["rest_seconds"],
                "num_sets": len(spec["sets"]),
            }
        )
        if not tid:
            missing.append(label)
            continue

        total_sets += len(spec["sets"])
        ex_obj: dict[str, Any] = {
            "exercise_template_id": tid,
            "rest_seconds": spec["rest_seconds"],
            "notes": spec["notes"],
            "sets": spec["sets"],
        }
        if spec["superset_id"] is not None:
            ex_obj["superset_id"] = spec["superset_id"]
        exercises_out.append(ex_obj)

    if total_sets > MAX_SETS:
        raise ValueError(f"Payload exceeds Hevy {MAX_SETS}-set limit ({total_sets} sets).")

    payload = {
        "routine": {
            "title": title,
            "notes": notes,
            "exercises": exercises_out,
        }
    }
    return payload, resolved_rows, missing


def print_resolution(rows: list[dict[str, Any]]) -> None:
    print("Resolved templates:")
    total_sets = 0
    for r in rows:
        total_sets += r["num_sets"]
        ss = f"SS{r['superset_id']}" if r["superset_id"] is not None else "solo"
        tid = r["template_id"] or "NOT FOUND"
        title = r["title"] or "-"
        print(
            f"  [{ss:4s} | {r['rest_seconds']:2d}s | {r['num_sets']}s] "
            f"{r['label']} -> {title} (id={tid}, {r['match']})"
        )
    print(f"Total planned sets: {total_sets} (cap: {MAX_SETS})")


def parse_overrides(items: list[str] | None) -> dict[str, str]:
    out: dict[str, str] = {}
    for raw in items or []:
        if "=" not in raw:
            raise ValueError(f"Invalid --override '{raw}'; expected 'Label=template_id'")
        k, v = raw.split("=", 1)
        out[k.strip()] = v.strip()
    return out


def cmd_self_test() -> int:
    # 1. HTTPS enforcement
    _check_https("https://api.hevyapp.com/v1/routines")
    for bad in ("http://api.hevyapp.com/v1/routines", "https://evil.example/v1/routines"):
        try:
            _check_https(bad)
            raise AssertionError(f"Should have rejected {bad}")
        except ValueError:
            pass

    # 2. Key scrubbing
    assert "[REDACTED]" in _scrub("bad key abc123secret here", "abc123secret")
    assert "abc123secret" not in _scrub("bad key abc123secret here", "abc123secret")

    # 3. Payload & resolution check (mock templates, zero network calls)
    mock_templates = [
        {"id": "t1", "title": "Floor Press (Dumbbell)"},
        {"id": "t2", "title": "Dumbbell Row"},
        {"id": "t3", "title": "Lateral Raise (Dumbbell)"},
        {"id": "t4", "title": "Band Pull Apart"},
        {"id": "t5", "title": "Triceps Extension (Dumbbell)"},
        {"id": "t6", "title": "Wrist Roller"},
        {"id": "t7", "title": "Chest Squeeze"},
        {"id": "t8", "title": "Neck Isometric"},
    ]
    payload, rows, missing = build_payload(mock_templates)
    assert not missing, f"Unexpected missing: {missing}"
    assert payload["routine"]["title"] == DEFAULT_TITLE
    assert len(payload["routine"]["exercises"]) == 8
    total_sets = sum(len(ex["sets"]) for ex in payload["routine"]["exercises"])
    assert total_sets == 22, f"Expected 22 sets, got {total_sets}"
    assert total_sets <= MAX_SETS
    assert [r["superset_id"] for r in rows] == [1, 1, 2, 2, 3, 3, None, None]
    assert [r["rest_seconds"] for r in rows] == [75, 75, 60, 60, 45, 45, 45, 30]

    # 4. Custom title/notes pass-through
    payload2, _, _ = build_payload(
        mock_templates, title="Custom Title", notes="Custom notes"
    )
    assert payload2["routine"]["title"] == "Custom Title"
    assert payload2["routine"]["notes"] == "Custom notes"

    print("self-test OK (HTTPS guard, key redaction, 8 exercises, 22 sets, 3 supersets verified).")
    return 0


def cmd_list_templates(filter_text: str | None) -> int:
    api_key = _get_api_key()
    templates = fetch_all_templates(api_key)
    ft = _norm(filter_text) if filter_text else ""
    matches = [t for t in templates if not ft or ft in _norm(str(t.get("title", "")))]
    for t in matches:
        print(f"{t.get('id')}  {t.get('title')}  [{t.get('type', '?')}]")
    print(f"({len(matches)} templates shown of {len(templates)} total)")
    return 0


def cmd_list_workouts(page: int) -> int:
    api_key = _get_api_key()
    res = fetch_workouts_page(api_key, page)
    print(json.dumps(res, indent=2))
    return 0


PAIR_IDS = {"A": 1, "B": 2, "C": 3}


def _csv_text(text: str) -> str:
    raw = str(text or "")
    if len(raw) >= 2 and raw[0] == "'" and raw[1] in "=+-@":
        return raw[1:]
    return raw


def _csv_bool(text: str) -> bool | None:
    raw = str(text or "").strip().lower()
    if raw == "true":
        return True
    if raw == "false":
        return False
    return None


def _csv_list(text: str) -> list[str]:
    raw = str(text or "")
    parts: list[str] = []
    current: list[str] = []
    i = 0
    while i < len(raw):
        if raw[i] == "\\" and i + 1 < len(raw) and raw[i + 1] in ";\\":
            current.append(raw[i + 1])
            i += 2
            continue
        if raw[i] == ";":
            part = "".join(current).strip()
            if part:
                parts.append(part)
            current = []
            i += 1
            continue
        current.append(raw[i])
        i += 1
    last = "".join(current).strip()
    if last:
        parts.append(last)
    return parts


def _csv_number(text: str) -> float | int | None:
    raw = str(text or "").strip()
    if raw == "":
        return None
    if "." in raw:
        return float(raw)
    return int(raw)


def _csv_log_value(text: str) -> float | int | list[int] | None:
    raw = str(text or "").strip()
    if raw == "":
        return None
    if "," in raw:
        parts = [part.strip() for part in raw.split(",")]
        if parts and all(part.lstrip("-").isdigit() for part in parts):
            return [int(part) for part in parts]
    return _csv_number(raw)


def _csv_int(text: str) -> int | None:
    raw = str(text or "").strip()
    if raw == "":
        return None
    return int(raw)


def parse_program_csv(text: str) -> dict[str, Any]:
    rows = list(csv.reader(io.StringIO(str(text or "").lstrip("\ufeff"))))
    data: dict[str, Any] = {"sessions": []}
    current: dict[str, Any] | None = None
    session_break = False
    section = "settings"
    labels = {
        "Format": "format",
        "Name": "name",
        "Goal": "goal",
        "Experience": "experience",
        "Availability": "availability",
        "Older floor": "olderFloor",
        "Failure opt-in": "failureOptIn",
        "Priority muscle": "priorityMuscle",
        "Equipment": "equipment",
        "Avoid": "avoid",
        "Minutes per session": "minutesPerSession",
        "Session length": "sessionLength",
        "Lower back options": "lowerBackOptions",
        "Shoulder options": "shoulderOptions",
        "Sessions per week": "sessionsPerWeek",
        "Scheme": "scheme",
    }
    for row in rows:
        if not row or all(not str(cell).strip() for cell in row):
            if section == "exercises":
                session_break = True
            continue
        if row[0] == "Session" and len(row) > 1 and row[1] == "Exercise":
            section = "exercises"
            continue
        if row[0] == "Muscle" and len(row) > 1 and row[1] == "Weekly sets":
            section = "totals"
            continue
        if row[0] == "Trim session":
            section = "trims"
            data["trims"] = []
            continue
        if row[0] == "Log exercise":
            section = "log"
            data["progressionLog"] = []
            continue
        if section == "settings":
            key = labels.get(row[0])
            if not key:
                continue
            raw = _csv_text(row[1] if len(row) > 1 else "")
            if key in {"olderFloor", "failureOptIn", "lowerBackOptions", "shoulderOptions"}:
                flag = _csv_bool(raw)
                if flag is not None:
                    data[key] = flag
            elif key in {"equipment", "avoid"}:
                data[key] = _csv_list(raw)
            elif key == "minutesPerSession":
                data[key] = None if raw == "" else float(raw) if "." in raw else int(raw)
            elif key == "sessionsPerWeek":
                data[key] = _csv_int(raw)
            elif raw != "" or key in {"format", "name", "priorityMuscle"}:
                data[key] = raw
            continue
        if section == "exercises":
            if len(row) < 12:
                raise ValueError("CSV exercise row is missing required columns.")
            session_name = _csv_text(row[0])
            if current is None or session_break or current["name"] != session_name:
                current = {"name": session_name, "exercises": []}
                data["sessions"].append(current)
            session_break = False
            exercise = {
                "name": _csv_text(row[1]),
                "pattern": row[2],
                "muscle": row[3],
                "sets": _csv_int(row[6]),
                "repMin": _csv_int(row[7]),
                "repMax": _csv_int(row[8]),
                "rir": _csv_int(row[10]),
                "pair": row[11] or None,
            }
            if row[4]:
                exercise["synergists"] = _csv_list(row[4])
            flag = _csv_bool(row[5])
            if flag is not None:
                exercise["compound"] = flag
            if row[9]:
                exercise["unit"] = row[9]
            if len(row) > 12:
                load = _csv_number(row[12])
                if load is not None:
                    exercise["load"] = load
            if len(row) > 13:
                load_step = _csv_number(row[13])
                if load_step is not None:
                    exercise["loadStep"] = load_step
            if len(row) > 14 and row[14]:
                exercise["lastReps"] = [_csv_int(part) for part in _csv_list(row[14])]
            if len(row) > 15:
                last_rir = _csv_int(row[15])
                if last_rir is not None:
                    exercise["lastRir"] = last_rir
            if len(row) > 16:
                last_load = _csv_number(row[16])
                if last_load is not None:
                    exercise["lastLoad"] = last_load
            if len(row) > 17 and row[17]:
                exercise["prevReps"] = [_csv_int(part) for part in _csv_list(row[17])]
            if len(row) > 18:
                prev_load = _csv_number(row[18])
                if prev_load is not None:
                    exercise["prevLoad"] = prev_load
            if len(row) > 19 and row[19]:
                exercise["nextReps"] = [_csv_int(part) for part in _csv_list(row[19])]
            if len(row) > 20 and row[20]:
                exercise["appliedFrom"] = _csv_text(row[20])
            current["exercises"].append(exercise)
            continue
        if section == "log":
            if "progressionLog" not in data:
                data["progressionLog"] = []
            data["progressionLog"].append({
                "exercise": _csv_text(row[0] if row else ""),
                "field": row[1] if len(row) > 1 else "",
                "from": _csv_log_value(row[2] if len(row) > 2 else ""),
                "to": _csv_log_value(row[3] if len(row) > 3 else ""),
                "reason": row[4] if len(row) > 4 else "",
                "brief": row[5] if len(row) > 5 else "",
            })
    return data


def load_program(path: str) -> dict[str, Any]:
    with open(path, encoding="utf-8-sig") as handle:
        text = handle.read()
    stripped = text.lstrip("\ufeff").lstrip()
    if stripped.startswith("{"):
        data = json.loads(stripped)
    else:
        data = parse_program_csv(stripped)
    if not isinstance(data, dict) or data.get("format") != "hevy-routine-program/1":
        raise ValueError("It is not a hevy-routine-program/1 file.")
    sessions = data.get("sessions")
    if not isinstance(sessions, list) or not sessions:
        raise ValueError("Program sessions must be a non-empty list.")
    for i, session in enumerate(sessions, 1):
        exercises = session.get("exercises") if isinstance(session, dict) else None
        if not isinstance(exercises, list) or not exercises:
            raise ValueError(f"Session {i} needs at least one exercise.")
        for j, ex in enumerate(exercises, 1):
            if not isinstance(ex, dict) or not isinstance(ex.get("name"), str) or not ex["name"].strip():
                raise ValueError(f"Session {i}, exercise {j} needs a name.")
            if not isinstance(ex.get("sets"), int) or ex["sets"] < 1:
                raise ValueError(f"Session {i}, exercise {j} needs a set count.")
    return data


def engine_program_error(program: dict[str, Any]) -> str | None:
    # Same programError the designer uses. Runs before any Hevy request.
    cli = Path(__file__).resolve().parent / "app" / "engine-cli.js"
    try:
        proc = subprocess.run(
            ["node", str(cli)],
            input=json.dumps({"tool": "audit_program", "arguments": {"program": program}}),
            text=True,
            capture_output=True,
            timeout=15,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        return f"Engine check failed: {exc}"
    try:
        payload = json.loads(proc.stdout or "{}")
    except json.JSONDecodeError:
        return "Engine check did not return JSON."
    if payload.get("ok"):
        return None
    return str(payload.get("error") or "The designer would refuse this program.")


def resolve_program_name(
    name: str,
    templates: list[dict[str, Any]],
    overrides: dict[str, str],
) -> tuple[str | None, str | None, str]:
    if name in overrides:
        return overrides[name], "(manual override)", "override"
    tid, title, mode = resolve_template([name], templates)
    if mode == "exact":
        return tid, title, mode
    if mode == "fuzzy":
        return None, title, "fuzzy"
    return None, None, "missing"


def session_sets(ex: dict[str, Any]) -> list[dict[str, Any]]:
    unit = ex.get("unit") or "reps"
    rows = []
    for _ in range(int(ex["sets"])):
        row: dict[str, Any] = {"type": "normal"}
        if unit == "seconds":
            row["duration_seconds"] = int(ex.get("repMin") or ex.get("repMax") or 1)
        else:
            row["rep_range"] = {"start": int(ex.get("repMin") or 1), "end": int(ex.get("repMax") or ex.get("repMin") or 1)}
        if isinstance(ex.get("load"), (int, float)):
            row["weight_kg"] = ex["load"]
        rows.append(row)
    return rows


def build_session_payload(
    program: dict[str, Any],
    session: dict[str, Any],
    templates: list[dict[str, Any]],
    overrides: dict[str, str],
) -> tuple[dict[str, Any], list[dict[str, Any]], list[str]]:
    rows: list[dict[str, Any]] = []
    missing: list[str] = []
    exercises_out: list[dict[str, Any]] = []
    total_sets = 0
    for ex in session["exercises"]:
        name = ex["name"]
        tid, matched_title, mode = resolve_program_name(name, templates, overrides)
        sets = session_sets(ex)
        rows.append({
            "label": name,
            "template_id": tid,
            "title": matched_title,
            "match": mode,
            "superset_id": PAIR_IDS.get(ex.get("pair")),
            "rest_seconds": 0,
            "num_sets": len(sets),
        })
        if not tid:
            missing.append(name)
            continue
        total_sets += len(sets)
        notes = f"Target RIR {ex['rir']}." if isinstance(ex.get("rir"), int) else ""
        item: dict[str, Any] = {
            "exercise_template_id": tid,
            "notes": notes,
            "sets": sets,
        }
        if PAIR_IDS.get(ex.get("pair")) is not None:
            item["superset_id"] = PAIR_IDS[ex["pair"]]
        exercises_out.append(item)
    if total_sets > MAX_SETS:
        raise ValueError(f"Payload exceeds Hevy {MAX_SETS}-set limit ({total_sets} sets).")
    title = f"{program.get('name') or 'Program'} — {session.get('name') or 'Session'}"
    payload = {"routine": {"title": title, "notes": "Created from a designer program file.", "exercises": exercises_out}}
    return payload, rows, missing


def cmd_create_program(path: str, apply: bool, overrides: dict[str, str]) -> int:
    try:
        program = load_program(path)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    engine_error = engine_program_error(program)
    if engine_error:
        print(f"Error: {engine_error}", file=sys.stderr)
        return 1
    api_key = _get_api_key()
    templates = fetch_all_templates(api_key)
    built = []
    missing_all: list[str] = []
    for session in program["sessions"]:
        payload, rows, missing = build_session_payload(program, session, templates, overrides)
        print(f"\n{payload['routine']['title']}")
        print_resolution(rows)
        built.append(payload)
        missing_all.extend(missing)
    if missing_all:
        print(
            "\nMissing exact template match(es): "
            + ", ".join(dict.fromkeys(missing_all))
            + "\nFuzzy catalog hits are not posted. Run `list-templates <keyword>`, then pass:\n"
            + "  --override 'Exercise Name=TEMPLATE_ID'.",
            file=sys.stderr,
        )
        return 1
    if not apply:
        print("\n[DRY RUN] Payload preview (no changes sent to Hevy):")
        print(json.dumps(built, indent=2))
        print("\nPass --apply to create one NEW routine per session via POST /v1/routines.")
        return 0
    created = []
    for payload in built:
        res = api_request("POST", "/v1/routines", api_key, body=payload)
        routine = res.get("routine") or res
        if isinstance(routine, list) and routine:
            routine = routine[0]
        rid = routine.get("id", "unknown") if isinstance(routine, dict) else "unknown"
        created.append(rid)
        print(f"Created new routine '{payload['routine']['title']}' (id={rid}).")
    return 0


def cmd_create(
    apply: bool,
    skip_missing: bool,
    overrides: dict[str, str],
    title: str,
    notes: str,
) -> int:
    api_key = _get_api_key()
    templates = fetch_all_templates(api_key)
    payload, rows, missing = build_payload(templates, overrides=overrides, title=title, notes=notes)
    print_resolution(rows)

    if missing and not skip_missing:
        print(
            "\nMissing template match(es): "
            + ", ".join(missing)
            + "\nRun `list-templates <keyword>` to inspect exact Hevy IDs, then pass:\n"
            + "  --override 'Exact Label=TEMPLATE_ID' (or --skip-missing to omit missing ones).",
            file=sys.stderr,
        )
        return 1

    if not apply:
        print("\n[DRY RUN] Payload preview (no changes sent to Hevy):")
        print(json.dumps(payload, indent=2))
        print("\nPass --apply to create this as a NEW routine via POST /v1/routines.")
        return 0

    res = api_request("POST", "/v1/routines", api_key, body=payload)
    routine = res.get("routine") or res
    if isinstance(routine, list) and routine:
        routine = routine[0]
    rid = routine.get("id", "unknown") if isinstance(routine, dict) else "unknown"
    print(f"\nCreated new routine '{title}' (id={rid}).")
    if rid != "unknown":
        print(f"Check it in Hevy or at: https://hevy.com/routine/{rid}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Create a workout routine in Hevy via the v1 REST API (dry-run by default).")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("self-test", help="Run offline validation checks (no API key needed).")

    p_lt = sub.add_parser("list-templates", help="List Hevy exercise templates.")
    p_lt.add_argument("filter", nargs="?", help="Optional keyword filter (e.g. 'wrist', 'neck').")

    p_lw = sub.add_parser("list-workouts", help="List one page of Hevy workouts (pageSize=10).")
    p_lw.add_argument("--page", type=int, default=1, help="Workout page number (default: 1).")

    p_cr = sub.add_parser("create", help="Dry-run or create the new routine (POST /v1/routines).")
    p_cr.add_argument("--apply", action="store_true", help="Actually POST the new routine to Hevy.")
    p_cr.add_argument("--skip-missing", action="store_true", help="Create even if some templates did not match.")
    p_cr.add_argument(
        "--override",
        action="append",
        help="Override a template match: 'Exercise Label=TEMPLATE_ID' (repeatable).",
    )
    p_cr.add_argument("--title", default=DEFAULT_TITLE, help="Routine title (default: %(default)s).")
    p_cr.add_argument("--notes", default=DEFAULT_NOTES, help="Routine notes (default: example safety notes).")
    p_cr.add_argument("--program", help="Path to a hevy-routine-program/1 CSV or JSON file exported from the designer.")

    args = parser.parse_args()
    try:
        if args.cmd == "self-test":
            return cmd_self_test()
        if args.cmd == "list-templates":
            return cmd_list_templates(args.filter)
        if args.cmd == "list-workouts":
            return cmd_list_workouts(args.page)
        if args.cmd == "create":
            if args.program:
                return cmd_create_program(args.program, args.apply, parse_overrides(args.override))
            return cmd_create(args.apply, args.skip_missing, parse_overrides(args.override), args.title, args.notes)
    except Exception as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
