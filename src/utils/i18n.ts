import { createContext, useContext } from 'react';
import type { CardDirection, CardSection, Exercise, Flashcard, UiLang } from '../types/lesson';

export interface UiStrings {
  // Common
  loadingApp: string;
  loadErrorTitle: string;
  loadErrorFallback: string;
  loadErrorNoLessons: string;
  retry: string;
  cancel: string;
  reset: string;
  replace: string;
  back: string;
  next: string;
  nextShort: string;
  finish: string;
  check: string;
  exit: string;
  all: string;
  done: string;
  lessonWord: string;
  lessonsRange: (from: number, to: number) => string;
  lessonN: (n: number) => string;
  lessonNPadded: (padded: string) => string;
  minShort: (m: number) => string;
  speakLabel: (text: string) => string;
  pronounceLabel: (text: string) => string;

  // Banners
  pwaUpdateAvailable: string;
  pwaUpdateBtn: string;
  storageWriteError: string;
  failedLessonsBanner: (ids: string) => string;

  // GlobalShell & Tabs
  goHomeAria: string;
  streakAria: (days: number) => string;
  streakTitle: string;
  settingsAria: string;
  mainNavAria: string;
  tabHome: string;
  tabWords: string;
  tabPractice: string;
  wordsDueBadgeAria: (count: number) => string;

  // HomeView
  homeHeroAria: string;
  weekActivityAria: string;
  weekRuleNote: string;
  todayGoalDone: string;
  todayGoalProgress: (practice: number, cards: number) => string;
  startLabel: string;
  continueLabel: string;
  practicePct: (pct: number) => string;
  lessonsListAria: string;
  levelSwitchAria: string;
  theoryPracticeMeta: (doneSteps: number, totalSteps: number, practicePct: number) => string;
  soonAria: string;
  soonLabel: string;
  homeSearchPlaceholder: string;
  homeSearchAria: string;
  searchTopicsSection: string;
  searchWordsSection: string;
  searchLessonsSection: string;
  searchEmpty: string;
  openTheoryBtn: string;
  openPracticeBtn: string;
  levelAllPctChip: (level: string, pct: number) => string;
  practiceLevelTitle: (level: string) => string;
  practiceLevelSub: (level: string) => string;

  // LessonView
  backToAllLessons: string;
  stepsDoneAria: (done: number, total: number) => string;
  lessonStepsAria: string;
  lessonProgram: string;
  ofCount: (done: number, total: number) => string;
  lessonReinforceAria: string;
  practiceTitle: string;
  practiceSub: string;
  lessonWordsTitle: string;
  lessonWordsSub: string;

  // LessonTheoryView
  backToLesson: string;
  conspectusHeader: (lessonId: number) => string;
  conspectusSectionsAria: string;
  allTopics: string;
  tenPhrases: string;
  lessonGoalsAria: string;
  cheatsheetBadge: string;
  mainConstructions: (lessonId: number) => string;

  // LessonWordsView
  lessonWordsHeader: (lessonId: number) => string;
  lessonCardsAria: string;
  lessonWordsProgress: (known: number, total: number, remaining: number) => string;
  lessonWordsAllDone: (total: number) => string;
  studyCardsCount: (count: number) => string;
  repeatAllCards: string;
  browseAllCount: (count: number) => string;
  lessonWordsFootnote: string;
  lessonDictAria: string;
  searchLessonPlaceholder: string;
  searchLessonAria: string;
  filterLearn: string;
  emptyFilterLesson: string;
  knownInLessonTitle: string;
  resetLessonWordsConfirm: (lessonId: number) => string;
  resetLessonWordsBtn: (lessonId: number) => string;

  // WordsHubView
  ankiScopeAria: string;
  allCount: (count: number) => string;
  ankiHeroAria: string;
  ankiKicker: string;
  wordsLevelTitle: (level: string) => string;
  allCourseWordsTitle: string;
  ankiDueSummary: (due: number, learned: number, total: number) => string;
  ankiDoneSummary: (unseen: number) => string;
  perDay: (limit: number) => string;
  reviewWordsCount: (count: number) => string;
  openReview: string;
  ankiFootnote: string;
  courseDictAria: string;
  searchCoursePlaceholder: string;
  searchCourseAria: string;
  clearSearchAria: string;
  filterWeak: string;
  reviewWeakCount: (count: number) => string;
  weakReviewTitle: string;
  undoLabel: string;
  speakCorrectAria: string;
  emptyFilterCourse: string;
  showMore: (batch: number, remaining: number) => string;

  // PracticeHubView
  practiceScopeAria: string;
  allPctChip: (pct: number) => string;
  practiceLessonAria: string;
  startPractice: string;
  continuePracticePct: (pct: number) => string;
  restartPractice: string;
  practiceLessonFootnote: string;
  globalPracticeAria: string;
  globalPracticeKicker: string;
  globalPracticeTitle: string;
  globalPracticeSub: string;
  globalPracticeFootnote: string;
  mistakesTitle: string;
  mistakesSub: string;
  practiceTopicsAria: (lessonId: number) => string;
  resetPracticeConfirm: (lessonId: number) => string;
  resetPracticeBtn: (lessonId: number) => string;

  // Flashcard sessions (Global Anki & Lesson Words)
  closeCardsAria: string;
  backToLessonWordsAria: string;
  ankiReviewTitle: string;
  freeBrowseTitle: string;
  lessonCardsMode: string;
  browseMode: string;
  remainingCount: (n: number) => string;
  resetAnkiAria: string;
  resetAnkiConfirm: string;
  resetLessonCardsAria: string;
  resetLessonCardsConfirm: (lessonId: number) => string;
  articleHidden: string;
  hideArticle: string;
  reviewModeChip: (due: number) => string;
  browseModeChip: (total: number) => string;
  studyCardsModeChip: string;
  browseNotice: string;
  noWordsInSectionTitle: string;
  noWordsInSectionSub: string;
  backToWords: string;
  ankiRoundDoneBadge: string;
  ankiAllDoneTitle: string;
  ankiInMemory: (learned: number, total: number) => string;
  ankiMoreUnseen: (unseen: number) => string;
  ankiNextDue: (interval: string) => string;
  learnMoreNew: (count: number) => string;
  lessonWordsDoneBadge: (lessonId: number) => string;
  lessonWordsDoneTitle: string;
  lessonWordsDoneSub: (lessonId: number, known: number, total: number) => string;
  repeatWholeLesson: string;
  backToWordsList: string;
  flipCardBackAria: string;
  flipCardAria: string;
  articleHiddenBadge: string;
  translateToDeBadge: string;
  tapToFlip: string;
  speakExampleAria: (ex: string) => string;
  showAnswer: string;
  rateAgain: string;
  rateHard: string;
  rateGood: string;
  rateEasy: string;
  rateNow: string;
  lessonAgainTitle: string;
  lessonAgainSub: string;
  lessonKnowTitle: string;
  lessonKnowSub: string;

