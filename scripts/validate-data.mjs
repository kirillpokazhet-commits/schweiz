import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data', 'lessons');
const indexPath = path.join(dataDir, 'index.json');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

if (!Array.isArray(index.lessons) || index.lessons.length === 0) {
  throw new Error('index.json must contain a non-empty lessons array');
}

const available = index.lessons.filter((l) => l.status === 'available');
if (available.length === 0) {
  throw new Error('At least one lesson must have status "available"');
}

const globalExIds = new Set();
const globalCardIds = new Set();
const redundantNotes = new Set(['прилаг.', 'наречие', 'глагол', 'сущ.', 'фраза']);

function multisetContains(poolLower, targetLower) {
  const counts = new Map();
  for (const tok of poolLower) {
    counts.set(tok, (counts.get(tok) ?? 0) + 1);
  }
  for (const tok of targetLower) {
    const left = counts.get(tok) ?? 0;
    if (left <= 0) return false;
    counts.set(tok, left - 1);
  }
  return true;
}

for (const meta of available) {
  if (!meta.file) {
    throw new Error(`Available lesson ${meta.id} is missing "file" field`);
  }
  const filePath = path.join(dataDir, meta.file);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing lesson file: ${meta.file}`);
  }

  const lesson = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (lesson.id !== meta.id) {
    throw new Error(`Lesson id mismatch in ${meta.file}: expected ${meta.id}, got ${lesson.id}`);
  }
  if (!Array.isArray(lesson.theory) || lesson.theory.length === 0) {
    throw new Error(`Lesson ${lesson.id} has no theory sections`);
  }
  if (!Array.isArray(lesson.steps) || lesson.steps.length === 0) {
    throw new Error(`Lesson ${lesson.id} must define guided learning steps`);
  }

  const theoryIds = new Set(lesson.theory.map((t) => t.id));
  const insightIds = new Set((lesson.insights ?? []).map((ins) => ins.id));
  const stepIds = new Set();

  for (const step of lesson.steps) {
    if (!step.id || stepIds.has(step.id)) {
      throw new Error(`Duplicate or missing step id in lesson ${lesson.id}: ${step.id}`);
    }
    stepIds.add(step.id);
    if (!theoryIds.has(step.theorySectionId)) {
      throw new Error(`Step ${step.id} references unknown theorySectionId "${step.theorySectionId}"`);
    }
    if (!Array.isArray(step.items) || step.items.length === 0) {
      throw new Error(`Step ${step.id} has no items`);
    }
  }

  if (!Array.isArray(lesson.exercises) || lesson.exercises.length < 20) {
    throw new Error(`Lesson ${lesson.id} must have >= 20 exercises, got ${lesson.exercises?.length}`);
  }

  const lessonExIds = new Set();

  for (const ex of lesson.exercises) {
    if (!ex.id || globalExIds.has(ex.id)) {
      throw new Error(`Duplicate or missing exercise id: ${ex.id}`);
    }
    globalExIds.add(ex.id);
    lessonExIds.add(ex.id);

    if (!ex.stepId || !stepIds.has(ex.stepId)) {
      throw new Error(`Exercise ${ex.id} has invalid stepId "${ex.stepId}"`);
    }

    if (!ex.explanationRu?.trim()) {
      throw new Error(`Missing explanationRu in ${ex.id}`);
    }

    if (ex.type === 'choice' || ex.type === 'dialogue') {
      if (typeof ex.correctIndex !== 'number' || !ex.options?.[ex.correctIndex]) {
        throw new Error(`Invalid ${ex.type} correctIndex in ${ex.id}`);
      }
      if (ex.options[ex.correctIndex].includes('ß')) {
        throw new Error(`Swiss orthography violation (ß in correct option) in ${ex.id}`);
      }
      if (ex.type === 'dialogue' && (!ex.speakerName || !ex.speakerLineDe)) {
        throw new Error(`Dialogue exercise ${ex.id} missing speakerName or speakerLineDe`);
      }
    } else if (ex.type === 'cloze') {
      if (ex.parts.length !== ex.answers.length + 1) {
        throw new Error(`Invalid cloze parts length in ${ex.id}`);
      }
      if (!multisetContains(ex.bank, ex.answers)) {
        throw new Error(`Cloze answers cannot be formed from bank in ${ex.id}`);
      }
      if (ex.answers.some((a) => a.includes('ß'))) {
        throw new Error(`Swiss orthography violation (ß in cloze answer) in ${ex.id}`);
      }
    } else if (ex.type === 'builder') {
      if (!Array.isArray(ex.correctTokens) || ex.correctTokens.length < 2) {
        throw new Error(`Invalid builder tokens in ${ex.id}`);
      }
      const bankLower = [...ex.correctTokens, ...(ex.distractors ?? [])].map((t) =>
        t.toLowerCase()
      );
      if (ex.correctTokens.some((t) => t.includes('ß'))) {
        throw new Error(`Swiss orthography violation (ß in builder tokens) in ${ex.id}`);
      }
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
        if (pair.left.includes('ß') || pair.right.includes('ß')) {
          throw new Error(`Swiss orthography violation (ß in match pair) in ${ex.id}`);
        }
        lefts.add(pair.left);
        rights.add(pair.right);
      }
    } else {
      throw new Error(`Unknown exercise type "${ex.type}" in ${ex.id}`);
    }
  }

  // Validate every step item ref resolves cleanly
  const referencedExIds = new Set();
  for (const step of lesson.steps) {
    for (const item of step.items) {
      if (item.kind === 'insight') {
        if (!insightIds.has(item.insightId)) {
          throw new Error(`Step ${step.id} references unknown insightId "${item.insightId}"`);
        }
      } else if (item.kind === 'exercise') {
        if (!lessonExIds.has(item.exerciseId)) {
          throw new Error(`Step ${step.id} references unknown exerciseId "${item.exerciseId}"`);
        }
        referencedExIds.add(item.exerciseId);
      } else {
        throw new Error(`Unknown step item kind in ${step.id}`);
      }
    }
  }
  for (const exId of lessonExIds) {
    if (!referencedExIds.has(exId)) {
      throw new Error(`Exercise ${exId} in lesson ${lesson.id} is not placed in any step`);
    }
  }

  for (const card of lesson.cards ?? []) {
    if (!card.id || globalCardIds.has(card.id)) {
      throw new Error(`Duplicate or missing card id: ${card.id}`);
    }
    globalCardIds.add(card.id);

    if (!card.word || !card.translationRu || !card.exampleDe || !card.exampleRu) {
      throw new Error(`Incomplete card ${card.id}`);
    }
    if (JSON.stringify(card).includes('ß')) {
      throw new Error(`Swiss orthography violation (ß) in card ${card.id}`);
    }
    if (card.wordNote && redundantNotes.has(card.wordNote.trim().toLowerCase())) {
      throw new Error(`Redundant POS wordNote "${card.wordNote}" in card ${card.id}`);
    }
  }

  console.log(
    `✓ Validated ${meta.file}: ${lesson.steps.length} guided steps (${lesson.insights.length} insights + ${lesson.exercises.length} exercises), ${lesson.theory.length} guide sections, ${lesson.cards.length} cards.`
  );
}
