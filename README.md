# hevy-routine-creator

Create workout routines in [Hevy](https://hevy.com) from the command line via the official
v1 REST API. Stdlib-only Python 3 — no pip installs, no dependencies.

Ships with an example 8-exercise home upper-body template (3 superset pairs + finisher,
22 sets). Every part of it — title, notes, exercises, sets, supersets — is plain Python
data at the top of the script, so you can edit it to build any routine you want.

## Features

- **Dry-run by default.** Nothing is sent to Hevy unless you pass `--apply`.
- **Never overwrites.** Always creates a NEW routine via `POST /v1/routines`.
- **Template auto-matching.** Resolves your exercise names against Hevy's exercise
  template catalog (exact match first, then fuzzy), with manual `--override` escape hatch.
- **Superset support.** Group exercises into superset pairs with per-exercise rest timers.
- **Safety rails.** HTTPS-only with pinned API host, `pageSize=10` pagination cap,
  exponential backoff on HTTP 429, one retry on 5xx, Hevy's 150-set cap enforced locally,
  and API-key redaction in every error path.

## Setup

1. Get an API key from Hevy: **Settings → API** (requires a Pro plan).
2. Load it into your shell without saving it to history:

   bash:
   ```bash
   read -rsp 'Hevy API key: ' HEVY_API_KEY; echo; export HEVY_API_KEY
   ```

   zsh:
   ```zsh
   read -rs '?Hevy API key: ' HEVY_API_KEY; echo; export HEVY_API_KEY
   ```

3. `unset HEVY_API_KEY` when you're done.

## Usage

```bash
# Offline validation (no API key needed)
python3 create_routine.py self-test

# Browse Hevy's exercise templates to find exact titles/IDs
python3 create_routine.py list-templates
python3 create_routine.py list-templates wrist

# Preview the resolved template matches + full JSON payload (no mutation)
python3 create_routine.py create

# Create the routine in Hevy
python3 create_routine.py create --apply
```

### Options for `create`

| Flag | Purpose |
| --- | --- |
| `--apply` | Actually POST the new routine (omit for dry-run) |
| `--skip-missing` | Create anyway if some exercises had no template match |
| `--override 'Label=TEMPLATE_ID'` | Manually map an exercise label to a template ID (repeatable) |
| `--title '...'` | Routine title |
| `--notes '...'` | Routine notes |

If the dry run prints `NOT FOUND` for any exercise, run `list-templates <keyword>` to
find the exact Hevy template, then pass it via `--override`.

## Security model

- The API key is read strictly from `HEVY_API_KEY` in the environment. It is never
  hardcoded, logged, or printed; error bodies are scrubbed before display.
- Requests are HTTPS-only against the pinned `api.hevyapp.com` host — anything else is
  rejected before a socket is opened.
- 401/403 surface a clean error without echoing request headers.
- The script only ever creates new routines; it never updates or deletes existing ones.

## Customizing the routine

Edit the `EXERCISES` list in `create_routine.py`. Each entry defines:

- `label` — your name for the exercise (used by `--override`)
- `candidates` — ordered list of Hevy template titles to try
- `superset_id` — group exercises sharing an ID into one superset (`None` = standalone)
- `rest_seconds` — rest timer after each set
- `notes` — coaching notes stored on the exercise in Hevy
- `sets` — list of sets; use `rep_range: {start, end}` or `duration_seconds`

## Disclaimer

This project is an educational example of working with the Hevy API. The included
workout is not medical or training advice — consult a qualified professional before
starting any exercise program.

## License

MIT — see [LICENSE](LICENSE).
