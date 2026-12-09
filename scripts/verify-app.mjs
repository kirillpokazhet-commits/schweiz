import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDueQueue,
  computeDeckStats,
  formatIntervalRu,
  formatIntervalShortRu,
  getStudyDayKey,
  getStudyDayStartMs,
  previewRatingIntervalDays,
  reviewCard,
} from '../src/utils/srs.ts';
import {
  computeStreak,
  createEmptyState,
  exportStorageJson,
  importStorageJson,
  markBackupSaved,
  markLessonWordStatus,
  markPracticeCompleted,
  markPracticeMistake,
  resetAllAnki,
  resetAllProgress,
  resetLessonAllProgress,
  resetLessonWords,
  updateSettings,
} from '../src/utils/storage.ts';
import { TRANSLATED_LOCALES, allowsMissingFiles } from './locale-config.mjs';

// 1. Verify calendar-accurate day key & streak (no same-day inflation)
const earlyMorning = new Date(2026, 11, 5, 0, 5, 0).getTime(); // Dec 5, 00:05
const sameDayMorning = new Date(2026, 11, 5, 9, 29, 0).getTime(); // Dec 5, 09:29
const nextMorning = new Date(2026, 11, 6, 8, 30, 0).getTime(); // Dec 6, 08:30

assert.equal(getStudyDayKey(earlyMorning), '2026-12-05');
assert.equal(getStudyDayKey(earlyMorning, 5), '2026-12-04', '00:05 with 05:00 cutoff belongs to previous day');
assert.equal(getStudyDayKey(sameDayMorning, 5), '2026-12-05', '09:29 with 05:00 cutoff belongs to current day');
assert.equal(getStudyDayKey(sameDayMorning), '2026-12-05');
assert.equal(getStudyDayKey(nextMorning), '2026-12-06');

const lateNightCutoffStreak = computeStreak(
  {
    '2026-12-04': { practice: 5, cards: 0, steps: 0 },
  },
  earlyMorning,
  5
);
assert.equal(lateNightCutoffStreak.activeToday, true, 'Late night study at 00:05 with 05:00 cutoff stays active');
assert.equal(lateNightCutoffStreak.streakDays, 1);
assert.equal(lateNightCutoffStreak.totalActiveDays, 1);

const sameDayStreak = computeStreak(
  {
    '2026-12-05': { practice: 5, cards: 0, steps: 1 },
  },
  sameDayMorning
);
assert.equal(sameDayStreak.streakDays, 1, 'Activity at 00:05 and 09:29 on Dec 5 must be 1 day');
assert.equal(sameDayStreak.activeToday, true);

const twoDayStreak = computeStreak(
  {
    '2026-12-04': { practice: 5, cards: 0, steps: 0 },
    '2026-12-05': { practice: 0, cards: 10, steps: 0 },
  },
  sameDayMorning
);
assert.equal(twoDayStreak.streakDays, 2);

// 2. Verify fixed SM-2 spaced repetition logic (good keeps ease neutral!)
const sGood1 = reviewCard(undefined, 'good', sameDayMorning);
assert.equal(sGood1.reps, 1);
assert.equal(sGood1.intervalDays, 1);
assert.equal(sGood1.ease, 2.5, 'SM-2 rating "good" must keep ease neutral (2.5)');
assert.equal(sGood1.dueAt, getStudyDayStartMs(1, sameDayMorning));
assert.ok(
  sGood1.dueAt <= nextMorning,
  'Card reviewed on Dec 5 (1 day) must be due on Dec 6 morning'
);

const sGood2 = reviewCard(sGood1, 'good', nextMorning);
assert.equal(sGood2.reps, 2);
assert.equal(sGood2.intervalDays, 3);
assert.equal(sGood2.ease, 2.5, 'Repeated "good" must NOT inflate ease');
assert.equal(previewRatingIntervalDays(sGood2, 'good'), 8);
assert.equal(previewRatingIntervalDays(sGood2, 'hard'), 4);
assert.ok(previewRatingIntervalDays(sGood2, 'easy') >= 10);

const sHard = reviewCard(sGood2, 'hard', nextMorning);
assert.ok(sHard.ease < 2.5, 'Rating "hard" should decrease ease');

const sEasyNew = reviewCard(undefined, 'easy', sameDayMorning);
assert.equal(sEasyNew.intervalDays, 4);
assert.ok(sEasyNew.ease > 2.5, 'Rating "easy" should increase ease');

