import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data', 'lessons');
const indexPath = path.join(dataDir, 'index.json');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

if (!Array.isArray(index.lessons) || index.lessons.length !== 14) {
  throw new Error(`Expected 14 lessons in index.json, got ${index.lessons?.length}`);
}

const available = index.lessons.filter((l) => l.status === 'available');
if (available.length !== 1 || available[0].id !== 8) {
  throw new Error('Expected only Lesson 8 to be available');
}

for (const meta of available) {
  const filePath = path.join(dataDir, meta.file);
  const lesson = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (lesson.id !== meta.id) {
    throw new Error(`Lesson id mismatch in ${meta.file}`);
  }
  if (!Array.isArray(lesson.theory) || lesson.theory.length === 0) {
    throw new Error(`Lesson ${lesson.id} has no theory sections`);
  }
  if (!Array.isArray(lesson.exercises) || lesson.exercises.length < 50) {
    throw new Error(`Lesson ${lesson.id} must have >= 50 exercises, got ${lesson.exercises?.length}`);
  }

  const exIds = new Set();
  for (const ex of lesson.exercises) {
    if (!ex.id || exIds.has(ex.id)) {
      throw new Error(`Duplicate or missing exercise id: ${ex.id}`);
    }
    exIds.add(ex.id);
    if (!ex.explanationRu) {
      throw new Error(`Missing explanationRu in ${ex.id}`);
    }
    if (ex.type === 'choice') {
      if (typeof ex.correctIndex !== 'number' || !ex.options?.[ex.correctIndex]) {
        throw new Error(`Invalid choice correctIndex in ${ex.id}`);
      }
    } else if (ex.type === 'cloze') {
      if (ex.parts.length !== ex.answers.length + 1) {
        throw new Error(`Invalid cloze parts length in ${ex.id}`);
      }
      for (const ans of ex.answers) {
        if (!ex.bank.includes(ans)) {
          throw new Error(`Cloze answer "${ans}" missing from bank in ${ex.id}`);
        }
      }
    } else if (ex.type === 'builder') {
      if (!Array.isArray(ex.correctTokens) || ex.correctTokens.length < 2) {
        throw new Error(`Invalid builder tokens in ${ex.id}`);
      }
    } else if (ex.type === 'match') {
      if (!Array.isArray(ex.pairs) || ex.pairs.length < 2) {
        throw new Error(`Invalid match pairs in ${ex.id}`);
      }
    } else {
      throw new Error(`Unknown exercise type "${ex.type}" in ${ex.id}`);
    }
  }

  const cardIds = new Set();
  for (const card of lesson.cards ?? []) {
    if (!card.id || cardIds.has(card.id)) {
      throw new Error(`Duplicate or missing card id: ${card.id}`);
    }
    cardIds.add(card.id);
    if (!card.word || !card.translationRu || !card.exampleDe || !card.exampleRu) {
      throw new Error(`Incomplete card ${card.id}`);
    }
  }

  console.log(
    `Validated ${meta.file}: ${lesson.theory.length} theory sections, ${lesson.exercises.length} exercises, ${lesson.cards.length} cards.`
  );
}
