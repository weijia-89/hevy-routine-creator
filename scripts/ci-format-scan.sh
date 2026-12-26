#!/usr/bin/env bash
# Scan changed text files for trailing whitespace, missing final newline, CRLF, and tabs.
set -euo pipefail
BASE=${1:-origin/main}
python3 "$(dirname "$0")/ci_format_scan.py" --base "$BASE"
