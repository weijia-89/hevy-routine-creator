# Roadmap

Vision: turn this repo from a one-off script into an evidence-based routine
generator. The generator programs training the way a good coach does: it
applies exercise science, it fits the program to the person's real life, and
it knows why it makes every choice.

Design principle first, because everything below depends on it: the science
lives in code, not in a language model. A deterministic engine owns program
logic, so tests can audit training decisions and runs stay reproducible.
A language model owns only the coaching language on top.

Decision record: `docs/adr/2026-12-25-engine-owns-training-decisions.md`.
That record and this roadmap must stay aligned. If one changes, update the other
in the same change.

First user: an experienced lifter who is getting older and wants to stay
healthy without overexerting. Default effort stays short of failure. Volume
does not rise to chase a growth claim. The higher reduced-week floor is on
by default, and the user can turn it off. The engine never diagnoses age.

Tests lock a training rule or a user-visible result. A test that only restates
a label does not ship. Generation stays deterministic for the same inputs.

## How to read the tags

Every load-bearing claim carries an evidence tag and, where it matters, a
falsifier. The tags below reflect the grading at writing time. Phase 0
briefs are in `docs/evidence/`. Engine code has already shipped.

- `[consensus]` — position stands and repeated meta-analyses agree.
- `[mixed]` — real evidence exists, and studies disagree on size or
  direction.
- `[emerging]` — few controlled trials; promising but unproven.
- `[speculative]` — reasoning from priors; treat as a hypothesis.

## Phase 0 — Evidence base

Goal: grade the science before building on it. A palamedes multi-lane
retrieval run answers the questions below and writes graded briefs to
`docs/evidence/`. Each brief states its claim, tag, sources, and falsifier.

Questions the run must answer:

1. Supersets versus straight sets: what does the time-saving cost in volume
   load and hypertrophy? Does agonist-antagonist pairing close that gap?
   `[mixed]`
2. Weekly set landmarks per muscle group: where do returns flatten?
   `[mixed]`
3. Stopping at 1-3 reps in reserve versus training to failure: effect on
   hypertrophy, strength, and fatigue cost. `[consensus-leaning]`
4. Frequency: does spreading weekly volume over more sessions help at
   equal volume? `[mixed]`
5. Deloads and auto-regulated rest: is there real evidence, or coach
   folklore? `[mixed, weak]`
6. Behavior change: which interventions move gym adherence, and by how
   much? Self-monitoring, implementation intentions, autonomy support.
   `[consensus for self-monitoring]`
7. Minimum effective dose: how little training keeps or builds muscle?
   `[emerging]`

Falsifier example for question 1: if volume-matched superset studies show a
persistent hypertrophy deficit, the engine defaults to straight sets for
hypertrophy blocks and offers supersets only for time-pressed sessions.

## Phase 1 — Program-design engine

Goal: a deterministic function from constraints to a full routine.
`create_routine.py` already proves the output shape; this phase decides the
inputs and the rules.

Inputs the engine accepts:

- Equipment inventory (bands, dumbbells, bench, bar, nothing).
- Time budget per session and sessions per week.
- Goal: hypertrophy, strength, endurance, or general health.
- User-declared constraints: joints that hurt in range, movements to avoid.
  The engine never diagnoses. Red-flag symptoms route to a professional,
  not to program tweaks. `[speculative: liability boundary]`
- Training history import from Hevy, when the user connects it.

Rules the engine applies:

1. Movement-pattern coverage. Every session hits push, pull, squat or
   hinge, and core. Gaps in the matrix block generation.
   `[consensus as a framework]`
2. Progressive overload. Weekly load, reps, or sets rise within planned
   bounds. `[consensus]`
3. Pairing strategy. The engine picks one per block: agonist-antagonist
   supersets, upper-lower alternation, pre-exhaust, or straight sets. The
   Phase 0 evidence picks the default. `[mixed]`
4. Joint-stress budget. Each session caps total overhead pressing, total
   loaded spinal flexion, and similar stressors, so hard sessions stay
   balanced across the week. `[speculative: coaching heuristics]`