  // StepRunnerView
  practiceMistakesHeader: string;
  practiceLessonHeader: (lessonId: number) => string;
  practiceAllHeader: string;
  practiceTopicHeader: (badge: string) => string;
  openCheatsheetAria: string;
  openCheatsheetTitle: string;
  noMistakesTitle: string;
  noExercisesTitle: string;
  noMistakesSub: string;
  noExercisesSub: string;
  backToPractice: string;
  stepPassedBadge: (badge: string) => string;
  mistakesClosedBadge: string;
  practice100Badge: string;
  stepPassedTitle: (badge: string) => string;
  mistakesWorkedTitle: string;
  practice100Title: string;
  stepPassedSub: (title: string) => string;
  mistakesWorkedSub: string;
  practice100Sub: string;
  progressLabel: string;
  accuracyLabel: string;
  nextStepBtn: (badge: string) => string;
  retryBadge: string;
  speakReplicaAria: string;
  chooseNaturalReply: string;
  speakSentenceAria: string;
  clozeBankAria: string;
  builderZoneAria: string;
  builderPlaceholder: string;
  wordBankAria: string;
  matchHint: string;
  feedbackCorrect: string;
  feedbackWrong: string;
  correctPrefix: string;
  understoodNext: string;
  cheatsheetDialogAria: string;
  cheatsheetTitle: (lessonId: number) => string;
  closeCheatsheetAria: string;

  // ArticleBlocks & BannerArtwork
  examplesHeading: string;
  progressAria: (pct: number) => string;
  swissVictoryDefault: string;

  // SettingsSheet
  settingsDialogAria: string;
  settingsTitle: string;
  closeSettingsAria: string;
  progressSummaryAria: string;
  statStreakDays: string;
  statActiveDays: string;
  statAnkiWords: string;
  sectionLanguage: string;
  sectionSpeech: string;
  speechUnsupported: string;
  voiceLabel: string;
  engineKatja: string;
  engineSystem: string;
  testKatjaBtn: string;
  systemSpeechUnsupported: string;
  germanRegionLabel: string;
  regionAuto: string;
  deviceVoiceLabel: string;
  noGermanVoicesWarning: string;
  voiceSelectAria: string;
  voiceAutoOption: (lang: string) => string;
  testVoiceAria: string;
  testVoiceBtn: string;
  testSpeechBtn: string;
  speechRateLabel: string;
  rateSlow: string;
  rateNormal: string;
  rateFast: string;
  autoSpeakTitle: string;
  autoSpeakSub: string;
  sectionCards: string;
  dailyNewLimitLabel: string;
  dailyNewLimitHint: string;
  cardDirectionLabel: string;
  dirMixed: string;
  hideArticleTitle: string;
  hideArticleSub: string;
  colorizeArticlesTitle: string;
  colorizeArticlesSubSuffix: string;
  dayCutoffLabel: string;
  dayCutoffHint: string;
  sectionBackup: string;
  lastBackupLine: (dateStr: string) => string;
  noBackupYet: string;
  backupReminder: string;
  downloadBackupBtn: string;
  restoreBackupBtn: string;
  importConfirmText: string;
  targetedResetLabel: string;
  resetGlobalAnkiBtn: string;
  resetAllBtn: string;
  confirmResetAnki: string;
  confirmResetLesson: (lessonId: number) => string;
  confirmResetAll: string;
  msgBackupSaved: string;
  msgBackupSaveErr: string;
  msgInvalidJson: string;
  msgRestoreOk: string;
  msgRestoreErr: string;
  msgAnkiReset: string;
  msgLessonReset: (lessonId: number) => string;
  msgAllReset: string;
  dateLocale: string;

  // Dynamic helpers
  sectionLabel: (sec: CardSection) => string;
  exerciseTypeLabel: (type: Exercise['type']) => string;
  posBadgeLabel: (card: Flashcard) => string;
}

