// Shared locale settings for validate-data and verify-app.
// 'ru' is the source of truth; every other locale must mirror its structure.
export const TRANSLATED_LOCALES = ['uk', 'es', 'en', 'it'];

// Locales checked strictly: no Cyrillic leftovers, every non-Cyrillic field
// must stay identical to the ru source, every lesson file must exist.
export const STRICT_LOCALES = ['es', 'en', 'it'];

// TEMPORARY: while en lessons are being generated, missing en/lesson-XX.json
// files are tolerated. Set to false after Lesson 14 is done (strict mode for all 14).
export const EN_ALLOW_PARTIAL = false;

// TEMPORARY: while it lessons are being generated, missing it/lesson-XX.json
// files are tolerated. Set to false after Lesson 14 is done (strict mode for all 14).
export const IT_ALLOW_PARTIAL = false;

export function allowsMissingFiles(locale) {
  if (locale === 'en') return EN_ALLOW_PARTIAL;
  if (locale === 'it') return IT_ALLOW_PARTIAL;
  return !STRICT_LOCALES.includes(locale);
}
