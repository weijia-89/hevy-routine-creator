#!/usr/bin/env python3
"""Stdio MCP server for this repo's engine and Hevy calls.

Protocol: MCP 2025-11-25, newline-delimited JSON-RPC on stdin/stdout.
Logs go to stderr. Stdout carries MCP messages only.

Educational example only -- not medical or training advice.
"""

from __future__ import annotations

import io
import json
import os
import subprocess
import sys
import tempfile
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from typing import Any

import create_routine
import weekly_review

REPO = Path(__file__).resolve().parent
ENGINE_CLI = REPO / "app" / "engine-cli.js"
PROMPT_PATH = REPO / "docs" / "agent-prompt.md"
FIXTURES = (REPO / "tests" / "fixtures").resolve()
PROTOCOL = "2025-11-25"
GENERATE_REQUIRED = ("goal", "sessionsPerWeek", "experience", "availability")
GENERATE_GOALS = ("hypertrophy", "strength", "endurance", "health", "maintain")
GENERATE_EXPERIENCE = ("novice", "experienced")
GENERATE_AVAILABILITY = ("normal", "reduced")


class UnknownTool(Exception):
    """Raised only when tools/call names a tool this server does not expose."""

ENGINE_TOOLS = {
    "generate_program",
    "audit_program",
    "why_this_program",
    "apply_progression",
    "apply_recovery_week",
    "apply_fatigue_ease",
    "apply_two_session_drop",
    "apply_missed_week",
    "adherence_summary",
}


def log(message: str) -> None:
    print(message, file=sys.stderr)


def prompt_text() -> str:
    return PROMPT_PATH.read_text(encoding="utf-8")


def tool_list() -> list[dict[str, Any]]:
    empty = {"type": "object", "additionalProperties": True}
    program_arg = {
        "type": "object",
        "properties": {"program": {"type": "object"}},
        "required": ["program"],
    }
    return [
        {
            "name": "generate_program",
            "description": "Generate a program with the deterministic engine. The engine owns sets, loads, and RIR.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "goal": {"type": "string"},
                    "sessionsPerWeek": {"type": "integer"},
                    "experience": {"type": "string"},
                    "availability": {"type": "string"},
                },
                "required": ["goal", "sessionsPerWeek", "experience", "availability"],
                "additionalProperties": True,
            },
        },
        {
            "name": "audit_program",
            "description": "Audit a program with the engine.",
            "inputSchema": program_arg,
        },
        {
            "name": "why_this_program",
            "description": "Return the engine's why-this-program notes.",
            "inputSchema": program_arg,
        },
        {
            "name": "apply_progression",
            "description": "Apply engine double progression from filled last-session fields.",
            "inputSchema": program_arg,
        },
        {
            "name": "apply_recovery_week",
            "description": "Apply the engine recovery-week action.",
            "inputSchema": program_arg,
        },
        {
            "name": "apply_fatigue_ease",
            "description": "Apply the engine fatigue-ease action.",
            "inputSchema": program_arg,
        },
        {
            "name": "apply_two_session_drop",
            "description": "Apply the engine two-session-drop action.",
            "inputSchema": program_arg,
        },
        {
            "name": "apply_missed_week",
            "description": "Apply the engine missed-week return.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "program": {"type": "object"},
                    "weeksOff": {"type": "integer"},
                },
                "required": ["program", "weeksOff"],
            },
        },
        {
            "name": "adherence_summary",
            "description": "Summarize local adherence marks with the engine.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "adherence": {"type": "object"},
                    "program": {"type": "object"},
                },
                "required": ["adherence", "program"],
            },
        },
        {
            "name": "list_exercise_templates",
            "description": "GET Hevy exercise templates with pageSize=10.",
            "inputSchema": {"type": "object", "additionalProperties": False},
        },
        {
            "name": "list_workouts",
            "description": "GET one page of Hevy workouts with pageSize=10.",
            "inputSchema": {
                "type": "object",
                "properties": {"page": {"type": "integer", "default": 1}},
            },
        },
        {
            "name": "create_routine",
            "description": "Dry-run the example Hevy routine, or a designer program when program is set. POST only when apply is true.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "apply": {"type": "boolean", "default": False},
                    "title": {"type": "string"},
                    "notes": {"type": "string"},
                    "program": {"type": "object"},
                    "overrides": {"type": "object"},
                },
            },
        },
        {
            "name": "weekly_review",
            "description": "Grade the last 7 days and propose the next program. Does not POST.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "program": {"type": "object"},
                    "workoutsFixture": {"type": "string"},
                    "asOf": {"type": "string"},
                },
                "required": ["program"],
            },
        },
    ]


