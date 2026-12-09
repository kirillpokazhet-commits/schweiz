import { createContext, useContext } from 'react';
import type { CardDirection, CardSection, Exercise, Flashcard, UiLang } from '../types/lesson';

export interface UiStrings {
  // Common
  loadingApp: string;
  loadErrorTitle: string;
  loadErrorFallback: string;
  loadErrorNoLessons: string;
  errorBoundaryTitle: string;
  errorBoundarySub: string;
  errorBoundaryReload: string;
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

  // LessonTheoryView (used in "?" cheatsheet)
  backToLesson: string;
  tenPhrases: string;

  // LessonWordsView
  lessonWordsHeader: (lessonId: number) => string;
  lessonCardsAria: string;
  lessonWordsProgress: (known: number, total: number, remaining: number) => string;
  lessonWordsAllDone: (total: number) => string;
  studyCardsCount: (count: number) => string;
  repeatAllCards: string;
  browseAllCount: (count: number) => string;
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
  practiceLessonAria: string;
  startPractice: string;
  continuePractice: string;
  restartPractice: string;
  globalPracticeAria: string;
  globalPracticeKicker: string;
  globalPracticeTitle: string;
  globalPracticeSub: string;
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
  errorBoundaryTitle: 'Что-то пошло не так',
  errorBoundarySub: 'Возможно, вышла новая версия приложения или не загрузился экран.',
  errorBoundaryReload: 'Перезагрузить',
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
  wordsDueBadgeAria: (count) => `Готово слов для повторения: ${count}`,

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
  tenPhrases: '10 фраз',

  lessonWordsHeader: (id) => `Лекция ${id} · Слова лекции`,
  lessonCardsAria: 'Карточки лекции',
  lessonWordsProgress: (known, total, remaining) =>
    `Изучено ${known} из ${total} · осталось ${remaining}`,
  lessonWordsAllDone: (total) => `Все ${total} слов лекции отмечены как изученные`,
  studyCardsCount: (count) => `Учить карточки (${count})`,
  repeatAllCards: 'Повторить все карточки',
  browseAllCount: (count) => `Полистать все (${count})`,
  lessonDictAria: 'Список слов лекции',
  searchLessonPlaceholder: 'Найти слово в лекции (DE или RU)…',
  searchLessonAria: 'Поиск по словам лекции',
  filterLearn: 'Учить',
  emptyFilterLesson: 'По этому фильтру слов не найдено.',
  knownInLessonTitle: 'Изучено в лекции',
  resetLessonWordsConfirm: (id) => `Сбросить отметки слов в Лекции ${id}?`,
  resetLessonWordsBtn: (id) => `Сбросить слова Лекции ${id}`,

  ankiScopeAria: 'Фильтр повторения по лекции',
  allCount: (count) => `Все (${count})`,
  ankiHeroAria: 'Интервальное повторение',
  ankiKicker: 'Интервальное повторение',
  wordsLevelTitle: (level) => `Слова · ${level}`,
  allCourseWordsTitle: 'Все слова курса',
  ankiDueSummary: (due, learned, total) =>
    `На сегодня готово ${due} слов · в памяти ${learned} из ${total}`,
  ankiDoneSummary: (unseen) => `На сегодня всё повторено · в запасе ${unseen} новых`,
  perDay: (limit) => `${limit}/день`,
  reviewWordsCount: (count) => `Повторить слова (${count})`,
  openReview: 'Открыть повторение',
  courseDictAria: 'Словарь курса',
  searchCoursePlaceholder: 'Найти слово (DE или RU)…',
  searchCourseAria: 'Поиск по словарю',
  clearSearchAria: 'Очистить поиск',
  filterWeak: 'Сложные',
  reviewWeakCount: (count) => `Повторить сложные (${count})`,
  weakReviewTitle: 'Сложные слова · повторение',
  undoLabel: 'Отменить',
  speakCorrectAria: 'Озвучить правильный ответ',
  emptyFilterCourse: 'Ничего не найдено по этому фильтру.',
  showMore: (batch, remaining) => `Показать ещё (${batch} из ${remaining})`,

  practiceScopeAria: 'Выбор раздела практики',
  practiceLessonAria: 'Практика лекции',
  startPractice: 'Начать практику',
  continuePractice: 'Продолжить практику',
  restartPractice: 'Пройти практику заново',
  globalPracticeAria: 'Общая практика',
  globalPracticeKicker: 'Общая практика',
  globalPracticeTitle: 'Практика по всем темам',
  globalPracticeSub: 'Задания из всех открытых лекций вперемешку',
  mistakesTitle: 'Работа над ошибками',
  mistakesSub: 'Отработать задания с промахами',
  practiceTopicsAria: (id) => `Темы практики Лекции ${id}`,
  resetPracticeConfirm: (id) => `Сбросить практику Лекции ${id} на 0%?`,
  resetPracticeBtn: (id) => `Сбросить практику Лекции ${id}`,

  closeCardsAria: 'Закрыть карточки',
  backToLessonWordsAria: 'Вернуться к словам лекции',
  ankiReviewTitle: 'Интервальное повторение',
  freeBrowseTitle: 'Свободный просмотр',
  lessonCardsMode: 'Карточки лекции',
  browseMode: 'Просмотр',
  remainingCount: (n) => `Осталось: ${n}`,
  resetAnkiAria: 'Сбросить прогресс повторения',
  resetAnkiConfirm: 'Сбросить историю повторений для этих слов?',
  resetLessonCardsAria: 'Сбросить слова этой лекции',
  resetLessonCardsConfirm: (id) => `Сбросить прогресс карточек Лекции ${id}?`,
  articleHidden: 'Артикль скрыт',
  hideArticle: 'Скрыть артикль',
  reviewModeChip: (due) => `Повторение (${due})`,
  browseModeChip: (total) => `Просмотр (${total})`,
  studyCardsModeChip: 'Учить карточки',
  browseNotice: 'Свободный режим: расписание повторений не меняется.',
  noWordsInSectionTitle: 'В этом разделе пока нет слов',
  noWordsInSectionSub: 'Выбери открытую лекцию или весь курс.',
  backToWords: 'Вернуться к словам',
  ankiRoundDoneBadge: 'Повторение · раунд завершён',
  ankiAllDoneTitle: 'На сегодня всё повторено!',
  ankiInMemory: (learned, total) => `В памяти: ${learned} из ${total}.`,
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
  statAnkiWords: 'Слов в памяти',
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
  dailyNewLimitLabel: 'Новых слов в день (повторение)',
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
  resetGlobalAnkiBtn: 'Повторение слов',
  resetAllBtn: 'Всё',
  confirmResetAnki: 'Сбросить всю историю повторений во вкладке «Слова»?',
  confirmResetLesson: (id) => `Сбросить теорию, практику и слова Лекции ${id}?`,
  confirmResetAll: 'Удалить весь прогресс по курсу? Настройки сохранятся.',
  msgBackupSaved: 'Резервная копия сохранена в файл.',
  msgBackupSaveErr: 'Не удалось сохранить файл.',
  msgInvalidJson: 'Файл повреждён или не является JSON.',
  msgRestoreOk: 'Прогресс успешно восстановлен.',
  msgRestoreErr: 'Файл повреждён или неверного формата.',
  msgAnkiReset: 'История повторений сброшена.',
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
  errorBoundaryTitle: 'Щось пішло не так',
  errorBoundarySub: 'Можливо, вийшла нова версія застосунку або не завантажився екран.',
  errorBoundaryReload: 'Перезавантажити',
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
  wordsDueBadgeAria: (count) => `Готово слів для повторення: ${count}`,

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
  tenPhrases: '10 фраз',

  lessonWordsHeader: (id) => `Лекція ${id} · Слова лекції`,
  lessonCardsAria: 'Картки лекції',
  lessonWordsProgress: (known, total, remaining) =>
    `Вивчено ${known} із ${total} · залишилось ${remaining}`,
  lessonWordsAllDone: (total) => `Усі ${total} слів лекції позначено як вивчені`,
  studyCardsCount: (count) => `Вчити картки (${count})`,
  repeatAllCards: 'Повторити всі картки',
  browseAllCount: (count) => `Погортати всі (${count})`,
  lessonDictAria: 'Список слів лекції',
  searchLessonPlaceholder: 'Знайти слово в лекції (DE або UK)…',
  searchLessonAria: 'Пошук за словами лекції',
  filterLearn: 'Вчити',
  emptyFilterLesson: 'За цим фільтром слів не знайдено.',
  knownInLessonTitle: 'Вивчено в лекції',
  resetLessonWordsConfirm: (id) => `Скинути позначки слів у Лекції ${id}?`,
  resetLessonWordsBtn: (id) => `Скинути слова Лекції ${id}`,

