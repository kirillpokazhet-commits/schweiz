import { useState } from 'react';
import type { LessonData, SrsState } from '../types/lesson';
import { FlashcardDeck } from './FlashcardDeck';
import { IconArrowLeft, IconBook, IconCards, IconTrainer } from './Icons';
import { TheoryTab } from './TheoryTab';
import { TrainerTab } from './TrainerTab';

type LessonTab = 'theory' | 'trainer' | 'cards';

interface LessonViewProps {
  lesson: LessonData;
  completedExerciseIds: string[];
  srsCards: Record<string, SrsState>;
  onBack: () => void;
  onCompleteExercise: (exerciseId: string) => void;
  onResetExercises: () => void;
  onReviewCard: (cardId: string, nextState: SrsState) => void;
  onResetCards: (cardIds: string[]) => void;
}

export function LessonView({
  lesson,
  completedExerciseIds,
  srsCards,
  onBack,
  onCompleteExercise,
  onResetExercises,
  onReviewCard,
  onResetCards,
}: LessonViewProps) {
  const [activeTab, setActiveTab] = useState<LessonTab>('theory');

  const validDoneCount = lesson.exercises.filter((ex) =>
    completedExerciseIds.includes(ex.id)
  ).length;
  const pct =
    lesson.exercises.length > 0
      ? Math.round((validDoneCount / lesson.exercises.length) * 100)
      : 0;

  return (
    <>
      <header className="top-bar">
        <button type="button" className="back-btn" onClick={onBack} aria-label="Назад к лекциям">
          <IconArrowLeft />
        </button>
        <div className="top-bar-titles">
          <h1 className="top-bar-title">
            Лекция {lesson.id}: {lesson.titleDe}
          </h1>
          <p className="top-bar-subtitle">{lesson.titleRu}</p>
        </div>
        <span className={`top-pill ${pct > 0 ? 'ok' : ''}`}>{pct}%</span>
      </header>

      <main className="main-scroll with-tabbar">
        {activeTab === 'theory' && (
          <TheoryTab
            sections={lesson.theory}
            onStartTrainer={() => setActiveTab('trainer')}
          />
        )}

        {activeTab === 'trainer' && (
          <TrainerTab
            exercises={lesson.exercises}
            completedIds={completedExerciseIds}
            onCompleteExercise={onCompleteExercise}
            onResetProgress={onResetExercises}
          />
        )}

        {activeTab === 'cards' && (
          <FlashcardDeck
            cards={lesson.cards}
            srsCards={srsCards}
            onReviewCard={onReviewCard}
            onResetCards={onResetCards}
          />
        )}
      </main>

      <nav className="bottom-tabbar" aria-label="Разделы лекции">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'theory' ? 'active' : ''}`}
          onClick={() => setActiveTab('theory')}
        >
          <IconBook />
          <span>Теория</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'trainer' ? 'active' : ''}`}
          onClick={() => setActiveTab('trainer')}
        >
          <IconTrainer />
          <span>Тренажер</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'cards' ? 'active' : ''}`}
          onClick={() => setActiveTab('cards')}
        >
          <IconCards />
          <span>Карточки</span>
        </button>
      </nav>
    </>
  );
}