def call_engine(tool: str, arguments: dict[str, Any]) -> Any:
    proc = subprocess.run(
        ["node", str(ENGINE_CLI)],
        input=json.dumps({"tool": tool, "arguments": arguments}),
        text=True,
        capture_output=True,
        cwd=str(REPO),
        timeout=20,
        check=False,
    )
    if not proc.stdout:
        raise RuntimeError(proc.stderr.strip() or "Engine CLI failed. Node is required.")
    payload = json.loads(proc.stdout)
    if not payload.get("ok"):
        raise RuntimeError(payload.get("error") or "Engine CLI failed.")
    return payload["result"]


def text_result(value: Any, is_error: bool = False) -> dict[str, Any]:
    text = value if isinstance(value, str) else json.dumps(value)
    return {"content": [{"type": "text", "text": text}], "isError": is_error}


def parse_apply(arguments: dict[str, Any]) -> bool:
    if "apply" not in arguments or arguments.get("apply") is None:
        return False
    value = arguments["apply"]
    if value is True:
        return True
    if value is False:
        return False
    raise ValueError("apply must be JSON true or JSON false.")


def refuse_key_argument(arguments: dict[str, Any]) -> None:
    for key in ("api_key", "apiKey", "HEVY_API_KEY", "hevyApiKey", "hevy_api_key"):
        if key in arguments:
            raise ValueError("HEVY_API_KEY stays in the environment.")


def create_program_tool(arguments: dict[str, Any], apply: bool) -> dict[str, Any]:
    program = arguments.get("program")
    if not isinstance(program, dict):
        raise ValueError("program must be a designer program object.")
    overrides = arguments.get("overrides") or {}
    if not isinstance(overrides, dict):
        raise ValueError("overrides must be an object of exercise name to template id.")
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as handle:
        json.dump(program, handle)
        path = handle.name
    out = io.StringIO()
    err = io.StringIO()
    try:
        with redirect_stdout(out), redirect_stderr(err):
            code = create_routine.cmd_create_program(
                path, apply, {str(name): str(tid) for name, tid in overrides.items()}
            )
    finally:
        os.unlink(path)
    if code != 0:
        raise ValueError((err.getvalue() or out.getvalue() or "create_routine refused the program.").strip())
    return {
        "dryRun": not apply,
        "posted": bool(apply),
        "program": True,
        "preview": out.getvalue(),
    }


def create_routine_tool(arguments: dict[str, Any]) -> dict[str, Any]:
    apply = parse_apply(arguments)
    refuse_key_argument(arguments)
    if arguments.get("program") not in (None, ""):
        return create_program_tool(arguments, apply)
    api_key = create_routine._get_api_key()
    templates = create_routine.fetch_all_templates(api_key)
    title = arguments.get("title") or create_routine.DEFAULT_TITLE
    notes = arguments.get("notes") or create_routine.DEFAULT_NOTES
    payload, rows, missing = create_routine.build_payload(templates, title=title, notes=notes)
    result = {
        "dryRun": not apply,
        "posted": False,
        "missing": missing,
        "resolved": rows,
        "payload": payload,
    }
    if missing:
        result["error"] = "Missing template match(es): " + ", ".join(missing)
        return result
    if not apply:
        return result
    res = create_routine.api_request("POST", "/v1/routines", api_key, body=payload)
    routine = res.get("routine") or res
    if isinstance(routine, list) and routine:
        routine = routine[0]
    result["posted"] = True
    result["dryRun"] = False
    result["routine"] = routine
    return result


def require_generate_program(arguments: dict[str, Any]) -> None:
    missing = [key for key in GENERATE_REQUIRED if arguments.get(key) in (None, "")]
    if missing:
        raise ValueError(
            "generate_program requires goal, sessionsPerWeek, experience, and availability."
        )
    if arguments["goal"] not in GENERATE_GOALS:
        raise ValueError(
            "generate_program goal must be one of hypertrophy, strength, endurance, health, maintain."
        )
    if arguments["experience"] not in GENERATE_EXPERIENCE:
        raise ValueError("generate_program experience must be novice or experienced.")
    if arguments["availability"] not in GENERATE_AVAILABILITY:
        raise ValueError("generate_program availability must be normal or reduced.")
    sessions = arguments["sessionsPerWeek"]
    if isinstance(sessions, bool) or not isinstance(sessions, int) or sessions < 1 or sessions > 6:
        raise ValueError("generate_program sessionsPerWeek must be an integer from 1 to 6.")