const RU: UiStrings = {
  loadingApp: 'Загружаем Schritte PLUS NEU A1…',
  loadErrorTitle: 'Ошибка загрузки:',
  loadErrorFallback: 'Ошибка загрузки данных',
  loadErrorNoLessons: 'Не удалось загрузить ни одной лекции. Проверь сеть и попробуй снова.',
  retry: 'Повторить',
  cancel: 'Отмена',
  reset: 'Сбросить',
  replace: 'Заменить',
  back: 'Назад',
  next: 'Далее',
  nextShort: 'Дальше',
  finish: 'Завершить',
  check: 'Проверить',
  exit: 'Выйти',
  all: 'Все',
  done: 'Готово',
  lessonWord: 'Лекция',
  lessonsRange: (from, to) => `Лекции ${from}–${to}`,
  lessonN: (n) => `Лекция ${n}`,
  lessonNPadded: (padded) => `Лекция ${padded}`,
  minShort: (m) => `~${m} м`,
  speakLabel: (text) => `Озвучить: ${text}`,
  pronounceLabel: (text) => `Произнести ${text}`,

  pwaUpdateAvailable: 'Доступна обновлённая версия курса.',
  pwaUpdateBtn: 'Обновить',
  storageWriteError:
    'Не удалось сохранить прогресс в память браузера (возможно, включён приватный режим).',
  failedLessonsBanner: (ids) => `Не загрузились лекции: ${ids}.`,

  goHomeAria: 'На главную — Schritte Plus',
  streakAria: (days) => `Серия дней: ${days}`,
  streakTitle: 'Серия дней',
  settingsAria: 'Настройки и резервная копия',
  mainNavAria: 'Основная навигация',
  tabHome: 'Главная',
  tabWords: 'Слова',
  tabPractice: 'Практика',
  wordsDueBadgeAria: (count) => `Готово слов в Anki: ${count}`,

  homeHeroAria: 'Приветствие и продолжение обучения',
  weekActivityAria: 'Активность за неделю',
  weekRuleNote:
    '1 урок теории, 5 верных ответов в практике или 10 карточек сохраняют серию дней.',
  todayGoalDone: 'Серия за сегодня засчитана',
  todayGoalProgress: (practice, cards) =>
    `Сегодня: ${practice}/5 в практике · ${cards}/10 карточек (или 1 урок теории)`,
  startLabel: 'Начать',
  continueLabel: 'Продолжить',
  practicePct: (pct) => `Практика (${pct}%)`,
  lessonsListAria: 'Лекции курса',
  levelSwitchAria: 'Уровень курса',
  theoryPracticeMeta: (doneSteps, totalSteps, practicePct) =>
    `Теория ${doneSteps}/${totalSteps} · Практика ${practicePct}%`,
  soonAria: 'Скоро в курсе',
  soonLabel: 'Скоро',
  homeSearchPlaceholder: 'Тема, правило или слово…',
  homeSearchAria: 'Поиск по темам и словам курса',
  searchTopicsSection: 'Темы и правила',
  searchWordsSection: 'Слова курса',
  searchLessonsSection: 'Лекции',
  searchEmpty: 'Ничего не найдено. Попробуй другое слово или название правила.',
  openTheoryBtn: 'Теория',
  openPracticeBtn: 'Практика',
  levelAllPctChip: (level, pct) => `Весь ${level} · ${pct}%`,
  practiceLevelTitle: (level) => `Практика · ${level}`,
  practiceLevelSub: (level) => `Задания по всем лекциям ${level} вперемешку`,

  backToAllLessons: 'Назад ко всем лекциям',
  stepsDoneAria: (done, total) => `Пройдено уроков: ${done} из ${total}`,
  lessonStepsAria: 'Уроки лекции',
  lessonProgram: 'Программа лекции',
  ofCount: (done, total) => `${done} из ${total}`,
  lessonReinforceAria: 'Закрепление лекции',
  practiceTitle: 'Практика',
  practiceSub: 'Отработка всех тем',
  lessonWordsTitle: 'Слова лекции',
  lessonWordsSub: 'Список и карточки',

  backToLesson: 'Назад к лекции',
  conspectusHeader: (id) => `Лекция ${id} · Конспект`,
  conspectusSectionsAria: 'Разделы конспекта',
  allTopics: 'Все темы',
  tenPhrases: '10 фраз',
  lessonGoalsAria: 'Цели лекции',
  cheatsheetBadge: 'Шпаргалка',
  mainConstructions: (id) => `Главные конструкции Лекции ${id}`,

  lessonWordsHeader: (id) => `Лекция ${id} · Слова лекции`,
  lessonCardsAria: 'Карточки лекции',
  lessonWordsProgress: (known, total, remaining) =>
    `Изучено ${known} из ${total} · осталось ${remaining}`,
  lessonWordsAllDone: (total) => `Все ${total} слов лекции отмечены как изученные`,
  studyCardsCount: (count) => `Учить карточки (${count})`,
  repeatAllCards: 'Повторить все карточки',
  browseAllCount: (count) => `Полистать все (${count})`,
  lessonWordsFootnote: 'Прогресс слов внутри лекции отделён от общего Anki во вкладке «Слова».',
  lessonDictAria: 'Список слов лекции',
  searchLessonPlaceholder: 'Найти слово в лекции (DE или RU)…',
  searchLessonAria: 'Поиск по словам лекции',
  filterLearn: 'Учить',
  emptyFilterLesson: 'По этому фильтру слов не найдено.',
  knownInLessonTitle: 'Изучено в лекции',
  resetLessonWordsConfirm: (id) => `Сбросить отметки слов в Лекции ${id}?`,
  resetLessonWordsBtn: (id) => `Сбросить слова Лекции ${id}`,

  ankiScopeAria: 'Фильтр Anki по лекции',
  allCount: (count) => `Все (${count})`,
  ankiHeroAria: 'Интервальное повторение Anki',
  ankiKicker: 'Интервальное повторение · Anki',
  wordsLevelTitle: (level) => `Слова · ${level}`,
  allCourseWordsTitle: 'Все слова курса',
  ankiDueSummary: (due, learned, total) =>
    `На сегодня готово ${due} слов · в памяти ${learned} из ${total}`,
  ankiDoneSummary: (unseen) => `На сегодня всё повторено · в запасе ${unseen} новых`,
  perDay: (limit) => `${limit}/день`,
  reviewWordsCount: (count) => `Повторить слова (${count})`,
  openReview: 'Открыть повторение',
  ankiFootnote: 'Независимый график Anki · не связан со словами внутри лекций',
  courseDictAria: 'Словарь курса',
  searchCoursePlaceholder: 'Найти слово (DE или RU)…',
  searchCourseAria: 'Поиск по словарю',
  clearSearchAria: 'Очистить поиск',
  filterWeak: 'Сложные',
  reviewWeakCount: (count) => `Повторить сложные (${count})`,
  weakReviewTitle: 'Anki · сложные слова',
  undoLabel: 'Отменить',
  speakCorrectAria: 'Озвучить правильный ответ',
  emptyFilterCourse: 'Ничего не найдено по этому фильтру.',
  showMore: (batch, remaining) => `Показать ещё (${batch} из ${remaining})`,

  practiceScopeAria: 'Выбор раздела практики',
  allPctChip: (pct) => `Все · ${pct}%`,
  practiceLessonAria: 'Практика лекции',
  startPractice: 'Начать практику',
  continuePracticePct: (pct) => `Продолжить практику (${pct}%)`,
  restartPractice: 'Пройти практику заново',
  practiceLessonFootnote:
    'Прогресс сохраняется после каждого ответа · шпаргалка «?» внутри заданий',
  globalPracticeAria: 'Общая практика',
  globalPracticeKicker: 'Общая практика',
  globalPracticeTitle: 'Практика по всем темам',
  globalPracticeSub: 'Задания из всех открытых лекций вперемешку',
  globalPracticeFootnote: 'Без клавиатуры · шпаргалка «?» открывается внутри заданий',
  mistakesTitle: 'Работа над ошибками',
  mistakesSub: 'Отработать задания с промахами',
  practiceTopicsAria: (id) => `Темы практики Лекции ${id}`,
  resetPracticeConfirm: (id) => `Сбросить практику Лекции ${id} на 0%?`,
  resetPracticeBtn: (id) => `Сбросить практику Лекции ${id}`,

  closeCardsAria: 'Закрыть карточки',
  backToLessonWordsAria: 'Вернуться к словам лекции',
  ankiReviewTitle: 'Anki · повторение',
  freeBrowseTitle: 'Свободный просмотр',
  lessonCardsMode: 'Карточки лекции',
  browseMode: 'Просмотр',
  remainingCount: (n) => `Осталось: ${n}`,
  resetAnkiAria: 'Сбросить прогресс Anki',
  resetAnkiConfirm: 'Сбросить историю Anki для этих слов?',
  resetLessonCardsAria: 'Сбросить слова этой лекции',
  resetLessonCardsConfirm: (id) => `Сбросить прогресс карточек Лекции ${id}?`,
  articleHidden: 'Артикль скрыт',
  hideArticle: 'Скрыть артикль',
  reviewModeChip: (due) => `Повторение (${due})`,
  browseModeChip: (total) => `Просмотр (${total})`,
  studyCardsModeChip: 'Учить карточки',
  browseNotice: 'Свободный режим: график Anki не меняется.',
  noWordsInSectionTitle: 'В этом разделе пока нет слов',
  noWordsInSectionSub: 'Выбери открытую лекцию или весь курс.',
  backToWords: 'Вернуться к словам',
  ankiRoundDoneBadge: 'Anki · раунд завершён',
  ankiAllDoneTitle: 'На сегодня всё повторено!',
  ankiInMemory: (learned, total) => `В памяти Anki: ${learned} из ${total}.`,
  ankiMoreUnseen: (unseen) => ` В запасе ещё ${unseen} новых слов.`,
  ankiNextDue: (interval) => ` Следующее повторение через ${interval}.`,
  learnMoreNew: (count) => `Учить ещё +${count} новых слов`,
  lessonWordsDoneBadge: (id) => `Лекция ${id} · слова пройдены`,
  lessonWordsDoneTitle: 'Карточки лекции пройдены!',
  lessonWordsDoneSub: (id, known, total) =>
    `В Лекции ${id} отмечено как изученные: ${known} из ${total}.`,
  repeatWholeLesson: 'Повторить всю лекцию ещё раз',
  backToWordsList: 'Вернуться к списку слов',
  flipCardBackAria: 'Перевернуть карточку обратно',
  flipCardAria: 'Перевернуть карточку',
  articleHiddenBadge: 'артикль скрыт',
  translateToDeBadge: 'переведи на DE',
  tapToFlip: 'Нажми, чтобы перевернуть',
  speakExampleAria: (ex) => `Озвучить пример: ${ex}`,
  showAnswer: 'Показать ответ',
  rateAgain: 'Снова',
  rateHard: 'Трудно',
  rateGood: 'Хорошо',
  rateEasy: 'Легко',
  rateNow: 'сейчас',
  lessonAgainTitle: 'Ещё раз',
  lessonAgainSub: 'вернётся скоро',
  lessonKnowTitle: 'Знаю',
  lessonKnowSub: 'отметить в лекции',

  practiceMistakesHeader: 'Работа над ошибками',
  practiceLessonHeader: (id) => `Практика · Лекция ${id}`,
  practiceAllHeader: 'Практика · Все лекции',
  practiceTopicHeader: (badge) => `Практика · ${badge}`,
  openCheatsheetAria: 'Подсмотреть шпаргалку',
  openCheatsheetTitle: 'Шпаргалка по правилу',
  noMistakesTitle: 'Ошибок нет!',
  noExercisesTitle: 'Заданий нет',
  noMistakesSub: 'Все сложные задания уже разобраны без промахов.',
  noExercisesSub: 'В этом разделе пока нет заданий.',
  backToPractice: 'Вернуться в практику',
  stepPassedBadge: (badge) => `${badge} · пройден`,
  mistakesClosedBadge: 'Ошибки закрыты',
  practice100Badge: 'Практика · 100%',
  stepPassedTitle: (badge) => `${badge} пройден!`,
  mistakesWorkedTitle: 'Ошибки отработаны!',
  practice100Title: '100% — практика пройдена!',
  stepPassedSub: (title) => `Теория и задания по теме «${title}» пройдены.`,
  mistakesWorkedSub: 'Сложные задания успешно закрыты.',
  practice100Sub: 'Все задания этого блока пройдены без пропусков.',
  progressLabel: 'Прогресс',
  accuracyLabel: 'Точность',
  nextStepBtn: (badge) => `Дальше: ${badge}`,
  retryBadge: 'Повтор',
  speakReplicaAria: 'Озвучить реплику',
  chooseNaturalReply: 'Выбери естественный ответ:',
  speakSentenceAria: 'Озвучить предложение',
  clozeBankAria: 'Варианты для вставки',
  builderZoneAria: 'Собранная фраза',
  builderPlaceholder: 'Нажимай на слова ниже, чтобы собрать фразу…',
  wordBankAria: 'Банк слов',
  matchHint: 'Выбери карточку в любой колонке, затем пару к ней.',
  feedbackCorrect: 'Правильно!',
  feedbackWrong: 'Есть ошибка — разберём',
  correctPrefix: 'Правильно:',
  understoodNext: 'Понятно, дальше',
  cheatsheetDialogAria: 'Шпаргалка по лекции',
  cheatsheetTitle: (id) => `Шпаргалка · Лекция ${id}`,
  closeCheatsheetAria: 'Закрыть шпаргалку',

  examplesHeading: 'Примеры с озвучкой',
  progressAria: (pct) => `Прогресс ${pct}%`,
  swissVictoryDefault: 'Швейцарская вершина',

  settingsDialogAria: 'Настройки и прогресс',
  settingsTitle: 'Настройки и прогресс',
  closeSettingsAria: 'Закрыть настройки',
  progressSummaryAria: 'Сводка прогресса',
  statStreakDays: 'Серия дней',
  statActiveDays: 'Дней занятий',
  statAnkiWords: 'Слов в Anki',
  sectionLanguage: 'Язык интерфейса',
  sectionSpeech: 'Озвучка',
  speechUnsupported: 'Этот браузер не поддерживает воспроизведение озвучки.',
  voiceLabel: 'Голос',
  engineKatja: 'Встроенный (Katja)',
  engineSystem: 'Голос устройства',
  testKatjaBtn: 'Проверить голос Katja',
  systemSpeechUnsupported: 'Этот браузер не поддерживает системный синтез речи.',
  germanRegionLabel: 'Регион немецкого',
  regionAuto: 'Авто',
  deviceVoiceLabel: 'Голос устройства',
  noGermanVoicesWarning:
    'В системе не найдены немецкие голоса (de). На iPhone: Настройки → Универсальный доступ → Устный контент → Голоса → Немецкий. На Android: Настройки → Синтез речи Google → Установить голосовые данные (Deutsch).',
  voiceSelectAria: 'Выбор голоса озвучки',
  voiceAutoOption: (lang) => `Авто (${lang === 'auto' ? 'CH → DE' : lang})`,
  testVoiceAria: 'Проверить выбранный голос',
  testVoiceBtn: 'Тест',
  testSpeechBtn: 'Проверить озвучку',
  speechRateLabel: 'Скорость речи',
  rateSlow: 'Медленно',
  rateNormal: 'Обычно',
  rateFast: 'Быстро',
  autoSpeakTitle: 'Автоозвучка карточек',
  autoSpeakSub: 'Произносить немецкое слово при показе и перевороте',
  sectionCards: 'Карточки и ритм',
  dailyNewLimitLabel: 'Новых слов в день (общий Anki)',
  dailyNewLimitHint: 'Действует только во вкладке «Слова». Карточки внутри лекций без лимита.',
  cardDirectionLabel: 'Направление карточек',
  dirMixed: 'Смешанно',
  hideArticleTitle: 'Скрывать артикль до ответа',
  hideArticleSub: 'Тренируй род (der / die / das) до переворота карточки',
  colorizeArticlesTitle: 'Подсвечивать род цветом',
  colorizeArticlesSubSuffix: 'на карточках и в словаре',
  dayCutoffLabel: 'Начало учебного дня',
  dayCutoffHint:
    'Если занимаешься после полуночи, выбери 03:00 или 05:00 — ночной заход не разорвёт серию.',
  sectionBackup: 'Резервная копия и сброс',
  lastBackupLine: (dateStr) => `Последняя копия: ${dateStr}.`,
  noBackupYet: 'Резервная копия ещё не сохранялась.',
  backupReminder: ' Сохрани JSON-файл, чтобы не потерять прогресс при смене телефона.',
  downloadBackupBtn: 'Скачать резервную копию',
  restoreBackupBtn: 'Восстановить из файла',
  importConfirmText: 'Данные из файла заменят текущий прогресс. Продолжить?',
  targetedResetLabel: 'Точечный сброс прогресса',
  resetGlobalAnkiBtn: 'Общий Anki',
  resetAllBtn: 'Всё',
  confirmResetAnki: 'Сбросить всю историю повторений во вкладке «Слова» (общий Anki)?',
  confirmResetLesson: (id) => `Сбросить теорию, практику и слова Лекции ${id}?`,
  confirmResetAll: 'Удалить весь прогресс по курсу? Настройки сохранятся.',
  msgBackupSaved: 'Резервная копия сохранена в файл.',
  msgBackupSaveErr: 'Не удалось сохранить файл.',
  msgInvalidJson: 'Файл повреждён или не является JSON.',
  msgRestoreOk: 'Прогресс успешно восстановлен.',
  msgRestoreErr: 'Файл повреждён или неверного формата.',
  msgAnkiReset: 'История общего Anki сброшена.',
  msgLessonReset: (id) => `Прогресс Лекции ${id} сброшен.`,
  msgAllReset: 'Весь прогресс очищен (настройки сохранены).',
  dateLocale: 'ru-RU',

  sectionLabel: (sec) => (sec === 'Foto' ? 'История' : sec),
  exerciseTypeLabel: (type) => {
    switch (type) {
      case 'choice':
        return 'Выбор ответа';
      case 'dialogue':
        return 'Живой диалог';
      case 'cloze':
        return 'Вставка слова';
      case 'builder':
        return 'Сбор фразы';
      case 'match':
        return 'Соединение пар';
    }
  },
  posBadgeLabel: (card) => {
    if (card.partOfSpeech === 'noun') {
      if (card.article === 'der') return 'der · м. р.';
      if (card.article === 'die') return 'die · ж. р.';
      if (card.article === 'das') return 'das · ср. р.';
      if (card.article === 'die (Pl.)') return 'die · мн. ч.';
    }
    const map: Record<Flashcard['partOfSpeech'], string> = {
      noun: 'сущ.',
      verb: 'глагол',
      adj: 'прилаг.',
      adv: 'наречие',
      prep: 'предлог',
      pron: 'местоим.',
      phrase: 'фраза',
    };
    return map[card.partOfSpeech];
  },
};