5. Rep-range schemes by goal, with per-exercise overrides.
   `[consensus, wide bands]`
6. Closest-match fallback. When no template matches exactly, the engine
   ranks candidates by movement pattern, muscle group, and equipment,
   then presents the top choices for one-tap confirmation instead of
   failing or silently picking. Timed sets convert to slow-tempo reps
   when the nearest template is rep-based. `[speculative: product bet]`
7. Instruction population. Exercise entries carry the template's
   instructions and images into the routine where the Hevy API exposes
   them, so each movement explains itself inside the app.
   `[speculative: depends on API surface]`

Output: the same JSON payload the current script sends, plus a plain-English
"why this program" block the UI can show.

## Phase 2 — Autoregulation and progression

Goal: make the engine adapt to the lifter instead of running a fixed
spreadsheet.

1. Double progression as the default scheme: add reps within the range,
   then add load. `[consensus as a scheme]`
2. RIR-based effort targets with per-session adjustment.
   `[consensus-leaning]`
3. Deload triggers: performance drop across two sessions, missed-week
   recovery, or user-reported fatigue. Phase 0 decides whether deloads
   survive contact with the evidence. `[mixed, weak]`
4. Progression audit: the engine logs every adjustment it makes and why,
   so a coach or the user can review the decisions.
   `[speculative: design choice]`

## Phase 3 — Behavior-change layer

Goal: coach the person, not just the program. Most training plans fail on
adherence, not on set schemes.

1. Self-monitoring surfaces: streaks, planned-volume charts, and
   session-completion rate from local session marks. Hevy pull of those
   surfaces is deferred. Self-monitoring is the best-supported adherence
   tool in the Phase 0 list. `[consensus]`
2. Implementation intentions: the user writes "after X, I train", and the
   app anchors reminders to that cue. `[emerging-to-consensus]`
3. Streak forgiveness: one missed session never resets the streak. Shame
   framing is out; autonomy-supportive copy is in. Self-determination
   theory research links autonomous motivation to sustained adherence.
   `[consensus in behavioral literature]`
4. Schedule-fit presets: one session-length control (snack, 45 minutes,
   90 minutes) and travel modes. A plan that fits the real week beats an
   optimal plan that gets skipped. `[speculative: product bet]`
5. Adherence analytics: which program features predict session completion
   for this user, fed back into generation. `[emerging]`

## Phase 4 — Live agent

Goal: a conversational layer that reads Hevy history, runs the engine, and
explains itself.

1. Expose the engine and Hevy calls as MCP tools, so any MCP-capable client
   (Gemini CLI, Gemini API function calling, custom chat UI) can drive
   them. The model picks tools; the engine makes program decisions.
2. Self-audit loop in the agent prompt: every recommendation names its
   evidence tag, its source brief, and what would change it. Claims without
   a brief get `[inferred:first-read-only]` treatment and say so.
3. Weekly review flow: the agent reads the week's logged sessions, grades
   adherence and progression, and proposes the next block for approval.

## Phase 5 — Multi-user

Goal: other Hevy users run this on their own accounts.

1. Hevy OAuth developer app via developer.hevyapp.com. Personal API keys
   cannot act on other accounts.
2. Refresh-token storage with encryption at rest; per-user rate limits.
3. The sync service compiles per-user training briefs on a schedule.

## Open problems and risks

- Superset evidence is genuinely mixed. The engine may need per-goal
  defaults that reverse after Phase 0. That is fine; the architecture
  treats program rules as data, so rules can change without a rewrite.
- Behavior-change effect sizes are small in absolute terms. The honest
  claim is "a few percentage points of adherence", not transformation.
- Injury-adjacent features carry liability. The engine edits programs, it
  never assesses injuries. Red-flag copy routes to professionals.
- Hevy API rate limits and template-catalog changes can break matching.
  Template resolution already reports misses; caching and snapshot tests
  are Phase 1 hygiene.

## Anti-goals

- No diet advice, calorie tracking, or weight commentary.
- No shame-based notifications, ever.
- No program changes without a logged reason.
- No medical claims anywhere in the product.
