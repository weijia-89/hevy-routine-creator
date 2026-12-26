"""Offline Phase 4 tests. No live Hevy. Deterministic fixtures only.

Run: python3 -m unittest discover -s tests -v
"""

from __future__ import annotations

import io
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest import mock

REPO = Path(__file__).resolve().parents[1]
if str(REPO) not in sys.path:
    sys.path.insert(0, str(REPO))
FIXTURES = Path(__file__).resolve().parent / "fixtures"
PROGRAM_PATH = FIXTURES / "program-health.json"
WORKOUTS_PATH = FIXTURES / "workouts-week.json"
LIABILITY = (
    "Not medical or training advice. Persistent or worsening symptoms route to a "
    "qualified professional; the engine never assesses injuries."
)
SHAME = ("shame", "lazy", "guilt", "streak broken", "you missed")
DIET = ("diet", "calorie", "weight loss", "body fat", "macros")
DIAGNOSIS = ("diagnos", "you have an injury", "medical advice")
QA_SECRET = "phase4-secret-do-not-leak-9f3a"
AS_OF = "2026-12-25"
REQUIRED_TOOLS = {
    "generate_program",
    "audit_program",
    "why_this_program",
    "apply_progression",
    "apply_recovery_week",
    "apply_fatigue_ease",
    "apply_two_session_drop",
    "apply_missed_week",
    "adherence_summary",
    "list_exercise_templates",
    "list_workouts",
    "create_routine",
    "weekly_review",
}


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def planned_sets(program: dict) -> int:
    return sum(ex["sets"] for session in program["sessions"] for ex in session["exercises"])


def exercise_named(program: dict, name: str) -> dict:
    return next(
        ex
        for session in program["sessions"]
        for ex in session["exercises"]
        if ex["name"] == name
    )


def copy_json(value: dict) -> dict:
    return json.loads(json.dumps(value))


