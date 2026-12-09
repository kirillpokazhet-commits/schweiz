import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { TRANSLATED_LOCALES, STRICT_LOCALES, allowsMissingFiles } from './locale-config.mjs';

const rootDir = process.cwd();
const dataDir = path.resolve(rootDir, 'data', 'lessons');
const publicDir = path.resolve(rootDir, 'public');
const indexPath = path.join(dataDir, 'index.json');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

const ALLOWED_PAYLOAD_KEYS = new Set([
  'id',
  'insights',
  'cheatsheet',
  'steps',
  'exercises',
  'practiceTopics',
  'practiceExercises',
  'cards',
]);
const ALLOWED_SECTIONS = new Set(['Foto', 'A', 'B', 'C', 'D', 'E']);
const ALLOWED_ARTICLES = new Set(['der', 'die', 'das', 'die (Pl.)', null]);
const ALLOWED_POS = new Set(['noun', 'verb', 'adj', 'adv', 'prep', 'pron', 'phrase']);
const REDUNDANT_NOTES = new Set(['прилаг.', 'наречие', 'глагол', 'сущ.', 'фраза']);
const GERMAN_ESZETT_RE = /[A-Za-zÄÖÜäöü]ß|ß[A-Za-zÄÖÜäöü]/;
const REDUNDANT_SWISS_RU_RE = /\((?:CH|в CH|швейц)[^)]*\)/i;
const PAGE_REF_RE = /\b(?:KB|AB|LWS)\s*стр\.|\bстр\.\s*\d+|\bупр\.\s*\d\S*/i;
const GENDER_BRACKET_RE = /[а-яё]\((?:а|лась|ась|о)\)/i;
const BUREAUCRACY_RE =
  /\b(?:данный|данного|данному|данном|данная|данной|является|являются|осуществлять|осуществляется|в рамках|необходимо отметить|в данный момент|выражается|употреблён|употреблен)\b/i;

if (!Array.isArray(index.lessons) || index.lessons.length === 0) {
  throw new Error('index.json must contain a non-empty lessons array');
}

