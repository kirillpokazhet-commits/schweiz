# CONTENT_SPEC.md — Стандарт добавления новых лекций (Lektion 01–14)

Этот документ задаёт единый контракт контента и файлов для **Schritte PLUS NEU A1 (Schweiz)**. Следуя ему, новую лекцию можно добавить чисто через данные (или автоматический скилл), **не меняя код приложения в `src/`**.

---

## 1. Структура папок и исходников

1. **Исходные фото учебника** складываются в gitignored-папку `materials/lektion-XX/` (двузначный номер: `lektion-01` … `lektion-14`):
   - `kb-PP-PP-foto.jpg` — фотоистория (Foto-Hörgeschichte)
   - `kb-PP-PP-ab.jpg`, `kb-PP-PP-cd.jpg`, `kb-PP-PP-e.jpg` — разделы Kursbuch A–E
   - `kb-PP-PP-grammatik.jpg` — сводка Grammatik und Kommunikation
   - `kb-PP-PP-zwischendurch.jpg` — страницы *Zwischendurch mal…*
   - `ab-PPP-PPP-a.jpg` … `ab-PPP-PPP-test.jpg` — разделы Arbeitsbuch + *Test Lektion X* + *Fokus Alltag / Beruf*
   - `lws-PPP.jpg` — все страницы Lernwortschatz (LWS) в конце книги
2. **Обложка лекции** (светлое дневное фото в пропорции ~16:9, оптимизированный JPEG ~80–150 КБ):
   - `public/photos/lXX-slug.jpg` (например, `public/photos/l10-gesundheit.jpg`).
3. **Каталог (`data/lessons/index.json`)** — единственный источник метаданных:
   - Перевести `status` лекции с `"soon"` на `"available"`.
   - Заполнить `coverImage`, `coverPosition`, `file: "lesson-XX.json"`, проверить `icon`, `titleDe`, `titleRu`, `subtitleRu`, `goalsRu` (2–3 цели).
4. **Данные лекции (`data/lessons/lesson-XX.json`)**:
   - Должны строго соответствовать JSON Schema [data/lessons/lesson.schema.json](./data/lessons/lesson.schema.json) и проходить `npm run validate-data`.

---

## 2. Единый формат `lesson-XX.json`

В корне JSON допускаются **ровно 8 полей** (без дублирования метаданных каталога и без поля `theory`):

| Поле | Стандарт |
|---|---|
| `id` | Целое число `1..14`, совпадает с `index.json` |
| `insights` | **11 экранов теории**: `ins-XX-1a`, `ins-XX-1b`, …, `ins-XX-5b`, `ins-XX-6a` |
| `cheatsheet` | Шпаргалка из **8–12** (рекомендуется 10) ключевых фраз главы `{ de, ru }` |
| `steps` | **6 шагов** (`step-1`..`step-6`, последний с `"isTest": true`). Шаги 1–5 по схеме `i-e-e-i-e-e`, Шаг 6 — `i-e-e-e-e` |
| `exercises` | **24 коротких задания** закрепления внутри шагов (`lXX-s1-01`..`lXX-s6-04`) |
| `practiceTopics` | **5 тем практики** (`pt-XX-a`..`pt-XX-e` / `pt-XX-test`), каждая с `stepId` |
| `practiceExercises` | **≥ 50 уникальных заданий** (`lXX-p-01`..`lXX-p-50`, по ≥ 8–10 на тему), ноль дубликатов с `exercises` |
| `cards` | **Полный словарь главы** (`lXX-slug`): 100% слов из Lernwortschatz (LWS) + ключевые слова из диалогов, таблиц и теста |

---

## 3. Педагогические и языковые требования

### Швейцарский стандарт (Schweizer Hochdeutsch)
- **Никакой буквы `ß` в немецких словах**: всегда `ss` (`Strasse`, `Grüsse`, `heisst`, `Fussball`, `muss`, `Spass`).
- Исключение 1: упоминание самой буквы `` `ß` `` в русском пояснении правила.
- Исключение 2: дистракторы в задании на проверку швейцарской орфографии — обязательно выставить `"allowEszettInDistractors": true`. В правильном ответе `ß` запрещена всегда.
- Фиксировать швейцарские предлоги и лексику учебника (`das E-Mail`, `an der Party`, `auf dem Amt / auf der Botschaft`, `parkieren`, `das Velo`, `die Glace`, `das Billett`, `das Retourgeld`, `das Spital`, `das Inserat`, `die Identitätskarte`, `der Führerausweis`, `das Gesuch`, `die Reservation`).
- Приветствия/подписи по нормам Швейцарии: после `Freundliche Grüsse` **нет** запятой и `!`.

### Объяснение терминов и стиль русского текста
- Курс у пользователя ведётся на немецком, поэтому **немецкие грамматические термины сохраняются** (`Dativ Plural`, `Akkusativ`, `Präsens`, `Präteritum`, `Perfekt`, `Modalverben`, `Satzklammer`, `Infinitiv`, `Imperativ`, `trennbare Verben`, `unpersönliches Pronomen`, `Phonetik`).
- Каждый термин при первом появлении в лекции **обязательно объясняется простым живым русским языком** в скобках или короткой фразой — без сухого канцелярита и калек.
- Вежливое `Sie / Ihr` в русских переводах оформлять единообразно с заглавной (`Вы / Ваш`).
- В каждом уроке обязательно отражать не только основные разделы A–E, но и **Phonetik**, **Zwischendurch mal…**, **Fokus Alltag / Fokus Beruf** и **Test Lektion X**.

### Правила упражнений
- Сбалансированный микс всех 5 типов: `choice`, `cloze`, `dialogue`, `builder`, `match` (и в шагах, и в практике).
- В `builder` **запрещены** знаки `.`, `!`, `?` на конце токенов и приклеенные кавычки `«` / `»` — каждый токен должен быть чистым словом.
- В `dialogue` дистракторы должны отражать **реалистичные ошибки изучающих A1** (неверный модальный глагол, ошибка порядка слов, путаница `du/Sie`, неверная форма Imperativ), а не бессмысленный набор слов.
- Все 74+ заданий лекции (`exercises` + `practiceExercises`) должны быть **уникальными** по смыслу и формулировке.

### Правила карточек (`cards`)
- `word`: чистая базовая форма (лемма) **без** `/`, `(...)`, конечного `-` и артикля внутри `word`.
- Женские формы и особые формы пишутся в `wordNote` (например, `word: "Sekretär"`, `wordNote: "-e / die Sekretärin"`; `word: "helfen"`, `wordNote: "hilfst, hilft, hat geholfen"`).
- `partOfSpeech`: строго одно из `noun | verb | adj | adv | prep | pron | phrase`. Для устойчивых выражений (`bisherige Adresse`) — `article: null`, `partOfSpeech: "phrase"`.
- Для швейцарских слов ставится `"isSwiss": true`; **не дублировать** `(CH)` или `(швейц.)` внутри `translationRu`.
- Ноль невидимых символов (`\u200B`).

---

## 4. Финальная проверка

После добавления `lesson-XX.json`, обложки и обновления `index.json` обязательно выполнить:

```bash
npm run check
```

Команда последовательно прогоняет `validate-data` → `tsc --noEmit` → `vite build` → `verify-app` (включая проверку Workbox precache в `dist/sw.js`).