def weekly_review_tool(arguments: dict[str, Any]) -> dict[str, Any]:
    if "program" not in arguments or arguments.get("program") in (None, ""):
        raise ValueError("weekly_review requires program.")
    program = arguments["program"]
    as_of = arguments.get("asOf")
    fixture = arguments.get("workoutsFixture")
    if fixture:
        path = Path(str(fixture)).expanduser()
        if not path.is_absolute():
            path = REPO / path
        path = path.resolve()
        try:
            path.relative_to(FIXTURES)
        except ValueError as exc:
            raise ValueError("workoutsFixture must stay under tests/fixtures/.") from exc
        if path.suffix != ".json" or not path.is_file():
            raise ValueError("workoutsFixture must be an existing JSON file under tests/fixtures/.")
        payload = json.loads(path.read_text(encoding="utf-8"))
        tz_name = "UTC"
    else:
        tz_name = None
        tz = weekly_review._tz(None)
        as_of_date = weekly_review.parse_as_of(as_of, tz)
        payload = weekly_review.load_live_workouts(as_of_date, tz)
    return weekly_review.review_week(program, payload, as_of=as_of, tz_name=tz_name or "local")


def dispatch_tool(name: str, arguments: dict[str, Any]) -> dict[str, Any]:
    if name in ENGINE_TOOLS:
        args = arguments
        if name == "generate_program":
            require_generate_program(args)
        return text_result(call_engine(name, args))
    if name == "list_exercise_templates":
        api_key = create_routine._get_api_key()
        return text_result(create_routine.fetch_all_templates(api_key))
    if name == "list_workouts":
        api_key = create_routine._get_api_key()
        page = int(arguments.get("page") or 1)
        return text_result(create_routine.fetch_workouts_page(api_key, page))
    if name == "create_routine":
        result = create_routine_tool(arguments)
        return text_result(result, bool(result.get("missing")))
    if name == "weekly_review":
        return text_result(weekly_review_tool(arguments))
    raise UnknownTool(name)


def rpc_error(msg_id: Any, code: int, message: str) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": message}}


def handle(message: Any) -> dict[str, Any] | None:
    if not isinstance(message, dict):
        return rpc_error(None, -32600, "Invalid Request")
    method = message.get("method")
    msg_id = message.get("id")
    if method == "notifications/initialized":
        return None
    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": msg_id,
            "result": {
                "protocolVersion": PROTOCOL,
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "hevy-routine-creator", "version": "0.4.0"},
                "instructions": prompt_text(),
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": msg_id, "result": {"tools": tool_list()}}
    if method == "tools/call":
        if msg_id is None:
            return None
        params = message.get("params") or {}
        if not isinstance(params, dict):
            return rpc_error(msg_id, -32602, "Invalid params")
        name = params.get("name")
        arguments = params.get("arguments") or {}
        if arguments is None:
            arguments = {}
        if not isinstance(arguments, dict):
            return rpc_error(msg_id, -32602, "Invalid params")
        try:
            result = dispatch_tool(str(name), arguments)
            return {"jsonrpc": "2.0", "id": msg_id, "result": result}
        except UnknownTool:
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "error": {"code": -32602, "message": f"Unknown tool: {name}"},
            }
        except SystemExit:
            return {
                "jsonrpc": "2.0",
                "id": msg_id,
                "result": text_result("HEVY_API_KEY is not set in the environment.", True),
            }
        except Exception as exc:
            scrubbed = create_routine._scrub(str(exc), None)
            key = os.environ.get("HEVY_API_KEY")
            scrubbed = create_routine._scrub(str(exc), key)
            return {"jsonrpc": "2.0", "id": msg_id, "result": text_result(scrubbed, True)}
    if msg_id is None:
        return None
    return {
        "jsonrpc": "2.0",
        "id": msg_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def main() -> int:
    for line in sys.stdin:
        raw = line.strip()
        if not raw:
            continue
        try:
            message = json.loads(raw)
        except json.JSONDecodeError:
            reply = rpc_error(None, -32700, "Parse error")
            sys.stdout.write(json.dumps(reply, separators=(",", ":")) + "\n")
            sys.stdout.flush()
            continue
        reply = handle(message)
        if reply is not None:
            sys.stdout.write(json.dumps(reply, separators=(",", ":")) + "\n")
            sys.stdout.flush()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
