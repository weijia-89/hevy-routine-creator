"""Offline Phase 4 tests. No live Hevy. Deterministic fixtures only.

Run: python3 -m unittest discover -s tests -v
"""

from __future__ import annotations

import io
import json
import os
import subprocess
import sys
import unittest
from contextlib import redirect_stdout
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
        self.assertIsInstance(result["result"], list)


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
        self.assertEqual(by_name["Barbell bench press"]["lastRir"], 2)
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
            audited = self.rpc(
                proc,
                {
                    "jsonrpc": "2.0",
                    "id": 4,
                    "method": "tools/call",
                    "params": {"name": "audit_program", "arguments": {"program": program}},
                },
            )
            notes = json.loads(audited["result"]["content"][0]["text"])
            self.assertIsInstance(notes, list)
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

    def test_create_routine_tool_defaults_apply_false(self):
        proc = self.start()
        try:
            self.handshake(proc)
            listed = self.rpc(proc, {"jsonrpc": "2.0", "id": 6, "method": "tools/list", "params": {}})
            tool = next(t for t in listed["result"]["tools"] if t["name"] == "create_routine")
            apply_schema = tool["inputSchema"]["properties"]["apply"]
            self.assertEqual(apply_schema.get("default"), False)
        finally:
            if proc.stdin:
                proc.stdin.close()
            if proc.stdout:
                proc.stdout.close()
            if proc.stderr:
                proc.stderr.close()
            proc.kill()
            proc.wait(timeout=5)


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
        self.assertIn("pages: write", text)


if __name__ == "__main__":
    unittest.main()
