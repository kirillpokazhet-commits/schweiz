import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDueQueue,
  computeDeckStats,
  formatIntervalRu,
  getStudyDayKey,
  getStudyDayStartMs,
  previewRatingIntervalDays,
  reviewCard,
} from '../src/utils/srs.ts';
import { computeStreak } from '../src/utils/storage.ts';

// 1. Verify calendar-accurate day key & streak (fixes 00:05 + 09:29 same-day inflation!)
const earlyMorning = new Date(2026, 11, 5, 0, 5, 0).getTime(); // Dec 5, 00:05
const sameDayMorning = new Date(2026, 11, 5, 9, 29, 0).getTime(); // Dec 5, 09:29
const nextMorning = new Date(2026, 11, 6, 8, 30, 0).getTime(); // Dec 6, 08:30

assert.equal(getStudyDayKey(earlyMorning), '2026-12-05');
assert.equal(getStudyDayKey(sameDayMorning), '2026-12-05');
assert.equal(getStudyDayKey(nextMorning), '2026-12-06');

const sameDayStreak = computeStreak(
  {
    '2026-12-05': { exercises: 4, practice: 5, cards: 0, steps: 1 },
  },
  sameDayMorning
);
assert.equal(sameDayStreak.streakDays, 1, 'Activity at 00:05 and 09:29 on Dec 5 must be 1 day, not 2');
assert.equal(sameDayStreak.activeToday, true);

const twoDayStreak = computeStreak(
  {
    '2026-12-04': { exercises: 0, practice: 5, cards: 0, steps: 0 },
    '2026-12-05': { exercises: 0, practice: 0, cards: 10, steps: 0 },
  },
  sameDayMorning
);
assert.equal(twoDayStreak.streakDays, 2);

// 2. Verify 4-rating spaced repetition logic
const sGood1 = reviewCard(undefined, 'good', sameDayMorning);
assert.equal(sGood1.reps, 1);
assert.equal(sGood1.intervalDays, 1);
assert.equal(sGood1.dueAt, getStudyDayStartMs(1, sameDayMorning));
assert.ok(
  sGood1.dueAt <= nextMorning,
  'Card reviewed on Dec 5 (1 day) must be due on Dec 6 morning'
);

const sGood2 = reviewCard(sGood1, 'good', nextMorning);
assert.equal(sGood2.reps, 2);
assert.equal(sGood2.intervalDays, 3);
assert.equal(previewRatingIntervalDays(sGood2, 'good'), 8);
assert.equal(previewRatingIntervalDays(sGood2, 'hard'), 4);
assert.ok(previewRatingIntervalDays(sGood2, 'easy') >= 10);

const sEasyNew = reviewCard(undefined, 'easy', sameDayMorning);
assert.equal(sEasyNew.intervalDays, 4);

const sLapsed = reviewCard(sGood2, 'again', nextMorning);
assert.equal(sLapsed.reps, 0);
assert.equal(sLapsed.intervalDays, 0);
assert.equal(sLapsed.lapses, 1);
assert.equal(sLapsed.dueAt, nextMorning);

assert.equal(formatIntervalRu(1), '1 день');
assert.equal(formatIntervalRu(3), '3 дня');
assert.equal(formatIntervalRu(8), '8 дней');

const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
const srsMap = {
  a: sGood2,
  b: sLapsed,
};
const queue = buildDueQueue(cards, srsMap, { newCardLimit: 1, now: nextMorning });
assert.deepEqual(queue.map((c) => c.id), ['b', 'c']);

const stats = computeDeckStats(cards, srsMap, {
  dailyNewLimit: 1,
  introducedTodayIds: [],
  now: nextMorning,
});
assert.equal(stats.dueReviewCount, 1);
assert.equal(stats.unseenCount, 2);
assert.equal(stats.newTodayRemaining, 1);
assert.equal(stats.dueTodayTotal, 2);
assert.equal(stats.learnedCount, 1);
console.log('✓ Calendar-accurate streak, 4-rating SRS, and daily new limit checks passed');

// 3. Verify built PWA output in dist/
const distDir = path.resolve(process.cwd(), 'dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
assert.ok(html.includes('manifest.webmanifest'), 'dist/index.html must reference manifest.webmanifest');
assert.ok(html.includes('./icons/apple-touch-icon-180.png'));

const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.lang, 'ru');

const hasMaskable = manifest.icons.some((i) => String(i.purpose).includes('maskable'));
assert.ok(hasMaskable, 'Manifest must include a dedicated maskable icon');

for (const icon of manifest.icons) {
  const iconRel = icon.src.replace(/^\.\//, '');
  const iconFull = path.join(distDir, iconRel);
  assert.ok(fs.existsSync(iconFull), `Missing icon in dist: ${iconRel}`);
  assert.ok(fs.statSync(iconFull).size > 100, `Icon too small: ${iconRel}`);
}

const assetMatches = [...html.matchAll(/\.\/(assets\/[^"]+)/g)].map((m) => m[1]);
assert.ok(assetMatches.length >= 2, 'Expected bundled JS and CSS assets in dist/index.html');
for (const asset of assetMatches) {
  assert.ok(fs.existsSync(path.join(distDir, asset)), `Missing asset in dist: ${asset}`);
}

const swPath = path.join(distDir, 'sw.js');
assert.ok(fs.existsSync(swPath), 'Missing Workbox sw.js in dist/');
const swContent = fs.readFileSync(swPath, 'utf8');
for (const asset of assetMatches) {
  assert.ok(swContent.includes(asset), `Workbox sw.js must precache bundled asset: ${asset}`);
}
assert.ok(
  swContent.includes('data/lessons/index.json'),
  'Workbox sw.js must precache data/lessons/index.json'
);

const index = JSON.parse(
  fs.readFileSync(path.join(distDir, 'data/lessons/index.json'), 'utf8')
);
for (const meta of index.lessons.filter((l) => l.status === 'available')) {
  const lessonRel = `data/lessons/${meta.file}`;
  assert.ok(fs.existsSync(path.join(distDir, lessonRel)), `Missing ${lessonRel} in dist/`);
  assert.ok(swContent.includes(lessonRel), `Workbox sw.js must precache ${lessonRel}`);
}

console.log('✓ All built PWA files, Workbox precache entries, icons, and lesson JSONs verified');