const sLapsed = reviewCard(sGood2, 'again', nextMorning);
assert.equal(sLapsed.reps, 0);
assert.equal(sLapsed.intervalDays, 0);
assert.equal(sLapsed.lapses, 1);
assert.equal(sLapsed.dueAt, nextMorning);

assert.equal(formatIntervalRu(1), '1 день');
assert.equal(formatIntervalRu(3), '3 дня');
assert.equal(formatIntervalRu(8), '8 дней');
assert.equal(formatIntervalRu(3, 'uk'), '3 дні');
assert.equal(formatIntervalRu(8, 'uk'), '8 днів');
assert.equal(formatIntervalRu(0, 'uk'), 'зараз');
assert.equal(formatIntervalRu(0, 'en'), 'now');
assert.equal(formatIntervalRu(1, 'en'), '1 day');
assert.equal(formatIntervalRu(8, 'en'), '8 days');
assert.equal(formatIntervalShortRu(8, 'en'), '8 d');
assert.equal(formatIntervalRu(0, 'it'), 'ora');
assert.equal(formatIntervalRu(1, 'it'), '1 giorno');
assert.equal(formatIntervalRu(8, 'it'), '8 giorni');
assert.equal(formatIntervalShortRu(8, 'it'), '8 g');

// 3. Verify due reviews ALWAYS come before unseen cards regardless of card order
const cards = [{ id: 'unseen-1' }, { id: 'future-1' }, { id: 'due-1' }, { id: 'unseen-2' }];
const srsMap = {
  'future-1': sGood2,
  'due-1': sLapsed,
};
const queue = buildDueQueue(cards, srsMap, { newCardLimit: 1, now: nextMorning });
assert.deepEqual(
  queue.map((c) => c.id),
  ['due-1', 'unseen-1'],
  'Due review card must precede unseen cards'
);

// 4. Verify global daily new limit consistency across lessons
const stats = computeDeckStats(cards, srsMap, {
  dailyNewLimit: 3,
  introducedTodayIds: ['other-lesson-1', 'other-lesson-2'],
  now: nextMorning,
});
assert.equal(stats.dueReviewCount, 1);
assert.equal(stats.unseenCount, 2);
assert.equal(
  stats.newTodayRemaining,
  1,
  'Global daily new limit must count cards introduced in other lessons today'
);
assert.equal(stats.dueTodayTotal, 2);
assert.equal(stats.learnedCount, 1);

// 5. Verify storage v5: per-lesson words are 100% decoupled from Global Anki, and practice mistakes behave properly
let state = createEmptyState();
assert.equal(state.version, 5);
state = markLessonWordStatus(state, 8, 'l08-spital', true);
assert.deepEqual(state.lessonProgress[8].knownWordIds, ['l08-spital']);
assert.equal(Object.keys(state.srsCards).length, 0, 'Lesson words must NOT mutate Global Anki srsCards');
assert.equal(Object.keys(state.dailyNewLog).length, 0, 'Lesson words must NOT mutate Global Anki dailyNewLog');

state = resetLessonWords(state, 8);
assert.deepEqual(state.lessonProgress[8].knownWordIds, []);

state = markPracticeCompleted(state, 8, 'l08-p-01');
assert.ok(state.lessonProgress[8].practiceCompletedIds.includes('l08-p-01'));
state = markPracticeMistake(state, 8, 'l08-p-01');
assert.ok(!state.lessonProgress[8].practiceCompletedIds.includes('l08-p-01'));
assert.ok(state.lessonProgress[8].practiceMistakenIds.includes('l08-p-01'));
// Retry solved inside same practice session keeps mistake flag AND persists completion across reload
state = markPracticeCompleted(state, 8, 'l08-p-01', { clearMistake: false });
assert.ok(state.lessonProgress[8].practiceCompletedIds.includes('l08-p-01'));
assert.ok(state.lessonProgress[8].practiceMistakenIds.includes('l08-p-01'));
const reloaded = importStorageJson(exportStorageJson(state));
assert.ok(
  reloaded.lessonProgress[8].practiceCompletedIds.includes('l08-p-01'),
  'Completed practice exercise must survive reload even when still flagged in practiceMistakenIds'
);
assert.ok(reloaded.lessonProgress[8].practiceMistakenIds.includes('l08-p-01'));
state = markPracticeCompleted(state, 8, 'l08-p-01', { clearMistake: true });
assert.ok(state.lessonProgress[8].practiceCompletedIds.includes('l08-p-01'));
assert.ok(!state.lessonProgress[8].practiceMistakenIds.includes('l08-p-01'));

