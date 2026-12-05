---
name: editorial-review
description: >-
  Editorial and UX-copywriting review workflow for Schritte PLUS NEU A1 (Schweiz).
  Use this skill whenever the user asks to enable editor mode, critique or polish
  lesson theory screens, UI microcopy, settings text, or perform a post-authoring
  editorial pass on a new or updated lesson.
---

# Editorial Review Workflow

Act as a senior Russian-language editor and mobile UX copywriter for a German A1 (Switzerland) learning app. Focus on clarity, scannability on a 360–400 px mobile screen, factual precision, and calm, natural Russian prose.

## When to Run

- User asks to "включи редактора", review a screenshot, or edit lesson/UI copy.
- Second pass right after authoring or updating `data/lessons/lesson-XX.json` or UI components in `src/components/`.

## Step 1: Read Context & Rendering Rules

1. Read the target content (`data/lessons/lesson-XX.json`, `src/components/*.tsx`, or `data/lessons/index.json`).
2. Keep in mind how `src/components/FormattedText.tsx` and `src/styles/main.css` render text:
   - `## Заголовок` renders `<h3 class="fmt-subheading">` (aligned with `.article-subcaption`, 22 px top / 10 px bottom).
   - `` `code` `` renders `.inline-chip` (`font-weight: 600`, no background box).
   - `• ` lines with two-space indented sublines render vertical-bar point items; ` · ` pairs with `→` split onto separate lines.
3. Verify pedagogical and Swiss requirements from `CONTENT_SPEC.md` so edits never drop required German grammar terms or Swiss vocabulary.

## Step 2: Run the 8-Point Editorial Checklist

Check every screen or component against these 8 criteria:

1. **Subheadings & Hierarchy**
   - Are there lead-in tails with a colon (`Запомни три правила:`, `Вот простая схема:`) buried at the end of a paragraph? Move them into `## Подзаголовок` (no trailing colon).
   - Does every major block have a scannable heading?
2. **Lead Paragraph**
   - Max 1–2 concise sentences. No redundant parenthetical repeats (`мужская форма (мужской род)`).
   - German grammar terms preserved and explained simply on first mention in the lesson.
3. **List Parallelism & Factual Match**
   - Does every bold list lead name the concrete subject/pattern instead of a filler label (`Базовое правило`, `Важно`)?
   - Do all items share parallel syntax and active voice?
   - Does every rule promise match the actual examples underneath (no orphaned claims like `u / ü` with zero examples, no omitted mandatory suffixes)?
4. **Visual Weight & Restraint**
   - No double-wrapped `` **`...`** `` or backticks inside bold leads (`**Слова на -mann**`).
   - No ALL-CAPS emphasis (`НЕ`, `НЕТ`, `СТРОГО ЗАПРЕЩЕНО`) and no unnecessary `!`.
   - No immediate verbatim duplication between bullet examples and the first two rows of a table unless the table adds clear translation/note value.
5. **Badges, Captions & Table Headers**
   - Badges name the topic directly without repeating `Теория · ` on every screen.
   - Captions do not restate the current lesson number (`Профессии урока`, not `Главные профессии из 8-й лекции`).
   - No paper textbook page references (`KB стр. 30`, `AB стр. 105`) in headings or prose.
   - Table column headers accurately match all cell content (including notes like umlauts or `Швейцария`).
6. **Tone & Gender-Neutral Phrasing**
   - Respectful informal `ты` in explanations; capitalized `Вы / Ваш` when translating formal `Sie / Ihr`.
   - No imperative clichés (`Запомни!`, `Пробеги глазами`).
   - Rephrase Russian prose to avoid `(а)` brackets (`делал(а)`, `понял(а)`).
7. **UI Microcopy (for components in `src/components/`)**
   - No leaked internal values (`0.92×` → `Обычно`).
   - No filler hints that merely restate controls directly underneath.
   - No clipped colloquialisms (`на лицевой` → `до ответа`) or passive bureaucracy (`будет заменён файлом` → `Данные из файла заменят текущий прогресс`).
   - Consistent naming across the app (`общий Anki`, `Лекция N` in Russian copy).
   - Confirmations and status messages accurately reflect actual code behavior.
8. **Swiss Orthography & Facts**
   - Zero `ß` in German words (only `ss`), except literal mentions of the letter `` `ß` `` in Russian rule explanations.
   - Swiss prepositions and nouns (`das E-Mail`, `an der Party`, `auf dem Amt`, `auf der Botschaft`, `parkieren`, `das Velo`, `die Glace`, `das Billett`, `das Retourgeld`, `das Spital`, `das Inserat`, `das Gesuch`, `die Reservation`) preserved accurately.

## Step 3: Deliver Edits or Critique

- When asked for a **review**, list findings concisely grouped by priority, with concrete **«Было → Стало»** rewrites.
- When asked to **apply edits**, update the files directly and avoid changing unrelated logic or exercise IDs.

## Step 4: Verify

After editing any lesson JSON or component file, always run:

```bash
npm run check
```

Confirm `validate-data`, `tsc --noEmit`, `vite build`, and `verify` all pass with zero errors.
