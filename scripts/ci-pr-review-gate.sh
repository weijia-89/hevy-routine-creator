#!/usr/bin/env bash
# Less-stringent PR review gate. The latest current-head comment must have head= and verdict=APPROVE.
# Does not require Trainer notes labels. Format scan is a separate step.
#
# Usage:
#   bash scripts/ci-pr-review-gate.sh <pr_num> <head_sha> <branch> <gh_repo>
#
# Fixture self-test (no network):
#   REVIEW_GATE_FIXTURE=path/to/comments.json \
#     bash scripts/ci-pr-review-gate.sh 1 abcdef0 feat/x owner/repo

set -euo pipefail

if [[ $# -lt 4 ]]; then
  echo "usage: $0 <pr_num> <head_sha> <branch> <gh_repo>" >&2
  exit 2
fi

PR_NUM=$1
HEAD_SHA=$2
BRANCH=$3
GH_REPO=$4
BRANCH_SLUG=${BRANCH//\//-}
HEAD_SHORT=${HEAD_SHA:0:7}

if [[ -n "${REVIEW_GATE_FIXTURE:-}" ]]; then
  COMMENTS_JSON=$(cat "$REVIEW_GATE_FIXTURE")
else
  if ! command -v gh >/dev/null 2>&1; then
    echo "FAIL  gh CLI required for PR review gate" >&2
    exit 1
  fi
  COMMENTS_JSON=$(gh api "repos/${GH_REPO}/issues/${PR_NUM}/comments" --paginate 2>/dev/null || echo "[]")
fi

export COMMENTS_JSON HEAD_SHORT BRANCH_SLUG GH_REPO PR_NUM
python3 "$(dirname "$0")/ci_pr_review_gate.py"
