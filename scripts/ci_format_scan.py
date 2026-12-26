#!/usr/bin/env python3
"""Fail a PR when changed text files have small format errors."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

TEXT_SUFFIXES = {
    ".css",
    ".html",
    ".js",
    ".json",
    ".md",
    ".py",
    ".sh",
    ".txt",
    ".yml",
    ".yaml",
}
TAB_SUFFIXES = {".js", ".py", ".yml", ".yaml"}


def changed_files(base: str) -> list[Path]:
    proc = subprocess.run(
        ["git", "diff", "--name-only", f"{base}...HEAD"],
        text=True,
        capture_output=True,
        check=False,
    )
    if proc.returncode != 0:
        proc = subprocess.run(
            ["git", "diff", "--name-only", base],
            text=True,
            capture_output=True,
            check=False,
        )
    names = [line.strip() for line in proc.stdout.splitlines() if line.strip()]
    return [Path(name) for name in names]


def scan_file(path: Path) -> list[str]:
    if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
        return []
    try:
        raw = path.read_bytes()
        text = raw.decode("utf-8")
    except (OSError, UnicodeDecodeError):
        return []
    findings: list[str] = []
    if b"\r\n" in raw or b"\r" in raw:
        findings.append(f"{path}: CRLF line endings")
    if text and not text.endswith("\n"):
        findings.append(f"{path}: missing final newline")
    for index, line in enumerate(text.splitlines(), start=1):
        if line.endswith(" ") or line.endswith("\t"):
            findings.append(f"{path}:{index}: trailing whitespace")
        if path.suffix.lower() in TAB_SUFFIXES and "\t" in line:
            findings.append(f"{path}:{index}: tab character")
    return findings


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="origin/main")
    parser.add_argument("--files", nargs="*", default=None)
    args = parser.parse_args()
    paths = [Path(name) for name in args.files] if args.files is not None else changed_files(args.base)
    findings: list[str] = []
    for path in paths:
        findings.extend(scan_file(path))
    if findings:
        print("FAIL  format scan")
        for item in findings[:40]:
            print(f"      {item}")
        if len(findings) > 40:
            print(f"      ... and {len(findings) - 40} more")
        return 1
    print(f"PASS  format scan: {len(paths)} changed file(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
