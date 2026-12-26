# The engine owns training decisions

**Date:** 2026-12-25
**Status:** Accepted

---

## Context

This repo started as a create-only Hevy script. The roadmap now asks for a designer, progression, adherence tools, and later a live agent. A choice was needed so later phases do not move training rules into a language model.

The first user is an experienced lifter who is getting older. That user wants to stay healthy and does not want to overexert. Brief 07 records that older adults may need a higher reduced-week floor than younger adults. The engine never diagnoses age. The user declares the higher floor.

| Force | Fact | Source and period |
| --- | --- | --- |
| Design principle | Program logic lives in code so tests can audit it | `ROADMAP.md`, as of 2026-12-25 |
| First user | Experienced, older, health-first, no overexertion | Operator request, 2026-12-25 |
| Liability | The engine never assesses injuries | `ROADMAP.md` anti-goals, as of 2026-12-25 |
| Live designer | Phase 4 is merged; the designer stays at the GitHub Pages `/app/` URL | Phase 4 merge, 2026-12-25 |

## Decision

The engineering owner keeps every training decision in the deterministic engine. A language model may pick tools and write coaching language. It may not invent sets, loads, effort targets, or medical claims.

This rule applies to `app/engine.js`, `create_routine.py`, tests, and any later MCP tool. It does not apply to prose that only explains a decision the engine already made.

```text
node app/tests/test-engine.js
```

The default path for this first user is General health or Maintenance, failure off, and the higher reduced-week floor on by default. The user can turn that floor off. The engine does not raise volume to chase a growth claim.

## Tradeoffs

| Option | Offers | Costs | Verdict |
| --- | --- | --- | --- |
| Engine owns decisions | Same inputs give the same program. Tests can lock the rules | New rules need code and tests | Chosen |
| Model writes the program | Faster copy changes | Runs drift. Tests cannot audit a hidden rule | Rejected: breaks the roadmap design principle |
| Model edits sets after generate | Feels conversational | Silent program changes with no logged reason | Rejected: anti-goal |

**The engine cannot see how the user feels.** Fatigue, pain, and age stay user-declared. Persistent or worsening symptoms route to a qualified professional.

## Consequences

| Kind | Effect | Check or owner |
| --- | --- | --- |
| Change | Roadmap and later scopes cite this record | Docs test in `app/tests/test-engine.js` |
| Change | Tests assert a training rule or a user-visible result. A test that only restates a label does not ship | Review |
| Change | Phase 4 tools call the engine. They do not replace it | Phase 4 scope |
| Untested | Live Hevy workout reads are not in CI | Phase 4 fixtures |
| Limit | Brief 07 older-adult floor rests on one trial | Keep the `[mixed]` tag |
| Revisit when | A later phase needs the model to change a set, load, or RIR | Engineering owner |
| Related | `ROADMAP.md` | None supersede this record |
