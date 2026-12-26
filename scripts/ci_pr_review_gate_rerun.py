#!/usr/bin/env python3
"""Re-run the review-gate job after a pull request comment is created or edited."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time

WORKFLOW_NAME = "Deploy Jekyll with GitHub Pages dependencies preinstalled"
GATE_JOB_NAME = "review-gate"


def gh(args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(["gh", *args], text=True, capture_output=True, check=False)


def gh_json(args: list[str]):
    proc = gh(args)
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr.strip() or proc.stdout.strip() or "gh failed")
    return json.loads(proc.stdout or "null")


def main() -> int:
    if os.environ.get("REVIEW_GATE_RERUN_SKIP") == "1":
        print("review-gate rerun: skip (REVIEW_GATE_RERUN_SKIP=1)")
        return 0

    pr_num = os.environ.get("PR_NUM", "").strip()
    repo = os.environ.get("GH_REPO", "").strip()
    if not pr_num or not repo:
        print("usage: PR_NUM and GH_REPO must be set", file=sys.stderr)
        return 2

    try:
        info = gh_json(["pr", "view", pr_num, "--repo", repo, "--json", "headRefOid,headRefName"])
    except (RuntimeError, json.JSONDecodeError) as exc:
        print(f"review-gate rerun: cannot read PR #{pr_num}: {exc}", file=sys.stderr)
        return 1

    head_sha = str(info.get("headRefOid") or "")
    if not head_sha:
        print(f"review-gate rerun: PR #{pr_num} has no head SHA", file=sys.stderr)
        return 1

    runs = []
    for _ in range(20):
        try:
            runs = gh_json([
                "run", "list", "--repo", repo, "--commit", head_sha,
                "--workflow", WORKFLOW_NAME, "--limit", "10",
                "--json", "databaseId,status,headSha,event",
            ]) or []
        except (RuntimeError, json.JSONDecodeError) as exc:
            print(f"review-gate rerun: cannot list workflow runs: {exc}", file=sys.stderr)
            return 1
        busy = [
            run for run in runs
            if run.get("headSha") == head_sha and run.get("status") in {"in_progress", "queued", "pending"}
        ]
        if not busy:
            break
        time.sleep(15)

    matching = [run for run in runs if run.get("headSha") == head_sha]
    matching.sort(key=lambda run: int(run.get("databaseId") or 0), reverse=True)
    if not matching:
        print(f"review-gate rerun: no workflow run for PR #{pr_num} head={head_sha[:7]}; skip")
        return 0

    run_id = None
    job_id = None
    job_status = None
    job_conclusion = None
    for run in matching:
        try:
            viewed = gh_json(["run", "view", str(run["databaseId"]), "--repo", repo, "--json", "jobs,status"])
        except (RuntimeError, json.JSONDecodeError):
            continue
        for job in viewed.get("jobs") or []:
            if job.get("name") == GATE_JOB_NAME:
                run_id = run["databaseId"]
                job_id = job.get("databaseId")
                job_status = job.get("status")
                job_conclusion = job.get("conclusion")
                break
        if run_id:
            break

    if not run_id or not job_id:
        print(f"review-gate rerun: job {GATE_JOB_NAME} not found for PR #{pr_num}; skip")
        return 0

    if job_conclusion == "success":
        print(f"review-gate rerun: gate already green (run {run_id}); skip")
        return 0
    if job_status in {"in_progress", "queued"}:
        print(f"review-gate rerun: gate {job_status} (run {run_id}); skip")
        return 0

    if os.environ.get("REVIEW_GATE_RERUN_DRY_RUN") == "1":
        print(f"review-gate rerun: dry-run would rerun run={run_id} job={job_id}")
        return 0

    proc = gh(["run", "rerun", str(run_id), "--repo", repo, "--job", str(job_id)])
    if proc.returncode == 0:
        print(f"review-gate rerun: rerun triggered run={run_id} job={job_id}")
        return 0
    proc = gh(["run", "rerun", str(run_id), "--repo", repo, "--failed"])
    if proc.returncode == 0:
        print(f"review-gate rerun: rerun triggered failed jobs on run={run_id}")
        return 0
    print(proc.stderr.strip() or "review-gate rerun: could not rerun the gate job", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