const UK: UiStrings = {
  loadingApp: 'Завантажуємо Schritte PLUS NEU A1…',
  loadErrorTitle: 'Помилка завантаження:',
  loadErrorFallback: 'Помилка завантаження даних',
  loadErrorNoLessons: 'Не вдалося завантажити жодної лекції. Перевір мережу та спробуй ще раз.',
  retry: 'Повторити',
  cancel: 'Скасувати',
  reset: 'Скинути',
  replace: 'Замінити',
  back: 'Назад',
  next: 'Далі',
  nextShort: 'Далі',
  finish: 'Завершити',
  check: 'Перевірити',
  exit: 'Вийти',
  all: 'Усі',
  done: 'Готово',
  lessonWord: 'Лекція',
  lessonsRange: (from, to) => `Лекції ${from}–${to}`,
  lessonN: (n) => `Лекція ${n}`,
  lessonNPadded: (padded) => `Лекція ${padded}`,
  minShort: (m) => `~${m} хв`,
  speakLabel: (text) => `Озвучити: ${text}`,
  pronounceLabel: (text) => `Вимовити ${text}`,

  pwaUpdateAvailable: 'Доступна оновлена версія курсу.',
  pwaUpdateBtn: 'Оновити',
  storageWriteError:
    'Не вдалося зберегти прогрес у пам’ять браузера (можливо, увімкнено приватний режим).',
  failedLessonsBanner: (ids) => `Не завантажилися лекції: ${ids}.`,

  goHomeAria: 'На головну — Schritte Plus',
  streakAria: (days) => `Серія днів: ${days}`,
  streakTitle: 'Серія днів',
  settingsAria: 'Налаштування та резервна копія',
  mainNavAria: 'Основна навігація',
  tabHome: 'Головна',
  tabWords: 'Слова',
  tabPractice: 'Практика',
  wordsDueBadgeAria: (count) => `Готово слів в Anki: ${count}`,

  homeHeroAria: 'Вітання та продовження навчання',
  weekActivityAria: 'Активність за тиждень',
  weekRuleNote:
    '1 урок теорії, 5 правильних відповідей у практиці або 10 карток зберігають серію днів.',
  todayGoalDone: 'Серію за сьогодні зараховано',
  todayGoalProgress: (practice, cards) =>
    `Сьогодні: ${practice}/5 у практиці · ${cards}/10 карток (або 1 урок теорії)`,
  startLabel: 'Почати',
  continueLabel: 'Продовжити',
  practicePct: (pct) => `Практика (${pct}%)`,
  lessonsListAria: 'Лекції курсу',
  levelSwitchAria: 'Рівень курсу',
  theoryPracticeMeta: (doneSteps, totalSteps, practicePct) =>
    `Теорія ${doneSteps}/${totalSteps} · Практика ${practicePct}%`,
  soonAria: 'Незабаром у курсі',
  soonLabel: 'Скоро',
  homeSearchPlaceholder: 'Тема, правило або слово…',
  homeSearchAria: 'Пошук за темами та словами курсу',
  searchTopicsSection: 'Теми і правила',
  searchWordsSection: 'Слова курсу',
  searchLessonsSection: 'Лекції',
  searchEmpty: 'Нічого не знайдено. Спробуй інше слово або назву правила.',
  openTheoryBtn: 'Теорія',
  openPracticeBtn: 'Практика',
  levelAllPctChip: (level, pct) => `Увесь ${level} · ${pct}%`,
  practiceLevelTitle: (level) => `Практика · ${level}`,
  practiceLevelSub: (level) => `Завдання з усіх лекцій ${level} упереміш`,

  backToAllLessons: 'Назад до всіх лекцій',
  stepsDoneAria: (done, total) => `Пройдено уроків: ${done} із ${total}`,
  lessonStepsAria: 'Уроки лекції',
  lessonProgram: 'Програма лекції',
  ofCount: (done, total) => `${done} із ${total}`,
  lessonReinforceAria: 'Закріплення лекції',
  practiceTitle: 'Практика',
  practiceSub: 'Відпрацювання всіх тем',
  lessonWordsTitle: 'Слова лекції',
  lessonWordsSub: 'Список і картки',

  backToLesson: 'Назад до лекції',
  conspectusHeader: (id) => `Лекція ${id} · Конспект`,
  conspectusSectionsAria: 'Розділи конспекту',
  allTopics: 'Усі теми',
  tenPhrases: '10 фраз',
  lessonGoalsAria: 'Цілі лекції',
  cheatsheetBadge: 'Шпаргалка',
  mainConstructions: (id) => `Головні конструкції Лекції ${id}`,

  lessonWordsHeader: (id) => `Лекція ${id} · Слова лекції`,
  lessonCardsAria: 'Картки лекції',
  lessonWordsProgress: (known, total, remaining) =>
    `Вивчено ${known} із ${total} · залишилось ${remaining}`,
  lessonWordsAllDone: (total) => `Усі ${total} слів лекції позначено як вивчені`,
  studyCardsCount: (count) => `Вчити картки (${count})`,
  repeatAllCards: 'Повторити всі картки',
  browseAllCount: (count) => `Погортати всі (${count})`,
  lessonWordsFootnote: 'Прогрес слів усередині лекції відокремлений від спільного Anki у вкладці «Слова».',
  lessonDictAria: 'Список слів лекції',
  searchLessonPlaceholder: 'Знайти слово в лекції (DE або RU)…',
  searchLessonAria: 'Пошук за словами лекції',
  filterLearn: 'Вчити',
  emptyFilterLesson: 'За цим фільтром слів не знайдено.',
  knownInLessonTitle: 'Вивчено в лекції',
  resetLessonWordsConfirm: (id) => `Скинути позначки слів у Лекції ${id}?`,
  resetLessonWordsBtn: (id) => `Скинути слова Лекції ${id}`,

  ankiScopeAria: 'Фільтр Anki за лекцією',
  allCount: (count) => `Усі (${count})`,
  ankiHeroAria: 'Інтервальне повторення Anki',
  ankiKicker: 'Інтервальне повторення · Anki',
  wordsLevelTitle: (level) => `Слова · ${level}`,
  allCourseWordsTitle: 'Усі слова курсу',
  ankiDueSummary: (due, learned, total) =>
    `На сьогодні готово ${due} слів · у пам’яті ${learned} із ${total}`,
  ankiDoneSummary: (unseen) => `На сьогодні все повторено · у запасі ${unseen} нових`,
  perDay: (limit) => `${limit}/день`,
  reviewWordsCount: (count) => `Повторити слова (${count})`,
  openReview: 'Відкрити повторення',
  ankiFootnote: 'Незалежний графік Anki · не пов’язаний зі словами всередині лекцій',
  courseDictAria: 'Словник курсу',
  searchCoursePlaceholder: 'Знайти слово (DE або RU)…',
  searchCourseAria: 'Пошук у словнику',
  clearSearchAria: 'Очистити пошук',
  filterWeak: 'Складні',
  reviewWeakCount: (count) => `Повторити складні (${count})`,
  weakReviewTitle: 'Anki · складні слова',
  undoLabel: 'Скасувати',
  speakCorrectAria: 'Озвучити правильну відповідь',
  emptyFilterCourse: 'Нічого не знайдено за цим фільтром.',
  showMore: (batch, remaining) => `Показати ще (${batch} із ${remaining})`,

  practiceScopeAria: 'Вибір розділу практики',
  allPctChip: (pct) => `Усі · ${pct}%`,
  practiceLessonAria: 'Практика лекції',
  startPractice: 'Почати практику',
  continuePracticePct: (pct) => `Продовжити практику (${pct}%)`,
  restartPractice: 'Пройти практику заново',
  practiceLessonFootnote:
    'Прогрес зберігається після кожної відповіді · шпаргалка «?» всередині завдань',
  globalPracticeAria: 'Спільна практика',
  globalPracticeKicker: 'Спільна практика',
  globalPracticeTitle: 'Практика з усіх тем',
  globalPracticeSub: 'Завдання з усіх відкритих лекцій упереміш',
  globalPracticeFootnote: 'Без клавіатури · шпаргалка «?» відкривається всередині завдань',
  mistakesTitle: 'Робота над помилками',
  mistakesSub: 'Відпрацювати завдання з промахами',
  practiceTopicsAria: (id) => `Теми практики Лекції ${id}`,
  resetPracticeConfirm: (id) => `Скинути практику Лекції ${id} на 0%?`,
  resetPracticeBtn: (id) => `Скинути практику Лекції ${id}`,

  closeCardsAria: 'Закрити картки',
  backToLessonWordsAria: 'Повернутися до слів лекції',
  ankiReviewTitle: 'Anki · повторення',
  freeBrowseTitle: 'Вільний перегляд',
  lessonCardsMode: 'Картки лекції',
  browseMode: 'Перегляд',
  remainingCount: (n) => `Залишилось: ${n}`,
  resetAnkiAria: 'Скинути прогрес Anki',
  resetAnkiConfirm: 'Скинути історію Anki для цих слів?',
  resetLessonCardsAria: 'Скинути слова цієї лекції',
  resetLessonCardsConfirm: (id) => `Скинути прогрес карток Лекції ${id}?`,
  articleHidden: 'Артикль приховано',
  hideArticle: 'Приховати артикль',
  reviewModeChip: (due) => `Повторення (${due})`,
  browseModeChip: (total) => `Перегляд (${total})`,
  studyCardsModeChip: 'Вчити картки',
  browseNotice: 'Вільний режим: графік Anki не змінюється.',
  noWordsInSectionTitle: 'У цьому розділі поки немає слів',
  noWordsInSectionSub: 'Обери відкриту лекцію або весь курс.',
  backToWords: 'Повернутися до слів',
  ankiRoundDoneBadge: 'Anki · раунд завершено',
  ankiAllDoneTitle: 'На сьогодні все повторено!',
  ankiInMemory: (learned, total) => `У пам’яті Anki: ${learned} із ${total}.`,
  ankiMoreUnseen: (unseen) => ` У запасі ще ${unseen} нових слів.`,
  ankiNextDue: (interval) => ` Наступне повторення через ${interval}.`,
  learnMoreNew: (count) => `Вчити ще +${count} нових слів`,
  lessonWordsDoneBadge: (id) => `Лекція ${id} · слова пройдено`,
  lessonWordsDoneTitle: 'Картки лекції пройдено!',
  lessonWordsDoneSub: (id, known, total) =>
    `У Лекції ${id} позначено як вивчені: ${known} із ${total}.`,
  repeatWholeLesson: 'Повторити всю лекцію ще раз',
  backToWordsList: 'Повернутися до списку слів',
  flipCardBackAria: 'Перевернути картку назад',
  flipCardAria: 'Перевернути картку',
  articleHiddenBadge: 'артикль приховано',
  translateToDeBadge: 'переклади на DE',
  tapToFlip: 'Натисни, щоб перевернути',
  speakExampleAria: (ex) => `Озвучити приклад: ${ex}`,
  showAnswer: 'Показати відповідь',
  rateAgain: 'Знову',
  rateHard: 'Важко',
  rateGood: 'Добре',
  rateEasy: 'Легко',
  rateNow: 'зараз',
  lessonAgainTitle: 'Ще раз',
  lessonAgainSub: 'повернеться скоро',
  lessonKnowTitle: 'Знаю',
  lessonKnowSub: 'позначити в лекції',

  practiceMistakesHeader: 'Робота над помилками',
  practiceLessonHeader: (id) => `Практика · Лекція ${id}`,
  practiceAllHeader: 'Практика · Усі лекції',
  practiceTopicHeader: (badge) => `Практика · ${badge}`,
  openCheatsheetAria: 'Підглянути шпаргалку',
  openCheatsheetTitle: 'Шпаргалка за правилом',
  noMistakesTitle: 'Помилок немає!',
  noExercisesTitle: 'Завдань немає',
  noMistakesSub: 'Усі складні завдання вже розібрано без промахів.',
  noExercisesSub: 'У цьому розділі поки немає завдань.',
  backToPractice: 'Повернутися до практики',
  stepPassedBadge: (badge) => `${badge} · пройдено`,
  mistakesClosedBadge: 'Помилки закрито',
  practice100Badge: 'Практика · 100%',
  stepPassedTitle: (badge) => `${badge} пройдено!`,
  mistakesWorkedTitle: 'Помилки відпрацьовано!',
  practice100Title: '100% — практику пройдено!',
  stepPassedSub: (title) => `Теорія та завдання за темою «${title}» пройдено.`,
  mistakesWorkedSub: 'Складні завдання успішно закрито.',
  practice100Sub: 'Усі завдання цього блоку пройдено без пропусків.',
  progressLabel: 'Прогрес',
  accuracyLabel: 'Точність',
  nextStepBtn: (badge) => `Далі: ${badge}`,
  retryBadge: 'Повтор',
  speakReplicaAria: 'Озвучити репліку',
  chooseNaturalReply: 'Обери природну відповідь:',
  speakSentenceAria: 'Озвучити речення',
  clozeBankAria: 'Варіанти для вставки',
  builderZoneAria: 'Зібрана фраза',
  builderPlaceholder: 'Натискай на слова нижче, щоб зібрати фразу…',
  wordBankAria: 'Банк слів',
  matchHint: 'Обери картку в будь-якій колонці, потім пару до неї.',
  feedbackCorrect: 'Правильно!',
  feedbackWrong: 'Є помилка — розберемо',
  correctPrefix: 'Правильно:',
  understoodNext: 'Зрозуміло, далі',
  cheatsheetDialogAria: 'Шпаргалка до лекції',
  cheatsheetTitle: (id) => `Шпаргалка · Лекція ${id}`,
  closeCheatsheetAria: 'Закрити шпаргалку',

  examplesHeading: 'Приклади з озвучкою',
  progressAria: (pct) => `Прогрес ${pct}%`,
  swissVictoryDefault: 'Швейцарська вершина',

  settingsDialogAria: 'Налаштування та прогрес',
  settingsTitle: 'Налаштування та прогрес',
  closeSettingsAria: 'Закрити налаштування',
  progressSummaryAria: 'Зведення прогресу',
  statStreakDays: 'Серія днів',
  statActiveDays: 'Днів занять',
  statAnkiWords: 'Слів в Anki',
  sectionLanguage: 'Мова інтерфейсу',
  sectionSpeech: 'Озвучка',
  speechUnsupported: 'Цей браузер не підтримує відтворення озвучки.',
  voiceLabel: 'Голос',
  engineKatja: 'Вбудований (Katja)',
  engineSystem: 'Голос пристрою',
  testKatjaBtn: 'Перевірити голос Katja',
  systemSpeechUnsupported: 'Цей браузер не підтримує системний синтез мовлення.',
  germanRegionLabel: 'Регіон німецької',
  regionAuto: 'Авто',
  deviceVoiceLabel: 'Голос пристрою',
  noGermanVoicesWarning:
    'У системі не знайдено німецьких голосів (de). На iPhone: Параметри → Доступність → Усний вміст → Голоси → Німецька. На Android: Налаштування → Синтез мовлення Google → Встановити голосові дані (Deutsch).',
  voiceSelectAria: 'Вибір голосу озвучки',
  voiceAutoOption: (lang) => `Авто (${lang === 'auto' ? 'CH → DE' : lang})`,
  testVoiceAria: 'Перевірити обраний голос',
  testVoiceBtn: 'Тест',
  testSpeechBtn: 'Перевірити озвучку',
  speechRateLabel: 'Швидкість мовлення',
  rateSlow: 'Повільно',
  rateNormal: 'Звичайно',
  rateFast: 'Швидко',
  autoSpeakTitle: 'Автоозвучка карток',
  autoSpeakSub: 'Вимовляти німецьке слово під час показу й перевороту',
  sectionCards: 'Картки та ритм',
  dailyNewLimitLabel: 'Нових слів на день (спільний Anki)',
  dailyNewLimitHint: 'Діє лише у вкладці «Слова». Картки всередині лекцій без ліміту.',
  cardDirectionLabel: 'Напрямок карток',
  dirMixed: 'Змішано',
  hideArticleTitle: 'Приховувати артикль до відповіді',
  hideArticleSub: 'Тренуй рід (der / die / das) до перевороту картки',
  colorizeArticlesTitle: 'Підсвічувати рід кольором',
  colorizeArticlesSubSuffix: 'на картках і в словнику',
  dayCutoffLabel: 'Початок навчального дня',
  dayCutoffHint:
    'Якщо займаєшся після опівночі, обери 03:00 або 05:00 — нічний захід не розірве серію.',
  sectionBackup: 'Резервна копія та скидання',
  lastBackupLine: (dateStr) => `Остання копія: ${dateStr}.`,
  noBackupYet: 'Резервна копія ще не зберігалася.',
  backupReminder: ' Збережи JSON-файл, щоб не втратити прогрес при зміні телефона.',
  downloadBackupBtn: 'Завантажити резервну копію',
  restoreBackupBtn: 'Відновити з файлу',
  importConfirmText: 'Дані з файлу замінять поточний прогрес. Продовжити?',
  targetedResetLabel: 'Точкове скидання прогресу',
  resetGlobalAnkiBtn: 'Спільний Anki',
  resetAllBtn: 'Усе',
  confirmResetAnki: 'Скинути всю історію повторень у вкладці «Слова» (спільний Anki)?',
  confirmResetLesson: (id) => `Скинути теорію, практику та слова Лекції ${id}?`,
  confirmResetAll: 'Видалити весь прогрес за курсом? Налаштування збережуться.',
  msgBackupSaved: 'Резервну копію збережено у файл.',
  msgBackupSaveErr: 'Не вдалося зберегти файл.',
  msgInvalidJson: 'Файл пошкоджено або це не JSON.',
  msgRestoreOk: 'Прогрес успішно відновлено.',
  msgRestoreErr: 'Файл пошкоджено або невірного формату.',
  msgAnkiReset: 'Історію спільного Anki скинуто.',
  msgLessonReset: (id) => `Прогрес Лекції ${id} скинуто.`,
  msgAllReset: 'Увесь прогрес очищено (налаштування збережено).',
  dateLocale: 'uk-UA',

  sectionLabel: (sec) => (sec === 'Foto' ? 'Історія' : sec),
  exerciseTypeLabel: (type) => {
    switch (type) {
      case 'choice':
        return 'Вибір відповіді';
      case 'dialogue':
        return 'Живий діалог';
      case 'cloze':
        return 'Вставка слова';
      case 'builder':
        return 'Збір фрази';
      case 'match':
        return 'З’єднання пар';
    }
  },
  posBadgeLabel: (card) => {
    if (card.partOfSpeech === 'noun') {
      if (card.article === 'der') return 'der · ч. р.';
      if (card.article === 'die') return 'die · ж. р.';
      if (card.article === 'das') return 'das · с. р.';
      if (card.article === 'die (Pl.)') return 'die · мн.';
    }
    const map: Record<Flashcard['partOfSpeech'], string> = {
      noun: 'ім.',
      verb: 'дієсл.',
      adj: 'прикм.',
      adv: 'присл.',
      prep: 'прийм.',
      pron: 'займ.',
      phrase: 'фраза',
    };
    return map[card.partOfSpeech];
  },
};

export const UI_STRINGS: Record<UiLang, UiStrings> = { ru: RU, uk: UK };

export function getDirectionLabel(dir: CardDirection, lang: UiLang): string {
  if (dir === 'ru-de') return 'RU → DE';
  if (dir === 'mixed') return UI_STRINGS[lang].dirMixed;
  return 'DE → RU';
}

export const UiLangContext = createContext<UiLang>('ru');

export function useUi(): { lang: UiLang; t: UiStrings } {
  const lang = useContext(UiLangContext);
  return { lang, t: UI_STRINGS[lang] };
}