class EngineCliTests(unittest.TestCase):
    def run_cli(self, payload: dict) -> dict:
        proc = subprocess.run(
            ["node", str(REPO / "app" / "engine-cli.js")],
            input=json.dumps(payload),
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=15,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        return json.loads(proc.stdout)

    def test_generate_program_health_keeps_failure_off(self):
        result = self.run_cli(
            {
                "tool": "generate_program",
                "arguments": {
                    "name": "Health block",
                    "goal": "health",
                    "sessionsPerWeek": 3,
                    "experience": "experienced",
                    "availability": "normal",
                    "olderFloor": True,
                    "failureOptIn": False,
                },
            }
        )
        program = result["result"]
        self.assertEqual(program["format"], "hevy-routine-program/1")
        self.assertFalse(program["failureOptIn"])
        for session in program["sessions"]:
            for ex in session["exercises"]:
                self.assertNotEqual(ex["rir"], 0)

    def test_audit_program_returns_notes_for_fixture(self):
        program = load_json(PROGRAM_PATH)
        result = self.run_cli({"tool": "audit_program", "arguments": {"program": program}})
        notes = result["result"]
        texts = [row["text"] for row in notes]
        self.assertTrue(any("Back: 3 sets per week" in text for text in texts))
        self.assertTrue(any("Hamstrings: 0 sets per week" in text for text in texts))
        self.assertTrue(any(row["level"] == "flag" for row in notes))

    def test_generate_program_rejects_empty_input(self):
        proc = subprocess.run(
            ["node", str(REPO / "app" / "engine-cli.js")],
            input=json.dumps({"tool": "generate_program", "arguments": {}}),
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=15,
            check=False,
        )
        payload = json.loads(proc.stdout)
        self.assertFalse(payload.get("ok"))
        self.assertNotEqual(payload.get("result", {}).get("format"), "hevy-routine-program/1")
        error = str(payload.get("error") or "").lower()
        self.assertIn("goal", error)
        self.assertIn("sessionsperweek", error)

    def generate_args(self, **overrides) -> dict:
        args = {
            "goal": "health",
            "sessionsPerWeek": 3,
            "experience": "experienced",
            "availability": "normal",
            "olderFloor": True,
            "failureOptIn": False,
        }
        args.update(overrides)
        return args

    def assert_cli_rejects_generate(self, arguments: dict, field: str) -> None:
        proc = subprocess.run(
            ["node", str(REPO / "app" / "engine-cli.js")],
            input=json.dumps({"tool": "generate_program", "arguments": arguments}),
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=15,
            check=False,
        )
        payload = json.loads(proc.stdout)
        self.assertFalse(payload.get("ok"))
        self.assertNotEqual((payload.get("result") or {}).get("format"), "hevy-routine-program/1")
        self.assertIn(field, str(payload.get("error") or "").lower())

    def test_generate_program_rejects_unknown_goal(self):
        self.assert_cli_rejects_generate(self.generate_args(goal="not-a-goal"), "goal")

    def test_generate_program_rejects_bogus_availability(self):
        self.assert_cli_rejects_generate(self.generate_args(availability="bogus"), "availability")

    def test_generate_program_rejects_sessions_per_week_zero(self):
        self.assert_cli_rejects_generate(self.generate_args(sessionsPerWeek=0), "sessionsperweek")

    def test_generate_program_rejects_unknown_experience(self):
        self.assert_cli_rejects_generate(self.generate_args(experience="expert"), "experience")

    def test_generate_program_rejects_settings_import_would_refuse(self):
        self.assert_cli_rejects_generate(self.generate_args(sessionLength="tiny"), "sessionlength")
        self.assert_cli_rejects_generate(self.generate_args(name="N" * 81), "name")
        self.assert_cli_rejects_generate(self.generate_args(priorityMuscle="neck"), "prioritymuscle")
        self.assert_cli_rejects_generate(self.generate_args(equipment="barbell"), "equipment")
        self.assert_cli_rejects_generate(self.generate_args(avoid="squat"), "avoid")
        self.assert_cli_rejects_generate(self.generate_args(equipment=["kettlebell"]), "equipment")
        self.assert_cli_rejects_generate(self.generate_args(equipment=["BARBELL"]), "equipment")
        self.assert_cli_rejects_generate(self.generate_args(olderFloor="false"), "olderfloor")
        self.assert_cli_rejects_generate(self.generate_args(failureOptIn="false"), "failureoptin")
        self.assert_cli_rejects_generate(self.generate_args(lowerBackOptions="false"), "lowerbackoptions")
        self.assert_cli_rejects_generate(self.generate_args(shoulderOptions="false"), "shoulderoptions")

    def test_generate_program_defaults_omitted_older_floor_on(self):
        payload = self.run_cli({
            "tool": "generate_program",
            "arguments": {
                "goal": "health",
                "sessionsPerWeek": 3,
                "experience": "experienced",
                "availability": "reduced",
            },
        })
        self.assertTrue(payload.get("ok"), payload)
        self.assertTrue(payload["result"]["olderFloor"])


class WeeklyReviewTests(unittest.TestCase):
    def review(self) -> dict:
        import weekly_review

        return weekly_review.review_week(
            program=load_json(PROGRAM_PATH),
            workouts_payload=load_json(WORKOUTS_PATH),
            as_of=AS_OF,
            tz_name="UTC",
        )

    def test_window_ignores_workouts_older_than_seven_days(self):
        out = self.review()
        ids = [row["id"] for row in out["workoutsInWindow"]]
        self.assertEqual(ids, ["w-prev", "w-last"])
        self.assertEqual(out["windowDays"], 7)

    def test_adherence_counts_workouts_against_sessions_per_week(self):
        out = self.review()
        self.assertEqual(out["adherence"]["workoutsLogged"], 2)
        self.assertEqual(out["adherence"]["sessionsPlanned"], 3)
        self.assertEqual(out["adherence"]["unloggedSessions"], 1)
        note = out["adherence"]["note"].lower()
        self.assertIn("2", out["adherence"]["note"])
        self.assertIn("3", out["adherence"]["note"])
        for word in SHAME:
            self.assertNotIn(word, note)

    def test_warmup_sets_do_not_fill_last_reps(self):
        out = self.review()
        bench = next(
            ex
            for session in out["filledProgram"]["sessions"]
            for ex in session["exercises"]
            if ex["name"] == "Barbell bench press"
        )
        self.assertEqual(bench["lastReps"], [12, 12, 12])
        self.assertEqual(bench["prevReps"], [10, 10, 9])

    def test_set_count_mismatch_leaves_last_reps_empty(self):
        out = self.review()
        row = next(
            ex
            for session in out["filledProgram"]["sessions"]
            for ex in session["exercises"]
            if ex["name"] == "Seated cable row"
        )
        self.assertNotIn("lastReps", row)
        self.assertTrue(any("Seated cable row" in gap and "set" in gap.lower() for gap in out["gaps"]))

    def test_unmatched_titles_are_named_gaps(self):
        out = self.review()
        self.assertTrue(any("Cable Fly" in gap for gap in out["gaps"]))

    def test_rpe_maps_to_rir_only_when_whole_number_0_to_5(self):
        out = self.review()
        by_name = {
            ex["name"]: ex
            for session in out["filledProgram"]["sessions"]
            for ex in session["exercises"]
        }
        bench = next(
            ex
            for session in out["filledProgram"]["sessions"]
            for ex in session["exercises"]
            if ex["name"] == "Barbell bench press" and "lastRir" in ex
        )
        self.assertEqual(bench["lastRir"], 2)
        self.assertTrue(any("[inferred:RPE-to-RIR]" in tag for tag in out["notes"]))
        self.assertNotIn("lastRir", by_name["Push-up"])
        self.assertNotIn("lastRir", by_name["Goblet squat"])

    def test_last_load_copies_kilograms_without_conversion(self):
        out = self.review()
        bench = next(
            ex
            for session in out["filledProgram"]["sessions"]
            for ex in session["exercises"]
            if ex["name"] == "Barbell bench press"
        )
        self.assertEqual(bench["lastLoad"], 60)
        self.assertEqual(out["loadUnit"], "kilograms")
        self.assertIn("kilograms", json.dumps(out).lower())

    def test_proposal_calls_engine_and_does_not_raise_volume(self):
        before = load_json(PROGRAM_PATH)
        out = self.review()
        proposed = out["proposedProgram"]
        self.assertEqual(proposed["format"], "hevy-routine-program/1")
        self.assertEqual(planned_sets(proposed), planned_sets(before))
        self.assertFalse(proposed["failureOptIn"])
        bench = next(
            ex
            for session in proposed["sessions"]
            for ex in session["exercises"]
            if ex["name"] == "Barbell bench press"
        )
        self.assertEqual(bench["load"], 62.5)
        self.assertTrue(proposed.get("progressionLog"))
        self.assertFalse(out["posted"])
        self.assertEqual(out["liability"], LIABILITY)

    def test_set_count_gap_clears_leftover_fields_and_holds_load(self):
        import weekly_review

        program = copy_json(load_json(PROGRAM_PATH))
        row = exercise_named(program, "Seated cable row")
        row["lastReps"] = [12, 12, 12]
        row["lastRir"] = 2
        row["lastLoad"] = 50
        row["appliedFrom"] = "stale"
        out = weekly_review.review_week(
            program=program,
            workouts_payload=load_json(WORKOUTS_PATH),
            as_of=AS_OF,
            tz_name="UTC",
        )
        filled = exercise_named(out["filledProgram"], "Seated cable row")
        proposed = exercise_named(out["proposedProgram"], "Seated cable row")
        self.assertNotIn("lastReps", filled)
        self.assertNotIn("lastRir", filled)
        self.assertNotIn("lastLoad", filled)
        self.assertNotIn("appliedFrom", filled)
        self.assertEqual(proposed["load"], 50)
        self.assertTrue(any("Seated cable row" in gap and "set" in gap.lower() for gap in out["gaps"]))

    def test_unmatched_exercise_clears_leftover_fields_and_holds_load(self):
        import weekly_review

        program = copy_json(load_json(PROGRAM_PATH))
        program["sessions"][0]["exercises"].append(
            {
                "name": "Front squat",
                "pattern": "squat",
                "muscle": "quads",
                "synergists": ["glutes"],
                "compound": True,
                "sets": 3,
                "repMin": 8,
                "repMax": 12,
                "unit": "reps",
                "rir": 2,
                "pair": None,
                "load": 60,
                "loadStep": 2.5,
                "lastReps": [12, 12, 12],
                "lastRir": 2,
                "lastLoad": 60,
            }
        )
        out = weekly_review.review_week(
            program=program,
            workouts_payload=load_json(WORKOUTS_PATH),
            as_of=AS_OF,
            tz_name="UTC",
        )
        filled = exercise_named(out["filledProgram"], "Front squat")
        proposed = exercise_named(out["proposedProgram"], "Front squat")
        self.assertNotIn("lastReps", filled)
        self.assertEqual(proposed["load"], 60)
        self.assertTrue(any("Front squat" in gap for gap in out["gaps"]))

    def test_missing_rpe_clears_leftover_rir_and_holds_load(self):
        import weekly_review

        program = copy_json(load_json(PROGRAM_PATH))
        row = exercise_named(program, "Goblet squat")
        row["lastRir"] = 2
        row["lastReps"] = [12, 12, 12]
        row["lastLoad"] = 24
        out = weekly_review.review_week(
            program=program,
            workouts_payload=load_json(WORKOUTS_PATH),
            as_of=AS_OF,
            tz_name="UTC",
        )
        filled = exercise_named(out["filledProgram"], "Goblet squat")
        proposed = exercise_named(out["proposedProgram"], "Goblet squat")
        self.assertEqual(filled["lastReps"], [12, 12, 12])
        self.assertNotIn("lastRir", filled)
        self.assertEqual(proposed["load"], 24)

    def test_live_workouts_page_oldest_first_until_pages_end(self):
        import weekly_review

        pages = {
            1: {
                "page": 1,
                "page_count": 2,
                "workouts": [
                    {
                        "id": "w-old",
                        "title": "Old session",
                        "start_time": "2026-12-10T12:00:00Z",
                        "exercises": [],
                    }
                ],
            },
            2: {
                "page": 2,
                "page_count": 2,
                "workouts": [
                    {
                        "id": "w-last",
                        "title": "Session B",
                        "start_time": "2026-12-24T12:00:00Z",
                        "exercises": [],
                    }
                ],
            },
        }
        seen = []

        def fake_page(api_key, page=1):
            seen.append(page)
            return pages[page]

        with mock.patch.object(weekly_review.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(weekly_review.create_routine, "fetch_workouts_page", side_effect=fake_page):
                payload = weekly_review.load_live_workouts(
                    weekly_review.parse_as_of(AS_OF, weekly_review._tz("UTC")),
                    weekly_review._tz("UTC"),
                )
        ids = [row["id"] for row in payload["workouts"]]
        self.assertEqual(seen, [1, 2])
        self.assertIn("w-last", ids)
        out = weekly_review.review_week(
            program=load_json(PROGRAM_PATH),
            workouts_payload=payload,
            as_of=AS_OF,
            tz_name="UTC",
        )
        self.assertEqual([row["id"] for row in out["workoutsInWindow"]], ["w-last"])
        self.assertEqual(out["adherence"]["workoutsLogged"], 1)

    def test_cli_fixture_review_prints_proposal_and_skips_post(self):
        proc = subprocess.run(
            [
                sys.executable,
                str(REPO / "weekly_review.py"),
                "--program",
                str(PROGRAM_PATH),
                "--workouts-fixture",
                str(WORKOUTS_PATH),
                "--as-of",
                AS_OF,
            ],
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=20,
            env={**os.environ, "TZ": "UTC"},
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        payload = json.loads(proc.stdout)
        self.assertFalse(payload["posted"])
        self.assertIn("proposedProgram", payload)
        self.assertEqual(payload["liability"], LIABILITY)

    def test_cli_fixture_review_works_without_api_key(self):
        env = {key: value for key, value in os.environ.items() if key != "HEVY_API_KEY"}
        env["TZ"] = "UTC"
        proc = subprocess.run(
            [
                sys.executable,
                str(REPO / "weekly_review.py"),
                "--program",
                str(PROGRAM_PATH),
                "--workouts-fixture",
                str(WORKOUTS_PATH),
                "--as-of",
                AS_OF,
                "--tz",
                "UTC",
            ],
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=20,
            env=env,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        payload = json.loads(proc.stdout)
        self.assertFalse(payload["posted"])
        self.assertEqual(payload["proposedProgram"]["format"], "hevy-routine-program/1")
        self.assertEqual(payload["liability"], LIABILITY)

    def test_weekly_review_copy_stays_off_shame_diet_and_diagnosis(self):
        out = self.review()
        blob = json.dumps(out).lower()
        for word in SHAME + DIET + DIAGNOSIS:
            self.assertNotIn(word, blob)
        self.assertEqual(out["liability"], LIABILITY)
        self.assertIn(LIABILITY, json.dumps(out))

    def test_proposal_invokes_engine_apply_progression(self):
        import weekly_review

        calls = []
        filled_holder = {}

        def fake_engine(tool, arguments):
            calls.append(tool)
            filled_holder["program"] = arguments["program"]
            return arguments["program"]

        with mock.patch.object(weekly_review, "call_engine", side_effect=fake_engine):
            out = weekly_review.review_week(
                program=load_json(PROGRAM_PATH),
                workouts_payload=load_json(WORKOUTS_PATH),
                as_of=AS_OF,
                tz_name="UTC",
            )
        self.assertEqual(calls, ["audit_program", "apply_progression"])
        self.assertEqual(planned_sets(out["proposedProgram"]), planned_sets(load_json(PROGRAM_PATH)))
        self.assertFalse(out["posted"])
        bench = exercise_named(filled_holder["program"], "Barbell bench press")
        self.assertEqual(bench["lastReps"], [12, 12, 12])


class HevyWorkoutsTests(unittest.TestCase):
    def test_fetch_workouts_uses_page_size_10(self):
        import create_routine

        seen = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            seen.append((method, path))
            return {"page": 1, "page_count": 1, "workouts": []}

        with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
            create_routine.fetch_workouts("secret-key")
        self.assertTrue(seen)
        self.assertEqual(seen[0][0], "GET")
        self.assertIn("/v1/workouts?", seen[0][1])
        self.assertIn("pageSize=10", seen[0][1])

    def test_key_scrub_removes_secret_from_error_text(self):
        import create_routine

        scrubbed = create_routine._scrub("HTTP 401 key=abc123secret", "abc123secret")
        self.assertIn("[REDACTED]", scrubbed)
        self.assertNotIn("abc123secret", scrubbed)

    def test_create_routine_dry_run_does_not_post(self):
        import create_routine

        calls = []
        templates = [
            {"id": "t1", "title": "Floor Press (Dumbbell)"},
            {"id": "t2", "title": "Dumbbell Row"},
            {"id": "t3", "title": "Lateral Raise (Dumbbell)"},
            {"id": "t4", "title": "Band Pull Apart"},
            {"id": "t5", "title": "Triceps Extension (Dumbbell)"},
            {"id": "t6", "title": "Wrist Roller"},
            {"id": "t7", "title": "Chest Squeeze"},
            {"id": "t8", "title": "Neck Isometric"},
        ]

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append(method)
            if method == "GET":
                return {"exercise_templates": templates, "page_count": 1}
            raise AssertionError("POST ran without apply")

        with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
            with mock.patch.object(create_routine, "_get_api_key", return_value="k"):
                with redirect_stdout(io.StringIO()):
                    code = create_routine.cmd_create(False, False, {}, "T", "N")
        self.assertEqual(code, 0)
        self.assertNotIn("POST", calls)

    def test_create_routine_posts_only_when_apply_true(self):
        import create_routine

        calls = []
        templates = [
            {"id": "t1", "title": "Floor Press (Dumbbell)"},
            {"id": "t2", "title": "Dumbbell Row"},
            {"id": "t3", "title": "Lateral Raise (Dumbbell)"},
            {"id": "t4", "title": "Band Pull Apart"},
            {"id": "t5", "title": "Triceps Extension (Dumbbell)"},
            {"id": "t6", "title": "Wrist Roller"},
            {"id": "t7", "title": "Chest Squeeze"},
            {"id": "t8", "title": "Neck Isometric"},
        ]

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append((method, path))
            if method == "GET":
                return {"exercise_templates": templates, "page_count": 1}
            return {"routine": {"id": "r1"}}

        with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
            with mock.patch.object(create_routine, "_get_api_key", return_value="k"):
                with redirect_stdout(io.StringIO()):
                    code = create_routine.cmd_create(True, False, {}, "T", "N")
        self.assertEqual(code, 0)
        self.assertIn(("POST", "/v1/routines"), calls)

    def _program_templates(self):
        return [
            {"id": "bench", "title": "Barbell bench press"},
            {"id": "row", "title": "Seated cable row"},
            {"id": "goblet", "title": "Goblet squat"},
            {"id": "pushup", "title": "Push-up"},
        ]

    def test_program_dry_run_maps_sessions_and_does_not_post(self):
        import create_routine

        calls = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append(method)
            if method == "GET":
                return {"exercise_templates": self._program_templates(), "page_count": 1}
            raise AssertionError("POST ran without apply")

        with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
            with mock.patch.object(create_routine, "_get_api_key", return_value="phase4-secret-do-not-leak-9f3a"):
                buf = io.StringIO()
                with redirect_stdout(buf):
                    code = create_routine.cmd_create_program(str(PROGRAM_PATH), False, {})
        out = buf.getvalue()
        self.assertEqual(code, 0)
        self.assertNotIn("POST", calls)
        self.assertIn("Health block", out)
        self.assertIn("Barbell bench press", out)
        self.assertNotIn("phase4-secret-do-not-leak-9f3a", out)

    def test_program_apply_posts_once_per_session(self):
        import create_routine

        posts = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            if method == "GET":
                return {"exercise_templates": self._program_templates(), "page_count": 1}
            posts.append(body)
            return {"routine": {"id": f"r{len(posts)}"}}

        with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
            with mock.patch.object(create_routine, "_get_api_key", return_value="k"):
                with redirect_stdout(io.StringIO()):
                    code = create_routine.cmd_create_program(str(PROGRAM_PATH), True, {})
        self.assertEqual(code, 0)
        self.assertEqual(len(posts), 3)
        first = posts[0]["routine"]
        self.assertIn("Session 1", first["title"])
        bench = first["exercises"][0]
        self.assertEqual(bench["exercise_template_id"], "bench")
        self.assertEqual(len(bench["sets"]), 3)
        self.assertEqual(bench["sets"][0]["rep_range"], {"start": 8, "end": 12})
        self.assertEqual(bench["sets"][0]["weight_kg"], 60)

    def test_program_apply_refuses_unmatched_and_fuzzy_only_names(self):
        import create_routine

        posts = []
        templates = [{"id": "bench", "title": "Bench Press (Barbell)"}]

        def fake_request(method, path, api_key, body=None, max_retries=4):
            if method == "GET":
                return {"exercise_templates": templates, "page_count": 1}
            posts.append(body)
            return {"routine": {"id": "r1"}}

        with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
            with mock.patch.object(create_routine, "_get_api_key", return_value="k"):
                with redirect_stdout(io.StringIO()):
                    code = create_routine.cmd_create_program(str(PROGRAM_PATH), True, {})
        self.assertEqual(code, 1)
        self.assertEqual(posts, [])

    def test_program_csv_dry_run_maps_sessions_and_does_not_post(self):
        import create_routine

        program = load_json(PROGRAM_PATH)
        lines = [
            "Format,hevy-routine-program/1",
            f"Name,{program['name']}",
            f"Goal,{program['goal']}",
            f"Experience,{program['experience']}",
            f"Availability,{program['availability']}",
            f"Sessions per week,{program['sessionsPerWeek']}",
            "",
            "Session,Exercise,Pattern,Muscle,Synergists,Compound,Sets,Rep min,Rep max,Unit,RIR,Superset,Load,Load step,Last reps,Last RIR,Last load,Prev reps,Prev load,Next reps,Applied from",
        ]
        for session in program["sessions"]:
            for ex in session["exercises"]:
                pair = ex.get("pair") or ""
                lines.append(
                    f"{session['name']},{ex['name']},{ex['pattern']},{ex['muscle']},,,"
                    f"{ex['sets']},{ex['repMin']},{ex['repMax']},{ex.get('unit') or 'reps'},{ex['rir']},{pair},,,,,,,,,"
                )
        calls = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append(method)
            if method == "GET":
                return {"exercise_templates": self._program_templates(), "page_count": 1}
            raise AssertionError("POST ran without apply")

        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as handle:
            handle.write("\n".join(lines) + "\n")
            path = handle.name
        try:
            with mock.patch.object(create_routine, "api_request", side_effect=fake_request):
                with mock.patch.object(create_routine, "_get_api_key", return_value="phase4-secret-do-not-leak-9f3a"):
                    buf = io.StringIO()
                    with redirect_stdout(buf):
                        code = create_routine.cmd_create_program(path, False, {})
        finally:
            os.unlink(path)
        out = buf.getvalue()
        self.assertEqual(code, 0)
        self.assertNotIn("POST", calls)
        self.assertIn(program["sessions"][0]["exercises"][0]["name"], out)

    def test_program_rejects_invalid_json_before_network(self):
        import create_routine

        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as handle:
            handle.write("{not json")
            path = handle.name
        try:
            with mock.patch.object(create_routine, "_get_api_key", side_effect=AssertionError("key read")):
                with redirect_stdout(io.StringIO()):
                    code = create_routine.cmd_create_program(path, False, {})
        finally:
            os.unlink(path)
        self.assertEqual(code, 1)

    def _write_mutated_program(self, mutate):
        program = load_json(PROGRAM_PATH)
        mutate(program)
        handle = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
        json.dump(program, handle)
        handle.close()
        return handle.name

    def test_program_engine_rejects_never_reach_hevy(self):
        import create_routine

        def rdl(program):
            exercise = program["sessions"][0]["exercises"][0]
            exercise["name"] = "Romanian deadlift"
            exercise["pattern"] = "hinge"
            exercise["muscle"] = "hamstrings"

        def rir_zero(program):
            program["failureOptIn"] = False
            program["sessions"][0]["exercises"][0]["rir"] = 0

        for label, mutate, needle in (
            ("rdl", rdl, "Romanian deadlift"),
            ("rir0", rir_zero, "rir"),
        ):
            path = self._write_mutated_program(mutate)
            try:
                with mock.patch.object(create_routine, "_get_api_key", side_effect=AssertionError("key read")):
                    with mock.patch.object(create_routine, "api_request", side_effect=AssertionError("Hevy GET")):
                        err = io.StringIO()
                        with redirect_stdout(io.StringIO()):
                            with redirect_stderr(err):
                                code = create_routine.cmd_create_program(path, False, {})
            finally:
                os.unlink(path)
            self.assertEqual(code, 1, label)
            self.assertIn(needle.lower(), err.getvalue().lower(), label)

    def test_csv_program_keeps_load_flags_and_refuses_short_or_bom_files_cleanly(self):
        import create_routine

        csv_text = (
            "Format,hevy-routine-program/1\n"
            "Name,Load check\n"
            "Goal,hypertrophy\n"
            "Experience,experienced\n"
            "Availability,normal\n"
            "Older floor,TRUE\n"
            "Failure opt-in,FALSE\n"
            "Sessions per week,1\n"
            "\n"
            "Session,Exercise,Pattern,Muscle,Synergists,Compound,Sets,Rep min,Rep max,Unit,RIR,Superset,Load,Load step,Last reps,Last RIR,Last load,Prev reps,Prev load,Next reps,Applied from\n"
            "Day 1,Barbell bench press,push,chest,,TRUE,3,6,8,reps,2,,60,2.5,8; 8; 7,2,60,,,,\n"
        )
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as handle:
            handle.write(csv_text)
            path = handle.name
        try:
            data = create_routine.load_program(path)
        finally:
            os.unlink(path)
        exercise = data["sessions"][0]["exercises"][0]
        self.assertEqual(exercise.get("load"), 60)
        self.assertEqual(create_routine.session_sets(exercise)[0].get("weight_kg"), 60)
        self.assertTrue(data.get("olderFloor"))
        self.assertFalse(data.get("failureOptIn"))
        self.assertTrue(exercise.get("compound"))

        short = "Format,hevy-routine-program/1\nName,Short\nSessions per week,1\n\nSession,Exercise\nDay 1,Bench\n"
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as handle:
            handle.write(short)
            short_path = handle.name
        try:
            with self.assertRaises(ValueError):
                create_routine.load_program(short_path)
            with mock.patch.object(create_routine, "_get_api_key", side_effect=AssertionError("key read")):
                with redirect_stdout(io.StringIO()):
                    code = create_routine.cmd_create_program(short_path, False, {})
            self.assertEqual(code, 1)
        finally:
            os.unlink(short_path)

        bom_csv = "\ufeff" + csv_text
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as handle:
            handle.write(bom_csv)
            bom_csv_path = handle.name
        try:
            bom_data = create_routine.load_program(bom_csv_path)
        finally:
            os.unlink(bom_csv_path)
        self.assertEqual(bom_data["sessions"][0]["exercises"][0].get("load"), 60)

        bom_json = '\ufeff{"format":"hevy-routine-program/1","name":"n","sessions":[{"name":"Day 1","exercises":[{"name":"Barbell bench press","sets":3}]}]}'
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as handle:
            handle.write(bom_json)
            bom_json_path = handle.name
        try:
            bom_json_data = create_routine.load_program(bom_json_path)
        finally:
            os.unlink(bom_json_path)
        self.assertEqual(bom_json_data["name"], "n")

    def test_weekly_review_accepts_designer_csv(self):
        program = load_json(PROGRAM_PATH)
        lines = [
            "Format,hevy-routine-program/1",
            f"Name,{program['name']}",
            f"Goal,{program['goal']}",
            f"Experience,{program['experience']}",
            f"Availability,{program['availability']}",
            f"Sessions per week,{program['sessionsPerWeek']}",
            "",
            "Session,Exercise,Pattern,Muscle,Synergists,Compound,Sets,Rep min,Rep max,Unit,RIR,Superset,Load,Load step,Last reps,Last RIR,Last load,Prev reps,Prev load,Next reps,Applied from",
        ]
        for session in program["sessions"]:
            for ex in session["exercises"]:
                pair = ex.get("pair") or ""
                load = "" if ex.get("load") is None else ex.get("load")
                lines.append(
                    f"{session['name']},{ex['name']},{ex['pattern']},{ex['muscle']},,,"
                    f"{ex['sets']},{ex['repMin']},{ex['repMax']},{ex.get('unit') or 'reps'},{ex['rir']},{pair},{load},,,,,,,,"
                )
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as handle:
            handle.write("\n".join(lines) + "\n")
            path = handle.name
        try:
            proc = subprocess.run(
                [
                    sys.executable,
                    str(REPO / "weekly_review.py"),
                    "--program",
                    path,
                    "--workouts-fixture",
                    str(WORKOUTS_PATH),
                    "--as-of",
                    AS_OF,
                    "--tz",
                    "UTC",
                ],
                text=True,
                capture_output=True,
                cwd=str(REPO),
                timeout=20,
                check=False,
            )
        finally:
            os.unlink(path)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        payload = json.loads(proc.stdout)
        self.assertFalse(payload["posted"])

    def test_csv_program_round_trip_matches_full_review_probes(self):
        import create_routine

        csv_text = (
            "Format,hevy-routine-program/1\n"
            "Name,Full probes\n"
            "Goal,hypertrophy\n"
            "Experience,experienced\n"
            "Availability,normal\n"
            "Older floor,TRUE\n"
            "Failure opt-in,FALSE\n"
            "Avoid,Face pull\\; band\n"
            "Sessions per week,2\n"
            "\n"
            "Session,Exercise,Pattern,Muscle,Synergists,Compound,Sets,Rep min,Rep max,Unit,RIR,Superset,Load,Load step,Last reps,Last RIR,Last load,Prev reps,Prev load,Next reps,Applied from\n"
            "Day,'=1+1,push,chest,,TRUE,3,6,8,reps,2,,60,2.5,8; 8; 7,2,60,10; 10; 9,55,8; 8; 8,week-1\n"
            "\n"
            "Day,Barbell row,pull,back,,,3,6,8,reps,2,,40,2.5,,,,,,,\n"
            "\n"
            "Log exercise,Field,From,To,Reason,Brief\n"
            "Bench Press,nextReps,\"12,12,12\",\"12,12,13\",add reps,02\n"
        )
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as handle:
            handle.write(csv_text)
            path = handle.name
        try:
            data = create_routine.load_program(path)
        finally:
            os.unlink(path)
        self.assertEqual(len(data["sessions"]), 2)
        self.assertEqual([session["name"] for session in data["sessions"]], ["Day", "Day"])
        exercise = data["sessions"][0]["exercises"][0]
        self.assertEqual(exercise["name"], "=1+1")
        self.assertEqual(exercise.get("load"), 60)
        self.assertEqual(exercise.get("prevReps"), [10, 10, 9])
        self.assertEqual(exercise.get("prevLoad"), 55)
        self.assertEqual(exercise.get("nextReps"), [8, 8, 8])
        self.assertEqual(exercise.get("appliedFrom"), "week-1")
        self.assertEqual(data.get("avoid"), ["Face pull; band"])
        self.assertEqual(data["progressionLog"][0]["from"], [12, 12, 12])
        self.assertEqual(data["progressionLog"][0]["to"], [12, 12, 13])

    def test_csv_engine_rejects_never_reach_hevy(self):
        import create_routine

        header = (
            "Format,hevy-routine-program/1\n"
            "Name,Reject\n"
            "Goal,hypertrophy\n"
            "Experience,experienced\n"
            "Availability,normal\n"
            "Older floor,true\n"
            "Failure opt-in,false\n"
            "Sessions per week,1\n"
            "\n"
            "Session,Exercise,Pattern,Muscle,Synergists,Compound,Sets,Rep min,Rep max,Unit,RIR,Superset,Load,Load step,Last reps,Last RIR,Last load,Prev reps,Prev load,Next reps,Applied from\n"
        )
        cases = (
            ("rdl", header + "Day 1,Romanian deadlift,hinge,hamstrings,,,3,6,8,reps,2,,,,,,,,,,\n", "romanian deadlift"),
            ("rir0", header + "Day 1,Barbell bench press,push,chest,,,3,6,8,reps,0,,,,,,,,,,\n", "rir"),
        )
        for label, csv_text, needle in cases:
            with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as handle:
                handle.write(csv_text)
                path = handle.name
            try:
                with mock.patch.object(create_routine, "_get_api_key", side_effect=AssertionError("key read")):
                    with mock.patch.object(create_routine, "api_request", side_effect=AssertionError("Hevy GET")):
                        err = io.StringIO()
                        with redirect_stdout(io.StringIO()):
                            with redirect_stderr(err):
                                code = create_routine.cmd_create_program(path, False, {})
            finally:
                os.unlink(path)
            self.assertEqual(code, 1, label)
            self.assertIn(needle, err.getvalue().lower(), label)


class McpServerTests(unittest.TestCase):
    def start(self) -> subprocess.Popen:
        return subprocess.Popen(
            [sys.executable, str(REPO / "mcp_server.py")],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            cwd=str(REPO),
        )

    def rpc(self, proc: subprocess.Popen, message: dict) -> dict | None:
        assert proc.stdin is not None and proc.stdout is not None
        proc.stdin.write(json.dumps(message) + "\n")
        proc.stdin.flush()
        if "id" not in message:
            return None
        line = proc.stdout.readline()
        self.assertTrue(line, "MCP server wrote no stdout response")
        self.assertNotIn("\n", line[:-1])
        return json.loads(line)

    def handshake(self, proc: subprocess.Popen) -> dict:
        init = self.rpc(
            proc,
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {
                    "protocolVersion": "2025-11-25",
                    "capabilities": {},
                    "clientInfo": {"name": "phase4-test", "version": "0"},
                },
            },
        )
        self.rpc(proc, {"jsonrpc": "2.0", "method": "notifications/initialized"})
        assert init is not None
        return init

    def test_initialize_lists_tools_capability_and_prompt(self):
        proc = self.start()
        try:
            init = self.handshake(proc)
            result = init["result"]
            self.assertEqual(result["protocolVersion"], "2025-11-25")
            self.assertEqual(result["capabilities"]["tools"]["listChanged"], False)
            self.assertIn(LIABILITY, result["instructions"])
            self.assertIn("[inferred:first-read-only]", result["instructions"])
            listed = self.rpc(proc, {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}})
            names = {tool["name"] for tool in listed["result"]["tools"]}
            self.assertTrue(REQUIRED_TOOLS.issubset(names))
            blob = json.dumps(listed)
            self.assertNotIn("HEVY_API_KEY", blob)
            self.assertNotIn("api_key", blob.lower())
        finally:
            if proc.stdin:
                proc.stdin.close()
            if proc.stdout:
                proc.stdout.close()
            if proc.stderr:
                proc.stderr.close()
            proc.kill()
            proc.wait(timeout=5)

    def test_tools_call_generate_and_audit(self):
        proc = self.start()
        try:
            self.handshake(proc)
            generated = self.rpc(
                proc,
                {
                    "jsonrpc": "2.0",
                    "id": 3,
                    "method": "tools/call",
                    "params": {
                        "name": "generate_program",
                        "arguments": {
                            "goal": "health",
                            "sessionsPerWeek": 3,
                            "experience": "experienced",
                            "availability": "normal",
                            "olderFloor": True,
                            "failureOptIn": False,
                        },
                    },
                },
            )
            self.assertFalse(generated["result"].get("isError"))
            program = json.loads(generated["result"]["content"][0]["text"])
            self.assertEqual(program["goal"], "health")
            self.assertFalse(program["failureOptIn"])
            for session in program["sessions"]:
                for ex in session["exercises"]:
                    self.assertNotEqual(ex["rir"], 0)
            audited = self.rpc(
                proc,
                {
                    "jsonrpc": "2.0",
                    "id": 4,
                    "method": "tools/call",
                    "params": {"name": "audit_program", "arguments": {"program": load_json(PROGRAM_PATH)}},
                },
            )
            notes = json.loads(audited["result"]["content"][0]["text"])
            texts = [row["text"] for row in notes]
            self.assertTrue(any("Back: 3 sets per week" in text for text in texts))
            self.assertTrue(any("Hamstrings: 0 sets per week" in text for text in texts))
        finally:
            if proc.stdin:
                proc.stdin.close()
            if proc.stdout:
                proc.stdout.close()
            if proc.stderr:
                proc.stderr.close()
            proc.kill()
            proc.wait(timeout=5)

    def test_weekly_review_tool_uses_fixture_and_does_not_post(self):
        proc = self.start()
        try:
            self.handshake(proc)
            called = self.rpc(
                proc,
                {
                    "jsonrpc": "2.0",
                    "id": 5,
                    "method": "tools/call",
                    "params": {
                        "name": "weekly_review",
                        "arguments": {
                            "program": load_json(PROGRAM_PATH),
                            "workoutsFixture": str(WORKOUTS_PATH),
                            "asOf": AS_OF,
                        },
                    },
                },
            )
            payload = json.loads(called["result"]["content"][0]["text"])
            self.assertFalse(payload["posted"])
            self.assertEqual(payload["proposedProgram"]["format"], "hevy-routine-program/1")
        finally:
            if proc.stdin:
                proc.stdin.close()
            if proc.stdout:
                proc.stdout.close()
            if proc.stderr:
                proc.stderr.close()
            proc.kill()
            proc.wait(timeout=5)

    def _create_templates(self) -> list[dict]:
        return [
            {"id": "t1", "title": "Floor Press (Dumbbell)"},
            {"id": "t2", "title": "Dumbbell Row"},
            {"id": "t3", "title": "Lateral Raise (Dumbbell)"},
            {"id": "t4", "title": "Band Pull Apart"},
            {"id": "t5", "title": "Triceps Extension (Dumbbell)"},
            {"id": "t6", "title": "Wrist Roller"},
            {"id": "t7", "title": "Chest Squeeze"},
            {"id": "t8", "title": "Neck Isometric"},
        ]

    def test_create_routine_tool_omitted_apply_stays_dry_run(self):
        import mcp_server

        calls = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append(method)
            raise AssertionError("Hevy network ran on dry-run create")

        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(
                mcp_server.create_routine, "fetch_all_templates", return_value=self._create_templates()
            ):
                with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=fake_request):
                    result = mcp_server.create_routine_tool({})
        self.assertTrue(result["dryRun"])
        self.assertFalse(result["posted"])
        self.assertEqual(calls, [])

    def test_create_routine_tool_false_apply_stays_dry_run(self):
        import mcp_server

        def fake_request(method, path, api_key, body=None, max_retries=4):
            raise AssertionError("POST ran when apply was false")

        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(
                mcp_server.create_routine, "fetch_all_templates", return_value=self._create_templates()
            ):
                with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=fake_request):
                    result = mcp_server.create_routine_tool({"apply": False})
        self.assertTrue(result["dryRun"])
        self.assertFalse(result["posted"])

    def test_create_routine_tool_string_false_is_refused(self):
        import mcp_server

        def fake_request(method, path, api_key, body=None, max_retries=4):
            raise AssertionError("POST ran when apply was the string false")

        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(
                mcp_server.create_routine, "fetch_all_templates", return_value=self._create_templates()
            ):
                with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=fake_request):
                    with self.assertRaises(ValueError):
                        mcp_server.create_routine_tool({"apply": "false"})

    def test_create_routine_tool_true_apply_posts_once(self):
        import mcp_server

        calls = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append((method, path))
            return {"routine": {"id": "r1"}}

        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(
                mcp_server.create_routine, "fetch_all_templates", return_value=self._create_templates()
            ):
                with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=fake_request):
                    result = mcp_server.create_routine_tool({"apply": True})
        self.assertTrue(result["posted"])
        self.assertFalse(result["dryRun"])
        self.assertEqual(calls, [("POST", "/v1/routines")])

    def test_create_routine_tool_program_dry_run_reuses_program_path(self):
        import mcp_server

        calls = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            calls.append(method)
            if method == "GET":
                return {"exercise_templates": [
                    {"id": "bench", "title": "Barbell bench press"},
                    {"id": "row", "title": "Seated cable row"},
                    {"id": "goblet", "title": "Goblet squat"},
                    {"id": "pushup", "title": "Push-up"},
                ], "page_count": 1}
            raise AssertionError("POST ran without apply")

        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=fake_request):
                result = mcp_server.create_routine_tool({"program": load_json(PROGRAM_PATH)})
        self.assertTrue(result["dryRun"])
        self.assertFalse(result["posted"])
        self.assertTrue(result.get("program"))
        self.assertNotIn("POST", calls)
        self.assertIn("Health block", result.get("preview") or "")

    def test_create_routine_tool_program_apply_true_posts_once_per_session(self):
        import mcp_server

        posts = []

        def fake_request(method, path, api_key, body=None, max_retries=4):
            if method == "GET":
                return {"exercise_templates": [
                    {"id": "bench", "title": "Barbell bench press"},
                    {"id": "row", "title": "Seated cable row"},
                    {"id": "goblet", "title": "Goblet squat"},
                    {"id": "pushup", "title": "Push-up"},
                ], "page_count": 1}
            posts.append((method, path))
            return {"routine": {"id": f"r{len(posts)}"}}

        program = load_json(PROGRAM_PATH)
        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=fake_request):
                result = mcp_server.create_routine_tool({"program": program, "apply": True})
        self.assertTrue(result["posted"])
        self.assertFalse(result["dryRun"])
        self.assertEqual(len(posts), len(program["sessions"]))
        self.assertTrue(all(item == ("POST", "/v1/routines") for item in posts))

    def test_create_routine_tool_program_rejects_key_argument_and_engine_errors_before_hevy(self):
        import mcp_server

        with self.assertRaises(ValueError):
            mcp_server.create_routine_tool({"program": load_json(PROGRAM_PATH), "api_key": "nope"})

        bad = load_json(PROGRAM_PATH)
        bad["sessions"][0]["exercises"][0]["name"] = "Romanian deadlift"
        bad["sessions"][0]["exercises"][0]["pattern"] = "hinge"
        bad["sessions"][0]["exercises"][0]["muscle"] = "hamstrings"
        with mock.patch.object(mcp_server.create_routine, "_get_api_key", side_effect=AssertionError("key read")):
            with mock.patch.object(mcp_server.create_routine, "api_request", side_effect=AssertionError("Hevy GET")):
                with self.assertRaises(ValueError) as raised:
                    mcp_server.create_routine_tool({"program": bad})
        self.assertIn("romanian deadlift", str(raised.exception).lower())

    def test_mcp_workouts_fixture_refuses_path_outside_tests_fixtures(self):
        import mcp_server

        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as handle:
            handle.write(json.dumps({"workouts": []}))
            outside = handle.name
        try:
            with self.assertRaises(ValueError):
                mcp_server.weekly_review_tool(
                    {
                        "program": load_json(PROGRAM_PATH),
                        "workoutsFixture": outside,
                        "asOf": AS_OF,
                    }
                )
        finally:
            os.unlink(outside)

    def test_mcp_generate_program_rejects_empty_arguments(self):
        import mcp_server

        with self.assertRaises(ValueError) as raised:
            mcp_server.dispatch_tool("generate_program", {})
        self.assertIn(
            "generate_program requires goal, sessionsPerWeek, experience, and availability.",
            str(raised.exception),
        )
        listed = mcp_server.tool_list()
        tool = next(row for row in listed if row["name"] == "generate_program")
        required = set(tool["inputSchema"].get("required") or [])
        self.assertEqual(required, {"goal", "sessionsPerWeek", "experience", "availability"})

    def health_generate_args(self, **overrides) -> dict:
        args = {
            "goal": "health",
            "sessionsPerWeek": 3,
            "experience": "experienced",
            "availability": "normal",
            "olderFloor": True,
            "failureOptIn": False,
        }
        args.update(overrides)
        return args

    def test_mcp_generate_program_rejects_unknown_goal(self):
        import mcp_server

        with self.assertRaises(ValueError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(goal="not-a-goal"))
        self.assertIn("goal", str(raised.exception).lower())

    def test_mcp_generate_program_rejects_bogus_availability(self):
        import mcp_server

        with self.assertRaises(ValueError) as raised:
            mcp_server.dispatch_tool(
                "generate_program", self.health_generate_args(availability="bogus")
            )
        self.assertIn("availability", str(raised.exception).lower())

    def test_mcp_generate_program_rejects_settings_import_would_refuse(self):
        import mcp_server

        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(equipment="barbell"))
        self.assertIn("equipment", str(raised.exception).lower())
        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(sessionLength="tiny"))
        self.assertIn("sessionlength", str(raised.exception).lower())
        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(equipment=["kettlebell"]))
        self.assertIn("equipment", str(raised.exception).lower())
        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(olderFloor="false"))
        self.assertIn("olderfloor", str(raised.exception).lower())
        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(equipment=["BARBELL"]))
        self.assertIn("equipment", str(raised.exception).lower())
        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(lowerBackOptions="false"))
        self.assertIn("lowerbackoptions", str(raised.exception).lower())
        with self.assertRaises(RuntimeError) as raised:
            mcp_server.dispatch_tool("generate_program", self.health_generate_args(shoulderOptions="false"))
        self.assertIn("shoulderoptions", str(raised.exception).lower())

    def test_mcp_generate_program_defaults_omitted_older_floor_on(self):
        import mcp_server

        result = mcp_server.dispatch_tool(
            "generate_program",
            {"goal": "health", "sessionsPerWeek": 3, "experience": "experienced", "availability": "reduced"},
        )
        program = json.loads(result["content"][0]["text"])
        self.assertTrue(program["olderFloor"])

    def test_mcp_generate_program_rejects_sessions_per_week_zero(self):
        import mcp_server

        with self.assertRaises(ValueError) as raised:
            mcp_server.dispatch_tool(
                "generate_program", self.health_generate_args(sessionsPerWeek=0)
            )
        self.assertIn("sessionsperweek", str(raised.exception).lower())

    def test_mcp_generate_program_rejects_unknown_experience(self):
        import mcp_server

        with self.assertRaises(ValueError) as raised:
            mcp_server.dispatch_tool(
                "generate_program", self.health_generate_args(experience="expert")
            )
        self.assertIn("experience", str(raised.exception).lower())

    def test_mcp_weekly_review_missing_program_is_not_unknown_tool(self):
        import mcp_server

        reply = mcp_server.handle(
            {
                "jsonrpc": "2.0",
                "id": 9,
                "method": "tools/call",
                "params": {"name": "weekly_review", "arguments": {}},
            }
        )
        blob = json.dumps(reply)
        self.assertNotIn("Unknown tool: weekly_review", blob)
        self.assertTrue(
            reply.get("result", {}).get("isError") or "error" in reply,
            "missing program must surface as a tool error",
        )

    def test_mcp_unknown_tool_still_reports_unknown_tool(self):
        import mcp_server

        reply = mcp_server.handle(
            {
                "jsonrpc": "2.0",
                "id": 10,
                "method": "tools/call",
                "params": {"name": "not_a_tool", "arguments": {}},
            }
        )
        self.assertEqual(reply["error"]["message"], "Unknown tool: not_a_tool")

    def test_mcp_stdio_generate_program_rejects_empty_and_unknown_goal(self):
        proc = self.start()
        try:
            self.handshake(proc)
            empty = self.rpc(
                proc,
                {
                    "jsonrpc": "2.0",
                    "id": 11,
                    "method": "tools/call",
                    "params": {"name": "generate_program", "arguments": {}},
                },
            )
            self.assertTrue(empty["result"]["isError"])
            self.assertIn("requires goal, sessionsPerWeek, experience, and availability", empty["result"]["content"][0]["text"])
            self.assertNotIn("hevy-routine-program/1", empty["result"]["content"][0]["text"])
            unknown = self.rpc(
                proc,
                {
                    "jsonrpc": "2.0",
                    "id": 12,
                    "method": "tools/call",
                    "params": {
                        "name": "generate_program",
                        "arguments": self.health_generate_args(goal="not-a-goal"),
                    },
                },
            )
            self.assertTrue(unknown["result"]["isError"])
            self.assertIn("goal", unknown["result"]["content"][0]["text"].lower())
            self.assertNotIn("hevy-routine-program/1", unknown["result"]["content"][0]["text"])
        finally:
            if proc.stdin:
                proc.stdin.close()
            if proc.stdout:
                proc.stdout.close()
            if proc.stderr:
                proc.stderr.close()
            proc.kill()
            proc.wait(timeout=5)

    def test_mcp_secret_never_appears_in_stdio_output(self):
        env = {**os.environ, "HEVY_API_KEY": QA_SECRET}
        proc = subprocess.Popen(
            [sys.executable, str(REPO / "mcp_server.py")],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            cwd=str(REPO),
            env=env,
        )
        blobs = []
        try:
            assert proc.stdin is not None and proc.stdout is not None
            for message in (
                {
                    "jsonrpc": "2.0",
                    "id": 1,
                    "method": "initialize",
                    "params": {
                        "protocolVersion": "2025-11-25",
                        "capabilities": {},
                        "clientInfo": {"name": "phase4-test", "version": "0"},
                    },
                },
                {"jsonrpc": "2.0", "method": "notifications/initialized"},
                {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
                {
                    "jsonrpc": "2.0",
                    "id": 3,
                    "method": "tools/call",
                    "params": {
                        "name": "generate_program",
                        "arguments": self.health_generate_args(),
                    },
                },
                {
                    "jsonrpc": "2.0",
                    "id": 4,
                    "method": "tools/call",
                    "params": {
                        "name": "weekly_review",
                        "arguments": {
                            "program": load_json(PROGRAM_PATH),
                            "workoutsFixture": str(WORKOUTS_PATH),
                            "asOf": AS_OF,
                        },
                    },
                },
            ):
                proc.stdin.write(json.dumps(message) + "\n")
                proc.stdin.flush()
                if "id" not in message:
                    continue
                line = proc.stdout.readline()
                self.assertTrue(line, "MCP server wrote no stdout response")
                blobs.append(line)
            listed = json.loads(blobs[1])
            schema_blob = json.dumps(listed).lower()
            self.assertNotIn("api_key", schema_blob)
            self.assertNotIn("hevy_api_key", schema_blob)
        finally:
            if proc.stdin:
                proc.stdin.close()
            stderr = proc.stderr.read() if proc.stderr else ""
            if proc.stdout:
                proc.stdout.close()
            if proc.stderr:
                proc.stderr.close()
            proc.kill()
            proc.wait(timeout=5)
        stdout = "".join(blobs)
        self.assertNotIn(QA_SECRET, stdout)
        self.assertNotIn(QA_SECRET, stderr)

    def test_mcp_error_scrubs_hevy_api_key(self):
        import mcp_server

        def boom(api_key, page=1):
            raise RuntimeError(f"HTTP 401 key={QA_SECRET}")

        with mock.patch.dict(os.environ, {"HEVY_API_KEY": QA_SECRET}):
            with mock.patch.object(mcp_server.create_routine, "fetch_workouts_page", side_effect=boom):
                reply = mcp_server.handle(
                    {
                        "jsonrpc": "2.0",
                        "id": 13,
                        "method": "tools/call",
                        "params": {"name": "list_workouts", "arguments": {"page": 1}},
                    }
                )
        blob = json.dumps(reply)
        self.assertTrue(reply["result"]["isError"])
        self.assertNotIn(QA_SECRET, blob)
        self.assertIn("[REDACTED]", blob)

    def test_mcp_workouts_fixture_refuses_path_traversal(self):
        import mcp_server

        outside = REPO / "tests" / "qa-traversal-workouts.json"
        outside.write_text(WORKOUTS_PATH.read_text(encoding="utf-8"), encoding="utf-8")
        traversal = str(FIXTURES / ".." / "qa-traversal-workouts.json")
        try:
            with self.assertRaises(ValueError) as raised:
                mcp_server.weekly_review_tool(
                    {
                        "program": load_json(PROGRAM_PATH),
                        "workoutsFixture": traversal,
                        "asOf": AS_OF,
                    }
                )
            self.assertEqual(str(raised.exception), "workoutsFixture must stay under tests/fixtures/.")
        finally:
            if outside.exists():
                outside.unlink()


class DocsAndBoundaryTests(unittest.TestCase):
    def test_agent_prompt_keeps_engine_ownership_and_liability(self):
        text = (REPO / "docs" / "agent-prompt.md").read_text(encoding="utf-8")
        self.assertIn(LIABILITY, text)
        self.assertIn("engine", text.lower())
        self.assertIn("[inferred:first-read-only]", text)
        self.assertNotIn("HEVY_API_KEY=", text)

    def test_readme_documents_mcp_and_weekly_review(self):
        text = (REPO / "README.md").read_text(encoding="utf-8")
        self.assertIn("python3 mcp_server.py", text)
        self.assertIn("python3 weekly_review.py", text)
        self.assertIn("Not medical", text)

    def test_app_stays_free_of_hevy_network_calls(self):
        blob = ""
        for name in ("engine.js", "ui.js", "index.html", "engine-cli.js"):
            path = REPO / "app" / name
            if path.exists():
                blob += path.read_text(encoding="utf-8")
        self.assertNotIn("hevyapp", blob)
        self.assertNotIn("HEVY_API_KEY", blob)
        self.assertNotRegex(blob, r"\bfetch\(")

    def test_ci_runs_offline_python_unittests(self):
        text = (REPO / ".github" / "workflows" / "jekyll-gh-pages.yml").read_text(encoding="utf-8")
        self.assertIn("python3 -m unittest discover", text)
        self.assertIn("pull_request", text)
        self.assertIn("if: github.event_name != 'pull_request'", text)
        self.assertIn("pages: write", text)
        self.assertIn("create_routine.py self-test", text)
        self.assertIn("SECURITY.md", (REPO / "README.md").read_text(encoding="utf-8"))


class DesignerPassFixTests(unittest.TestCase):
    def run_cli_raw(self, payload: dict) -> dict:
        proc = subprocess.run(
            ["node", str(REPO / "app" / "engine-cli.js")],
            input=json.dumps(payload),
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=15,
            check=False,
        )
        self.assertTrue(proc.stdout, proc.stderr)
        return json.loads(proc.stdout)

    def junk_program(self) -> dict:
        program = load_json(PROGRAM_PATH)
        program["sessions"][0]["exercises"][0]["name"] = ""
        return program

    def test_engine_cli_rejects_invalid_program_for_apply_and_audit(self):
        junk = self.junk_program()
        for tool in (
            "audit_program",
            "why_this_program",
            "apply_progression",
            "apply_recovery_week",
            "apply_fatigue_ease",
            "apply_two_session_drop",
            "apply_missed_week",
        ):
            args = {"program": junk}
            if tool == "apply_missed_week":
                args["weeksOff"] = 2
            payload = self.run_cli_raw({"tool": tool, "arguments": args})
            self.assertFalse(payload.get("ok"), tool)
            self.assertIn("name", str(payload.get("error") or "").lower())

    def test_mcp_stdin_array_returns_invalid_request_and_stays_up(self):
        proc = subprocess.run(
            [sys.executable, str(REPO / "mcp_server.py")],
            input='[]\n{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n',
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=8,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        lines = [json.loads(line) for line in proc.stdout.splitlines() if line.strip()]
        self.assertEqual(lines[0]["error"]["code"], -32600)
        self.assertEqual(lines[1]["id"], 1)
        self.assertIn("tools", lines[1]["result"])

    def test_mcp_non_object_params_do_not_crash(self):
        proc = subprocess.run(
            [sys.executable, str(REPO / "mcp_server.py")],
            input='{"jsonrpc":"2.0","id":2,"method":"tools/call","params":["x"]}\n{"jsonrpc":"2.0","id":3,"method":"tools/list"}\n',
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=8,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        lines = [json.loads(line) for line in proc.stdout.splitlines() if line.strip()]
        self.assertEqual(lines[0]["id"], 2)
        self.assertIn("error", lines[0])
        self.assertEqual(lines[1]["id"], 3)

    def test_mcp_invalid_json_returns_parse_error(self):
        proc = subprocess.run(
            [sys.executable, str(REPO / "mcp_server.py")],
            input='{not json\n{"jsonrpc":"2.0","id":4,"method":"tools/list"}\n',
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=8,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        lines = [json.loads(line) for line in proc.stdout.splitlines() if line.strip()]
        self.assertEqual(lines[0]["error"]["code"], -32700)
        self.assertEqual(lines[1]["id"], 4)

    def test_mcp_tools_call_without_id_does_not_run(self):
        import mcp_server

        reply = mcp_server.handle(
            {"jsonrpc": "2.0", "method": "tools/call", "params": {"name": "audit_program", "arguments": {"program": load_json(PROGRAM_PATH)}}}
        )
        self.assertIsNone(reply)

    def test_mcp_missing_template_match_sets_is_error(self):
        import mcp_server

        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(mcp_server.create_routine, "fetch_all_templates", return_value=[]):
                result = mcp_server.create_routine_tool({})
        self.assertTrue(result.get("missing"))
        with mock.patch.object(mcp_server.create_routine, "_get_api_key", return_value="k"):
            with mock.patch.object(mcp_server.create_routine, "fetch_all_templates", return_value=[]):
                reply = mcp_server.handle(
                    {
                        "jsonrpc": "2.0",
                        "id": 5,
                        "method": "tools/call",
                        "params": {"name": "create_routine", "arguments": {}},
                    }
                )
        self.assertTrue(reply["result"]["isError"])

    def test_weekly_review_uses_each_bench_log_once(self):
        program = {
            "format": "hevy-routine-program/1",
            "name": "Bench week",
            "goal": "health",
            "sessionsPerWeek": 3,
            "experience": "experienced",
            "availability": "normal",
            "olderFloor": True,
            "failureOptIn": False,
            "priorityMuscle": "",
            "equipment": ["barbell", "bench"],
            "avoid": [],
            "minutesPerSession": None,
            "sessions": [
                {
                    "name": f"Session {i}",
                    "exercises": [{
                        "name": "Barbell bench press",
                        "pattern": "push",
                        "muscle": "chest",
                        "synergists": ["triceps", "shoulders"],
                        "compound": True,
                        "sets": 3,
                        "repMin": 8,
                        "repMax": 12,
                        "unit": "reps",
                        "rir": 2,
                        "pair": None,
                        "load": 60,
                        "loadStep": 2.5,
                    }],
                }
                for i in (1, 2, 3)
            ],
        }
        workouts = {
            "workouts": [{
                "id": "w1",
                "title": "One bench day",
                "start_time": "2026-12-24T12:00:00Z",
                "exercises": [{
                    "title": "Barbell bench press",
                    "sets": [
                        {"type": "normal", "reps": 12, "weight_kg": 60, "rpe": 8},
                        {"type": "normal", "reps": 12, "weight_kg": 60, "rpe": 8},
                        {"type": "normal", "reps": 12, "weight_kg": 60, "rpe": 8},
                    ],
                }],
            }]
        }
        import weekly_review

        result = weekly_review.review_week(program, workouts, as_of=AS_OF, tz_name="UTC")
        filled = [session["exercises"][0] for session in result["filledProgram"]["sessions"]]
        proposed = [session["exercises"][0] for session in result["proposedProgram"]["sessions"]]
        self.assertEqual(filled[0].get("lastReps"), [12, 12, 12])
        self.assertIsNone(filled[1].get("lastReps"))
        self.assertIsNone(filled[2].get("lastReps"))
        self.assertEqual(proposed[0].get("load"), 62.5)
        self.assertEqual(proposed[1].get("load"), 60)
        self.assertEqual(proposed[2].get("load"), 60)
        self.assertTrue(any("Barbell bench press" in gap for gap in result["gaps"]))

    def test_post_routines_does_not_retry_http_5xx(self):
        import create_routine
        import urllib.error

        calls = {"n": 0}

        def boom(*_args, **_kwargs):
            calls["n"] += 1
            raise urllib.error.HTTPError("https://api.hevyapp.com/v1/routines", 503, "no", hdrs={}, fp=io.BytesIO(b"{}"))

        with mock.patch.object(create_routine.urllib.request, "urlopen", side_effect=boom):
            with mock.patch.object(create_routine.time, "sleep"):
                with self.assertRaises(RuntimeError):
                    create_routine.api_request("POST", "/v1/routines", "k", body={"routine": {}})
        self.assertEqual(calls["n"], 1)

    def test_post_routines_does_not_retry_http_429(self):
        import create_routine
        import urllib.error

        calls = {"n": 0}

        def boom(*_args, **_kwargs):
            calls["n"] += 1
            raise urllib.error.HTTPError("https://api.hevyapp.com/v1/routines", 429, "no", hdrs={}, fp=io.BytesIO(b"{}"))

        with mock.patch.object(create_routine.urllib.request, "urlopen", side_effect=boom):
            with mock.patch.object(create_routine.time, "sleep"):
                with self.assertRaises(RuntimeError):
                    create_routine.api_request("POST", "/v1/routines", "k", body={"routine": {}})
        self.assertEqual(calls["n"], 1)

    def test_get_templates_may_retry_http_429(self):
        import create_routine
        import urllib.error

        calls = {"n": 0}

        class FakeResp:
            def read(self):
                return b'{"exercise_templates":[],"page_count":1}'
            def __enter__(self):
                return self
            def __exit__(self, *_args):
                return False

        def flaky(*_args, **_kwargs):
            calls["n"] += 1
            if calls["n"] == 1:
                raise urllib.error.HTTPError("https://api.hevyapp.com/v1/exercise_templates", 429, "no", hdrs={}, fp=io.BytesIO(b"{}"))
            return FakeResp()

        with mock.patch.object(create_routine.urllib.request, "urlopen", side_effect=flaky):
            with mock.patch.object(create_routine.time, "sleep"):
                create_routine.api_request("GET", "/v1/exercise_templates", "k")
        self.assertEqual(calls["n"], 2)

    def test_get_templates_may_retry_http_5xx(self):
        import create_routine
        import urllib.error

        calls = {"n": 0}

        class FakeResp:
            def read(self):
                return b'{"exercise_templates":[],"page_count":1}'
            def __enter__(self):
                return self
            def __exit__(self, *_args):
                return False

        def flaky(*_args, **_kwargs):
            calls["n"] += 1
            if calls["n"] == 1:
                raise urllib.error.HTTPError("https://api.hevyapp.com/v1/exercise_templates", 503, "no", hdrs={}, fp=io.BytesIO(b"{}"))
            return FakeResp()

        with mock.patch.object(create_routine.urllib.request, "urlopen", side_effect=flaky):
            with mock.patch.object(create_routine.time, "sleep"):
                payload = create_routine.api_request("GET", "/v1/exercise_templates?page=1&pageSize=10", "k")
        self.assertEqual(calls["n"], 2)
        self.assertEqual(payload.get("page_count"), 1)

    def test_agent_prompt_requires_create_routine_preview_first(self):
        text = (REPO / "docs" / "agent-prompt.md").read_text(encoding="utf-8")
        self.assertRegex(text, r"apply omitted|apply.*false|preview", re.I)
        self.assertIn("apply", text.lower())
        self.assertIn("true", text.lower())

    def test_weekly_review_rejects_invalid_program_before_progression(self):
        import weekly_review

        junk = self.junk_program()
        with self.assertRaises(Exception) as raised:
            weekly_review.review_week(junk, {"workouts": []}, as_of=AS_OF, tz_name="UTC")
        self.assertIn("name", str(raised.exception).lower())


class SecurityPolicyTests(unittest.TestCase):
    def test_security_policy_covers_reporting_and_key_rules(self):
        path = REPO / "SECURITY.md"
        self.assertTrue(path.is_file(), "SECURITY.md is missing")
        text = path.read_text(encoding="utf-8")
        self.assertIn("Report a vulnerability", text)
        self.assertIn("HEVY_API_KEY", text)
        self.assertIn("private", text.lower())
        self.assertNotIn("HEVY_API_KEY=", text)

    def test_dependabot_watches_github_actions(self):
        path = REPO / ".github" / "dependabot.yml"
        self.assertTrue(path.is_file(), ".github/dependabot.yml is missing")
        text = path.read_text(encoding="utf-8")
        self.assertIn("package-ecosystem: github-actions", text)
        self.assertIn("directory: /", text)

    def test_workflows_pin_actions_to_commit_shas(self):
        uses = re.compile(r"^\s*uses:\s+(\S+)", re.M)
        pinned = re.compile(r"^[^@\s]+@[0-9a-f]{40}$")
        for path in sorted((REPO / ".github" / "workflows").glob("*.yml")):
            for match in uses.finditer(path.read_text(encoding="utf-8")):
                spec = match.group(1)
                self.assertRegex(
                    spec,
                    pinned,
                    f"{path.name} uses an unpinned action: {spec}",
                )

    def test_pages_workflow_keeps_write_tokens_off_pull_requests(self):
        text = (REPO / ".github" / "workflows" / "jekyll-gh-pages.yml").read_text(encoding="utf-8")
        header = text.split("jobs:", 1)[0]
        self.assertIn("contents: read", header)
        self.assertNotIn("pages: write", header)
        self.assertNotIn("id-token: write", header)


if __name__ == "__main__":
    unittest.main()
