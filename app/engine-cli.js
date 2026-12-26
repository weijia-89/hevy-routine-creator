'use strict';

/* Node bridge for the browser engine. Reads one JSON request on stdin and
   writes one JSON result on stdout. Program rules stay in engine.js. */

const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
const ENGINE = new Function(src + '\nreturn ENGINE;')();

const TOOLS = {
  generate_program: (args) => {
    const input = args || {};
    if (!input.goal || input.sessionsPerWeek == null || !input.experience || !input.availability) {
      throw new Error('generate_program requires goal, sessionsPerWeek, experience, and availability.');
    }
    return ENGINE.generateProgram(input);
  },
  audit_program: (args) => ENGINE.audit(args.program),
  why_this_program: (args) => ENGINE.whyThisProgram(args.program),
  apply_progression: (args) => ENGINE.applyProgression(args.program),
  apply_recovery_week: (args) => ENGINE.applyRecoveryWeek(args.program),
  apply_fatigue_ease: (args) => ENGINE.applyFatigueEase(args.program),
  apply_two_session_drop: (args) => ENGINE.applyTwoSessionDrop(args.program),
  apply_missed_week: (args) => ENGINE.applyMissedWeek(args.program, args.weeksOff),
  adherence_summary: (args) => ENGINE.adherenceSummary(args.adherence, args.program)
};

function readStdin() {
  return fs.readFileSync(0, 'utf8');
}

function main() {
  let req;
  try {
    req = JSON.parse(readStdin() || '{}');
  } catch (err) {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Request must be JSON.' }));
    process.exit(1);
  }
  const fn = TOOLS[req.tool];
  if (!fn) {
    process.stdout.write(JSON.stringify({ ok: false, error: 'Unknown engine tool.' }));
    process.exit(1);
  }
  try {
    const result = fn(req.arguments || {});
    process.stdout.write(JSON.stringify({ ok: true, result }));
  } catch (err) {
    process.stdout.write(JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) }));
    process.exit(1);
  }
}

main();
