import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnkiSessionView } from './components/AnkiSessionView';
import { HomeView } from './components/HomeView';
import { LessonView } from './components/LessonView';
import type {
  AppSettings,
  AppStorageState,
  LessonData,
  LessonsIndex,
  LessonTab,
  SrsState,
} from './types/lesson';
import {
  clearLoaderCaches,
  collectGlobalCards,
  fetchAllAvailableLessons,
  fetchLessonData,
  fetchLessonsIndex,
} from './utils/lessonLoader';
import { type AppRoute, navigateToRoute, parseHashRoute } from './utils/router';
import { stopSpeaking } from './utils/speech';
import { getStudyDayKey } from './utils/srs';
import {
  loadStorageState,
  markExerciseCompleted,
  markExerciseMistake,
  resetCardsSrs,
  resetLessonExercises,
  setLessonLastTab,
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

  // Sync with browser/Android hardware Back button & hash navigation
  useEffect(() => {
    const onHashChange = () => {
      stopSpeaking();
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Recompute Anki stats/queues when PWA returns from background (e.g. next morning)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setDayTick((t) => t + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // If deep-linked to a lesson not yet loaded, attempt lazy load
  useEffect(() => {
    if (route.view !== 'lesson' || !index || availableLessons[route.lessonId]) return;
    const meta = index.lessons.find((l) => l.id === route.lessonId);
    if (meta?.status !== 'available') {
      navigateToRoute({ view: 'home' }, { replace: true });
      setRoute({ view: 'home' });
      return;
    }
    fetchLessonData(meta.id, meta.file)
      .then((data) => {
        setAvailableLessons((prev) => ({ ...prev, [meta.id]: data }));
      })
      .catch(() => {
        setFailedLessonIds((prev) => (prev.includes(meta.id) ? prev : [...prev, meta.id]));
      });
  }, [route, index, availableLessons]);

  const globalCards = useMemo(
    () => collectGlobalCards(Object.values(availableLessons)),
    [availableLessons]
  );

  const introducedTodayIds = useMemo(() => {
    const key = getStudyDayKey();
    return storage.dailyNewLog[key] ?? [];
  }, [storage.dailyNewLog, dayTick]);

  const go = (next: AppRoute, replace = false) => {
    stopSpeaking();
    navigateToRoute(next, { replace });
    setRoute(next);
    window.scrollTo({ top: 0 });
  };

  const handleOpenLesson = async (lessonId: number) => {
    if (!availableLessons[lessonId]) {
      const meta = index?.lessons.find((l) => l.id === lessonId);
      if (meta?.status !== 'available') return;
      try {
        const data = await fetchLessonData(lessonId, meta.file);
        setAvailableLessons((prev) => ({ ...prev, [lessonId]: data }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Не удалось открыть лекцию');
        return;
      }
    }
    const savedTab = storage.lessonProgress[lessonId]?.lastTab ?? 'theory';
    go({ view: 'lesson', lessonId, tab: savedTab });
  };

  const handleChangeLessonTab = (lessonId: number, tab: LessonTab) => {
    setStorage((prev) => setLessonLastTab(prev, lessonId, tab));
    go({ view: 'lesson', lessonId, tab }, true);
  };

  const handleReviewCard = (cardId: string, nextState: SrsState, wasNew: boolean) => {
    setStorage((prev) => updateCardSrs(prev, cardId, nextState, wasNew));
  };

  const handleResetCards = (cardIds: string[]) => {
    setStorage((prev) => resetCardsSrs(prev, cardIds));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setStorage((prev) => updateSettings(prev, patch));
  };

  if (error) {
    return (
      <div className="app-shell">
        <main className="main-scroll">
          <div className="error-panel">
            <strong>Ошибка загрузки:</strong> {error}
            <div style={{ marginTop: 14 }}>
              <button type="button" className="btn-primary" onClick={() => void loadData(true)}>
                Повторить загрузку
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!index) {
    return (
      <div className="app-shell">
        <main className="main-scroll">
          <div className="done-card">
            <p className="done-desc" style={{ margin: 0 }}>
              Загружаем материалы учебника…
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {route.view === 'home' && (
        <HomeView
          index={index}
          availableLessons={availableLessons}
          failedLessonIds={failedLessonIds}
          globalCards={globalCards}
          storage={storage}
          introducedTodayIds={introducedTodayIds}
          dayTick={dayTick}
          onOpenLesson={handleOpenLesson}
          onOpenGlobalAnki={() => go({ view: 'anki' })}
          onRetryLoad={() => void loadData(true)}
          onUpdateSettings={handleUpdateSettings}
          onImportState={(restored) => setStorage(restored)}
        />
      )}

      {route.view === 'anki' && (
        <AnkiSessionView
          globalCards={globalCards}
          srsCards={storage.srsCards}
          introducedTodayIds={introducedTodayIds}
          settings={storage.settings}
          dayTick={dayTick}
          onBack={() => go({ view: 'home' })}
          onReviewCard={handleReviewCard}
          onResetCards={handleResetCards}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {route.view === 'lesson' && availableLessons[route.lessonId] && (
        <LessonView
          key={route.lessonId}
          lesson={availableLessons[route.lessonId]}
          activeTab={
            route.tab ?? storage.lessonProgress[route.lessonId]?.lastTab ?? 'theory'
          }
          completedExerciseIds={
            storage.lessonProgress[route.lessonId]?.completedExerciseIds ?? []
          }
          mistakenExerciseIds={
            storage.lessonProgress[route.lessonId]?.mistakenExerciseIds ?? []
          }
          srsCards={storage.srsCards}
          introducedTodayIds={introducedTodayIds}
          settings={storage.settings}
          dayTick={dayTick}
          onChangeTab={(tab) => handleChangeLessonTab(route.lessonId, tab)}
          onBack={() => go({ view: 'home' })}
          onCompleteExercise={(exId, opts) =>
            setStorage((prev) => markExerciseCompleted(prev, route.lessonId, exId, opts))
          }
          onMistakeExercise={(exId) =>
            setStorage((prev) => markExerciseMistake(prev, route.lessonId, exId))
          }
          onResetExercises={(subset) =>
            setStorage((prev) => resetLessonExercises(prev, route.lessonId, subset))
          }
          onReviewCard={handleReviewCard}
          onResetCards={handleResetCards}
          onUpdateSettings={handleUpdateSettings}
        />
      )}
    </div>
  );
}
