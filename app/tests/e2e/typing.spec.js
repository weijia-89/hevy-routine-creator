'use strict';

const { test, expect } = require('playwright/test');

const field = (page, label) => page.locator('#program-area').getByLabel(label, { exact: label !== 'Exercise name' }).first();
const chestTotal = page => page.getByRole('row', { name: /chest/i }).getByRole('cell').first();
const saved = page => page.evaluate(() =>
  JSON.parse(localStorage.getItem('hevy-routine-designer:program')).sessions[0].exercises[0]);

const program = sets => JSON.stringify({
  format: 'hevy-routine-program/1', name: 'Typing', goal: 'hypertrophy', sessionsPerWeek: 1,
  experience: 'experienced', availability: 'normal', olderFloor: true, failureOptIn: false, priorityMuscle: '',
  sessions: [{
    name: 'Day A',
    exercises: [{
      name: 'Bench', pattern: 'push', muscle: 'chest', synergists: [], compound: true,
      sets, repMin: 6, repMax: 10, unit: 'reps', rir: 1, pair: null
    }]
  }]
});
const importProgram = (page, sets) => page.locator('#import-file').setInputFiles(
  { name: 'program.json', mimeType: 'application/json', buffer: Buffer.from(program(sets)) });

const retype = async (page, label, keys) => {
  await field(page, label).click();
  await page.keyboard.press('End');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type(keys);
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await importProgram(page, 5);
  await expect(field(page, 'Sets')).toHaveValue('5');
});

test('typed numbers stay as typed in every number field and are saved', async ({ page }) => {
  for (const [label, key, keys] of [['Sets', 'sets', '10'], ['Reps to', 'repMax', '15'], ['Reps from', 'repMin', '12']]) {
    await retype(page, label, keys);
    await expect(field(page, label)).toHaveValue(keys);
    expect((await saved(page))[key]).toBe(Number(keys));
  }
  await expect(chestTotal(page)).toHaveText('10');
});

test('an emptied field keeps the last valid value in the program and shows it again on blur', async ({ page }) => {
  for (const [label, key, value] of [['Sets', 'sets', '5'], ['Reps from', 'repMin', '6'], ['Reps to', 'repMax', '10'], ['Exercise name', 'name', 'Bench']]) {
    await field(page, label).fill('');
    await expect(field(page, label)).toHaveValue('');
    expect(String((await saved(page))[key])).toBe(value);
    await field(page, label).blur();
    await expect(field(page, label)).toHaveValue(value);
    expect(String((await saved(page))[key])).toBe(value);
  }
  await retype(page, 'Sets', '-');
  await field(page, 'Sets').blur();
  await expect(field(page, 'Sets')).toHaveValue('5');
});

test('an out-of-range number is brought into range on blur, never saved out of range', async ({ page }) => {
  for (const [typed, kept] of [['15', 10], ['0', 1]]) {
    await retype(page, 'Sets', typed);
    await expect(field(page, 'Sets')).toHaveValue(typed);
    expect((await saved(page)).sets).toBe(kept);
    await field(page, 'Sets').blur();
    await expect(field(page, 'Sets')).toHaveValue(String(kept));
  }
});

test('a rep range typed left to right lands as typed', async ({ page }) => {
  for (const [from, to] of [['12', '15'], ['3', '5'], ['20', '30']]) {
    await retype(page, 'Reps from', from);
    await retype(page, 'Reps to', to);
    await field(page, 'Reps to').blur();
    await expect(field(page, 'Reps from')).toHaveValue(from);
    await expect(field(page, 'Reps to')).toHaveValue(to);
    const ex = await saved(page);
    expect([ex.repMin, ex.repMax]).toEqual([Number(from), Number(to)]);
  }
});

test('Tab moves on to the next field after an edit', async ({ page }) => {
  await retype(page, 'Sets', '6');
  await page.keyboard.press('Tab');
  await expect(field(page, 'Reps from')).toBeFocused();
});

test('an import while a field is focused is not overwritten by that field', async ({ page }) => {
  await retype(page, 'Sets', '15');
  await importProgram(page, 3);
  await expect(field(page, 'Sets')).toHaveValue('3');
  expect((await saved(page)).sets).toBe(3);
  await field(page, 'Sets').blur();
  expect((await saved(page)).sets).toBe(3);
});
