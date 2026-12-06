import fs from 'node:fs';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { hashSpeechText, normalizeSpeechText } from '../src/utils/speechHash.ts';

const VOICE_NAME = 'de-DE-KatjaNeural';
const LESSONS_DIR = path.resolve(process.cwd(), 'data/lessons');
const OUT_DIR = path.resolve(process.cwd(), 'public/audio/katja');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');

const CONCURRENCY = 6;
const MAX_RETRIES = 5;
const shouldPrune = process.argv.includes('--prune');

const EXTRA_PHRASES = [
  'Grüezi! Ich wohne in der Schweiz.',
  'Grüezi! Ich fahre mit dem Velo auf das Amt.',
];

function formatCardSpeech(article, word) {
  if (!article) return word;
  const spokenArticle = article === 'die (Pl.)' ? 'die' : article;
  return `${spokenArticle} ${word}`;
}

function collectSpokenPhrases() {
  const phraseMap = new Map(); // hash -> cleanText

  const add = (raw) => {
    if (!raw || typeof raw !== 'string') return;
    const clean = normalizeSpeechText(raw);
    if (!clean) return;
    const hash = hashSpeechText(clean);
    if (!phraseMap.has(hash)) {
      phraseMap.set(hash, clean);
    }
  };

  for (const extra of EXTRA_PHRASES) {
    add(extra);
  }

  const files = fs
    .readdirSync(LESSONS_DIR)
    .filter((f) => f.startsWith('lesson-') && f.endsWith('.json'))
    .sort();

  for (const file of files) {
    const lesson = JSON.parse(fs.readFileSync(path.join(LESSONS_DIR, file), 'utf8'));

    for (const card of lesson.cards ?? []) {
      add(formatCardSpeech(card.article, card.word));
      add(card.exampleDe);
    }

    for (const insight of lesson.insights ?? []) {
      for (const ex of insight.examples ?? []) {
        add(ex.de);
      }
    }

    for (const item of lesson.cheatsheet?.items ?? []) {
      add(item.de);
    }

    for (const ex of [...(lesson.exercises ?? []), ...(lesson.practiceExercises ?? [])]) {
      add(ex.speakerLineDe);
      add(ex.contextDe);
    }
  }

  return phraseMap;
}

async function synthesizeToFile(text, outPath) {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(VOICE_NAME, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text);
      const chunks = [];
      for await (const chunk of audioStream) {
        chunks.push(chunk);
      }
      const buf = Buffer.concat(chunks);
      if (buf.length < 500) {
        throw new Error(`Audio buffer too small (${buf.length} bytes)`);
      }
      fs.writeFileSync(outPath, buf);
      tts.close();
      return buf.length;
    } catch (err) {
      try {
        tts.close();
      } catch {
        // Ignore close errors
      }
      if (attempt === MAX_RETRIES) {
        throw err;
      }
      const delayMs = 800 * attempt + Math.floor(Math.random() * 400);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  return 0;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const phraseMap = collectSpokenPhrases();
  const entries = [...phraseMap.entries()];
  const pending = [];
  let skipped = 0;

  for (const [hash, text] of entries) {
    const filePath = path.join(OUT_DIR, `${hash}.mp3`);
    if (fs.existsSync(filePath) && fs.statSync(filePath).size > 500) {
      skipped++;
    } else {
      pending.push([hash, text, filePath]);
    }
  }

  console.log(
    `Found ${entries.length} unique phrases (${skipped} cached, ${pending.length} to generate) for ${VOICE_NAME}`
  );

  let generated = 0;
  let failed = 0;
  let cursor = 0;
  const failedItems = [];

  async function worker() {
    while (cursor < pending.length) {
      const idx = cursor++;
      const [hash, text, filePath] = pending[idx];
      try {
        await synthesizeToFile(text, filePath);
        generated++;
        if (generated % 100 === 0 || generated === pending.length) {
          console.log(`Progress: ${generated + failed}/${pending.length} (ok: ${generated}, err: ${failed})`);
        }
      } catch (err) {
        failed++;
        failedItems.push({ hash, text, error: err instanceof Error ? err.message : String(err) });
      }
    }
  }

  if (pending.length > 0) {
    const workers = Array.from({ length: Math.min(CONCURRENCY, pending.length) }, () => worker());
    await Promise.all(workers);
  }

  if (shouldPrune) {
    let pruned = 0;
    for (const file of fs.readdirSync(OUT_DIR)) {
      if (!file.endsWith('.mp3')) continue;
      const hash = file.slice(0, -4);
      if (!phraseMap.has(hash)) {
        fs.unlinkSync(path.join(OUT_DIR, file));
        pruned++;
      }
    }
    if (pruned > 0) console.log(`Pruned ${pruned} orphan MP3 files`);
  }

  // Write manifest containing every valid MP3 present on disk
  const availableHashes = [];
  let totalBytes = 0;
  for (const [hash] of entries) {
    const filePath = path.join(OUT_DIR, `${hash}.mp3`);
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (stat.size > 500) {
        availableHashes.push(hash);
        totalBytes += stat.size;
      }
    }
  }
  availableHashes.sort();

  const manifest = {
    voice: VOICE_NAME,
    format: 'mp3',
    count: availableHashes.length,
    hashes: availableHashes,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest), 'utf8');

  console.log(
    `Done: ${availableHashes.length}/${entries.length} phrases ready (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total)`
  );

  if (failedItems.length > 0) {
    console.error(`Failed ${failedItems.length} phrases:`);
    for (const item of failedItems.slice(0, 10)) {
      console.error(`  - ${item.hash} ("${item.text}"): ${item.error}`);
    }
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
