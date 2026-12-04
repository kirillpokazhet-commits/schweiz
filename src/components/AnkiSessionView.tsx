import { useMemo } from 'react';
import type { SrsState } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { computeDeckStats } from '../utils/srs';
import { FlashcardDeck, type DeckCard } from './FlashcardDeck';
import { IconArrowLeft } from './Icons';

interface AnkiSessionViewProps {
  globalCards: GlobalFlashcard[];
  srsCards: Record<string, SrsState>;
  onBack: () => void;
  onReviewCard: (cardId: string, nextState: SrsState) => void;
  onResetCards: (cardIds: string[]) => void;
}

export function AnkiSessionView({
  globalCards,
  srsCards,
  onBack,
  onReviewCard,
  onResetCards,
}: AnkiSessionViewProps) {
  const deckCards: DeckCard[] = useMemo(
    () =>
      globalCards.map((c) => ({
        ...c,
        lessonLabel: `Лекция ${c.lessonId} · ${c.lessonTitleDe}`,
      })),
    [globalCards]
  );

  const stats = useMemo(() => computeDeckStats(deckCards, srsCards), [deckCards, srsCards]);

  return (
    <>
      <header className="top-bar">
        <button type="button" className="back-btn" onClick={onBack} aria-label="На главный экран">
          <IconArrowLeft />
        </button>
        <div className="top-bar-titles">
          <h1 className="top-bar-title">Все слова · Anki</h1>
          <p className="top-bar-subtitle">Интервальное повторение по всем лекциям</p>
        </div>
        <span className="top-pill">
          {stats.learnedCount}/{stats.total}
        </span>
      </header>

      <main className="main-scroll">
        <FlashcardDeck
          cards={deckCards}
          srsCards={srsCards}
          onReviewCard={onReviewCard}
          onResetCards={onResetCards}
          emptyDoneTitle="Все слова на сегодня повторены!"
        />
      </main>
    </>
  );
}
