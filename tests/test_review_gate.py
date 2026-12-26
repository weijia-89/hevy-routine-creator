#!/usr/bin/env python3
"""Offline checks for the less-stringent PR review gate and format scan."""

from __future__ import annotations

import os
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
GATE = REPO / "scripts" / "ci-pr-review-gate.sh"
SCAN = REPO / "scripts" / "ci_format_scan.py"
PASS_FIXTURE = REPO / "tests" / "fixtures" / "review-gate-pass.json"
STALE_FIXTURE = REPO / "tests" / "fixtures" / "review-gate-stale.json"
REQUEST_CHANGES_FIXTURE = REPO / "tests" / "fixtures" / "review-gate-request-changes.json"
LATEST_WINS_FIXTURE = REPO / "tests" / "fixtures" / "review-gate-latest-wins.json"


class ReviewGateTests(unittest.TestCase):
    def run_gate(self, fixture: Path) -> subprocess.CompletedProcess[str]:
        env = os.environ.copy()
        env["REVIEW_GATE_FIXTURE"] = str(fixture)
        return subprocess.run(
            [
                "bash",
                str(GATE),
                "1",
                "abcdef012345",
                "weijia-89/review-gate-6479",
                "weijia-89/hevy-routine-creator",
            ],
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=10,
            env=env,
            check=False,
        )

    def test_current_head_review_passes_without_trainer_note_labels(self):
        proc = self.run_gate(PASS_FIXTURE)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("PASS  review gate", proc.stdout)

    def test_stale_head_review_fails(self):
        proc = self.run_gate(STALE_FIXTURE)
        self.assertEqual(proc.returncode, 1, proc.stdout + proc.stderr)
        self.assertIn("stale", proc.stdout)

    def test_request_changes_verdict_fails(self):
        proc = self.run_gate(REQUEST_CHANGES_FIXTURE)
        self.assertEqual(proc.returncode, 1, proc.stdout + proc.stderr)
        self.assertIn("APPROVE", proc.stdout)

    def test_latest_current_head_review_wins(self):
        proc = self.run_gate(LATEST_WINS_FIXTURE)
        self.assertEqual(proc.returncode, 1, proc.stdout + proc.stderr)
        self.assertIn("REQUEST_CHANGES", proc.stdout)

        with tempfile.TemporaryDirectory() as tmp:
            later_approve = Path(tmp) / "later-approve.json"
            later_approve.write_text(
                "["
                '{"updated_at":"2026-12-26T22:52:38Z","body":"<!-- trainer-codereview-hevy-routine-creator-weijia-89-review-gate-6479 -->\\nhead=abcdef0 verdict=REQUEST_CHANGES\\nOlder request."},'
                '{"updated_at":"2026-12-26T22:54:58Z","body":"<!-- trainer-codereview-hevy-routine-creator-weijia-89-review-gate-6479 -->\\nhead=abcdef0 verdict=APPROVE\\nLatest approve."}'
                "]\n",
                encoding="utf-8",
            )
            proc = self.run_gate(later_approve)
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("verdict=APPROVE", proc.stdout)

    def test_format_scan_flags_trailing_whitespace_and_missing_newline(self):
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "bad.py"
            bad.write_text("print('x')  ", encoding="utf-8")
            proc = subprocess.run(
                ["python3", str(SCAN), "--files", str(bad)],
                text=True,
                capture_output=True,
                cwd=str(REPO),
                timeout=10,
                check=False,
            )
        self.assertEqual(proc.returncode, 1, proc.stdout + proc.stderr)
        self.assertIn("trailing whitespace", proc.stdout)
        self.assertIn("missing final newline", proc.stdout)

    def test_workflow_passes_pr_refs_through_env(self):
        text = (REPO / ".github" / "workflows" / "jekyll-gh-pages.yml").read_text(encoding="utf-8")
        self.assertIn("BASE_REF: ${{ github.base_ref }}", text)
        self.assertIn("HEAD_REF: ${{ github.event.pull_request.head.ref }}", text)
        self.assertIn('bash scripts/ci-format-scan.sh "origin/${BASE_REF}"', text)
        self.assertIn('bash scripts/ci-pr-review-gate.sh "$PR_NUM" "$HEAD_SHA" "$HEAD_REF" "$GH_REPO"', text)
        self.assertNotIn("origin/${{ github.base_ref }}", text)
        self.assertNotIn('"${{ github.event.pull_request.head.ref }}"', text)
        self.assertNotIn('"${{ github.event.pull_request.number }}"', text)
        self.assertNotIn('"${{ github.event.pull_request.head.sha }}"', text)

    def test_comment_rerun_workflow_keeps_refs_in_env(self):
        text = (REPO / ".github" / "workflows" / "review-gate-rerun.yml").read_text(encoding="utf-8")
        self.assertIn("issue_comment:", text)
        self.assertIn("created, edited", text)
        self.assertIn("PR_NUM: ${{ github.event.issue.number }}", text)
        self.assertIn("GH_REPO: ${{ github.repository }}", text)
        self.assertIn("bash scripts/ci-pr-review-gate-rerun.sh", text)
        self.assertNotIn("${{ github.event.comment.body }}", text)
        self.assertNotIn('"${{ github.event.issue.number }}"', text)
        self.assertNotIn('"${{ github.repository }}"', text)
        self.assertNotIn("${{ github.event.pull_request.head.ref }}", text)

    def test_rerun_script_requires_env_and_can_dry_run_with_fake_gh(self):
        missing = subprocess.run(
            ["bash", str(REPO / "scripts" / "ci-pr-review-gate-rerun.sh")],
            text=True,
            capture_output=True,
            cwd=str(REPO),
            timeout=10,
            env={key: value for key, value in os.environ.items() if key not in {"PR_NUM", "GH_REPO"}},
            check=False,
        )
        self.assertEqual(missing.returncode, 2, missing.stdout + missing.stderr)

        with tempfile.TemporaryDirectory() as tmp:
            fake_gh = Path(tmp) / "gh"
            fake_gh.write_text(
                "#!/usr/bin/env bash\n"
                "if [[ \"$1\" == \"pr\" ]]; then\n"
                "  echo '{\"headRefOid\":\"abcdef012345\",\"headRefName\":\"feat/x\"}'\n"
                "  exit 0\n"
                "fi\n"
                "if [[ \"$1\" == \"run\" && \"$2\" == \"list\" ]]; then\n"
                "  echo '[{\"databaseId\":9,\"status\":\"completed\",\"headSha\":\"abcdef012345\",\"event\":\"pull_request\"}]'\n"
                "  exit 0\n"
                "fi\n"
                "if [[ \"$1\" == \"run\" && \"$2\" == \"view\" ]]; then\n"
                "  echo '{\"status\":\"completed\",\"jobs\":[{\"name\":\"review-gate\",\"databaseId\":3,\"status\":\"completed\",\"conclusion\":\"failure\"}]}'\n"
                "  exit 0\n"
                "fi\n"
                "exit 1\n",
                encoding="utf-8",
            )
            fake_gh.chmod(0o755)
            env = os.environ.copy()
            env["PATH"] = tmp + os.pathsep + env.get("PATH", "")
            env["PR_NUM"] = "21"
            env["GH_REPO"] = "weijia-89/hevy-routine-creator"
            env["REVIEW_GATE_RERUN_DRY_RUN"] = "1"
            proc = subprocess.run(
                ["bash", str(REPO / "scripts" / "ci-pr-review-gate-rerun.sh")],
                text=True,
                capture_output=True,
                cwd=str(REPO),
                timeout=10,
                env=env,
                check=False,
            )
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("dry-run would rerun run=9 job=3", proc.stdout)

    def test_format_scan_passes_clean_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            good = Path(tmp) / "good.py"
            good.write_text("print('x')\n", encoding="utf-8")
            proc = subprocess.run(
                ["python3", str(SCAN), "--files", str(good)],
                text=True,
                capture_output=True,
                cwd=str(REPO),
                timeout=10,
                check=False,
            )
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("PASS  format scan", proc.stdout)


if __name__ == "__main__":
    unittest.main()
