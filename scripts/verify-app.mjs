import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDueQueue,
  computeDeckStats,
  formatIntervalRu,
  previewKnowIntervalDays,
  reviewCard,
} from '../src/utils/srs.ts';

// 1. Verify SM-2 SRS logic
const now = 1_700_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

let s1 = reviewCard(undefined, 'know', now);
assert.equal(s1.reps, 1);
assert.equal(s1.intervalDays, 1);
assert.equal(s1.dueAt, now + 1 * DAY);

let s2 = reviewCard(s1, 'know', now + DAY);
assert.equal(s2.reps, 2);
assert.equal(s2.intervalDays, 3);
assert.equal(previewKnowIntervalDays(s2), 8);

let s3 = reviewCard(s2, 'know', now + 4 * DAY);
assert.equal(s3.reps, 3);
assert.equal(s3.intervalDays, 8);

const lapsed = reviewCard(s3, 'again', now + 11 * DAY);
assert.equal(lapsed.reps, 0);
assert.equal(lapsed.intervalDays, 0);
assert.equal(lapsed.lapses, 1);
assert.equal(lapsed.dueAt, now + 11 * DAY);

assert.equal(formatIntervalRu(1), '1 день');
assert.equal(formatIntervalRu(3), '3 дня');
assert.equal(formatIntervalRu(8), '8 дней');

const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const srsMap = {
  a: s3, // due at now + 12d
  b: lapsed, // due at now + 11d
};
const queueDay11 = buildDueQueue(cards, srsMap, now + 11 * DAY);
assert.deepEqual(
  queueDay11.map((c) => c.id),
  ['b', 'c'],
  'Due review card should precede new card; future card should be excluded'
);

const queueDay12 = buildDueQueue(cards, srsMap, now + 12 * DAY);
assert.deepEqual(
  queueDay12.map((c) => c.id),
  ['b', 'a', 'c'],
  'Older due review card (b) precedes newer due review card (a) and new card (c)'
);

const stats = computeDeckStats(cards, srsMap, now + 11 * DAY);
assert.deepEqual(stats, {
  total: 3,
  newCount: 1,
  dueReviewCount: 1,
  dueTotal: 2,
  learnedCount: 1,
});
console.log('✓ SRS SM-2 logic and queue checks passed');

// 2. Verify Lesson 8 exercise distribution and Swiss spelling
const lesson8 = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'data/lessons/lesson-8.json'), 'utf8')
);
assert.equal(lesson8.exercises.length, 50);
const byType = lesson8.exercises.reduce((acc, ex) => {
  acc[ex.type] = (acc[ex.type] || 0) + 1;
  return acc;
}, {});
assert.ok(byType.choice > 0 && byType.cloze > 0 && byType.builder > 0 && byType.match > 0);
console.log('✓ Exercise type breakdown:', byType);

// Verify no accidental ß outside explicit Swiss-rule contrasts in l8-ex-26 and l8-ex-48
for (const ex of lesson8.exercises) {
  if (ex.id === 'l8-ex-26' || ex.id === 'l8-ex-48') continue;
  const serialized = JSON.stringify(ex);
  assert.equal(serialized.includes('ß'), false, `Unexpected ß in ${ex.id}`);
}
for (const card of lesson8.cards) {
  assert.equal(JSON.stringify(card).includes('ß'), false, `Unexpected ß in card ${card.id}`);
}
console.log('✓ Swiss orthography (ss instead of ß) verified across exercises & cards');

// 3. Verify all PWA assets referenced by dist/index.html, dist/manifest.webmanifest, and dist/sw.js exist in dist/
const distDir = path.resolve(process.cwd(), 'dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
assert.ok(html.includes('./manifest.webmanifest'));
assert.ok(html.includes('./icons/apple-touch-icon-180.png'));

const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.lang, 'ru');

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

assert.ok(fs.existsSync(path.join(distDir, 'sw.js')));
assert.ok(fs.existsSync(path.join(distDir, 'data/lessons/index.json')));
assert.ok(fs.existsSync(path.join(distDir, 'data/lessons/lesson-8.json')));

console.log('✓ All built PWA files, manifest icons, assets, SW, and JSON files verified in dist/');
