import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlashcardSessionView } from './components/FlashcardSessionView';
import { GlobalShell } from './components/GlobalShell';
import { HomeView } from './components/HomeView';
import { LessonTheoryView } from './components/LessonTheoryView';
import { LessonView } from './components/LessonView';
import { LessonWordsSessionView } from './components/LessonWordsSessionView';
import { LessonWordsView } from './components/LessonWordsView';
import { PracticeHubView } from './components/PracticeHubView';
import { SettingsSheet } from './components/SettingsSheet';
import { StepRunnerView } from './components/StepRunnerView';
import { WordsHubView } from './components/WordsHubView';
import type {
  AppSettings,
  AppStorageState,
  LessonData,
  LessonsIndex,
  SrsState,
} from './types/lesson';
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
  setActiveLesson,
  STORAGE_KEY_V5,
  updateCardSrs,
  updateSettings,
} from './utils/storage';

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [index, setIndex] = useState<LessonsIndex | null>(null);
  const [availableLessons, setAvailableLessons] = useState<Record<number, LessonData>>({});
  const [failedLessonIds, setFailedLessonIds] = useState<number[]>([]);
  const [storage, setStorage] = useState<AppStorageState>(() => loadStorageState());
  const [storageError, setStorageError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(false);
  const [dayTick, setDayTick] = useState(0);

  const loadData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) clearLoaderCaches();
    setError(null);
    try {
      const idx = await fetchLessonsIndex();
      const { loaded, failedIds } = await fetchAllAvailableLessons(idx);
      if (loaded.length === 0) {
        throw new Error('Не удалось загрузить ни одной лекции. Проверь сеть и попробуй снова.');
      }
      const map: Record<number, LessonData> = {};
      for (const lesson of loaded) {
        map[lesson.id] = lesson;
      }
      setIndex(idx);
      setAvailableLessons(map);
      setFailedLessonIds(failedIds);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки данных');
    }
  }, []);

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

  // Sync active speech synthesis settings globally across all screens
  useEffect(() => {
    configureSpeech({
      speechLang: storage.settings.speechLang,
      speechVoiceURI: storage.settings.speechVoiceURI,
      speechRate: storage.settings.speechRate,
    });
  }, [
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

  const updateStorage = useCallback((updater: (prev: AppStorageState) => AppStorageState) => {
    setStorage((prev) => {
      const next = updater(prev);
      setStorageError(hasStorageWriteError());
      return next;
    });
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
    () => computeStreak(storage.activityLog, Date.now(), storage.settings.dayCutoffHour),
    [storage.activityLog, storage.settings.dayCutoffHour, dayTick]
  );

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
      return globalCards.filter((c) => c.lessonLevel === wordsSessionScope);
    }
    return globalCards.filter((c) => c.lessonId === wordsSessionScope);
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

  if (error) {
    return (
      <div className="app-shell">
        <main className="main-scroll">
          <div className="error-panel">
            <strong>Ошибка загрузки:</strong> {error}
            <div style={{ marginTop: 16 }}>
              <button type="button" className="btn-primary" onClick={() => void loadData(true)}>
                Повторить
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!index || !activeLesson) {
    return (
      <div className="app-shell">
        <main className="main-scroll">
          <div className="loading-card">Загружаем Schritte PLUS NEU A1…</div>
        </main>
      </div>
    );
  }

  const topBanners = (
    <>
      {pwaUpdateReady && (
        <div className="system-banner">
          <span>Доступна обновлённая версия курса.</span>
          <button type="button" className="btn-banner-action" onClick={handleApplyPwaUpdate}>
            Обновить
          </button>
        </div>
      )}
      {storageError && (
        <div className="retry-banner" role="alert">
          <span>Не удалось сохранить прогресс в память браузера (возможно, включён приватный режим).</span>
        </div>
      )}
    </>
  );

  // --- LEVEL 3: FOCUS SESSIONS ---
  if (route.view === 'step') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const step = lesson.steps.find((s) => s.id === route.stepId) ?? lesson.steps[0];
    return (
      <div className="app-shell">
        <StepRunnerView
          key={`step-${lesson.id}-${step.id}`}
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
      </div>
    );
  }

  if (route.view === 'practice-session') {
    const isGlobal = !route.lessonId;
    const lesson = (route.lessonId && availableLessons[route.lessonId]) || activeLesson;
    const prog = storage.lessonProgress[lesson.id];
    const runnerMode = route.mode === 'mistakes' ? 'practice-mistakes' : 'practice';
    return (
      <div className="app-shell">
        <StepRunnerView
          key={`practice-${isGlobal ? 'all' : lesson.id}-${runnerMode}-${route.topicId ?? 'all'}`}
          lesson={lesson}
          allLessons={isGlobal ? sortedAvailableLessons : undefined}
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
      </div>
    );
  }

  if (route.view === 'lesson-words-session') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const knownWordIds = storage.lessonProgress[lesson.id]?.knownWordIds ?? [];
    return (
      <div className="app-shell">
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
          onResetLessonWords={() => updateStorage((prev) => resetLessonWords(prev, lesson.id))}
          onUpdateSettings={handleUpdateSettings}
        />
      </div>
    );
  }

  if (route.view === 'words-session') {
    return (
      <div className="app-shell">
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
          onResetCards={handleResetCards}
          onUpdateSettings={handleUpdateSettings}
        />
      </div>
    );
  }

  // --- LEVEL 2: INSIDE A LESSON ---
  if (route.view === 'lesson-theory') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    return (
      <div className="app-shell">
        <LessonTheoryView
          lesson={lesson}
          onBack={() => go({ view: 'lesson', lessonId: lesson.id })}
        />
      </div>
    );
  }

  if (route.view === 'lesson-words') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const knownWordIds = storage.lessonProgress[lesson.id]?.knownWordIds ?? [];
    return (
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
    );
  }

  if (route.view === 'lesson') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    return (
      <div className="app-shell">
        <LessonView
          lesson={lesson}
          storage={storage}
          onBack={handleGoHome}
          onStartStep={(stepId) => {
            rememberLesson(lesson.id);
            go({ view: 'step', lessonId: lesson.id, stepId });
          }}
          onOpenTheory={() => {
            rememberLesson(lesson.id);
            go({ view: 'lesson-theory', lessonId: lesson.id });
          }}
          onOpenPractice={() => handleOpenPracticeTab(lesson.id)}
          onOpenLessonWords={() => {
            rememberLesson(lesson.id);
            go({ view: 'lesson-words', lessonId: lesson.id });
          }}
        />
      </div>
    );
  }

  // --- LEVEL 1: PRIMARY 3-TAB SHELL ---
  const activeTab: PrimaryTab = route.tab;
  const practiceLesson = route.lessonId ? availableLessons[route.lessonId] : undefined;

  return (
    <div className="app-shell">
      <GlobalShell
        activeTab={activeTab}
        streakDays={streakInfo.streakDays}
        activeToday={streakInfo.activeToday}
        wordsDueBadge={globalDeckStats.dueTodayTotal}
        onGoHome={handleGoHome}
        onSelectTab={handleSelectTab}
        onToggleStreak={() => {
          if (activeTab !== 'home') go({ view: 'tab', tab: 'home' });
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      >
        {topBanners}

        {activeTab === 'home' && (
          <HomeView
            index={index}
            availableLessons={availableLessons}
            activeLesson={activeLesson}
            failedLessonIds={failedLessonIds}
            storage={storage}
            dayTick={dayTick}
            onOpenLesson={handleOpenLesson}
            onStartStep={(lessonId, stepId) => {
              rememberLesson(lessonId);
              go({ view: 'step', lessonId, stepId });
            }}
            onOpenPractice={handleOpenPracticeTab}
            onRetryLoad={() => void loadData(true)}
          />
        )}

        {activeTab === 'words' && (
          <WordsHubView
            globalCards={globalCards}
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
            selectedLesson={practiceLesson}
            storage={storage}
            onSelectLesson={(lessonId) => {
              if (lessonId) rememberLesson(lessonId);
              go({ view: 'tab', tab: 'practice', lessonId }, true);
            }}
            onStartAllPractice={(lessonId) => {
              if (lessonId) rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'all' });
            }}
            onStartTopicPractice={(lessonId, topicId) => {
              rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'all', topicId });
            }}
            onStartMistakes={(lessonId) => {
              if (lessonId) rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'mistakes' });
            }}
            onResetPractice={(lessonId) =>
              updateStorage((prev) => resetPracticeProgress(prev, lessonId))
            }
          />
        )}
      </GlobalShell>

      {settingsOpen && (
        <SettingsSheet
          storage={storage}
          availableLessons={sortedAvailableLessons}
          streakDays={streakInfo.streakDays}
          totalActiveDays={streakInfo.totalActiveDays}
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
      )}
    </div>
  );
}