// Verify settings updates, backup timestamp, and targeted resets preserve user settings
assert.equal(state.settings.uiLang, 'ru', 'Default uiLang must be ru');
assert.equal(state.settings.speechEngine, 'swiss', 'Default speechEngine must be swiss (Katja)');
state = updateSettings(state, {
  uiLang: 'uk',
  speechEngine: 'system',
  speechLang: 'de-DE',
  speechRate: 0.7,
  cardDirection: 'mixed',
  autoSpeakCards: true,
  dayCutoffHour: 5,
  colorizeArticles: false,
});
assert.equal(state.settings.uiLang, 'uk');
{
  const enState = importStorageJson(exportStorageJson(updateSettings(state, { uiLang: 'en' })));
  assert.equal(enState.settings.uiLang, 'en', 'uiLang en must survive backup round-trip');
  assert.deepEqual(
    computeStreak({}, Date.now(), 0, 'en').weekDays.map((d) => d.label),
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  );
  const itState = importStorageJson(exportStorageJson(updateSettings(state, { uiLang: 'it' })));
  assert.equal(itState.settings.uiLang, 'it', 'uiLang it must survive backup round-trip');
  assert.deepEqual(
    computeStreak({}, Date.now(), 0, 'it').weekDays.map((d) => d.label),
    ['Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa', 'Do']
  );
}
assert.equal(state.settings.speechEngine, 'system');
assert.equal(state.settings.speechLang, 'de-DE');
assert.equal(state.settings.speechRate, 0.7);
assert.equal(state.settings.cardDirection, 'mixed');
assert.equal(state.settings.autoSpeakCards, true);
assert.equal(state.settings.dayCutoffHour, 5);
assert.equal(state.settings.colorizeArticles, false);

state = markBackupSaved(state, sameDayMorning);
assert.equal(state.lastBackupAt, sameDayMorning);

state = resetLessonAllProgress(state, 8);
assert.equal(state.lessonProgress[8], undefined);

state = resetAllAnki({ ...state, srsCards: { a: sGood1 }, dailyNewLog: { '2026-12-05': ['a'] } });
assert.equal(Object.keys(state.srsCards).length, 0);
assert.equal(Object.keys(state.dailyNewLog).length, 0);

state = resetAllProgress(state);
assert.equal(state.settings.speechRate, 0.7, 'resetAllProgress must preserve user settings');
assert.equal(state.settings.dayCutoffHour, 5, 'resetAllProgress must preserve dayCutoffHour');

console.log('✓ Calendar streak, SM-2 neutrality, global daily cap, and v5 storage invariants passed');

// 6. Verify built PWA output in dist/
const distDir = path.resolve(process.cwd(), 'dist');
const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
assert.ok(html.includes('manifest.webmanifest'), 'dist/index.html must reference manifest.webmanifest');
assert.ok(html.includes('./icons/apple-touch-icon-180.png'));
assert.ok(html.includes('content="#FFFFFF"'), 'theme-color must match pure white canvas #FFFFFF');

