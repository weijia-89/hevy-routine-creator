# hevy-routine-creator

Create workout routines in Hevy from the command line. The script talks to
the official Hevy v1 REST API. It uses only the Python 3 standard library,
so there are no packages to install.

The repo includes an example routine: 8 exercises, 3 superset pairs,
1 finisher, 22 sets. Every part of the routine is plain Python data at the
top of `create_routine.py`. Edit that list to build any routine you want.

## Features

- Dry-run by default. Nothing reaches Hevy until you pass `--apply`.
- Create-only. The script never updates or deletes an existing routine.
- Template matching. Your exercise names map to Hevy template titles.
  Exact match runs first. Fuzzy match runs second. `--override` maps a
  name by hand.
- Supersets. Exercises that share a `superset_id` run as one pair, with a
  rest timer per set.
- Safety rails. The script pins the API host over HTTPS. Requests follow
  the `pageSize=10` page cap. HTTP 429 and HTTP 5xx retry on GET only.
  POST does not retry. The script checks the 150-set limit before any request.
  The script scrubs the API key from error text.

## Setup

1. Get an API key in Hevy: go to Settings, then API. Hevy requires a Pro
   plan.
2. Load the key into your shell. The prompt hides the input, and the key
   stays out of your shell history.

   bash:

   ```bash
   read -rsp 'Hevy API key: ' HEVY_API_KEY; echo; export HEVY_API_KEY
   ```

   zsh:

   ```zsh
   read -rs '?Hevy API key: ' HEVY_API_KEY; echo; export HEVY_API_KEY
   ```

3. Run `unset HEVY_API_KEY` when you finish.

## Usage

Run the offline check first. Then preview. Then create.

```bash
# Offline validation. No API key needed.
python3 create_routine.py self-test

# Browse Hevy exercise templates to find exact titles and IDs
python3 create_routine.py list-templates
python3 create_routine.py list-templates wrist

# Preview the template matches and the full JSON payload. Nothing is sent.
python3 create_routine.py create

# Create the routine in Hevy
python3 create_routine.py create --apply

# Preview a designer export. Nothing is sent.
python3 create_routine.py create --program path/to/exported-routine.csv

# Create one new Hevy routine per session from that export
python3 create_routine.py create --program path/to/exported-routine.csv --apply
```

### Flags for `create`

| Flag | Purpose |
| --- | --- |
| `--apply` | Send the routine to Hevy. Omit it for a dry run. |
| `--skip-missing` | Create the routine even when some exercises have no template match. |
| `--override 'Label=TEMPLATE_ID'` | Map one exercise label to one template ID. Repeat the flag for more. |
| `--title '...'` | Routine title. |
| `--notes '...'` | Routine notes. |
| `--program PATH` | Read a designer routine CSV, or an older JSON export. The designer engine check runs before any Hevy request. Dry-run stays the default. `--apply` creates one new routine per session. Unmatched or fuzzy-only names block `--apply`. |

If the dry run prints `NOT FOUND` for an exercise, run `list-templates`
with a keyword. Then map the exercise with `--override`.

## Security model

- The key is read from `HEVY_API_KEY` in the environment. The script never
  prints the key. It never writes the key to a file or a log.
- The script sends requests over HTTPS to the pinned host
  `api.hevyapp.com`. The script blocks any other host before it opens a
  connection.
- Errors from 401 and 403 do not echo request headers.
- The script creates new routines only. It never updates or deletes
  existing routines.
- CodeQL scans JavaScript, Python, and GitHub Actions on `main`, on pull
  requests, and weekly. Results appear under Security and quality.
- Report a vulnerability with the private form in `SECURITY.md`. Do not
  open a public issue for a vulnerability.

## Customizing the routine

Edit the `EXERCISES` list in `create_routine.py`. Each entry sets:

| Key | Meaning |
| --- | --- |
| `label` | Your name for the exercise. Use it in `--override`. |
| `candidates` | Hevy template titles to try, in order. |
| `superset_id` | Exercises with the same ID run as one superset. `None` makes the exercise standalone. |
| `rest_seconds` | Rest timer after each set. |
| `notes` | Coaching notes stored on the exercise in Hevy. |
| `sets` | List of sets. Use `rep_range: {start, end}` or `duration_seconds`. |

## Disclaimer

This repo is an educational example for the Hevy API. The example routine
is not medical advice. It is not training advice. Talk to a qualified
professional before you start an exercise program.

## Program designer

Live designer: https://weijia-89.github.io/hevy-routine-creator/app/

Decision record: `docs/adr/2026-12-25-engine-owns-training-decisions.md`.

The designer in `app/` can reorder sessions and exercises. Pattern and muscle stay read-only after a move is added. Library lifts also keep a read-only unit. Last-session and load fields stay folded until you open them. Import is refused when the file is incomplete, when a session has no exercises, when Romanian deadlift is present, when a library lift's pattern or muscle does not match the library, when sessionsPerWeek does not match the session count, and when a superset letter is not on exactly two exercises. The designer clears a leftover letter before it saves. Agonist-antagonist pairing stays an audit note. Export writes a Google Sheets CSV of the full routine. Import accepts that CSV or an older JSON file. The library includes brief 08–10 resistance options; the engine never assesses injuries. Apply progression uses last-session reps you enter; double progression adds reps, then load. Session marks, a forgiven streak, an if-then plan, and schedule-fit presets stay in the browser. Marks use a separate local record from the program file.

## Live agent

The engine still owns sets, loads, and RIR. An MCP client may pick tools and write coaching language. Paste `docs/agent-prompt.md` into the client, or let the server return that prompt on initialize.

Start the stdio MCP server:

```bash
python3 mcp_server.py
```

Grade last week's Hevy logs and propose the next program block. This command does not POST a routine:

```bash
python3 weekly_review.py --program path/to/exported-routine.csv
```

Offline fixture review:

```bash
python3 weekly_review.py --program tests/fixtures/program-health.json --workouts-fixture tests/fixtures/workouts-week.json --as-of 2026-12-25 --tz UTC
```

List one page of workouts:

```bash
python3 create_routine.py list-workouts
```

Creating a Hevy routine still needs `python3 create_routine.py create --apply`, or the MCP `create_routine` tool with `apply` true. Pass a designer `program` object to dry-run that export through MCP. Omit `program` to keep the example routine. `HEVY_API_KEY` stays in the environment.

Pull requests run a format scan and a review gate. The gate passes when the latest current-head comment has `head=` and `verdict=APPROVE`. It does not require the toebeans Trainer notes labels. Creating or editing a pull request comment re-runs the review-gate job. That rerun workflow starts after it is on `main`.

```bash
bash scripts/ci-format-scan.sh origin/main
REVIEW_GATE_FIXTURE=tests/fixtures/review-gate-pass.json bash scripts/ci-pr-review-gate.sh 1 abcdef0 weijia-89/review-gate-6479 weijia-89/hevy-routine-creator
```


Not medical or training advice. Persistent or worsening symptoms route to a qualified professional; the engine never assesses injuries.

## License

MIT. See [LICENSE](LICENSE).
