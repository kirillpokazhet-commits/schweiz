import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GlobalShell } from './components/GlobalShell';
import { HomeView } from './components/HomeView';
import { LessonView } from './components/LessonView';
import { LessonWordsView } from './components/LessonWordsView';
import { PracticeHubView } from './components/PracticeHubView';
import { WordsHubView } from './components/WordsHubView';

const StepRunnerView = lazy(() =>
  import('./components/StepRunnerView').then((m) => ({ default: m.StepRunnerView }))
);
const FlashcardSessionView = lazy(() =>
  import('./components/FlashcardSessionView').then((m) => ({ default: m.FlashcardSessionView }))
);
const LessonWordsSessionView = lazy(() =>
  import('./components/LessonWordsSessionView').then((m) => ({
    default: m.LessonWordsSessionView,
  }))
);
const SettingsSheet = lazy(() =>
  import('./components/SettingsSheet').then((m) => ({ default: m.SettingsSheet }))
);
import type {
  AppSettings,
  AppStorageState,
  LessonData,
  LessonsIndex,
  SrsState,
  UiLang,
} from './types/lesson';
import { UI_STRINGS, UiLangContext } from './utils/i18n';
import {
  clearLoaderCaches,
  collectGlobalCards,
  fetchAllAvailableLessons,
  fetchLessonsIndex,
} from './utils/lessonLoader';
import {
  type AppRoute,
  navigateToRoute,
  parseHashRoute,
  type PrimaryTab,
  type WordsScope,
} from './utils/router';
import { configureSpeech, stopSpeaking } from './utils/speech';
import { computeDeckStats, getStudyDayKey } from './utils/srs';
import {
  computeStreak,
  hasStorageWriteError,
  loadStorageState,
  markBackupSaved,
  markExerciseCompleted,
  markLessonWordStatus,
  markPracticeCompleted,
  markPracticeMistake,
  markStepCompleted,
  resetAllAnki,
  resetAllProgress,
  resetCardsSrs,
  resetLessonAllProgress,
  resetLessonWords,
  resetPracticeProgress,
  restoreCardSrs,
  restoreLessonWordStatus,
  setActiveLesson,
  STORAGE_KEY_V5,
  updateCardSrs,
  updateSettings,
} from './utils/storage';

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [index, setIndex] = useState<LessonsIndex | null>(null);
  const [dataLang, setDataLang] = useState<AppSettings['uiLang']>();
  const loadSequence = useRef(0);
  const [availableLessons, setAvailableLessons] = useState<Record<number, LessonData>>({});
  const [failedLessonIds, setFailedLessonIds] = useState<number[]>([]);
  const [storage, setStorage] = useState<AppStorageState>(() => loadStorageState());
  const [storageError, setStorageError] = useState(false);
  const [error, setError] = useState<{ lang: AppSettings['uiLang']; text: string } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(() => Boolean(window.__pwaUpdateReady));
  const [pwaReleaseNotes, setPwaReleaseNotes] = useState<Partial<Record<UiLang, string>> | null>(
    null
  );
  const [dayTick, setDayTick] = useState(0);

  const uiLang = storage.settings.uiLang;
  const t = UI_STRINGS[uiLang];

  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  const loadData = useCallback(async (forceRefresh = false) => {
    const sequence = ++loadSequence.current;
    if (forceRefresh) clearLoaderCaches();
    setError(null);
    const lang = storage.settings.uiLang;
    try {
      const idx = await fetchLessonsIndex(lang);
      const { loaded, failedIds } = await fetchAllAvailableLessons(idx, lang);
      if (sequence !== loadSequence.current) return;
      if (loaded.length === 0) {
        throw new Error(UI_STRINGS[lang].loadErrorNoLessons);
      }
      const map: Record<number, LessonData> = {};
      for (const lesson of loaded) {
        map[lesson.id] = lesson;
      }
      setIndex(idx);
      setDataLang(lang);
      setAvailableLessons(map);
      setFailedLessonIds(failedIds);
    } catch (err) {
      if (sequence !== loadSequence.current) return;
      const text = err instanceof Error ? err.message : UI_STRINGS[lang].loadErrorFallback;
      setError({ lang, text });
    }
  }, [storage.settings.uiLang]);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    const onHashChange = () => {
      stopSpeaking();
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Listen for PWA update events & cross-tab storage sync
  useEffect(() => {
    const onPwaUpdate = () => setPwaUpdateReady(true);
    const onStorageSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_V5) {
        setStorage(loadStorageState());
      }
    };
    window.addEventListener('pwa:update-available', onPwaUpdate);
    window.addEventListener('storage', onStorageSync);
    return () => {
      window.removeEventListener('pwa:update-available', onPwaUpdate);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  // Fetch incoming release notes from the network (bypassing old SW cache)
  useEffect(() => {
    if (!pwaUpdateReady) return;
    let cancelled = false;
    fetch(`./release-notes.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { notes?: Partial<Record<UiLang, string>> } | null) => {
        if (!cancelled && data?.notes && typeof data.notes === 'object') {
          setPwaReleaseNotes(data.notes);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pwaUpdateReady]);

  // Sync active speech synthesis settings globally across all screens
  useEffect(() => {
    configureSpeech({
      speechEngine: storage.settings.speechEngine,
      speechLang: storage.settings.speechLang,
      speechVoiceURI: storage.settings.speechVoiceURI,
      speechRate: storage.settings.speechRate,
    });
  }, [
    storage.settings.speechEngine,
    storage.settings.speechLang,
    storage.settings.speechVoiceURI,
    storage.settings.speechRate,
  ]);

  // Keep calendar day, greeting, streak, and daily word queue fresh on resume / day rollover
  useEffect(() => {
    const cutoff = storage.settings.dayCutoffHour;
    let lastKey = getStudyDayKey(Date.now(), cutoff);
    const checkDayRollover = () => {
      const curKey = getStudyDayKey(Date.now(), cutoff);
      if (curKey !== lastKey) {
        lastKey = curKey;
        setDayTick((t) => t + 1);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkDayRollover();
    };
    window.addEventListener('focus', checkDayRollover);
    document.addEventListener('visibilitychange', onVisibility);
    const interval = window.setInterval(checkDayRollover, 60_000);

    return () => {
      window.removeEventListener('focus', checkDayRollover);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, [storage.settings.dayCutoffHour]);

  useEffect(() => {
    setStorageError(hasStorageWriteError());
  }, [storage]);

  const updateStorage = useCallback((updater: (prev: AppStorageState) => AppStorageState) => {
    setStorage((prev) => updater(prev));
  }, []);

  const sortedAvailableLessons = useMemo(
    () => Object.values(availableLessons).sort((a, b) => a.id - b.id),
    [availableLessons]
  );

  const globalCards = useMemo(
    () => collectGlobalCards(sortedAvailableLessons),
    [sortedAvailableLessons]
  );

  const introducedTodayIds = useMemo(() => {
    const key = getStudyDayKey(Date.now(), storage.settings.dayCutoffHour);
    return storage.dailyNewLog[key] ?? [];
  }, [storage.dailyNewLog, storage.settings.dayCutoffHour, dayTick]);

  const globalDeckStats = useMemo(
    () =>
      computeDeckStats(globalCards, storage.srsCards, {
        dailyNewLimit: storage.settings.dailyNewLimit,
        introducedTodayIds,
        cutoffHour: storage.settings.dayCutoffHour,
      }),
    [
      globalCards,
      storage.srsCards,
      storage.settings.dailyNewLimit,
      storage.settings.dayCutoffHour,
      introducedTodayIds,
      dayTick,
    ]
  );

  const streakInfo = useMemo(
    () => computeStreak(storage.activityLog, Date.now(), storage.settings.dayCutoffHour, uiLang),
    [storage.activityLog, storage.settings.dayCutoffHour, uiLang, dayTick]
  );

  const shouldRemindBackup = useMemo(() => {
    const hasProgress =
      Object.keys(storage.srsCards).length > 0 ||
      Object.keys(storage.activityLog).length > 0 ||
      Object.values(storage.lessonProgress).some(
        (p) =>
          p.completedStepIds.length > 0 ||
          p.practiceCompletedIds.length > 0 ||
          p.knownWordIds.length > 0
      );
    if (!hasProgress) return false;
    if (!storage.lastBackupAt) return true;
    return Date.now() - storage.lastBackupAt >= 14 * 24 * 60 * 60 * 1000;
  }, [storage.srsCards, storage.activityLog, storage.lessonProgress, storage.lastBackupAt, dayTick]);

  const activeLesson: LessonData | undefined = useMemo(() => {
    if (storage.activeLessonId !== null && availableLessons[storage.activeLessonId]) {
      return availableLessons[storage.activeLessonId];
    }
    return sortedAvailableLessons[0];
  }, [availableLessons, storage.activeLessonId, sortedAvailableLessons]);

  const wordsSessionScope: WordsScope =
    route.view === 'words-session' ? route.scope : 'all';

  const wordsSessionCards = useMemo(() => {
    if (wordsSessionScope === 'all') return globalCards;
    if (wordsSessionScope === 'A1.1' || wordsSessionScope === 'A1.2') {
      return globalCards.filter((c) => c.lessonLevels.includes(wordsSessionScope));
    }
    return globalCards.filter((c) => c.lessonIds.includes(wordsSessionScope));
  }, [globalCards, wordsSessionScope]);

  const go = useCallback((next: AppRoute, replace = false) => {
    stopSpeaking();
    navigateToRoute(next, { replace });
    setRoute(next);
    window.scrollTo({ top: 0 });
  }, []);

  const rememberLesson = useCallback(
    (lessonId: number) => {
      updateStorage((prev) =>
        prev.activeLessonId === lessonId ? prev : setActiveLesson(prev, lessonId)
      );
    },
    [updateStorage]
  );

  const handleGoHome = () => go({ view: 'tab', tab: 'home' });
  const handleSelectTab = (tab: PrimaryTab) => go({ view: 'tab', tab });

  const handleOpenLesson = (lessonId: number) => {
    rememberLesson(lessonId);
    go({ view: 'lesson', lessonId });
  };

  const handleOpenPracticeTab = (lessonId: number) => {
    rememberLesson(lessonId);
    go({ view: 'tab', tab: 'practice', lessonId });
  };

  const handleReviewCard = (cardId: string, nextState: SrsState, isNewCard: boolean) => {
    updateStorage((prev) => updateCardSrs(prev, cardId, nextState, isNewCard));
  };

  const handleUndoReviewCard = (
    cardId: string,
    prevState: SrsState | undefined,
    wasNewCard: boolean
  ) => {
    updateStorage((prev) => restoreCardSrs(prev, cardId, prevState, wasNewCard));
  };

  const handleResetCards = (cardIds: string[]) => {
    updateStorage((prev) => resetCardsSrs(prev, cardIds));
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    updateStorage((prev) => updateSettings(prev, partial));
  };

  const handleApplyPwaUpdate = () => {
    clearLoaderCaches();
    if (window.__applyPwaUpdate) {
      void window.__applyPwaUpdate();
    } else {
      window.location.reload();
    }
  };

  if (error && error.lang === uiLang) {
    return (
      <UiLangContext.Provider value={uiLang}>
        <div className="app-shell">
          <main className="main-scroll">
            <div className="error-panel">
              <strong>{t.loadErrorTitle}</strong> {error.text}
              <div style={{ marginTop: 16 }}>
                <button type="button" className="btn-primary" onClick={() => void loadData(true)}>
                  {t.retry}
                </button>
              </div>
            </div>
          </main>
        </div>
      </UiLangContext.Provider>
    );
  }

  if (!index || !activeLesson || dataLang !== uiLang) {
    return (
      <UiLangContext.Provider value={uiLang}>
        <div className="app-shell">
          <main className="main-scroll">
            <div className="loading-card">{t.loadingApp}</div>
          </main>
        </div>
      </UiLangContext.Provider>
    );
  }

  const pwaUpdateNote =
    pwaReleaseNotes?.[uiLang]?.trim() ||
    pwaReleaseNotes?.en?.trim() ||
    pwaReleaseNotes?.ru?.trim() ||
    null;

  const topBanners = (
    <>
      {pwaUpdateReady && (
        <div className="system-banner" role="status">
          <div className="system-banner-copy">
            <span className="system-banner-title">{t.pwaUpdateAvailable}</span>
            {pwaUpdateNote && <span className="system-banner-note">{pwaUpdateNote}</span>}
          </div>
          <button type="button" className="btn-banner-action" onClick={handleApplyPwaUpdate}>
            {t.pwaUpdateBtn}
          </button>
        </div>
      )}
      {storageError && (
        <div className="retry-banner" role="alert">
          <span>{t.storageWriteError}</span>
        </div>
      )}
    </>
  );

  const lazyFallback = (
    <main className="main-scroll">
      <div className="loading-card">{t.loadingApp}</div>
    </main>
  );

  // --- LEVEL 3: FOCUS SESSIONS ---
  if (route.view === 'step') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const step = lesson.steps.find((s) => s.id === route.stepId) ?? lesson.steps[0];
    return (
      <UiLangContext.Provider value={uiLang}>
        <ErrorBoundary>
          <div className="app-shell">
            <Suspense fallback={lazyFallback}>
              <StepRunnerView
                key={`step-${lesson.id}-${step?.id ?? 'empty'}`}
                lesson={lesson}
                mode="step"
                step={step}
                onClose={() => go({ view: 'lesson', lessonId: lesson.id })}
                onCompleteExercise={(exId) =>
                  updateStorage((prev) => markExerciseCompleted(prev, lesson.id, exId))
                }
                onMistakeExercise={() => {}}
                onCompleteStep={(stepId) =>
                  updateStorage((prev) => markStepCompleted(prev, lesson.id, stepId))
                }
                onStartNextStep={(nextId) => go({ view: 'step', lessonId: lesson.id, stepId: nextId })}
              />
            </Suspense>
          </div>
        </ErrorBoundary>
      </UiLangContext.Provider>
    );
  }

  if (route.view === 'practice-session') {
    const isGlobal = !route.lessonId;
    const lesson = (route.lessonId && availableLessons[route.lessonId]) || activeLesson;
    const globalScopeLessons =
      isGlobal && route.level
        ? sortedAvailableLessons.filter((l) => l.level === route.level)
        : sortedAvailableLessons;
    const prog = storage.lessonProgress[lesson.id];
    const runnerMode = route.mode === 'mistakes' ? 'practice-mistakes' : 'practice';
    return (
      <UiLangContext.Provider value={uiLang}>
        <ErrorBoundary>
          <div className="app-shell">
            <Suspense fallback={lazyFallback}>
              <StepRunnerView
                key={`practice-${isGlobal ? (route.level ?? 'all') : lesson.id}-${runnerMode}-${route.topicId ?? 'all'}`}
                lesson={lesson}
                allLessons={isGlobal ? globalScopeLessons : undefined}
                lessonProgress={isGlobal ? storage.lessonProgress : undefined}
                mode={runnerMode}
                practiceTopicId={route.topicId}
                practiceCompletedIds={prog?.practiceCompletedIds ?? []}
                practiceMistakenIds={prog?.practiceMistakenIds ?? []}
                onClose={() =>
                  go({
                    view: 'tab',
                    tab: 'practice',
                    lessonId: isGlobal ? undefined : lesson.id,
                  })
                }
                onCompleteExercise={(exId, opts) =>
                  updateStorage((prev) =>
                    markPracticeCompleted(prev, opts?.lessonId ?? lesson.id, exId, opts)
                  )
                }
                onMistakeExercise={(exId, targetLessonId) =>
                  updateStorage((prev) =>
                    markPracticeMistake(prev, targetLessonId ?? lesson.id, exId)
                  )
                }
                onCompleteStep={() => {}}
              />
            </Suspense>
          </div>
        </ErrorBoundary>
      </UiLangContext.Provider>
    );
  }

  if (route.view === 'lesson-words-session') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const knownWordIds = storage.lessonProgress[lesson.id]?.knownWordIds ?? [];
    return (
      <UiLangContext.Provider value={uiLang}>
        <ErrorBoundary>
          <div className="app-shell">
            <Suspense fallback={lazyFallback}>
              <LessonWordsSessionView
                key={`lwords-${lesson.id}-${route.mode}`}
                lesson={lesson}
                initialMode={route.mode}
                knownWordIds={knownWordIds}
                settings={storage.settings}
                onClose={() => go({ view: 'lesson-words', lessonId: lesson.id })}
                onMarkWord={(cardId, known) =>
                  updateStorage((prev) => markLessonWordStatus(prev, lesson.id, cardId, known))
                }
                onUndoMarkWord={(cardId, wasKnown) =>
                  updateStorage((prev) => restoreLessonWordStatus(prev, lesson.id, cardId, wasKnown))
                }
                onResetLessonWords={() => updateStorage((prev) => resetLessonWords(prev, lesson.id))}
                onUpdateSettings={handleUpdateSettings}
              />
            </Suspense>
          </div>
        </ErrorBoundary>
      </UiLangContext.Provider>
    );
  }

  if (route.view === 'words-session') {
    return (
      <UiLangContext.Provider value={uiLang}>
        <ErrorBoundary>
          <div className="app-shell">
            <Suspense fallback={lazyFallback}>
              <FlashcardSessionView
                key={`words-${route.mode}-${String(route.scope)}`}
                cards={wordsSessionCards}
                initialMode={route.mode}
                srsCards={storage.srsCards}
                introducedTodayIds={introducedTodayIds}
                settings={storage.settings}
                dayTick={dayTick}
                onClose={() => go({ view: 'tab', tab: 'words' })}
                onReviewCard={handleReviewCard}
                onUndoReviewCard={handleUndoReviewCard}
                onResetCards={handleResetCards}
                onUpdateSettings={handleUpdateSettings}
              />
            </Suspense>
          </div>
        </ErrorBoundary>
      </UiLangContext.Provider>
    );
  }

  // --- LEVEL 2: INSIDE A LESSON ---
  if (route.view === 'lesson-words') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const knownWordIds = storage.lessonProgress[lesson.id]?.knownWordIds ?? [];
    return (
      <UiLangContext.Provider value={uiLang}>
        <div className="app-shell">
          <LessonWordsView
            lesson={lesson}
            knownWordIds={knownWordIds}
            colorizeArticles={storage.settings.colorizeArticles}
            onBack={() => go({ view: 'lesson', lessonId: lesson.id })}
            onStartStudy={() =>
              go({ view: 'lesson-words-session', lessonId: lesson.id, mode: 'study' })
            }
            onStartBrowse={() =>
              go({ view: 'lesson-words-session', lessonId: lesson.id, mode: 'browse' })
            }
            onResetLessonWords={() => updateStorage((prev) => resetLessonWords(prev, lesson.id))}
          />
        </div>
      </UiLangContext.Provider>
    );
  }

  if (route.view === 'lesson') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    return (
      <UiLangContext.Provider value={uiLang}>
        <div className="app-shell">
          <LessonView
            lesson={lesson}
            storage={storage}
            onBack={handleGoHome}
            onStartStep={(stepId) => {
              rememberLesson(lesson.id);
              go({ view: 'step', lessonId: lesson.id, stepId });
            }}
            onOpenPractice={() => handleOpenPracticeTab(lesson.id)}
            onOpenLessonWords={() => {
              rememberLesson(lesson.id);
              go({ view: 'lesson-words', lessonId: lesson.id });
            }}
          />
        </div>
      </UiLangContext.Provider>
    );
  }

  // --- LEVEL 1: PRIMARY 3-TAB SHELL ---
  const activeTab: PrimaryTab = route.tab;
  const practiceLesson = route.lessonId ? availableLessons[route.lessonId] : undefined;

  return (
    <UiLangContext.Provider value={uiLang}>
      <ErrorBoundary>
      <div className="app-shell">
      <GlobalShell
        activeTab={activeTab}
        streakDays={streakInfo.streakDays}
        activeToday={streakInfo.activeToday}
        wordsDueBadge={globalDeckStats.dueTodayTotal}
        backupReminderDot={shouldRemindBackup}
        onGoHome={handleGoHome}
        onSelectTab={handleSelectTab}
        onToggleStreak={() => {
          if (activeTab !== 'home') {
            setStreakOpen(true);
            go({ view: 'tab', tab: 'home' });
          } else {
            setStreakOpen((v) => !v);
          }
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      >
        {topBanners}

        {activeTab === 'home' && (
          <HomeView
            index={index}
            availableLessons={availableLessons}
            globalCards={globalCards}
            activeLesson={activeLesson}
            failedLessonIds={failedLessonIds}
            storage={storage}
            streakInfo={streakInfo}
            dayTick={dayTick}
            streakOpen={streakOpen}
            onOpenLesson={handleOpenLesson}
            onStartStep={(lessonId, stepId) => {
              rememberLesson(lessonId);
              go({ view: 'step', lessonId, stepId });
            }}
            onStartTopicPractice={(lessonId, topicId) => {
              rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'all', topicId });
            }}
            onOpenPractice={handleOpenPracticeTab}
            onRetryLoad={() => void loadData(true)}
          />
        )}

        {activeTab === 'words' && (
          <WordsHubView
            globalCards={globalCards}
            activeLevel={activeLesson.level}
            srsCards={storage.srsCards}
            introducedTodayIds={introducedTodayIds}
            settings={storage.settings}
            dayTick={dayTick}
            onStartWords={(mode, scope) => go({ view: 'words-session', mode, scope })}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeHubView
            lessons={sortedAvailableLessons}
            activeLesson={activeLesson}
            selectedLesson={practiceLesson}
            storage={storage}
            onSelectLesson={(lessonId) => {
              if (lessonId) rememberLesson(lessonId);
              go({ view: 'tab', tab: 'practice', lessonId }, true);
            }}
            onStartAllPractice={(lessonId, level) => {
              if (lessonId) rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, level, mode: 'all' });
            }}
            onStartTopicPractice={(lessonId, topicId) => {
              rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'all', topicId });
            }}
            onStartMistakes={(lessonId, level) => {
              if (lessonId) rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, level, mode: 'mistakes' });
            }}
            onResetPractice={(lessonId) =>
              updateStorage((prev) => resetPracticeProgress(prev, lessonId))
            }
          />
        )}
      </GlobalShell>

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsSheet
            storage={storage}
            availableLessons={sortedAvailableLessons}
            streakDays={streakInfo.streakDays}
            totalActiveDays={streakInfo.totalActiveDays}
            shouldRemindBackup={shouldRemindBackup}
            ankiLearnedCount={globalDeckStats.learnedCount}
            ankiTotalCount={globalDeckStats.total}
            onClose={() => setSettingsOpen(false)}
            onUpdateSettings={handleUpdateSettings}
            onImportState={(restored) => setStorage(restored)}
            onMarkBackupSaved={() => updateStorage((prev) => markBackupSaved(prev))}
            onResetAllAnki={() => updateStorage((prev) => resetAllAnki(prev))}
            onResetLessonAll={(lessonId) =>
              updateStorage((prev) => resetLessonAllProgress(prev, lessonId))
            }
            onResetAllProgress={() => updateStorage((prev) => resetAllProgress(prev))}
          />
        </Suspense>
      )}
      </div>
      </ErrorBoundary>
    </UiLangContext.Provider>
  );
}