  ankiScopeAria: 'Фільтр повторення за лекцією',
  allCount: (count) => `Усі (${count})`,
  ankiHeroAria: 'Інтервальне повторення',
  ankiKicker: 'Інтервальне повторення',
  wordsLevelTitle: (level) => `Слова · ${level}`,
  allCourseWordsTitle: 'Усі слова курсу',
  ankiDueSummary: (due, learned, total) =>
    `На сьогодні готово ${due} слів · у пам’яті ${learned} із ${total}`,
  ankiDoneSummary: (unseen) => `На сьогодні все повторено · у запасі ${unseen} нових`,
  perDay: (limit) => `${limit}/день`,
  reviewWordsCount: (count) => `Повторити слова (${count})`,
  openReview: 'Відкрити повторення',
  courseDictAria: 'Словник курсу',
  searchCoursePlaceholder: 'Знайти слово (DE або UK)…',
  searchCourseAria: 'Пошук у словнику',
  clearSearchAria: 'Очистити пошук',
  filterWeak: 'Складні',
  reviewWeakCount: (count) => `Повторити складні (${count})`,
  weakReviewTitle: 'Складні слова · повторення',
  undoLabel: 'Скасувати',
  speakCorrectAria: 'Озвучити правильну відповідь',
  emptyFilterCourse: 'Нічого не знайдено за цим фільтром.',
  showMore: (batch, remaining) => `Показати ще (${batch} із ${remaining})`,

  practiceScopeAria: 'Вибір розділу практики',
  practiceLessonAria: 'Практика лекції',
  startPractice: 'Почати практику',
  continuePractice: 'Продовжити практику',
  restartPractice: 'Пройти практику заново',
  globalPracticeAria: 'Спільна практика',
  globalPracticeKicker: 'Спільна практика',
  globalPracticeTitle: 'Практика з усіх тем',
  globalPracticeSub: 'Завдання з усіх відкритих лекцій упереміш',
  mistakesTitle: 'Робота над помилками',
  mistakesSub: 'Відпрацювати завдання з промахами',
  practiceTopicsAria: (id) => `Теми практики Лекції ${id}`,
  resetPracticeConfirm: (id) => `Скинути практику Лекції ${id} на 0%?`,
  resetPracticeBtn: (id) => `Скинути практику Лекції ${id}`,

