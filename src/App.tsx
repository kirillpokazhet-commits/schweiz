import { useEffect, useMemo, useState } from 'react';
import { AnkiSessionView } from './components/AnkiSessionView';
import { HomeView } from './components/HomeView';
import { LessonView } from './components/LessonView';
import type { AppStorageState, LessonData, LessonsIndex, SrsState } from './types/lesson';
import {
  collectGlobalCards,
  fetchAllAvailableLessons,
  fetchLessonData,
  fetchLessonsIndex,
} from './utils/lessonLoader';
import {
  loadStorageState,
  markExerciseCompleted,
  resetCardsSrs,
  resetLessonExercises,
  updateCardSrs,
} from './utils/storage';

type Route =
  | { view: 'home' }
  | { view: 'anki' }
  | { view: 'lesson'; lessonId: number };

export function App() {
  const [route, setRoute] = useState<Route>({ view: 'home' });
  const [index, setIndex] = useState<LessonsIndex | null>(null);
  const [availableLessons, setAvailableLessons] = useState<Record<number, LessonData>>({});
  const [storage, setStorage] = useState<AppStorageState>(() => loadStorageState());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const idx = await fetchLessonsIndex();
        const loaded = await fetchAllAvailableLessons(idx);
        if (!active) return;

        const map: Record<number, LessonData> = {};
        for (const lesson of loaded) {
          map[lesson.id] = lesson;
        }
        setIndex(idx);
        setAvailableLessons(map);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Ошибка загрузки данных');
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const globalCards = useMemo(
    () => collectGlobalCards(Object.values(availableLessons)),
    [availableLessons]
  );

  const handleOpenLesson = async (lessonId: number) => {
    window.scrollTo({ top: 0 });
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
    setRoute({ view: 'lesson', lessonId });
  };

  const handleReviewCard = (cardId: string, nextState: SrsState) => {
    setStorage((prev) => updateCardSrs(prev, cardId, nextState));
  };

  const handleResetCards = (cardIds: string[]) => {
    setStorage((prev) => resetCardsSrs(prev, cardIds));
  };

  if (error) {
    return (
      <div className="app-shell">
        <main className="main-scroll">
          <div className="error-panel">
            <strong>Ошибка загрузки:</strong> {error}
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
          globalCards={globalCards}
          storage={storage}
          onOpenLesson={handleOpenLesson}
          onOpenGlobalAnki={() => {
            window.scrollTo({ top: 0 });
            setRoute({ view: 'anki' });
          }}
        />
      )}

      {route.view === 'anki' && (
        <AnkiSessionView
          globalCards={globalCards}
          srsCards={storage.srsCards}
          onBack={() => {
            window.scrollTo({ top: 0 });
            setRoute({ view: 'home' });
          }}
          onReviewCard={handleReviewCard}
          onResetCards={handleResetCards}
        />
      )}

      {route.view === 'lesson' && availableLessons[route.lessonId] && (
        <LessonView
          lesson={availableLessons[route.lessonId]}
          completedExerciseIds={storage.lessonProgress[route.lessonId]?.completedExerciseIds ?? []}
          srsCards={storage.srsCards}
          onBack={() => {
            window.scrollTo({ top: 0 });
            setRoute({ view: 'home' });
          }}
          onCompleteExercise={(exId) =>
            setStorage((prev) => markExerciseCompleted(prev, route.lessonId, exId))
          }
          onResetExercises={() =>
            setStorage((prev) => resetLessonExercises(prev, route.lessonId))
          }
          onReviewCard={handleReviewCard}
          onResetCards={handleResetCards}
        />
      )}
    </div>
  );
}
