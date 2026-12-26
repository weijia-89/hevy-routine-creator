#!/usr/bin/env bash
# Re-run the review-gate job after a pull request comment. Reads PR_NUM and GH_REPO from the environment.
set -euo pipefail
python3 "$(dirname "$0")/ci_pr_review_gate_rerun.py"