  closeCardsAria: 'Закрити картки',
  backToLessonWordsAria: 'Повернутися до слів лекції',
  ankiReviewTitle: 'Інтервальне повторення',
  freeBrowseTitle: 'Вільний перегляд',
  lessonCardsMode: 'Картки лекції',
  browseMode: 'Перегляд',
  remainingCount: (n) => `Залишилось: ${n}`,
  resetAnkiAria: 'Скинути прогрес повторення',
  resetAnkiConfirm: 'Скинути історію повторень для цих слів?',
  resetLessonCardsAria: 'Скинути слова цієї лекції',
  resetLessonCardsConfirm: (id) => `Скинути прогрес карток Лекції ${id}?`,
  articleHidden: 'Артикль приховано',
  hideArticle: 'Приховати артикль',
  reviewModeChip: (due) => `Повторення (${due})`,
  browseModeChip: (total) => `Перегляд (${total})`,
  studyCardsModeChip: 'Вчити картки',
  browseNotice: 'Вільний режим: графік повторень не змінюється.',
  noWordsInSectionTitle: 'У цьому розділі поки немає слів',
  noWordsInSectionSub: 'Обери відкриту лекцію або весь курс.',
  backToWords: 'Повернутися до слів',
  ankiRoundDoneBadge: 'Повторення · раунд завершено',
  ankiAllDoneTitle: 'На сьогодні все повторено!',
  ankiInMemory: (learned, total) => `У пам’яті: ${learned} із ${total}.`,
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
  statAnkiWords: 'Слів у пам’яті',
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
  dailyNewLimitLabel: 'Нових слів на день (повторення)',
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
  resetGlobalAnkiBtn: 'Повторення слів',
  resetAllBtn: 'Усе',
  confirmResetAnki: 'Скинути всю історію повторень у вкладці «Слова»?',
  confirmResetLesson: (id) => `Скинути теорію, практику та слова Лекції ${id}?`,
  confirmResetAll: 'Видалити весь прогрес за курсом? Налаштування збережуться.',
  msgBackupSaved: 'Резервну копію збережено у файл.',
  msgBackupSaveErr: 'Не вдалося зберегти файл.',
  msgInvalidJson: 'Файл пошкоджено або це не JSON.',
  msgRestoreOk: 'Прогрес успішно відновлено.',
  msgRestoreErr: 'Файл пошкоджено або невірного формату.',
  msgAnkiReset: 'Історію повторень скинуто.',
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

const ES: UiStrings = {
  loadingApp: 'Cargando Schritte PLUS NEU A1…',
  loadErrorTitle: 'Error de carga:',
  loadErrorFallback: 'Error al cargar los datos',
  loadErrorNoLessons: 'No se pudo cargar ninguna lección. Comprueba la conexión e inténtalo de nuevo.',
  errorBoundaryTitle: 'Algo salió mal',
  errorBoundarySub: 'Puede que haya una nueva versión disponible o que no se haya cargado la pantalla.',
  errorBoundaryReload: 'Recargar',
  retry: 'Reintentar',
  cancel: 'Cancelar',
  reset: 'Restablecer',
  replace: 'Reemplazar',
  back: 'Atrás',
  next: 'Siguiente',
  nextShort: 'Siguiente',
  finish: 'Finalizar',
  check: 'Comprobar',
  exit: 'Salir',
  all: 'Todo',
  done: 'Hecho',
  lessonWord: 'Lección',
  lessonsRange: (from, to) => `Lecciones ${from}–${to}`,
  lessonN: (n) => `Lección ${n}`,
  lessonNPadded: (padded) => `Lección ${padded}`,
  minShort: (m) => `~${m} min`,
  speakLabel: (text) => `Escuchar: ${text}`,
  pronounceLabel: (text) => `Pronunciar ${text}`,

  pwaUpdateAvailable: 'Hay una nueva versión del curso disponible.',
  pwaUpdateBtn: 'Actualizar',
  storageWriteError:
    'No se pudo guardar el progreso en el navegador (puede estar activo el modo privado).',
  failedLessonsBanner: (ids) => `No se pudieron cargar las lecciones: ${ids}.`,

  goHomeAria: 'Ir al inicio — Schritte Plus',
  streakAria: (days) => `Racha de días: ${days}`,
  streakTitle: 'Racha de días',
  settingsAria: 'Ajustes y copia de seguridad',
  mainNavAria: 'Navegación principal',
  tabHome: 'Inicio',
  tabWords: 'Palabras',
  tabPractice: 'Práctica',
  wordsDueBadgeAria: (count) => `Palabras listas para repasar: ${count}`,

  homeHeroAria: 'Saludo y continuar estudiando',
  weekActivityAria: 'Actividad de la semana',
  weekRuleNote:
    '1 paso de teoría, 5 respuestas correctas en práctica o 10 tarjetas mantienen tu racha diaria.',
  todayGoalDone: 'Racha de hoy completada',
  todayGoalProgress: (practice, cards) =>
    `Hoy: ${practice}/5 en práctica · ${cards}/10 tarjetas (o 1 paso de teoría)`,
  startLabel: 'Empezar',
  continueLabel: 'Continuar',
  practicePct: (pct) => `Práctica (${pct}%)`,
  lessonsListAria: 'Lecciones del curso',
  levelSwitchAria: 'Nivel del curso',
  theoryPracticeMeta: (doneSteps, totalSteps, practicePct) =>
    `Teoría ${doneSteps}/${totalSteps} · Práctica ${practicePct}%`,
  soonAria: 'Próximamente en el curso',
  soonLabel: 'Pronto',
  homeSearchPlaceholder: 'Tema, regla o palabra…',
  homeSearchAria: 'Buscar temas y palabras del curso',
  searchTopicsSection: 'Temas y reglas',
  searchWordsSection: 'Palabras del curso',
  searchLessonsSection: 'Lecciones',
  searchEmpty: 'No se encontró nada. Prueba con otra palabra o regla.',
  openTheoryBtn: 'Teoría',
  openPracticeBtn: 'Práctica',
  practiceLevelTitle: (level) => `Práctica · ${level}`,
  practiceLevelSub: (level) => `Ejercicios mezclados de todas las lecciones de ${level}`,

  backToAllLessons: 'Volver a todas las lecciones',
  stepsDoneAria: (done, total) => `Pasos completados: ${done} de ${total}`,
  lessonStepsAria: 'Pasos de la lección',
  lessonProgram: 'Programa de la lección',
  ofCount: (done, total) => `${done} de ${total}`,
  lessonReinforceAria: 'Refuerzo de la lección',
  practiceTitle: 'Práctica',
  practiceSub: 'Ejercicios de todos los temas',
  lessonWordsTitle: 'Palabras de la lección',
  lessonWordsSub: 'Lista y tarjetas',

  backToLesson: 'Volver a la lección',
  tenPhrases: '10 frases',

  lessonWordsHeader: (id) => `Lección ${id} · Palabras`,
  lessonCardsAria: 'Tarjetas de la lección',
  lessonWordsProgress: (known, total, remaining) =>
    `Aprendidas ${known} de ${total} · quedan ${remaining}`,
  lessonWordsAllDone: (total) => `Las ${total} palabras de la lección están marcadas como aprendidas`,
  studyCardsCount: (count) => `Estudiar tarjetas (${count})`,
  repeatAllCards: 'Repasar todas las tarjetas',
  browseAllCount: (count) => `Ver todas (${count})`,
  lessonDictAria: 'Lista de palabras de la lección',
  searchLessonPlaceholder: 'Buscar palabra en la lección (DE o ES)…',
  searchLessonAria: 'Buscar en las palabras de la lección',
  filterLearn: 'Por aprender',
  emptyFilterLesson: 'No hay palabras con este filtro.',
  knownInLessonTitle: 'Aprendido en la lección',
  resetLessonWordsConfirm: (id) => `¿Restablecer las marcas de palabras de la Lección ${id}?`,
  resetLessonWordsBtn: (id) => `Restablecer palabras de la Lección ${id}`,

  ankiScopeAria: 'Filtrar repaso por lección',
  allCount: (count) => `Todas (${count})`,
  ankiHeroAria: 'Repetición espaciada',
  ankiKicker: 'Repetición espaciada',
  wordsLevelTitle: (level) => `Palabras · ${level}`,
  allCourseWordsTitle: 'Todas las palabras del curso',
  ankiDueSummary: (due, learned, total) =>
    `Para hoy: ${due} palabras · en memoria ${learned} de ${total}`,
  ankiDoneSummary: (unseen) => `Todo repasado por hoy · quedan ${unseen} nuevas`,
  perDay: (limit) => `${limit}/día`,
  reviewWordsCount: (count) => `Repasar palabras (${count})`,
  openReview: 'Abrir repaso',
  courseDictAria: 'Diccionario del curso',
  searchCoursePlaceholder: 'Buscar palabra (DE o ES)…',
  searchCourseAria: 'Buscar en el diccionario',
  clearSearchAria: 'Borrar búsqueda',
  filterWeak: 'Difíciles',
  reviewWeakCount: (count) => `Repasar difíciles (${count})`,
  weakReviewTitle: 'Palabras difíciles · repaso',
  undoLabel: 'Deshacer',
  speakCorrectAria: 'Escuchar la respuesta correcta',
  emptyFilterCourse: 'No se encontró nada con este filtro.',
  showMore: (batch, remaining) => `Mostrar más (${batch} de ${remaining})`,

  practiceScopeAria: 'Seleccionar sección de práctica',
  practiceLessonAria: 'Práctica de la lección',
  startPractice: 'Empezar práctica',
  continuePractice: 'Continuar práctica',
  restartPractice: 'Repetir práctica desde cero',
  globalPracticeAria: 'Práctica general',
  globalPracticeKicker: 'Práctica general',
  globalPracticeTitle: 'Práctica de todos los temas',
  globalPracticeSub: 'Ejercicios mezclados de todas las lecciones abiertas',
  mistakesTitle: 'Repaso de errores',
  mistakesSub: 'Practicar los ejercicios fallados',
  practiceTopicsAria: (id) => `Temas de práctica de la Lección ${id}`,
  resetPracticeConfirm: (id) => `¿Restablecer la práctica de la Lección ${id} al 0%?`,
  resetPracticeBtn: (id) => `Restablecer práctica de la Lección ${id}`,

  closeCardsAria: 'Cerrar tarjetas',
  backToLessonWordsAria: 'Volver a las palabras de la lección',
  ankiReviewTitle: 'Repetición espaciada',
  freeBrowseTitle: 'Vista libre',
  lessonCardsMode: 'Tarjetas de la lección',
  browseMode: 'Vista libre',
  remainingCount: (n) => `Quedan: ${n}`,
  resetAnkiAria: 'Restablecer progreso de repaso',
  resetAnkiConfirm: '¿Restablecer el historial de repaso de estas palabras?',
  resetLessonCardsAria: 'Restablecer palabras de esta lección',
  resetLessonCardsConfirm: (id) => `¿Restablecer el progreso de tarjetas de la Lección ${id}?`,
  articleHidden: 'Artículo oculto',
  hideArticle: 'Ocultar artículo',
  reviewModeChip: (due) => `Repaso (${due})`,
  browseModeChip: (total) => `Vista (${total})`,
  studyCardsModeChip: 'Estudiar tarjetas',
  browseNotice: 'Modo libre: el calendario de repasos no cambia.',
  noWordsInSectionTitle: 'Aún no hay palabras en esta sección',
  noWordsInSectionSub: 'Elige una lección disponible o todo el curso.',
  backToWords: 'Volver a palabras',
  ankiRoundDoneBadge: 'Repaso · ronda completada',
  ankiAllDoneTitle: '¡Todo repasado por hoy!',
  ankiInMemory: (learned, total) => `En memoria: ${learned} de ${total}.`,
  ankiMoreUnseen: (unseen) => ` Quedan ${unseen} palabras nuevas en reserva.`,
  ankiNextDue: (interval) => ` Próximo repaso en ${interval}.`,
  learnMoreNew: (count) => `Aprender +${count} palabras nuevas`,
  lessonWordsDoneBadge: (id) => `Lección ${id} · palabras completadas`,
  lessonWordsDoneTitle: '¡Tarjetas de la lección completadas!',
  lessonWordsDoneSub: (id, known, total) =>
    `En la Lección ${id} marcadas como aprendidas: ${known} de ${total}.`,
  repeatWholeLesson: 'Repasar toda la lección otra vez',
  backToWordsList: 'Volver a la lista de palabras',
  flipCardBackAria: 'Dar la vuelta a la tarjeta',
  flipCardAria: 'Girar tarjeta',
  articleHiddenBadge: 'artículo oculto',
  translateToDeBadge: 'traduce al DE',
  tapToFlip: 'Toca para girar',
  speakExampleAria: (ex) => `Escuchar ejemplo: ${ex}`,
  showAnswer: 'Mostrar respuesta',
  rateAgain: 'Otra vez',
  rateHard: 'Difícil',
  rateGood: 'Bien',
  rateEasy: 'Fácil',
  rateNow: 'ahora',
  lessonAgainTitle: 'Otra vez',
  lessonAgainSub: 'volverá pronto',
  lessonKnowTitle: 'La sé',
  lessonKnowSub: 'marcar en la lección',

  practiceMistakesHeader: 'Repaso de errores',
  practiceLessonHeader: (id) => `Práctica · Lección ${id}`,
  practiceAllHeader: 'Práctica · Todas las lecciones',
  practiceTopicHeader: (badge) => `Práctica · ${badge}`,
  openCheatsheetAria: 'Ver chuleta',
  openCheatsheetTitle: 'Chuleta de la regla',
  noMistakesTitle: '¡Sin errores pendientes!',
  noExercisesTitle: 'No hay ejercicios',
  noMistakesSub: 'Ya has resuelto todos los ejercicios difíciles sin fallos.',
  noExercisesSub: 'Aún no hay ejercicios en esta sección.',
  backToPractice: 'Volver a práctica',
  stepPassedBadge: (badge) => `${badge} · completado`,
  mistakesClosedBadge: 'Errores corregidos',
  practice100Badge: 'Práctica · 100%',
  stepPassedTitle: (badge) => `¡${badge} completado!`,
  mistakesWorkedTitle: '¡Errores corregidos!',
  practice100Title: '¡100% — práctica completada!',
  stepPassedSub: (title) => `Teoría y ejercicios del tema «${title}» completados.`,
  mistakesWorkedSub: 'Has superado los ejercicios pendientes.',
  practice100Sub: 'Has completado todos los ejercicios de este bloque.',
  progressLabel: 'Progreso',
  accuracyLabel: 'Precisión',
  nextStepBtn: (badge) => `Siguiente: ${badge}`,
  retryBadge: 'Repaso',
  speakReplicaAria: 'Escuchar frase',
  chooseNaturalReply: 'Elige la respuesta más natural:',
  speakSentenceAria: 'Escuchar oración',
  clozeBankAria: 'Opciones para completar',
  builderZoneAria: 'Frase construida',
  builderPlaceholder: 'Toca las palabras de abajo para formar la frase…',
  wordBankAria: 'Banco de palabras',
  matchHint: 'Toca una tarjeta en cualquier columna y luego su pareja.',
  feedbackCorrect: '¡Correcto!',
  feedbackWrong: 'Hay un error — veámoslo',
  correctPrefix: 'Correcto:',
  understoodNext: 'Entendido, siguiente',
  cheatsheetDialogAria: 'Chuleta de la lección',
  cheatsheetTitle: (id) => `Chuleta · Lección ${id}`,
  closeCheatsheetAria: 'Cerrar chuleta',

  examplesHeading: 'Ejemplos con audio',
  progressAria: (pct) => `Progreso ${pct}%`,
  swissVictoryDefault: 'Cumbre suiza',

  settingsDialogAria: 'Ajustes y progreso',
  settingsTitle: 'Ajustes y progreso',
  closeSettingsAria: 'Cerrar ajustes',
  progressSummaryAria: 'Resumen de progreso',
  statStreakDays: 'Racha de días',
  statActiveDays: 'Días activos',
  statAnkiWords: 'Palabras en memoria',
  sectionLanguage: 'Idioma de la interfaz',
  sectionSpeech: 'Audio y pronunciación',
  speechUnsupported: 'Este navegador no admite la reproducción de audio.',
  voiceLabel: 'Voz',
  engineKatja: 'Integrada (Katja)',
  engineSystem: 'Voz del dispositivo',
  testKatjaBtn: 'Probar voz Katja',
  systemSpeechUnsupported: 'Este navegador no admite síntesis de voz del sistema.',
  germanRegionLabel: 'Región del alemán',
  regionAuto: 'Auto',
  deviceVoiceLabel: 'Voz del dispositivo',
  noGermanVoicesWarning:
    'No se encontraron voces en alemán (de). En iPhone: Ajustes → Accesibilidad → Contenido leído → Voces → Alemán. En Android: Ajustes → Síntesis de voz de Google → Instalar datos de voz (Deutsch).',
  voiceSelectAria: 'Seleccionar voz',
  voiceAutoOption: (lang) => `Auto (${lang === 'auto' ? 'CH → DE' : lang})`,
  testVoiceAria: 'Probar voz seleccionada',
  testVoiceBtn: 'Probar',
  testSpeechBtn: 'Probar audio',
  speechRateLabel: 'Velocidad de voz',
  rateSlow: 'Lenta',
  rateNormal: 'Normal',
  rateFast: 'Rápida',
  autoSpeakTitle: 'Audio automático en tarjetas',
  autoSpeakSub: 'Pronunciar la palabra alemana al mostrar y girar la tarjeta',
  sectionCards: 'Tarjetas y ritmo',
  dailyNewLimitLabel: 'Palabras nuevas al día (repaso)',
  dailyNewLimitHint: 'Solo aplica en la pestaña «Palabras». Las tarjetas de cada lección no tienen límite.',
  cardDirectionLabel: 'Dirección de tarjetas',
  dirMixed: 'Mixta',
  hideArticleTitle: 'Ocultar artículo antes de responder',
  hideArticleSub: 'Entrena el género (der / die / das) antes de girar la tarjeta',
  colorizeArticlesTitle: 'Colorear según el género',
  colorizeArticlesSubSuffix: 'en tarjetas y diccionario',
  dayCutoffLabel: 'Inicio del día de estudio',
  dayCutoffHint:
    'Si estudias pasada la medianoche, elige 03:00 o 05:00 para no romper tu racha.',
  sectionBackup: 'Copia de seguridad y restablecimiento',
  lastBackupLine: (dateStr) => `Última copia: ${dateStr}.`,
  noBackupYet: 'Aún no has guardado ninguna copia de seguridad.',
  backupReminder: ' Guarda el archivo JSON para no perder tu progreso al cambiar de móvil.',
  downloadBackupBtn: 'Descargar copia de seguridad',
  restoreBackupBtn: 'Restaurar desde archivo',
  importConfirmText: 'Los datos del archivo reemplazarán tu progreso actual. ¿Continuar?',
  targetedResetLabel: 'Restablecer progreso por partes',
  resetGlobalAnkiBtn: 'Repaso de palabras',
  resetAllBtn: 'Todo',
  confirmResetAnki: '¿Restablecer todo el historial de repaso en la pestaña «Palabras»?',
  confirmResetLesson: (id) => `¿Restablecer teoría, práctica y palabras de la Lección ${id}?`,
  confirmResetAll: '¿Borrar todo el progreso del curso? Tus ajustes se conservarán.',
  msgBackupSaved: 'Copia de seguridad guardada.',
  msgBackupSaveErr: 'No se pudo guardar el archivo.',
  msgInvalidJson: 'El archivo está dañado o no es un JSON válido.',
  msgRestoreOk: 'Progreso restaurado correctamente.',
  msgRestoreErr: 'El archivo está dañado o tiene un formato no válido.',
  msgAnkiReset: 'Historial de repaso restablecido.',
  msgLessonReset: (id) => `Progreso de la Lección ${id} restablecido.`,
  msgAllReset: 'Todo el progreso se ha borrado (ajustes conservados).',
  dateLocale: 'es-ES',

  sectionLabel: (sec) => (sec === 'Foto' ? 'Historia' : sec),
  exerciseTypeLabel: (type) => {
    switch (type) {
      case 'choice':
        return 'Opción múltiple';
      case 'dialogue':
        return 'Diálogo real';
      case 'cloze':
        return 'Completar huecos';
      case 'builder':
        return 'Ordenar frase';
      case 'match':
        return 'Unir parejas';
    }
  },
  posBadgeLabel: (card) => {
    if (card.partOfSpeech === 'noun') {
      if (card.article === 'der') return 'der · masc.';
      if (card.article === 'die') return 'die · fem.';
      if (card.article === 'das') return 'das · neutro';
      if (card.article === 'die (Pl.)') return 'die · pl.';
    }
    const map: Record<Flashcard['partOfSpeech'], string> = {
      noun: 'sust.',
      verb: 'verbo',
      adj: 'adj.',
      adv: 'adv.',
      prep: 'prep.',
      pron: 'pron.',
      phrase: 'frase',
    };
    return map[card.partOfSpeech];
  },
};

const EN: UiStrings = {
  loadingApp: 'Loading Schritte PLUS NEU A1…',
  loadErrorTitle: 'Loading error:',
  loadErrorFallback: 'Failed to load data',
  loadErrorNoLessons: 'No lessons could be loaded. Check your connection and try again.',
  errorBoundaryTitle: 'Something went wrong',
  errorBoundarySub: 'A new version may be available, or the screen failed to load.',
  errorBoundaryReload: 'Reload',
  retry: 'Try again',
  cancel: 'Cancel',
  reset: 'Reset',
  replace: 'Replace',
  back: 'Back',
  next: 'Next',
  nextShort: 'Next',
  finish: 'Finish',
  check: 'Check',
  exit: 'Exit',
  all: 'All',
  done: 'Done',
  lessonWord: 'Lesson',
  lessonsRange: (from, to) => `Lessons ${from}–${to}`,
  lessonN: (n) => `Lesson ${n}`,
  lessonNPadded: (padded) => `Lesson ${padded}`,
  minShort: (m) => `~${m} min`,
  speakLabel: (text) => `Listen: ${text}`,
  pronounceLabel: (text) => `Pronounce ${text}`,

  pwaUpdateAvailable: 'A new version of the course is available.',
  pwaUpdateBtn: 'Update',
  storageWriteError: 'Could not save your progress in the browser (private mode may be on).',
  failedLessonsBanner: (ids) => `Could not load lessons: ${ids}.`,

  goHomeAria: 'Go to home — Schritte Plus',
  streakAria: (days) => `Day streak: ${days}`,
  streakTitle: 'Day streak',
  settingsAria: 'Settings and backup',
  mainNavAria: 'Main navigation',
  tabHome: 'Home',
  tabWords: 'Words',
  tabPractice: 'Practice',
  wordsDueBadgeAria: (count) => `Words due for review: ${count}`,

  homeHeroAria: 'Greeting and continue studying',
  weekActivityAria: 'Activity this week',
  weekRuleNote:
    '1 theory step, 5 correct practice answers or 10 flashcards keep your daily streak going.',
  todayGoalDone: "Today's streak is complete",
  todayGoalProgress: (practice, cards) =>
    `Today: ${practice}/5 in practice · ${cards}/10 flashcards (or 1 theory step)`,
  startLabel: 'Start',
  continueLabel: 'Continue',
  practicePct: (pct) => `Practice (${pct}%)`,
  lessonsListAria: 'Course lessons',
  levelSwitchAria: 'Course level',
  theoryPracticeMeta: (doneSteps, totalSteps, practicePct) =>
    `Theory ${doneSteps}/${totalSteps} · Practice ${practicePct}%`,
  soonAria: 'Coming soon to the course',
  soonLabel: 'Soon',
  homeSearchPlaceholder: 'Topic, rule or word…',
  homeSearchAria: 'Search course topics and words',
  searchTopicsSection: 'Topics and rules',
  searchWordsSection: 'Course words',
  searchLessonsSection: 'Lessons',
  searchEmpty: 'Nothing found. Try another word or rule.',
  openTheoryBtn: 'Theory',
  openPracticeBtn: 'Practice',
  practiceLevelTitle: (level) => `Practice · ${level}`,
  practiceLevelSub: (level) => `Mixed exercises from all ${level} lessons`,

  backToAllLessons: 'Back to all lessons',
  stepsDoneAria: (done, total) => `Steps completed: ${done} of ${total}`,
  lessonStepsAria: 'Lesson steps',
  lessonProgram: 'Lesson outline',
  ofCount: (done, total) => `${done} of ${total}`,
  lessonReinforceAria: 'Lesson review',
  practiceTitle: 'Practice',
  practiceSub: 'Exercises on all topics',
  lessonWordsTitle: 'Lesson words',
  lessonWordsSub: 'List and flashcards',

  backToLesson: 'Back to lesson',
  tenPhrases: '10 phrases',

  lessonWordsHeader: (id) => `Lesson ${id} · Words`,
  lessonCardsAria: 'Lesson flashcards',
  lessonWordsProgress: (known, total, remaining) =>
    `Learned ${known} of ${total} · ${remaining} left`,
  lessonWordsAllDone: (total) => `All ${total} words of the lesson are marked as learned`,
  studyCardsCount: (count) => `Study flashcards (${count})`,
  repeatAllCards: 'Review all flashcards',
  browseAllCount: (count) => `Browse all (${count})`,
  lessonDictAria: 'Lesson word list',
  searchLessonPlaceholder: 'Search a word in the lesson (DE or EN)…',
  searchLessonAria: 'Search lesson words',
  filterLearn: 'To learn',
  emptyFilterLesson: 'No words match this filter.',
  knownInLessonTitle: 'Learned in the lesson',
  resetLessonWordsConfirm: (id) => `Reset word marks for Lesson ${id}?`,
  resetLessonWordsBtn: (id) => `Reset words of Lesson ${id}`,

  ankiScopeAria: 'Filter review by lesson',
  allCount: (count) => `All (${count})`,
  ankiHeroAria: 'Spaced repetition',
  ankiKicker: 'Spaced repetition',
  wordsLevelTitle: (level) => `Words · ${level}`,
  allCourseWordsTitle: 'All course words',
  ankiDueSummary: (due, learned, total) =>
    `Due today: ${due} ${due === 1 ? 'word' : 'words'} · in memory ${learned} of ${total}`,
  ankiDoneSummary: (unseen) => `All reviewed for today · ${unseen} new left`,
  perDay: (limit) => `${limit}/day`,
  reviewWordsCount: (count) => `Review words (${count})`,
  openReview: 'Open review',
  courseDictAria: 'Course dictionary',
  searchCoursePlaceholder: 'Search a word (DE or EN)…',
  searchCourseAria: 'Search the dictionary',
  clearSearchAria: 'Clear search',
  filterWeak: 'Difficult',
  reviewWeakCount: (count) => `Review difficult (${count})`,
  weakReviewTitle: 'Difficult words · review',
  undoLabel: 'Undo',
  speakCorrectAria: 'Listen to the correct answer',
  emptyFilterCourse: 'Nothing found with this filter.',
  showMore: (batch, remaining) => `Show more (${batch} of ${remaining})`,

  practiceScopeAria: 'Choose a practice section',
  practiceLessonAria: 'Lesson practice',
  startPractice: 'Start practice',
  continuePractice: 'Continue practice',
  restartPractice: 'Restart practice from scratch',
  globalPracticeAria: 'General practice',
  globalPracticeKicker: 'General practice',
  globalPracticeTitle: 'Practice on all topics',
  globalPracticeSub: 'Mixed exercises from all open lessons',
  mistakesTitle: 'Review mistakes',
  mistakesSub: 'Practise the exercises you got wrong',
  practiceTopicsAria: (id) => `Practice topics of Lesson ${id}`,
  resetPracticeConfirm: (id) => `Reset practice of Lesson ${id} to 0%?`,
  resetPracticeBtn: (id) => `Reset practice of Lesson ${id}`,

  closeCardsAria: 'Close flashcards',
  backToLessonWordsAria: 'Back to lesson words',
  ankiReviewTitle: 'Spaced repetition',
  freeBrowseTitle: 'Free browsing',
  lessonCardsMode: 'Lesson flashcards',
  browseMode: 'Free browsing',
  remainingCount: (n) => `Left: ${n}`,
  resetAnkiAria: 'Reset review progress',
  resetAnkiConfirm: 'Reset the review history of these words?',
  resetLessonCardsAria: 'Reset words of this lesson',
  resetLessonCardsConfirm: (id) => `Reset flashcard progress of Lesson ${id}?`,
  articleHidden: 'Article hidden',
  hideArticle: 'Hide article',
  reviewModeChip: (due) => `Review (${due})`,
  browseModeChip: (total) => `Browse (${total})`,
  studyCardsModeChip: 'Study flashcards',
  browseNotice: 'Free mode: the review schedule does not change.',
  noWordsInSectionTitle: 'No words in this section yet',
  noWordsInSectionSub: 'Choose an available lesson or the whole course.',
  backToWords: 'Back to words',
  ankiRoundDoneBadge: 'Review · round complete',
  ankiAllDoneTitle: 'All reviewed for today!',
  ankiInMemory: (learned, total) => `In memory: ${learned} of ${total}.`,
  ankiMoreUnseen: (unseen) => ` ${unseen} new ${unseen === 1 ? 'word' : 'words'} in reserve.`,
  ankiNextDue: (interval) => ` Next review in ${interval}.`,
  learnMoreNew: (count) => `Learn +${count} new ${count === 1 ? 'word' : 'words'}`,
  lessonWordsDoneBadge: (id) => `Lesson ${id} · words complete`,
  lessonWordsDoneTitle: 'Lesson flashcards complete!',
  lessonWordsDoneSub: (id, known, total) =>
    `In Lesson ${id}, ${known} of ${total} are marked as learned.`,
  repeatWholeLesson: 'Review the whole lesson again',
  backToWordsList: 'Back to word list',
  flipCardBackAria: 'Flip the card back',
  flipCardAria: 'Flip card',
  articleHiddenBadge: 'article hidden',
  translateToDeBadge: 'translate to DE',
  tapToFlip: 'Tap to flip',
  speakExampleAria: (ex) => `Listen to example: ${ex}`,
  showAnswer: 'Show answer',
  rateAgain: 'Again',
  rateHard: 'Hard',
  rateGood: 'Good',
  rateEasy: 'Easy',
  rateNow: 'now',
  lessonAgainTitle: 'Again',
  lessonAgainSub: 'will return soon',
  lessonKnowTitle: 'I know it',
  lessonKnowSub: 'mark in the lesson',

  practiceMistakesHeader: 'Review mistakes',
  practiceLessonHeader: (id) => `Practice · Lesson ${id}`,
  practiceAllHeader: 'Practice · All lessons',
  practiceTopicHeader: (badge) => `Practice · ${badge}`,
  openCheatsheetAria: 'Open cheat sheet',
  openCheatsheetTitle: 'Rule cheat sheet',
  noMistakesTitle: 'No mistakes to review!',
  noExercisesTitle: 'No exercises',
  noMistakesSub: 'You have solved all the difficult exercises without errors.',
  noExercisesSub: 'There are no exercises in this section yet.',
  backToPractice: 'Back to practice',
  stepPassedBadge: (badge) => `${badge} · completed`,
  mistakesClosedBadge: 'Mistakes fixed',
  practice100Badge: 'Practice · 100%',
  stepPassedTitle: (badge) => `${badge} completed!`,
  mistakesWorkedTitle: 'Mistakes fixed!',
  practice100Title: '100% — practice complete!',
  stepPassedSub: (title) => `Theory and exercises for “${title}” are complete.`,
  mistakesWorkedSub: 'You have passed the pending exercises.',
  practice100Sub: 'You have completed all exercises in this block.',
  progressLabel: 'Progress',
  accuracyLabel: 'Accuracy',
  nextStepBtn: (badge) => `Next: ${badge}`,
  retryBadge: 'Review',
  speakReplicaAria: 'Listen to the line',
  chooseNaturalReply: 'Choose the most natural reply:',
  speakSentenceAria: 'Listen to the sentence',
  clozeBankAria: 'Options for the gaps',
  builderZoneAria: 'Built sentence',
  builderPlaceholder: 'Tap the words below to build the sentence…',
  wordBankAria: 'Word bank',
  matchHint: 'Tap a card in either column, then its match.',
  feedbackCorrect: 'Correct!',
  feedbackWrong: 'There is a mistake — let’s look at it',
  correctPrefix: 'Correct:',
  understoodNext: 'Got it, next',
  cheatsheetDialogAria: 'Lesson cheat sheet',
  cheatsheetTitle: (id) => `Cheat sheet · Lesson ${id}`,
  closeCheatsheetAria: 'Close cheat sheet',

  examplesHeading: 'Examples with audio',
  progressAria: (pct) => `Progress ${pct}%`,
  swissVictoryDefault: 'Swiss summit',

  settingsDialogAria: 'Settings and progress',
  settingsTitle: 'Settings and progress',
  closeSettingsAria: 'Close settings',
  progressSummaryAria: 'Progress summary',
  statStreakDays: 'Day streak',
  statActiveDays: 'Active days',
  statAnkiWords: 'Words in memory',
  sectionLanguage: 'Interface language',
  sectionSpeech: 'Audio and pronunciation',
  speechUnsupported: 'This browser does not support audio playback.',
  voiceLabel: 'Voice',
  engineKatja: 'Built-in (Katja)',
  engineSystem: 'Device voice',
  testKatjaBtn: 'Test Katja voice',
  systemSpeechUnsupported: 'This browser does not support system speech synthesis.',
  germanRegionLabel: 'German region',
  regionAuto: 'Auto',
  deviceVoiceLabel: 'Device voice',
  noGermanVoicesWarning:
    'No German (de) voices found. On iPhone: Settings → Accessibility → Spoken Content → Voices → German. On Android: Settings → Google Text-to-speech → Install voice data (Deutsch).',
  voiceSelectAria: 'Select voice',
  voiceAutoOption: (lang) => `Auto (${lang === 'auto' ? 'CH → DE' : lang})`,
  testVoiceAria: 'Test selected voice',
  testVoiceBtn: 'Test',
  testSpeechBtn: 'Test audio',
  speechRateLabel: 'Speech speed',
  rateSlow: 'Slow',
  rateNormal: 'Normal',
  rateFast: 'Fast',
  autoSpeakTitle: 'Automatic audio on flashcards',
  autoSpeakSub: 'Speak the German word when the card is shown and flipped',
  sectionCards: 'Flashcards and pace',
  dailyNewLimitLabel: 'New words per day (review)',
  dailyNewLimitHint: 'Applies only to the “Words” tab. Lesson flashcards have no limit.',
  cardDirectionLabel: 'Card direction',
  dirMixed: 'Mixed',
  hideArticleTitle: 'Hide the article before answering',
  hideArticleSub: 'Trains gender (der / die / das) before the card is flipped',
  colorizeArticlesTitle: 'Colour by gender',
  colorizeArticlesSubSuffix: 'on flashcards and in the dictionary',
  dayCutoffLabel: 'Start of the study day',
  dayCutoffHint:
    'If you study after midnight, choose 03:00 or 05:00 so your streak does not break.',
  sectionBackup: 'Backup and reset',
  lastBackupLine: (dateStr) => `Last backup: ${dateStr}.`,
  noBackupYet: 'You have not saved a backup yet.',
  backupReminder: ' Save the JSON file so you do not lose your progress when you change phones.',
  downloadBackupBtn: 'Download backup',
  restoreBackupBtn: 'Restore from file',
  importConfirmText: 'The data from the file will replace your current progress. Continue?',
  targetedResetLabel: 'Reset progress by part',
  resetGlobalAnkiBtn: 'Word review',
  resetAllBtn: 'Everything',
  confirmResetAnki: 'Reset the whole review history in the “Words” tab?',
  confirmResetLesson: (id) => `Reset theory, practice and words of Lesson ${id}?`,
  confirmResetAll: 'Delete all course progress? Your settings will be kept.',
  msgBackupSaved: 'Backup saved.',
  msgBackupSaveErr: 'Could not save the file.',
  msgInvalidJson: 'The file is damaged or is not valid JSON.',
  msgRestoreOk: 'Progress restored successfully.',
  msgRestoreErr: 'The file is damaged or has an invalid format.',
  msgAnkiReset: 'Review history reset.',
  msgLessonReset: (id) => `Progress of Lesson ${id} reset.`,
  msgAllReset: 'All progress deleted (settings kept).',
  dateLocale: 'en-GB',

  sectionLabel: (sec) => (sec === 'Foto' ? 'Story' : sec),
  exerciseTypeLabel: (type) => {
    switch (type) {
      case 'choice':
        return 'Multiple choice';
      case 'dialogue':
        return 'Real dialogue';
      case 'cloze':
        return 'Fill in the gaps';
      case 'builder':
        return 'Build the sentence';
      case 'match':
        return 'Match pairs';
    }
  },
  posBadgeLabel: (card) => {
    if (card.partOfSpeech === 'noun') {
      if (card.article === 'der') return 'der · masc.';
      if (card.article === 'die') return 'die · fem.';
      if (card.article === 'das') return 'das · neuter';
      if (card.article === 'die (Pl.)') return 'die · pl.';
    }
    const map: Record<Flashcard['partOfSpeech'], string> = {
      noun: 'noun',
      verb: 'verb',
      adj: 'adj.',
      adv: 'adv.',
      prep: 'prep.',
      pron: 'pron.',
      phrase: 'phrase',
    };
    return map[card.partOfSpeech];
  },
};

const IT: UiStrings = {
  loadingApp: 'Caricamento di Schritte PLUS NEU A1…',
  loadErrorTitle: 'Errore di caricamento:',
  loadErrorFallback: 'Impossibile caricare i dati',
  loadErrorNoLessons: 'Impossibile caricare le lezioni. Controlla la connessione e riprova.',
  errorBoundaryTitle: 'Qualcosa è andato storto',
  errorBoundarySub: 'Potrebbe essere disponibile una nuova versione oppure la schermata non si è caricata.',
  errorBoundaryReload: 'Ricarica',
  retry: 'Riprova',
  cancel: 'Annulla',
  reset: 'Azzera',
  replace: 'Sostituisci',
  back: 'Indietro',
  next: 'Avanti',
  nextShort: 'Avanti',
  finish: 'Fine',
  check: 'Verifica',
  exit: 'Esci',
  all: 'Tutto',
  done: 'Fatto',
  lessonWord: 'Lezione',
  lessonsRange: (from, to) => `Lezioni ${from}–${to}`,
  lessonN: (n) => `Lezione ${n}`,
  lessonNPadded: (padded) => `Lezione ${padded}`,
  minShort: (m) => `~${m} min`,
  speakLabel: (text) => `Ascolta: ${text}`,
  pronounceLabel: (text) => `Pronuncia ${text}`,

  pwaUpdateAvailable: 'È disponibile una nuova versione del corso.',
  pwaUpdateBtn: 'Aggiorna',
  storageWriteError: 'Impossibile salvare i progressi nel browser (forse è attiva la navigazione privata).',
  failedLessonsBanner: (ids) => `Impossibile caricare le lezioni: ${ids}.`,

  goHomeAria: 'Vai alla home — Schritte Plus',
  streakAria: (days) => `Giorni di fila: ${days}`,
  streakTitle: 'Giorni di fila',
  settingsAria: 'Impostazioni e backup',
  mainNavAria: 'Navigazione principale',
  tabHome: 'Home',
  tabWords: 'Parole',
  tabPractice: 'Pratica',
  wordsDueBadgeAria: (count) => `Parole da ripassare: ${count}`,

  homeHeroAria: 'Saluto e ripresa dello studio',
  weekActivityAria: 'Attività della settimana',
  weekRuleNote:
    '1 passo di teoria, 5 risposte giuste in pratica o 10 schede mantengono attiva la serie giornaliera.',
  todayGoalDone: 'Obiettivo di oggi completato',
  todayGoalProgress: (practice, cards) =>
    `Oggi: ${practice}/5 in pratica · ${cards}/10 schede (oppure 1 passo di teoria)`,
  startLabel: 'Inizia',
  continueLabel: 'Continua',
  practicePct: (pct) => `Pratica (${pct}%)`,
  lessonsListAria: 'Lezioni del corso',
  levelSwitchAria: 'Livello del corso',
  theoryPracticeMeta: (doneSteps, totalSteps, practicePct) =>
    `Teoria ${doneSteps}/${totalSteps} · Pratica ${practicePct}%`,
  soonAria: 'In arrivo nel corso',
  soonLabel: 'Presto',
  homeSearchPlaceholder: 'Argomento, regola o parola…',
  homeSearchAria: 'Cerca argomenti e parole del corso',
  searchTopicsSection: 'Argomenti e regole',
  searchWordsSection: 'Parole del corso',
  searchLessonsSection: 'Lezioni',
  searchEmpty: 'Nessun risultato. Prova con un’altra parola o regola.',
  openTheoryBtn: 'Teoria',
  openPracticeBtn: 'Pratica',
  practiceLevelTitle: (level) => `Pratica · ${level}`,
  practiceLevelSub: (level) => `Esercizi misti di tutte le lezioni ${level}`,

  backToAllLessons: 'Tutte le lezioni',
  stepsDoneAria: (done, total) => `Passi completati: ${done} su ${total}`,
  lessonStepsAria: 'Passi della lezione',
  lessonProgram: 'Programma della lezione',
  ofCount: (done, total) => `${done} su ${total}`,
  lessonReinforceAria: 'Ripasso della lezione',
  practiceTitle: 'Pratica',
  practiceSub: 'Esercizi su tutti gli argomenti',
  lessonWordsTitle: 'Parole della lezione',
  lessonWordsSub: 'Lista e schede',

  backToLesson: 'Torna alla lezione',
  tenPhrases: '10 frasi',

  lessonWordsHeader: (id) => `Lezione ${id} · Parole`,
  lessonCardsAria: 'Schede della lezione',
  lessonWordsProgress: (known, total, remaining) =>
    `Imparate ${known} su ${total} · restano ${remaining}`,
  lessonWordsAllDone: (total) => `Tutte le ${total} parole della lezione sono segnate come imparate`,
  studyCardsCount: (count) => `Studia le schede (${count})`,
  repeatAllCards: 'Ripassa tutte le schede',
  browseAllCount: (count) => `Sfoglia tutte (${count})`,
  lessonDictAria: 'Lista parole della lezione',
  searchLessonPlaceholder: 'Cerca una parola nella lezione (DE o IT)…',
  searchLessonAria: 'Cerca tra le parole della lezione',
  filterLearn: 'Da imparare',
  emptyFilterLesson: 'Nessuna parola corrisponde a questo filtro.',
  knownInLessonTitle: 'Imparata nella lezione',
  resetLessonWordsConfirm: (id) => `Azzerare le spunte delle parole della Lezione ${id}?`,
  resetLessonWordsBtn: (id) => `Azzera le parole della Lezione ${id}`,

  ankiScopeAria: 'Filtra il ripasso per lezione',
  allCount: (count) => `Tutte (${count})`,
  ankiHeroAria: 'Ripetizione dilazionata',
  ankiKicker: 'Ripetizione dilazionata',
  wordsLevelTitle: (level) => `Parole · ${level}`,
  allCourseWordsTitle: 'Tutte le parole del corso',
  ankiDueSummary: (due, learned, total) =>
    `Per oggi: ${due} ${due === 1 ? 'parola' : 'parole'} · in memoria ${learned} su ${total}`,
  ankiDoneSummary: (unseen) => `Ripasso di oggi completato · restano ${unseen} nuove`,
  perDay: (limit) => `${limit}/giorno`,
  reviewWordsCount: (count) => `Ripassa le parole (${count})`,
  openReview: 'Apri ripasso',
  courseDictAria: 'Dizionario del corso',
  searchCoursePlaceholder: 'Cerca una parola (DE o IT)…',
  searchCourseAria: 'Cerca nel dizionario',
  clearSearchAria: 'Cancella ricerca',
  filterWeak: 'Difficili',
  reviewWeakCount: (count) => `Ripassa difficili (${count})`,
  weakReviewTitle: 'Parole difficili · ripasso',
  undoLabel: 'Annulla',
  speakCorrectAria: 'Ascolta la risposta corretta',
  emptyFilterCourse: 'Nessun risultato con questo filtro.',
  showMore: (batch, remaining) => `Mostra altre (${batch} di ${remaining})`,

  practiceScopeAria: 'Scegli una sezione di pratica',
  practiceLessonAria: 'Pratica della lezione',
  startPractice: 'Inizia pratica',
  continuePractice: 'Continua pratica',
  restartPractice: 'Ricomincia la pratica da zero',
  globalPracticeAria: 'Pratica generale',
  globalPracticeKicker: 'Pratica generale',
  globalPracticeTitle: 'Pratica su tutti gli argomenti',
  globalPracticeSub: 'Esercizi misti di tutte le lezioni aperte',
  mistakesTitle: 'Ripassa gli errori',
  mistakesSub: 'Ripeti gli esercizi in cui hai sbagliato',
  practiceTopicsAria: (id) => `Argomenti di pratica della Lezione ${id}`,
  resetPracticeConfirm: (id) => `Azzerare la pratica della Lezione ${id} allo 0%?`,
  resetPracticeBtn: (id) => `Azzera la pratica della Lezione ${id}`,

  closeCardsAria: 'Chiudi schede',
  backToLessonWordsAria: 'Torna alle parole della lezione',
  ankiReviewTitle: 'Ripetizione dilazionata',
  freeBrowseTitle: 'Consultazione libera',
  lessonCardsMode: 'Schede della lezione',
  browseMode: 'Consultazione libera',
  remainingCount: (n) => `Restano: ${n}`,
  resetAnkiAria: 'Azzera i progressi del ripasso',
  resetAnkiConfirm: 'Azzerare la cronologia di ripasso di queste parole?',
  resetLessonCardsAria: 'Azzera le parole di questa lezione',
  resetLessonCardsConfirm: (id) => `Azzerare i progressi delle schede della Lezione ${id}?`,
  articleHidden: 'Articolo nascosto',
  hideArticle: 'Nascondi articolo',
  reviewModeChip: (due) => `Ripasso (${due})`,
  browseModeChip: (total) => `Sfoglia (${total})`,
  studyCardsModeChip: 'Studia schede',
  browseNotice: 'Modalità libera: il calendario di ripasso non cambia.',
  noWordsInSectionTitle: 'Nessuna parola in questa sezione',
  noWordsInSectionSub: 'Scegli una lezione disponibile o tutto il corso.',
  backToWords: 'Torna alle parole',
  ankiRoundDoneBadge: 'Ripasso · turno completato',
  ankiAllDoneTitle: 'Per oggi hai ripassato tutto!',
  ankiInMemory: (learned, total) => `In memoria: ${learned} su ${total}.`,
  ankiMoreUnseen: (unseen) => ` ${unseen} ${unseen === 1 ? 'parola nuova' : 'parole nuove'} in riserva.`,
  ankiNextDue: (interval) => ` Prossimo ripasso tra ${interval}.`,
  learnMoreNew: (count) => `Impara +${count} ${count === 1 ? 'nuova parola' : 'nuove parole'}`,
  lessonWordsDoneBadge: (id) => `Lezione ${id} · parole completate`,
  lessonWordsDoneTitle: 'Schede della lezione completate!',
  lessonWordsDoneSub: (id, known, total) =>
    `Nella Lezione ${id} sono segnate come imparate ${known} parole su ${total}.`,
  repeatWholeLesson: 'Ripassa tutta la lezione',
  backToWordsList: 'Torna alla lista parole',
  flipCardBackAria: 'Gira di nuovo la scheda',
  flipCardAria: 'Gira la scheda',
  articleHiddenBadge: 'articolo nascosto',
  translateToDeBadge: 'traduci in DE',
  tapToFlip: 'Tocca per girare',
  speakExampleAria: (ex) => `Ascolta l’esempio: ${ex}`,
  showAnswer: 'Mostra risposta',
  rateAgain: 'Di nuovo',
  rateHard: 'Difficile',
  rateGood: 'Bene',
  rateEasy: 'Facile',
  rateNow: 'ora',
  lessonAgainTitle: 'Di nuovo',
  lessonAgainSub: 'torna tra poco',
  lessonKnowTitle: 'La so',
  lessonKnowSub: 'segna nella lezione',

  practiceMistakesHeader: 'Ripassa gli errori',
  practiceLessonHeader: (id) => `Pratica · Lezione ${id}`,
  practiceAllHeader: 'Pratica · Tutte le lezioni',
  practiceTopicHeader: (badge) => `Pratica · ${badge}`,
  openCheatsheetAria: 'Apri il riassunto',
  openCheatsheetTitle: 'Riassunto delle regole',
  noMistakesTitle: 'Nessun errore da ripassare!',
  noExercisesTitle: 'Nessun esercizio',
  noMistakesSub: 'Hai risolto senza errori tutti gli esercizi difficili.',
  noExercisesSub: 'Non ci sono ancora esercizi in questa sezione.',
  backToPractice: 'Torna alla pratica',
  stepPassedBadge: (badge) => `${badge} · completato`,
  mistakesClosedBadge: 'Errori corretti',
  practice100Badge: 'Pratica · 100%',
  stepPassedTitle: (badge) => `${badge} completato!`,
  mistakesWorkedTitle: 'Errori risolti!',
  practice100Title: '100% — pratica completata!',
  stepPassedSub: (title) => `Teoria ed esercizi di «${title}» completati.`,
  mistakesWorkedSub: 'Hai superato gli esercizi rimasti in sospeso.',
  practice100Sub: 'Hai completato tutti gli esercizi di questo blocco.',
  progressLabel: 'Progresso',
  accuracyLabel: 'Precisione',
  nextStepBtn: (badge) => `Avanti: ${badge}`,
  retryBadge: 'Ripasso',
  speakReplicaAria: 'Ascolta la battuta',
  chooseNaturalReply: 'Scegli la risposta più naturale:',
  speakSentenceAria: 'Ascolta la frase',
  clozeBankAria: 'Opzioni per gli spazi',
  builderZoneAria: 'Frase composta',
  builderPlaceholder: 'Tocca le parole qui sotto per comporre la frase…',
  wordBankAria: 'Parole disponibili',
  matchHint: 'Tocca una tessera in una colonna, poi la sua coppia.',
  feedbackCorrect: 'Esatto!',
  feedbackWrong: 'C’è un errore — vediamo perché',
  correctPrefix: 'Corretto:',
  understoodNext: 'Capito, avanti',
  cheatsheetDialogAria: 'Riassunto della lezione',
  cheatsheetTitle: (id) => `Riassunto · Lezione ${id}`,
  closeCheatsheetAria: 'Chiudi riassunto',

  examplesHeading: 'Esempi con audio',
  progressAria: (pct) => `Progresso ${pct}%`,
  swissVictoryDefault: 'Vetta svizzera',

  settingsDialogAria: 'Impostazioni e progressi',
  settingsTitle: 'Impostazioni e progressi',
  closeSettingsAria: 'Chiudi impostazioni',
  progressSummaryAria: 'Riepilogo dei progressi',
  statStreakDays: 'Giorni di fila',
  statActiveDays: 'Giorni attivi',
  statAnkiWords: 'Parole in memoria',
  sectionLanguage: 'Lingua dell’interfaccia',
  sectionSpeech: 'Audio e pronuncia',
  speechUnsupported: 'Questo browser non supporta la riproduzione audio.',
  voiceLabel: 'Voce',
  engineKatja: 'Integrata (Katja)',
  engineSystem: 'Voce del dispositivo',
  testKatjaBtn: 'Prova voce Katja',
  systemSpeechUnsupported: 'Questo browser non supporta la sintesi vocale di sistema.',
  germanRegionLabel: 'Variante di tedesco',
  regionAuto: 'Auto',
  deviceVoiceLabel: 'Voce del dispositivo',
  noGermanVoicesWarning:
    'Nessuna voce tedesca (de) trovata. Su iPhone: Impostazioni → Accessibilità → Contenuto letto ad alta voce → Voci → Tedesco. Su Android: Impostazioni → Sintesi vocale Google → Installa dati vocali (Deutsch).',
  voiceSelectAria: 'Seleziona voce',
  voiceAutoOption: (lang) => `Auto (${lang === 'auto' ? 'CH → DE' : lang})`,
  testVoiceAria: 'Prova la voce selezionata',
  testVoiceBtn: 'Prova',
  testSpeechBtn: 'Prova audio',
  speechRateLabel: 'Velocità di lettura',
  rateSlow: 'Lenta',
  rateNormal: 'Normale',
  rateFast: 'Veloce',
  autoSpeakTitle: 'Audio automatico sulle schede',
  autoSpeakSub: 'Leggi la parola tedesca quando la scheda appare e quando la giri',
  sectionCards: 'Schede e ritmo',
  dailyNewLimitLabel: 'Parole nuove al giorno (ripasso)',
  dailyNewLimitHint: 'Vale solo per la scheda «Parole». Le schede della lezione non hanno limiti.',
  cardDirectionLabel: 'Direzione delle schede',
  dirMixed: 'Mista',
  hideArticleTitle: 'Nascondi l’articolo prima della risposta',
  hideArticleSub: 'Allena il genere (der / die / das) prima di girare la scheda',
  colorizeArticlesTitle: 'Colore per genere',
  colorizeArticlesSubSuffix: 'sulle schede e nel dizionario',
  dayCutoffLabel: 'Inizio della giornata di studio',
  dayCutoffHint:
    'Se studi dopo mezzanotte, scegli 03:00 o 05:00 per non interrompere la serie.',
  sectionBackup: 'Backup e azzeramento',
  lastBackupLine: (dateStr) => `Ultimo backup: ${dateStr}.`,
  noBackupYet: 'Non hai ancora salvato un backup.',
  backupReminder: ' Salva il file JSON per non perdere i progressi se cambi telefono.',
  downloadBackupBtn: 'Scarica backup',
  restoreBackupBtn: 'Ripristina da file',
  importConfirmText: 'I dati del file sostituiranno i progressi attuali. Continuare?',
  targetedResetLabel: 'Azzera progressi per sezione',
  resetGlobalAnkiBtn: 'Ripasso parole',
  resetAllBtn: 'Tutto',
  confirmResetAnki: 'Azzerare tutta la cronologia di ripasso nella scheda «Parole»?',
  confirmResetLesson: (id) => `Azzerare teoria, pratica e parole della Lezione ${id}?`,
  confirmResetAll: 'Eliminare tutti i progressi del corso? Le impostazioni resteranno salvate.',
  msgBackupSaved: 'Backup salvato.',
  msgBackupSaveErr: 'Impossibile salvare il file.',
  msgInvalidJson: 'Il file è danneggiato o non è un JSON valido.',
  msgRestoreOk: 'Progressi ripristinati.',
  msgRestoreErr: 'Il file è danneggiato o ha un formato non valido.',
  msgAnkiReset: 'Cronologia di ripasso azzerata.',
  msgLessonReset: (id) => `Progressi della Lezione ${id} azzerati.`,
  msgAllReset: 'Tutti i progressi eliminati (impostazioni conservate).',
  dateLocale: 'it-CH',

  sectionLabel: (sec) => (sec === 'Foto' ? 'Storia' : sec),
  exerciseTypeLabel: (type) => {
    switch (type) {
      case 'choice':
        return 'Scelta multipla';
      case 'dialogue':
        return 'Dialogo reale';
      case 'cloze':
        return 'Completa gli spazi';
      case 'builder':
        return 'Costruisci la frase';
      case 'match':
        return 'Abbina le coppie';
    }
  },
  posBadgeLabel: (card) => {
    if (card.partOfSpeech === 'noun') {
      if (card.article === 'der') return 'der · masch.';
      if (card.article === 'die') return 'die · femm.';
      if (card.article === 'das') return 'das · neutro';
      if (card.article === 'die (Pl.)') return 'die · pl.';
    }
    const map: Record<Flashcard['partOfSpeech'], string> = {
      noun: 'sost.',
      verb: 'verbo',
      adj: 'agg.',
      adv: 'avv.',
      prep: 'prep.',
      pron: 'pron.',
      phrase: 'frase',
    };
    return map[card.partOfSpeech];
  },
};

export const UI_STRINGS: Record<UiLang, UiStrings> = { ru: RU, uk: UK, es: ES, en: EN, it: IT };

export function getDirectionLabel(dir: CardDirection, lang: UiLang): string {
  const code = lang.toUpperCase();
  if (dir === 'ru-de') return `${code} → DE`;
  if (dir === 'mixed') return UI_STRINGS[lang].dirMixed;
  return `DE → ${code}`;
}

export const UiLangContext = createContext<UiLang>('ru');

export function useUi(): { lang: UiLang; t: UiStrings } {
  const lang = useContext(UiLangContext);
  return { lang, t: UI_STRINGS[lang] };
}
