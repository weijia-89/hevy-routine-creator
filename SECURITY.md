# Security policy

This repository is a local Hevy routine creator. The CLI and MCP server can
read a Hevy API key. The GitHub Pages designer must not hold that key.

## Supported versions

Security fixes land on `main`. Use the current `main` commit.

## Report a vulnerability

Do not open a public issue for a vulnerability.

1. Open the Security and quality tab on this repository.
2. Select Report a vulnerability.
3. Describe the fault, the impact, and the steps to reproduce it.
4. Keep the Hevy API key out of the report.

If the private report form is missing, open a public issue that asks for a
private contact. Do not put exploit details in that issue.

The maintainer will acknowledge a report and will say whether the report is
in scope.

## In scope

- `create_routine.py`, `mcp_server.py`, and `weekly_review.py`
- The designer in `app/`
- GitHub Actions workflows in this repository
- A leak of `HEVY_API_KEY`
- A Hevy request that skips the HTTPS host pin
- A POST that retries, or a call that updates or deletes a routine

## Out of scope

- Faults in the Hevy service itself
- Training advice, medical advice, or program design
- Reports that need a stolen key that the reporter already holds

## Operator rules

- Read `HEVY_API_KEY` from the environment only.
- Do not pass the key as a CLI flag, MCP argument, Pages field, or
  `localStorage` value.
- Keep dry-run as the default. Pass `--apply` only when you intend to POST.
- Unset `HEVY_API_KEY` when you finish.
- Do not paste the key into a chat, a commit, or a pull request.

## Controls that stay in force

- The key comes from `os.environ` only.
- Requests use HTTPS to `api.hevyapp.com` only.
- POST does not retry.
- The scripts create routines. They do not PUT, PATCH, or DELETE routines.
- Error text scrubs the key.
- Weekly review proposes JSON. It does not POST a routine.
- Pages excludes `create_routine.py`, `mcp_server.py`, and `weekly_review.py`.
- CI stays offline and mocked.
- CodeQL scans JavaScript, Python, and GitHub Actions.
- Workflows pin third-party actions to commit SHAs.
- Dependabot watches GitHub Actions updates.

## Safe harbor

If you follow this policy, the maintainer will not pursue a report that
stays in scope and avoids privacy harm.
