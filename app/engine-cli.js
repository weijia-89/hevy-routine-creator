'use strict';

/* Node bridge for the browser engine. Reads one JSON request on stdin and
   writes one JSON result on stdout. Program rules stay in engine.js. */

const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8');
const ENGINE = new Function(src + '\nreturn ENGINE;')();

const GENERATE_GOALS = ['hypertrophy', 'strength', 'endurance', 'health', 'maintain'];
const GENERATE_EXPERIENCE = ['novice', 'experienced'];
const GENERATE_AVAILABILITY = ['normal', 'reduced'];

function requireGenerateProgram(input) {
  if (!input.goal || input.sessionsPerWeek == null || !input.experience || !input.availability) {
    throw new Error('generate_program requires goal, sessionsPerWeek, experience, and availability.');
  }
  if (!GENERATE_GOALS.includes(input.goal)) {
    throw new Error('generate_program goal must be one of hypertrophy, strength, endurance, health, maintain.');
  }
  if (!GENERATE_EXPERIENCE.includes(input.experience)) {
    throw new Error('generate_program experience must be novice or experienced.');
  }
  if (!GENERATE_AVAILABILITY.includes(input.availability)) {
    throw new Error('generate_program availability must be normal or reduced.');
  }
  if (!Number.isInteger(input.sessionsPerWeek) || input.sessionsPerWeek < 1 || input.sessionsPerWeek > 6) {
    throw new Error('generate_program sessionsPerWeek must be an integer from 1 to 6.');
  }
}

function requireProgram(args) {
  const error = ENGINE.programError(args && args.program);
  if (error) throw new Error(error);
}

const TOOLS = {
  generate_program: (args) => {
    const input = args || {};
    requireGenerateProgram(input);
    return ENGINE.generateProgram(input);
  },
  audit_program: (args) => { requireProgram(args); return ENGINE.audit(args.program); },
  why_this_program: (args) => { requireProgram(args); return ENGINE.whyThisProgram(args.program); },
  apply_progression: (args) => { requireProgram(args); return ENGINE.applyProgression(args.program); },
  apply_recovery_week: (args) => { requireProgram(args); return ENGINE.applyRecoveryWeek(args.program); },
  apply_fatigue_ease: (args) => { requireProgram(args); return ENGINE.applyFatigueEase(args.program); },
  apply_two_session_drop: (args) => { requireProgram(args); return ENGINE.applyTwoSessionDrop(args.program); },
  apply_missed_week: (args) => { requireProgram(args); return ENGINE.applyMissedWeek(args.program, args.weeksOff); },
  adherence_summary: (args) => { requireProgram(args); return ENGINE.adherenceSummary(args.adherence, args.program); }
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