const manifest = JSON.parse(fs.readFileSync(path.join(distDir, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.lang, 'ru');
assert.equal(manifest.theme_color, '#FFFFFF');
assert.equal(manifest.background_color, '#FFFFFF');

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

// Verify font subsetting (no Greek / Vietnamese bloat)
const builtAssets = fs.readdirSync(path.join(distDir, 'assets'));
assert.ok(
  !builtAssets.some((f) => /greek|vietnamese/i.test(f)),
  'Greek/Vietnamese font subsets must not be bundled in dist/assets/'
);

// Verify schema JSON is NOT shipped in dist/data/
assert.ok(
  !fs.existsSync(path.join(distDir, 'data/lessons/lesson.schema.json')),
  'lesson.schema.json should not be shipped to dist/data/lessons/'
);

// Verify renamed alpine lake photo exists
assert.ok(
  fs.existsSync(path.join(distDir, 'photos/swiss-oeschinensee.jpg')),
  'Missing photos/swiss-oeschinensee.jpg in dist/'
);

const swPath = path.join(distDir, 'sw.js');
assert.ok(fs.existsSync(swPath), 'Missing Workbox sw.js in dist/');
const swContent = fs.readFileSync(swPath, 'utf8');

// Verify ZERO duplicate URLs in Workbox precache manifest
const precacheUrls = [...swContent.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]);
assert.ok(precacheUrls.length > 0, 'Workbox sw.js must contain precache entries');
const uniquePrecacheUrls = new Set(precacheUrls);
assert.equal(
  uniquePrecacheUrls.size,
  precacheUrls.length,
  `Duplicate URLs found in Workbox precache manifest: ${precacheUrls.filter((u, i) => precacheUrls.indexOf(u) !== i).join(', ')}`
);

for (const asset of assetMatches) {
  assert.ok(swContent.includes(asset), `Workbox sw.js must precache bundled asset: ${asset}`);
}
assert.ok(
  swContent.includes('data/lessons/index.json'),
  'Workbox sw.js must precache data/lessons/index.json'
);
assert.ok(
  swContent.includes('photos/swiss-oeschinensee.jpg'),
  'Workbox sw.js must precache photos/swiss-oeschinensee.jpg'
);
assert.ok(
  fs.existsSync(path.join(distDir, 'audio/katja/manifest.json')),
  'Missing audio/katja/manifest.json in dist/'
);
assert.ok(
  !fs.existsSync(path.join(distDir, 'audio/leni')),
  'Old audio/leni directory must not be shipped in dist/'
);
assert.ok(
  swContent.includes('audio/katja/manifest.json'),
  'Workbox sw.js must precache audio/katja/manifest.json'
);
assert.ok(
  swContent.includes('audio-katja-v1'),
  'Workbox sw.js must configure runtime CacheFirst caching for Katja MP3 audio'
);
assert.ok(
  !precacheUrls.some((u) => u.endsWith('.mp3')),
  'MP3 audio files must be runtime-cached, not bloated into Workbox precache'
);
assert.ok(
  fs.existsSync(path.join(distDir, 'release-notes.json')),
  'Missing release-notes.json in dist/'
);
assert.ok(
  !uniquePrecacheUrls.has('release-notes.json'),
  'release-notes.json must not be precached so update banners fetch fresh incoming notes'
);
const releaseNotes = JSON.parse(
  fs.readFileSync(path.join(distDir, 'release-notes.json'), 'utf8')
);
for (const lang of ['ru', ...TRANSLATED_LOCALES]) {
  assert.ok(
    typeof releaseNotes?.notes?.[lang] === 'string' && releaseNotes.notes[lang].trim().length > 0,
    `release-notes.json must contain a non-empty note for locale "${lang}"`
  );
}

const index = JSON.parse(
  fs.readFileSync(path.join(distDir, 'data/lessons/index.json'), 'utf8')
);
for (const meta of index.lessons.filter((l) => l.status === 'available')) {
  const lessonRel = `data/lessons/${meta.file}`;
  assert.ok(fs.existsSync(path.join(distDir, lessonRel)), `Missing ${lessonRel} in dist/`);
  assert.ok(swContent.includes(lessonRel), `Workbox sw.js must precache ${lessonRel}`);
  const spanishRel = `data/lessons/es/${meta.file}`;
  assert.ok(fs.existsSync(path.join(distDir, spanishRel)), `Missing ${spanishRel} in dist/`);
  assert.ok(uniquePrecacheUrls.has(spanishRel), `Workbox sw.js must precache ${spanishRel}`);
  const enRel = `data/lessons/en/${meta.file}`;
  if (!allowsMissingFiles('en') || fs.existsSync(path.resolve(process.cwd(), enRel))) {
    assert.ok(fs.existsSync(path.join(distDir, enRel)), `Missing ${enRel} in dist/`);
    assert.ok(uniquePrecacheUrls.has(enRel), `Workbox sw.js must precache ${enRel}`);
  }
  const itRel = `data/lessons/it/${meta.file}`;
  if (!allowsMissingFiles('it') || fs.existsSync(path.resolve(process.cwd(), itRel))) {
    assert.ok(fs.existsSync(path.join(distDir, itRel)), `Missing ${itRel} in dist/`);
    assert.ok(uniquePrecacheUrls.has(itRel), `Workbox sw.js must precache ${itRel}`);
  }
}

for (const locale of TRANSLATED_LOCALES) {
  const locIndexRel = `data/lessons/${locale}/index.json`;
  if (fs.existsSync(path.resolve(process.cwd(), locIndexRel))) {
    assert.ok(fs.existsSync(path.join(distDir, locIndexRel)), `Missing ${locIndexRel} in dist/`);
    assert.ok(swContent.includes(locIndexRel), `Workbox sw.js must precache ${locIndexRel}`);
  }
}

console.log(
  `✓ All built PWA files, ${precacheUrls.length} unique Workbox precache entries, subsetted fonts, icons, and lesson JSONs verified`
);
