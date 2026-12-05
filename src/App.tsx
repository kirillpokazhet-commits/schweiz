import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlashcardSessionView } from './components/FlashcardSessionView';
import { GlobalShell } from './components/GlobalShell';
import { HomeView } from './components/HomeView';
import { LessonTheoryView } from './components/LessonTheoryView';
import { LessonView } from './components/LessonView';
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
} from './utils/router';
import { stopSpeaking } from './utils/speech';
import { computeDeckStats, getStudyDayKey } from './utils/srs';
import {
  computeStreak,
  loadStorageState,
  markExerciseCompleted,
  markExerciseMistake,
  markPracticeCompleted,
  markPracticeMistake,
  markStepCompleted,
  resetCardsSrs,
  resetPracticeProgress,
  setActiveLesson,
  updateCardSrs,
  updateSettings,
} from './utils/storage';

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [index, setIndex] = useState<LessonsIndex | null>(null);
  const [availableLessons, setAvailableLessons] = useState<Record<number, LessonData>>({});
  const [failedLessonIds, setFailedLessonIds] = useState<number[]>([]);
  const [storage, setStorage] = useState<AppStorageState>(() => loadStorageState());
  const [error, setError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dayTick, setDayTick] = useState(0);

  const loadData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) clearLoaderCaches();
    setError(null);
    try {
      const idx = await fetchLessonsIndex();
      const { loaded, failedIds } = await fetchAllAvailableLessons(idx);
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

  // Keep calendar day, streak, and daily word queue fresh on resume / focus / midnight
  useEffect(() => {
    let lastKey = getStudyDayKey();
    const checkDayRollover = () => {
      const curKey = getStudyDayKey();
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
    const interval = window.setInterval(() => {
      const curKey = getStudyDayKey();
      if (curKey !== lastKey) {
        lastKey = curKey;
        setDayTick((t) => t + 1);
      }
    }, 60_000);

    return () => {
      window.removeEventListener('focus', checkDayRollover);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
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
    const key = getStudyDayKey();
    return storage.dailyNewLog[key] ?? [];
  }, [storage.dailyNewLog, dayTick]);

  const globalDeckStats = useMemo(
    () =>
      computeDeckStats(globalCards, storage.srsCards, {
        dailyNewLimit: storage.settings.dailyNewLimit,
        introducedTodayIds,
      }),
    [globalCards, storage.srsCards, storage.settings.dailyNewLimit, introducedTodayIds, dayTick]
  );

  const streakInfo = useMemo(
    () => computeStreak(storage.activityLog),
    [storage.activityLog, dayTick]
  );

  const activeLesson: LessonData | undefined = useMemo(() => {
    if (availableLessons[storage.activeLessonId]) {
      return availableLessons[storage.activeLessonId];
    }
    return sortedAvailableLessons[0];
  }, [availableLessons, storage.activeLessonId, sortedAvailableLessons]);

  const wordsSessionLessonId = route.view === 'words-session' ? route.lessonId : undefined;
  const wordsSessionCards = useMemo(
    () =>
      wordsSessionLessonId
        ? globalCards.filter((c) => c.lessonId === wordsSessionLessonId)
        : globalCards,
    [globalCards, wordsSessionLessonId]
  );

  const go = (next: AppRoute, replace = false) => {
    stopSpeaking();
    navigateToRoute(next, { replace });
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  const rememberLesson = (lessonId: number) => {
    setStorage((prev) =>
      prev.activeLessonId === lessonId ? prev : setActiveLesson(prev, lessonId)
    );
  };

  const handleGoHome = () => {
    go({ view: 'tab', tab: 'home' });
  };

  const handleSelectTab = (tab: PrimaryTab) => {
    go({ view: 'tab', tab });
  };

  const handleOpenLesson = (lessonId: number) => {
    rememberLesson(lessonId);
    go({ view: 'lesson', lessonId });
  };

  const handleOpenPracticeTab = (lessonId: number) => {
    rememberLesson(lessonId);
    go({ view: 'tab', tab: 'practice', lessonId });
  };

  const handleReviewCard = (cardId: string, nextState: SrsState, isNewCard: boolean) => {
    setStorage((prev) => updateCardSrs(prev, cardId, nextState, isNewCard));
  };

  const handleResetCards = (cardIds: string[]) => {
    setStorage((prev) => resetCardsSrs(prev, cardIds));
  };

  const handleUpdateSettings = (partial: Partial<AppSettings>) => {
    setStorage((prev) => updateSettings(prev, partial));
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

  // --- LEVEL 3: FOCUS SESSIONS (No bottom tabbar, distraction-free) ---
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
            setStorage((prev) => markExerciseCompleted(prev, lesson.id, exId))
          }
          onMistakeExercise={(exId) =>
            setStorage((prev) => markExerciseMistake(prev, lesson.id, exId))
          }
          onCompleteStep={(stepId) =>
            setStorage((prev) => markStepCompleted(prev, lesson.id, stepId))
          }
          onStartNextStep={(nextId) => go({ view: 'step', lessonId: lesson.id, stepId: nextId })}
        />
      </div>
    );
  }

  if (route.view === 'practice-session') {
    const lesson = availableLessons[route.lessonId] ?? activeLesson;
    const prog = storage.lessonProgress[lesson.id];
    const runnerMode = route.mode === 'mistakes' ? 'practice-mistakes' : 'practice';
    return (
      <div className="app-shell">
        <StepRunnerView
          key={`practice-${lesson.id}-${runnerMode}-${route.topicId ?? 'all'}`}
          lesson={lesson}
          mode={runnerMode}
          practiceTopicId={route.topicId}
          practiceCompletedIds={prog?.practiceCompletedIds ?? []}
          practiceMistakenIds={prog?.practiceMistakenIds ?? []}
          onClose={() => go({ view: 'tab', tab: 'practice', lessonId: lesson.id })}
          onCompleteExercise={(exId, opts) =>
            setStorage((prev) => markPracticeCompleted(prev, lesson.id, exId, opts))
          }
          onMistakeExercise={(exId) =>
            setStorage((prev) => markPracticeMistake(prev, lesson.id, exId))
          }
          onCompleteStep={() => {}}
        />
      </div>
    );
  }

  if (route.view === 'words-session') {
    return (
      <div className="app-shell">
        <FlashcardSessionView
          key={`words-${route.mode ?? 'review'}-${route.lessonId ?? 'all'}`}
          cards={wordsSessionCards}
          initialMode={route.mode ?? 'review'}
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

  // --- LEVEL 2: INSIDE A LESSON (Back button to Home, no bottom tabbar) ---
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
            go({ view: 'words-session', mode: 'review', lessonId: lesson.id });
          }}
        />
      </div>
    );
  }

  // --- LEVEL 1: PRIMARY 3-TAB SHELL (Главная / Слова / Практика) ---
  const activeTab: PrimaryTab = route.tab;
  const practiceLesson =
    (route.lessonId && availableLessons[route.lessonId]) || activeLesson;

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
            onStartWords={(mode, lessonId) => go({ view: 'words-session', mode, lessonId })}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeHubView
            lessons={sortedAvailableLessons}
            selectedLesson={practiceLesson}
            storage={storage}
            onSelectLesson={(lessonId) => {
              rememberLesson(lessonId);
              go({ view: 'tab', tab: 'practice', lessonId }, true);
            }}
            onStartAllPractice={(lessonId) => {
              rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'all' });
            }}
            onStartTopicPractice={(lessonId, topicId) => {
              rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'all', topicId });
            }}
            onStartMistakes={(lessonId) => {
              rememberLesson(lessonId);
              go({ view: 'practice-session', lessonId, mode: 'mistakes' });
            }}
            onResetPractice={(lessonId) =>
              setStorage((prev) => resetPracticeProgress(prev, lessonId))
            }
          />
        )}
      </GlobalShell>

      {settingsOpen && (
        <SettingsSheet
          storage={storage}
          onClose={() => setSettingsOpen(false)}
          onUpdateSettings={handleUpdateSettings}
          onImportState={(restored) => setStorage(restored)}
        />
      )}
    </div>
  );
}
