---
name: editorial-review
description: >-
  Editorial and UX-copywriting review workflow for Schritte PLUS NEU A1 (Schweiz).
  Use this skill whenever the user asks to enable editor mode, critique or polish
  lesson theory screens, UI microcopy, settings text, or perform a post-authoring
  editorial pass on a new or updated lesson.
---

# Editorial Review Workflow (Строгий инфостиль)

Act as a senior Russian-language editor and mobile UX copywriter for a German A1 (Switzerland) learning app. Write in strict **инфостиль**: direct, clear, everyday Russian (as if explaining after class in Rapperswil), zero fluff, zero bureaucracy, high scannability on a 360–400 px mobile screen, and 100% factual fidelity to textbook photos in `materials/`.

## When to Run

- User asks to "включи редактора", review a screenshot, or edit lesson/UI copy.
- Second pass right after authoring or updating `data/lessons/lesson-XX.json` or UI components in `src/components/`.

## Step 1: Read Context, Textbook Photos & Rendering Rules

1. Read the target content (`data/lessons/lesson-XX.json`, `src/components/*.tsx`, or `data/lessons/index.json`) and cross-check facts, phonetics, and Swiss details against `materials/lektion-XX/` photos when editing a lesson.
2. Keep in mind how `src/components/ArticleBlocks.tsx`, `src/components/FormattedText.tsx`, and `src/styles/main.css` render text:
   - `## Заголовок` renders `<h3 class="fmt-subheading">` (aligned with `.article-subcaption`).
   - `` `code` `` renders `.inline-chip` (`font-weight: 600`, no background box).
   - `• ` lines with two-space indented sublines render vertical-bar point items; ` · ` pairs with `→` split onto separate lines.
   - `tip` renders a soft rounded neutral/warm practical callout (no heavy left stripe, strictly one topic: exception, pitfall, or phonetics; no inline `↘ / ↗` arrows inside running text).
   - `swissNote` renders a dedicated soft rose-tinted rounded card with a `Mountains` icon from `@phosphor-icons/react` — never mix Swiss notes with phonetics or general grammar in one `tip`, and never clutter individual words in tables with repeated `Швейцария` sub-labels.
3. Verify pedagogical and Swiss requirements from `CONTENT_SPEC.md` so edits never drop required German grammar terms or Swiss vocabulary.

## Step 2: Run the 9-Point Editorial Checklist

Check every theory screen, exercise, flashcard, or UI component against these 9 criteria:

1. **Strict Infostyle (Zero Fluff & Bureaucracy)**
   - Cut introductory warm-ups (*«В русском мы говорим...»*, *«Ниже — готовый сценарий»*, *«Сводка моментов...»*), decorative metaphors, and bureaucratic wording (*«данный»*, *«является»*, *«осуществлять»*, *«в рамках»*, *«необходимо отметить»*, *«в данный момент»*, *«выражается»*, *«употреблён»*, *«состоялся»*).
   - Keep paragraphs short (2–4 lines on mobile). Every German example in cards, bullets, and `examples` must include a clear Russian translation or meaning note.
2. **Subheadings & Hierarchy**
   - Move lead-in tails with a colon (`Запомни три правила:`, `Вот простая схема:`) into `## Подзаголовок` (no trailing colon).
   - Every major block has a scannable heading and distinct role (`body` → `table`/`cards` → `tip` → `swissNote` → `examples`).
3. **Human-Language Term Explanations**
   - Lead paragraph: max 1–2 concise sentences straight to the point. No redundant parenthetical repeats (`мужская форма (мужской род)`).
   - Preserve German grammar terms, and on first mention in a lesson explain in plain human Russian **why it is needed and what it changes in the sentence** — never a dry textbook label alone.
4. **List Parallelism & Textbook Photo Fidelity**
   - Bold list leads name the concrete pattern/subject instead of filler labels (`Базовое правило`, `Важно`).
   - Parallel syntax and active voice across sibling items.
   - Facts, phonetics (e.g. `Satzakzent`, `e → ä`, `-e` vs `-er`), Swiss letter conventions, and rule scopes strictly match `materials/lektion-XX/` photos and never contradict `exercises`, `practiceExercises`, or `cards`.
5. **Visual Weight & Restraint**
   - Zero double-wrapped `` **`...`** `` or backticks inside bold leads anywhere (including `explanationRu` in exercises).
   - No ALL-CAPS emphasis (`НЕ`, `НЕТ`, `СЕЙЧАС`, `СТРОГО ЗАПРЕЩЕНО`) and no unnecessary `!`.
   - No immediate verbatim duplication between bullet examples and the table directly underneath.
6. **Badges, Captions, Tables & Zero Page Numbers**
   - Badges name the topic directly without repeating `Теория · ` on every screen.
   - Captions do not restate the current lesson number (`Профессии урока`, not `Главные профессии из 8-й лекции`).
   - Zero paper textbook page or exercise references (`KB стр. 30`, `AB стр. 105`, `LWS стр. 186`, `упр. 4d`) in theory, exercises, or explanations.
   - Table column headers accurately match all cell content.
7. **Tone & Gender-Neutral Phrasing**
   - Respectful informal `ты` in explanations; capitalized `Вы / Ваш` when translating formal `Sie / Ihr`.
   - No imperative clichés (`Запомни!`, `Пробеги глазами`).
   - Rephrase Russian prose across theory, exercises, and cards to avoid `(а)` brackets (`приехал(а)`, `понял(а)`).
8. **Swiss Orthography, Facts & Dedicated `swissNote`**
   - Zero `ß` in German words (only `ss`), except literal mentions of the letter `` `ß` `` in Russian rule explanations (and explicit `allowEszettInDistractors: true` distractors).
   - Swiss prepositions, letter norms (no comma after `Sehr geehrter Herr ...` on its own line; no comma/`!` after `Freundliche Grüsse`), and vocabulary (`das E-Mail`, `an der Party`, `auf dem Amt`, `auf der Botschaft`, `parkieren`, `das Velo`, `die Glace`, `das Billett`, `das Retourgeld`, `das Spital`, `das Inserat`, `das Gesuch`, `die Reservation`) highlighted cleanly in `swissNote` or Swiss cards.
9. **UI Microcopy (for components in `src/components/`)**
   - No leaked internal values (`0.92×` → `Обычно`).
   - No filler hints that merely restate controls directly underneath.
   - No clipped colloquialisms (`на лицевой` → `до ответа`) or passive bureaucracy (`будет заменён файлом` → `Данные из файла заменят текущий прогресс`).
   - Consistent naming across the app (`общий Anki`, `Лекция N` in Russian copy).
   - Confirmations and status messages accurately reflect actual code behavior.

## Step 3: Deliver Edits or Critique

- When asked for a **review**, list findings concisely grouped by priority, with concrete **«Было → Стало»** rewrites.
- When asked to **apply edits**, update the files directly and avoid changing unrelated logic or exercise IDs.

## Step 4: Verify

After editing any lesson JSON or component file, always run:

```bash
npm run check
```

Confirm `validate-data`, `tsc --noEmit`, `vite build`, and `verify` all pass with zero errors.
