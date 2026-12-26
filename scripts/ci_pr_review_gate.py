#!/usr/bin/env python3
"""Check a PR for a current-head review comment. Less stringent than toebeans."""

from __future__ import annotations

import json
import os
import re
import sys


def main() -> int:
    comments = json.loads(os.environ["COMMENTS_JSON"])
    head_short = os.environ["HEAD_SHORT"].lower()
    branch_slug = os.environ["BRANCH_SLUG"]
    repo = os.environ["GH_REPO"].split("/")[-1]
    pr = os.environ["PR_NUM"]

    marker_res = [
        re.compile(rf"trainer-codereview-{re.escape(repo)}-{re.escape(branch_slug)}", re.I),
        re.compile(rf"sdk-codereview-{re.escape(repo)}-{re.escape(branch_slug)}", re.I),
        re.compile(rf"review-gate-{re.escape(repo)}-{re.escape(branch_slug)}", re.I),
        re.compile(rf"trainer-codereview-{re.escape(repo)}", re.I),
        re.compile(r"review-gate", re.I),
        re.compile(r"Trainer review", re.I),
    ]
    meta_head = re.compile(r"head=([0-9a-f]{7,40})", re.I)
    meta_verdict = re.compile(r"verdict=(APPROVE|REQUEST_CHANGES|BLOCK)", re.I)

    def matches_marker(body: str) -> bool:
        return any(pattern.search(body) for pattern in marker_res)

    candidates = [comment for comment in comments if matches_marker(comment.get("body") or "")]
    if not candidates:
        print(f"FAIL  PR #{pr}: no review marker for branch {branch_slug}")
        print(f"      Required: <!-- trainer-codereview-{repo}-{branch_slug} -->")
        print("      A short Trainer review with head= and verdict=APPROVE is enough.")
        return 1

    best = None
    best_key = None
    for index, comment in enumerate(candidates):
        match = meta_head.search(comment.get("body") or "")
        if not (match and match.group(1).lower().startswith(head_short)):
            continue
        key = (comment.get("updated_at") or comment.get("created_at") or "", index)
        if best is None or key >= best_key:
            best = comment
            best_key = key

    if best is None:
        found = []
        for comment in candidates:
            match = meta_head.search(comment.get("body") or "")
            found.append(match.group(1) if match else "?")
        print(f"FAIL  PR #{pr}: review comment stale (need head={head_short}, found {found})")
        return 1

    body = best.get("body") or ""
    verdict_match = meta_verdict.search(body)
    if not verdict_match:
        print(f"FAIL  PR #{pr}: review comment missing verdict=")
        return 1
    verdict = verdict_match.group(1)
    if verdict != "APPROVE":
        print(f"FAIL  PR #{pr}: latest current-head review verdict is {verdict}; only APPROVE passes")
        return 1

    print(f"PASS  review gate: PR #{pr} head={head_short} verdict={verdict}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