const seenLessonIds = new Set();
for (const meta of index.lessons) {
  if (!Number.isInteger(meta.id) || meta.id < 1 || meta.id > 14 || seenLessonIds.has(meta.id)) {
    throw new Error(`Invalid or duplicate lesson id in index.json: ${meta.id}`);
  }
  seenLessonIds.add(meta.id);
  if (meta.level !== 'A1.1' && meta.level !== 'A1.2') {
    throw new Error(`Invalid level "${meta.level}" for lesson ${meta.id}`);
  }
  if (!meta.titleDe?.trim() || !meta.titleRu?.trim() || !meta.subtitleRu?.trim()) {
    throw new Error(`Incomplete catalog metadata for lesson ${meta.id}`);
  }
  if (!Array.isArray(meta.goalsRu) || meta.goalsRu.length === 0) {
    throw new Error(`Missing goalsRu for lesson ${meta.id} in index.json`);
  }
  if (meta.coverImage) {
    const relCover = meta.coverImage.replace(/^\.\//, '');
    const coverPath = path.join(publicDir, relCover);
    if (!fs.existsSync(coverPath)) {
      throw new Error(`Missing coverImage "${meta.coverImage}" in public/ for lesson ${meta.id}`);
    }
  }
}

const available = index.lessons.filter((l) => l.status === 'available');
if (available.length === 0) {
  throw new Error('At least one lesson must have status "available"');
}

const globalExIds = new Set();
const globalCardIds = new Set();
const globalNounSwissFlags = new Map();

function assertEditorialHygiene(str, context) {
  if (typeof str !== 'string' || !str) return;
  for (const line of str.split('\n')) {
    const bolds = line.match(/\*\*(?:(?!\*\*).)+\*\*/g) || [];
    for (const b of bolds) {
      if (b.includes('`')) {
        throw new Error(`Editorial violation (backticks inside bold) in ${context}: "${b}"`);
      }
    }
  }
  const pageMatch = str.match(PAGE_REF_RE);
  if (pageMatch) {
    throw new Error(`Editorial violation (textbook page/exercise ref) in ${context}: "${pageMatch[0]}"`);
  }
  const genderMatch = str.match(GENDER_BRACKET_RE);
  if (genderMatch) {
    throw new Error(`Editorial violation (gender bracket) in ${context}: "${genderMatch[0]}"`);
  }
  const burMatch = str.match(BUREAUCRACY_RE);
  if (burMatch) {
    throw new Error(`Editorial violation (bureaucracy word) in ${context}: "${burMatch[0]}"`);
  }
}

function assertNoZeroWidth(str, context) {
  if (typeof str === 'string' && str.includes('\u200B')) {
    throw new Error(`Zero-width space (\\u200B) found in ${context}`);
  }
}

function assertNoGermanEszett(str, context) {
  if (typeof str === 'string' && GERMAN_ESZETT_RE.test(str)) {
    throw new Error(`Swiss orthography violation (German word with ß) in ${context}: "${str}"`);
  }
}

function multisetContains(pool, target) {
  const counts = new Map();
  for (const tok of pool) {
    counts.set(tok, (counts.get(tok) ?? 0) + 1);
  }
  for (const tok of target) {
    const left = counts.get(tok) ?? 0;
    if (left <= 0) return false;
    counts.set(tok, left - 1);
  }
  return true;
}

function exerciseFingerprint(ex) {
  if (ex.type === 'choice') {
    return `choice:${ex.contextDe ?? ''}|${ex.options.join('|')}`;
  }
  if (ex.type === 'dialogue') {
    return `dialogue:${ex.speakerLineDe}|${ex.options[ex.correctIndex]}`;
  }
  if (ex.type === 'cloze') {
    return `cloze:${ex.parts.join('___')}|${ex.answers.join('|')}`;
  }
  if (ex.type === 'builder') {
    return `builder:${ex.correctTokens.join(' ')}`;
  }
  if (ex.type === 'match') {
    return `match:${ex.pairs.map((p) => `${p.left}=${p.right}`).sort().join('|')}`;
  }
  return ex.id;
}

function validateExercise(
  ex,
  { pad2, stepIds, practiceTopicIds, requirePracticeTopic, seenFingerprints }
) {
  if (!ex.id || globalExIds.has(ex.id)) {
    throw new Error(`Duplicate or missing exercise id: ${ex.id}`);
  }
  const idPattern = requirePracticeTopic
    ? new RegExp(`^l${pad2}-p-\\d{2}$`)
    : new RegExp(`^l${pad2}-s[1-9]-\\d{2}$`);
  if (!idPattern.test(ex.id)) {
    throw new Error(`Exercise id "${ex.id}" does not match required pattern ${idPattern}`);
  }
  globalExIds.add(ex.id);

  assertNoZeroWidth(JSON.stringify(ex), `exercise ${ex.id}`);

  if (!ex.stepId || !stepIds.has(ex.stepId)) {
    throw new Error(`Exercise ${ex.id} has invalid stepId "${ex.stepId}"`);
  }
  if (requirePracticeTopic && (!ex.practiceTopicId || !practiceTopicIds.has(ex.practiceTopicId))) {
    throw new Error(`Practice exercise ${ex.id} has invalid practiceTopicId "${ex.practiceTopicId}"`);
  }
  if (!ex.explanationRu?.trim()) {
    throw new Error(`Missing explanationRu in ${ex.id}`);
  }
  assertNoGermanEszett(ex.explanationRu, `${ex.id}.explanationRu`);
  assertEditorialHygiene(ex.explanationRu, `${ex.id}.explanationRu`);
  assertEditorialHygiene(ex.promptRu, `${ex.id}.promptRu`);
  assertEditorialHygiene(ex.hintRu, `${ex.id}.hintRu`);
  assertEditorialHygiene(ex.situationRu, `${ex.id}.situationRu`);

  const allowDistractorEszett = Boolean(ex.allowEszettInDistractors);

  if (ex.type === 'choice' || ex.type === 'dialogue') {
    if (!Array.isArray(ex.options) || ex.options.length < 2) {
      throw new Error(`Invalid options array in ${ex.id}`);
    }
    if (typeof ex.correctIndex !== 'number' || !ex.options[ex.correctIndex]) {
      throw new Error(`Invalid ${ex.type} correctIndex in ${ex.id}`);
    }
    assertNoGermanEszett(ex.options[ex.correctIndex], `${ex.id}.options[correct]`);
    if (!allowDistractorEszett) {
      for (const opt of ex.options) {
        assertNoGermanEszett(opt, `${ex.id}.options`);
      }
    }
    if (ex.type === 'choice') {
      assertNoGermanEszett(ex.contextDe, `${ex.id}.contextDe`);
      assertNoGermanEszett(ex.promptRu, `${ex.id}.promptRu`);
    }
    if (ex.type === 'dialogue') {
      if (!ex.speakerName?.trim() || !ex.speakerLineDe?.trim()) {
        throw new Error(`Dialogue exercise ${ex.id} missing speakerName or speakerLineDe`);
      }
      assertNoGermanEszett(ex.speakerLineDe, `${ex.id}.speakerLineDe`);
    }
  } else if (ex.type === 'cloze') {
    if (!Array.isArray(ex.parts) || !Array.isArray(ex.answers) || !Array.isArray(ex.bank)) {
      throw new Error(`Invalid cloze structure in ${ex.id}`);
    }
    if (ex.parts.length !== ex.answers.length + 1) {
      throw new Error(`Invalid cloze parts length in ${ex.id}`);
    }
    if (!multisetContains(ex.bank, ex.answers)) {
      throw new Error(`Cloze answers cannot be formed from bank in ${ex.id}`);
    }
    for (const part of ex.parts) {
      assertNoGermanEszett(part, `${ex.id}.parts`);
    }
    for (const ans of ex.answers) {
      assertNoGermanEszett(ans, `${ex.id}.answers`);
    }
    if (!allowDistractorEszett) {
      for (const item of ex.bank) {
        assertNoGermanEszett(item, `${ex.id}.bank`);
      }
    }
  } else if (ex.type === 'builder') {
    if (!Array.isArray(ex.correctTokens) || ex.correctTokens.length < 2) {
      throw new Error(`Invalid builder tokens in ${ex.id}`);
    }
    const allTokens = [
      ...ex.correctTokens,
      ...(ex.distractors ?? []),
      ...(ex.altAccepted ?? []).flat(),
    ];
    for (const tok of allTokens) {
      if (/[.!?]$/.test(tok) || /[«»]/.test(tok)) {
        throw new Error(
          `Builder token "${tok}" in ${ex.id} must not contain trailing punctuation (.!?) or guillemets («»)`
        );
      }
    }
    for (const tok of ex.correctTokens) {
      assertNoGermanEszett(tok, `${ex.id}.correctTokens`);
    }
    if (!allowDistractorEszett) {
      for (const tok of ex.distractors ?? []) {
        assertNoGermanEszett(tok, `${ex.id}.distractors`);
      }
    }
    const bankLower = [...ex.correctTokens, ...(ex.distractors ?? [])].map((t) =>
      t.toLowerCase()
    );
    for (const alt of ex.altAccepted ?? []) {
      const altLower = alt.map((t) => t.toLowerCase());
      if (!multisetContains(bankLower, altLower)) {
        throw new Error(
          `Unreachable altAccepted sequence [${alt.join(' ')}] in builder ${ex.id}`
        );
      }
    }
  } else if (ex.type === 'match') {
    if (!Array.isArray(ex.pairs) || ex.pairs.length < 2) {
      throw new Error(`Invalid match pairs in ${ex.id}`);
    }
    const lefts = new Set();
    const rights = new Set();
    for (const pair of ex.pairs) {
      if (!pair.left?.trim() || !pair.right?.trim()) {
        throw new Error(`Empty pair text in ${ex.id}`);
      }
      if (lefts.has(pair.left) || rights.has(pair.right)) {
        throw new Error(`Duplicate match side in ${ex.id}`);
      }
      assertNoGermanEszett(pair.left, `${ex.id}.pairs.left`);
      assertNoGermanEszett(pair.right, `${ex.id}.pairs.right`);
      lefts.add(pair.left);
      rights.add(pair.right);
    }
  } else {
    throw new Error(`Unknown exercise type "${ex.type}" in ${ex.id}`);
  }

  const fp = exerciseFingerprint(ex);
  if (seenFingerprints.has(fp)) {
    throw new Error(
      `Duplicate exercise content detected in ${ex.id} (matches ${seenFingerprints.get(fp)})`
    );
  }
  seenFingerprints.set(fp, ex.id);
}

for (const meta of available) {
  const pad2 = String(meta.id).padStart(2, '0');
  const expectedFile = `lesson-${pad2}.json`;
  if (meta.file !== expectedFile) {
    throw new Error(
      `Available lesson ${meta.id} must use zero-padded file "${expectedFile}", got "${meta.file}"`
    );
  }
  const filePath = path.join(dataDir, meta.file);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing lesson file: ${meta.file}`);
  }

  const rawText = fs.readFileSync(filePath, 'utf8');
  assertNoZeroWidth(rawText, meta.file);
  const lesson = JSON.parse(rawText);

  for (const key of Object.keys(lesson)) {
    if (!ALLOWED_PAYLOAD_KEYS.has(key)) {
      throw new Error(
        `Unexpected top-level key "${key}" in ${meta.file} (catalog metadata belongs in index.json; theory[] is removed)`
      );
    }
  }
  if (lesson.id !== meta.id) {
    throw new Error(`Lesson id mismatch in ${meta.file}: expected ${meta.id}, got ${lesson.id}`);
  }

  // Insights
  if (!Array.isArray(lesson.insights) || lesson.insights.length < 6) {
    throw new Error(`Lesson ${lesson.id} must have >= 6 insights`);
  }
  const insightIds = new Set();
  const insightIdPattern = new RegExp(`^ins-${pad2}-[1-9][a-z]$`);
  for (const ins of lesson.insights) {
    if (!insightIdPattern.test(ins.id) || insightIds.has(ins.id)) {
      throw new Error(`Invalid or duplicate insight id "${ins.id}" in ${meta.file}`);
    }
    insightIds.add(ins.id);
    if (!['rule', 'swiss', 'tip'].includes(ins.variant)) {
      throw new Error(`Invalid insight variant "${ins.variant}" in ${ins.id}`);
    }
    if (!ins.title?.trim() || !ins.body?.trim()) {
      throw new Error(`Incomplete insight ${ins.id}`);
    }
    assertNoGermanEszett(ins.title, `${ins.id}.title`);
    assertNoGermanEszett(ins.body, `${ins.id}.body`);
    assertEditorialHygiene(ins.title, `${ins.id}.title`);
    assertEditorialHygiene(ins.body, `${ins.id}.body`);
    if (ins.tip) {
      assertNoGermanEszett(ins.tip.title, `${ins.id}.tip.title`);
      assertNoGermanEszett(ins.tip.text, `${ins.id}.tip.text`);
      assertEditorialHygiene(ins.tip.title, `${ins.id}.tip.title`);
      assertEditorialHygiene(ins.tip.text, `${ins.id}.tip.text`);
    }
    if (ins.swissNote) {
      assertNoGermanEszett(ins.swissNote.title, `${ins.id}.swissNote.title`);
      assertNoGermanEszett(ins.swissNote.text, `${ins.id}.swissNote.text`);
      assertEditorialHygiene(ins.swissNote.title, `${ins.id}.swissNote.title`);
      assertEditorialHygiene(ins.swissNote.text, `${ins.id}.swissNote.text`);
    }
    for (const ex of ins.examples ?? []) {
      assertNoGermanEszett(ex.de, `${ins.id}.examples.de`);
    }
    for (const row of ins.table?.rows ?? []) {
      for (const cell of row) {
        assertNoGermanEszett(cell, `${ins.id}.table`);
      }
    }
    for (const card of ins.cards ?? []) {
      for (const line of card.lines ?? []) {
        assertNoGermanEszett(line, `${ins.id}.cards`);
      }
    }
  }

  // Cheatsheet
  if (
    !lesson.cheatsheet ||
    !lesson.cheatsheet.title?.trim() ||
    !Array.isArray(lesson.cheatsheet.items) ||
    lesson.cheatsheet.items.length < 8 ||
    lesson.cheatsheet.items.length > 12
  ) {
    throw new Error(`Lesson ${lesson.id} must define cheatsheet with 8..12 items`);
  }
  for (const item of lesson.cheatsheet.items) {
    if (!item.de?.trim() || !item.ru?.trim()) {
      throw new Error(`Incomplete cheatsheet item in lesson ${lesson.id}`);
    }
    assertNoGermanEszett(item.de, `lesson ${lesson.id} cheatsheet`);
  }

  // Steps
  if (!Array.isArray(lesson.steps) || lesson.steps.length < 5 || lesson.steps.length > 8) {
    throw new Error(`Lesson ${lesson.id} must define 5..8 guided steps`);
  }
  const stepIds = new Set();
  for (let i = 0; i < lesson.steps.length; i += 1) {
    const step = lesson.steps[i];
    if (!/^step-[1-9]$/.test(step.id) || stepIds.has(step.id)) {
      throw new Error(`Invalid or duplicate step id "${step.id}" in lesson ${lesson.id}`);
    }
    if (step.order !== i + 1) {
      throw new Error(`Step ${step.id} in lesson ${lesson.id} has non-sequential order ${step.order}`);
    }
    if ('theorySectionId' in step) {
      throw new Error(`Obsolete field theorySectionId in step ${step.id} of lesson ${lesson.id}`);
    }
    if (!Array.isArray(step.items) || step.items.length < 2) {
      throw new Error(`Step ${step.id} in lesson ${lesson.id} has too few items`);
    }
    stepIds.add(step.id);
  }

  // Practice topics
  if (
    !Array.isArray(lesson.practiceTopics) ||
    lesson.practiceTopics.length < 4 ||
    lesson.practiceTopics.length > 6
  ) {
    throw new Error(`Lesson ${lesson.id} must define 4..6 practiceTopics`);
  }
  const practiceTopicIds = new Set();
  const ptIdPattern = new RegExp(`^pt-${pad2}-[a-z0-9-]+$`);
  for (const pt of lesson.practiceTopics) {
    if (!ptIdPattern.test(pt.id) || practiceTopicIds.has(pt.id)) {
      throw new Error(`Invalid or duplicate practiceTopic id "${pt.id}" in lesson ${lesson.id}`);
    }
    if (!stepIds.has(pt.stepId)) {
      throw new Error(`practiceTopic ${pt.id} references unknown stepId "${pt.stepId}"`);
    }
    if ('theorySectionId' in pt) {
      throw new Error(`Obsolete field theorySectionId in practiceTopic ${pt.id}`);
    }
    practiceTopicIds.add(pt.id);
  }

  // Exercises & practiceExercises
  if (!Array.isArray(lesson.exercises) || lesson.exercises.length < 16) {
    throw new Error(`Lesson ${lesson.id} must have >= 16 guided step exercises`);
  }
  if (!Array.isArray(lesson.practiceExercises) || lesson.practiceExercises.length < 50) {
    throw new Error(
      `Lesson ${lesson.id} must have >= 50 dedicated practiceExercises, got ${lesson.practiceExercises?.length}`
    );
  }

  const seenFingerprints = new Map();
  const stepExIds = new Set();
  for (const ex of lesson.exercises) {
    validateExercise(ex, {
      pad2,
      stepIds,
      practiceTopicIds,
      requirePracticeTopic: false,
      seenFingerprints,
    });
    stepExIds.add(ex.id);
  }

  const topicCounts = new Map([...practiceTopicIds].map((id) => [id, 0]));
  for (const ex of lesson.practiceExercises) {
    validateExercise(ex, {
      pad2,
      stepIds,
      practiceTopicIds,
      requirePracticeTopic: true,
      seenFingerprints,
    });
    topicCounts.set(ex.practiceTopicId, (topicCounts.get(ex.practiceTopicId) ?? 0) + 1);
  }
  for (const [topicId, count] of topicCounts.entries()) {
    if (count < 8) {
      throw new Error(
        `practiceTopic ${topicId} in lesson ${lesson.id} must have >= 8 exercises, got ${count}`
      );
    }
  }

  // Cross-reference all insights & step exercises
  const referencedInsightIds = new Set();
  const referencedExIds = new Set();
  for (const step of lesson.steps) {
    for (const item of step.items) {
      if (item.kind === 'insight') {
        if (!insightIds.has(item.insightId)) {
          throw new Error(`Step ${step.id} references unknown insightId "${item.insightId}"`);
        }
        referencedInsightIds.add(item.insightId);
      } else if (item.kind === 'exercise') {
        if (!stepExIds.has(item.exerciseId)) {
          throw new Error(`Step ${step.id} references unknown exerciseId "${item.exerciseId}"`);
        }
        if (referencedExIds.has(item.exerciseId)) {
          throw new Error(`Step exercise ${item.exerciseId} is referenced more than once`);
        }
        referencedExIds.add(item.exerciseId);
      } else {
        throw new Error(`Unknown step item kind in ${step.id}`);
      }
    }
  }
  for (const insId of insightIds) {
    if (!referencedInsightIds.has(insId)) {
      throw new Error(`Insight ${insId} in lesson ${lesson.id} is not referenced in any step`);
    }
  }
  for (const exId of stepExIds) {
    if (!referencedExIds.has(exId)) {
      throw new Error(`Step exercise ${exId} in lesson ${lesson.id} is not placed in any step`);
    }
  }

  // Cards
  if (!Array.isArray(lesson.cards) || lesson.cards.length < 40) {
    throw new Error(`Lesson ${lesson.id} must have >= 40 vocabulary cards`);
  }
  const cardIdPattern = new RegExp(`^l${pad2}-[a-z0-9-]+$`);
  for (const card of lesson.cards) {
    if (!cardIdPattern.test(card.id) || globalCardIds.has(card.id)) {
      throw new Error(`Invalid or duplicate card id: ${card.id}`);
    }
    globalCardIds.add(card.id);

    if (!ALLOWED_SECTIONS.has(card.section)) {
      throw new Error(`Invalid section "${card.section}" in card ${card.id}`);
    }
    if (!ALLOWED_ARTICLES.has(card.article)) {
      throw new Error(`Invalid article "${card.article}" in card ${card.id}`);
    }
    if (!ALLOWED_POS.has(card.partOfSpeech)) {
      throw new Error(`Invalid partOfSpeech "${card.partOfSpeech}" in card ${card.id}`);
    }
    if (!card.word?.trim() || !card.translationRu?.trim() || !card.exampleDe?.trim() || !card.exampleRu?.trim()) {
      throw new Error(`Incomplete card ${card.id}`);
    }
    if (JSON.stringify(card).includes('ß')) {
      throw new Error(`Swiss orthography violation (ß) in card ${card.id}`);
    }
    if (/[/()]/.test(card.word) || card.word.endsWith('-') || /^(der|die|das)\s+/i.test(card.word)) {
      throw new Error(
        `Card ${card.id} word "${card.word}" must be a clean lemma without /, (), trailing -, or article`
      );
    }
    if (REDUNDANT_SWISS_RU_RE.test(card.translationRu)) {
      throw new Error(
        `Redundant Swiss tag in card ${card.id} translationRu "${card.translationRu}" (use isSwiss: true instead)`
      );
    }
    if (card.wordNote && REDUNDANT_NOTES.has(card.wordNote.trim().toLowerCase())) {
      throw new Error(`Redundant POS wordNote "${card.wordNote}" in card ${card.id}`);
    }
    if (card.partOfSpeech === 'noun') {
      const swissFlag = Boolean(card.isSwiss);
      const prev = globalNounSwissFlags.get(card.word);
      if (prev && prev.isSwiss !== swissFlag) {
        throw new Error(
          `Inconsistent isSwiss flag for noun "${card.word}": ${prev.cardId}=${prev.isSwiss} vs ${card.id}=${swissFlag}`
        );
      }
      if (!prev) {
        globalNounSwissFlags.set(card.word, { cardId: card.id, isSwiss: swissFlag });
      }
    }
  }

  console.log(
    `✓ Validated ${meta.file}: ${lesson.steps.length} steps (${lesson.insights.length} insights + ${lesson.exercises.length} step exercises), ${lesson.practiceExercises.length} practice exercises across ${lesson.practiceTopics.length} topics, ${lesson.cards.length} cards, ${lesson.cheatsheet.items.length} cheatsheet items.`
  );
}

// Localization parity checks (data/lessons/uk/ and data/lessons/es/)
const CYRILLIC_RE = /[А-Яа-яЁёІіЇїЄєҐґ]/;
function checkStrictLocaleFields(source, translated, field) {
  if (source !== null && typeof source === 'object') {
    assert.equal(Array.isArray(translated), Array.isArray(source), field);
    assert.deepEqual(Object.keys(translated).sort(), Object.keys(source).sort(), field);
    for (const [key, value] of Object.entries(source)) {
      checkStrictLocaleFields(value, translated[key], `${field}.${key}`);
    }
  } else if (typeof source === 'string' && CYRILLIC_RE.test(source)) {
    assert.ok(typeof translated === 'string' && translated.trim(), `Missing translation: ${field}`);
  } else {
    assert.equal(translated, source, `German content or lesson data changed: ${field}`);
  }
}

for (const locale of TRANSLATED_LOCALES) {
  const strict = STRICT_LOCALES.includes(locale);
  const locDir = path.join(dataDir, locale);
  const locIndexPath = path.join(locDir, 'index.json');
  if (!fs.existsSync(locIndexPath) && !strict) continue;

  const locIndexRaw = fs.readFileSync(locIndexPath, 'utf8');
  if (strict && CYRILLIC_RE.test(locIndexRaw)) {
    throw new Error(`${locale}/index.json contains untranslated Cyrillic characters`);
  }
  const locIndex = JSON.parse(locIndexRaw);
  if (strict) checkStrictLocaleFields(index, locIndex, `${locale}/index.json`);
  if (!Array.isArray(locIndex.lessons) || locIndex.lessons.length !== index.lessons.length) {
    throw new Error(`${locale}/index.json lesson count must match index.json`);
  }
  for (let i = 0; i < index.lessons.length; i++) {
    const ruMeta = index.lessons[i];
    const locMeta = locIndex.lessons[i];
    if (locMeta.id !== ruMeta.id || locMeta.file !== ruMeta.file || locMeta.level !== ruMeta.level) {
      throw new Error(`${locale}/index.json metadata mismatch at lesson ${ruMeta.id}`);
    }
    if (
      !locMeta.titleRu?.trim() ||
      !locMeta.subtitleRu?.trim() ||
      !Array.isArray(locMeta.goalsRu) ||
      locMeta.goalsRu.length !== ruMeta.goalsRu.length
    ) {
      throw new Error(`${locale}/index.json incomplete text fields for lesson ${ruMeta.id}`);
    }
  }
  for (const meta of available) {
    const locFilePath = path.join(locDir, meta.file);
    if (!fs.existsSync(locFilePath) && allowsMissingFiles(locale)) continue;
    const locRaw = fs.readFileSync(locFilePath, 'utf8');
    if (strict && CYRILLIC_RE.test(locRaw)) {
      const badLine = locRaw.split(/\r?\n/).findIndex((l) => CYRILLIC_RE.test(l)) + 1;
      throw new Error(`${locale}/${meta.file} contains untranslated Cyrillic at line ${badLine}`);
    }
    const ruLesson = JSON.parse(fs.readFileSync(path.join(dataDir, meta.file), 'utf8'));
    const locLesson = JSON.parse(locRaw);
    if (strict) checkStrictLocaleFields(ruLesson, locLesson, `${locale}/${meta.file}`);
    const checkIds = (field) => {
      const ruIds = ruLesson[field].map((x) => x.id);
      const locIds = locLesson[field].map((x) => x.id);
      if (ruIds.length !== locIds.length || ruIds.some((id, idx) => id !== locIds[idx])) {
        throw new Error(`${locale}/${meta.file} ${field} IDs mismatch with RU version`);
      }
    };
    checkIds('insights');
    checkIds('steps');
    checkIds('exercises');
    checkIds('practiceTopics');
    checkIds('practiceExercises');
    checkIds('cards');
    if (locale === 'en' && /\((?:CH|Swiss|CH only|in CH|in Switzerland|Switzerland only)\)/i.test(locRaw)) {
      throw new Error(`en/${meta.file} must not contain (CH)/(Switzerland) markers in translations`);
    }
    if (locale === 'it' && /\((?:CH|svizz\.?|in CH|in Svizzera|solo in Svizzera)\)/i.test(locRaw)) {
      throw new Error(`it/${meta.file} must not contain (CH)/(Svizzera) markers in translations`);
    }
    for (const ins of locLesson.insights) {
      assertEditorialHygiene(ins.title, `${locale}/${meta.file} ${ins.id}.title`);
      assertEditorialHygiene(ins.body, `${locale}/${meta.file} ${ins.id}.body`);
      if (ins.tip) assertEditorialHygiene(ins.tip.text, `${locale}/${meta.file} ${ins.id}.tip.text`);
      if (ins.swissNote) assertEditorialHygiene(ins.swissNote.text, `${locale}/${meta.file} ${ins.id}.swissNote.text`);
      for (const ex of ins.examples || []) {
        if (GERMAN_ESZETT_RE.test(ex.de)) {
          throw new Error(`Swiss orthography violation (ß) in ${locale}/${meta.file} ${ins.id} example "${ex.de}"`);
        }
      }
    }
    for (const card of locLesson.cards) {
      if (JSON.stringify(card).includes('ß')) {
        throw new Error(`Swiss orthography violation (ß) in ${locale}/${meta.file} card ${card.id}`);
      }
    }
  }
  const locCount = available.filter((m) => fs.existsSync(path.join(locDir, m.file))).length;
  console.log(`✓ Validated ${locale}/ localization parity: index.json + ${locCount}/${available.length} lessons.`);
}
