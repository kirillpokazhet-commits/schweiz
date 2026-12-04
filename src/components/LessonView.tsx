import { useEffect } from 'react';
import type { AppSettings, LessonData, LessonTab, SrsState } from '../types/lesson';
import { stopSpeaking } from '../utils/speech';
import { FlashcardDeck } from './FlashcardDeck';
import { IconArrowLeft, IconBook, IconCards, IconTrainer } from './Icons';
import { TheoryTab } from './TheoryTab';
import { TrainerTab } from './TrainerTab';

interface LessonViewProps {
  lesson: LessonData;
  activeTab: LessonTab;
  completedExerciseIds: string[];
  mistakenExerciseIds: string[];
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onChangeTab: (tab: LessonTab) => void;
  onBack: () => void;
  onCompleteExercise: (exerciseId: string, options?: { clearMistake?: boolean }) => void;
  onMistakeExercise: (exerciseId: string) => void;
  onResetExercises: (exerciseIdsSubset?: string[]) => void;
  onReviewCard: (cardId: string, nextState: SrsState, wasNew: boolean) => void;
  onResetCards: (cardIds: string[]) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export function LessonView({
  lesson,
  activeTab,
  completedExerciseIds,
  mistakenExerciseIds,
  srsCards,
  introducedTodayIds,
  settings,
  dayTick,
  onChangeTab,
  onBack,
  onCompleteExercise,
  onMistakeExercise,
  onResetExercises,
  onReviewCard,
  onResetCards,
  onUpdateSettings,
}: LessonViewProps) {
  // Scroll smoothly to top and stop audio whenever tab changes
  useEffect(() => {
    stopSpeaking();
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  return (
    <>
      <header className="top-bar">
        <button type="button" className="back-btn" onClick={onBack} aria-label="Назад к лекциям">
          <IconArrowLeft />
        </button>
        <div className="top-bar-titles">
          <h1 className="top-bar-title">
            Лекция {lesson.id} · {lesson.titleDe}
          </h1>
          <p className="top-bar-subtitle">{lesson.titleRu}</p>
        </div>
      </header>

      {/* Panels stay mounted so switching to Theory never loses Trainer or Card state */}
      <main className="main-scroll with-tabbar">
        <div className={activeTab === 'theory' ? '' : 'tab-panel-hidden'}>
          <TheoryTab
            sections={lesson.theory}
            onStartTrainer={() => onChangeTab('trainer')}
          />
        </div>

        <div className={activeTab === 'trainer' ? '' : 'tab-panel-hidden'}>
          <TrainerTab
            lessonId={lesson.id}
            exerciseSets={lesson.exerciseSets}
            exercises={lesson.exercises}
            completedIds={completedExerciseIds}
            mistakenIds={mistakenExerciseIds}
            onCompleteExercise={onCompleteExercise}
            onMistakeExercise={onMistakeExercise}
            onResetProgress={onResetExercises}
          />
        </div>

        <div className={activeTab === 'cards' ? '' : 'tab-panel-hidden'}>
          <FlashcardDeck
            cards={lesson.cards}
            srsCards={srsCards}
            introducedTodayIds={introducedTodayIds}
            settings={settings}
            dayTick={dayTick}
            onReviewCard={onReviewCard}
            onResetCards={onResetCards}
            onUpdateSettings={onUpdateSettings}
          />
        </div>
      </main>

      <nav className="bottom-tabbar" aria-label="Разделы лекции">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'theory' ? 'active' : ''}`}
          onClick={() => onChangeTab('theory')}
        >
          <IconBook active={activeTab === 'theory'} />
          <span>Теория</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'trainer' ? 'active' : ''}`}
          onClick={() => onChangeTab('trainer')}
        >
          <IconTrainer active={activeTab === 'trainer'} />
          <span>Тренажёр</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'cards' ? 'active' : ''}`}
          onClick={() => onChangeTab('cards')}
        >
          <IconCards active={activeTab === 'cards'} />
          <span>Карточки</span>
        </button>
      </nav>
    </>
  );
}
