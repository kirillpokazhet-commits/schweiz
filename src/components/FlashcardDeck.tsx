import { useEffect, useMemo, useState } from 'react';
import type { Flashcard, SrsState } from '../types/lesson';
import {
  buildDueQueue,
  computeDeckStats,
  formatIntervalRu,
  previewKnowIntervalDays,
  reviewCard,
} from '../utils/srs';
import { IconDoneCheck, IconReset } from './Icons';

export interface DeckCard extends Flashcard {
  lessonLabel?: string;
}

interface FlashcardDeckProps {
  cards: DeckCard[];
  srsCards: Record<string, SrsState>;
  onReviewCard: (cardId: string, nextState: SrsState) => void;
  onResetCards: (cardIds: string[]) => void;
  emptyDoneTitle?: string;
}

function getPosBadge(card: Flashcard): { label: string; cls: string } {
  if (card.article === 'der') return { label: 'der · м. р.', cls: 'der' };
  if (card.article === 'die') return { label: 'die · ж. р.', cls: 'die' };
  if (card.article === 'das') return { label: 'das · ср. р.', cls: 'das' };
  if (card.article === 'die (Pl.)') return { label: 'die · мн. ч.', cls: 'die' };

  const map: Record<Flashcard['partOfSpeech'], string> = {
    noun: 'сущ.',
    verb: 'глагол',
    adj: 'прилаг.',
    adv: 'наречие',
    phrase: 'фраза',
  };
  return { label: map[card.partOfSpeech], cls: 'neutral' };
}

export function FlashcardDeck({
  cards,
  srsCards,
  onReviewCard,
  onResetCards,
  emptyDoneTitle = 'На сегодня все карточки повторены!',
}: FlashcardDeckProps) {
  const [mode, setMode] = useState<'anki' | 'all'>('anki');
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const cardMap = useMemo(() => {
    const map = new Map<string, DeckCard>();
    for (const c of cards) map.set(c.id, c);
    return map;
  }, [cards]);

  const stats = useMemo(() => computeDeckStats(cards, srsCards), [cards, srsCards]);

  // Rebuild queue when mode changes or card set changes
  useEffect(() => {
    setFlipped(false);
    setConfirmReset(false);
    if (mode === 'anki') {
      setQueueIds(buildDueQueue(cards, srsCards).map((c) => c.id));
    } else {
      setQueueIds(cards.map((c) => c.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cards]);

  const currentCard = queueIds.length > 0 ? cardMap.get(queueIds[0]) : undefined;
  const currentSrs = currentCard ? srsCards[currentCard.id] : undefined;

  const handleFlip = () => setFlipped((prev) => !prev);

  const handleDecision = (outcome: 'again' | 'know') => {
    if (!currentCard) return;
    const nextSrs = reviewCard(currentSrs, outcome);
    onReviewCard(currentCard.id, nextSrs);
    setFlipped(false);

    setQueueIds((prev) => {
      const [head, ...rest] = prev;
      if (!head) return [];
      if (outcome === 'again') {
        // Re-insert 3 cards ahead (or at the end) so the learner repeats it inside the session.
        const insertAt = Math.min(3, rest.length);
        const updated = [...rest];
        updated.splice(insertAt, 0, head);
        return updated;
      }
      return rest;
    });
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetCards(cards.map((c) => c.id));
    setConfirmReset(false);
    setMode('anki');
    setQueueIds(cards.map((c) => c.id));
    setFlipped(false);
  };

  const startAllMode = () => {
    setMode('all');
    setQueueIds(cards.map((c) => c.id));
    setFlipped(false);
  };

  return (
    <div>
      <div className="cards-toolbar">
        <div className="segmented" role="tablist" aria-label="Режим карточек">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'anki'}
            className={`seg-btn ${mode === 'anki' ? 'active' : ''}`}
            onClick={() => setMode('anki')}
          >
            Anki ({stats.dueTotal})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'all'}
            className={`seg-btn ${mode === 'all' ? 'active' : ''}`}
            onClick={() => setMode('all')}
          >
            Все ({cards.length})
          </button>
        </div>

        <button type="button" className="btn-ghost" onClick={handleReset}>
          <IconReset />
          {confirmReset ? 'Точно сбросить?' : 'Сброс'}
        </button>
      </div>

      {!currentCard ? (
        <div className="done-card">
          <div className="done-icon ok">
            <IconDoneCheck />
          </div>
          <h3 className="done-title">{emptyDoneTitle}</h3>
          <p className="done-desc">
            Изучено слов: {stats.learnedCount} из {stats.total}. Карточки автоматически появятся снова,
            когда подойдёт их интервал повторения.
          </p>
          <div className="done-actions">
            <button type="button" className="btn-primary" onClick={startAllMode}>
              Повторять все слова ({cards.length})
            </button>
            <button type="button" className="btn-secondary" onClick={handleReset}>
              {confirmReset ? 'Подтвердить сброс Anki' : 'Сбросить прогресс карточек'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="card-meta-row">
            <span>
              {currentCard.lessonLabel
                ? currentCard.lessonLabel
                : currentSrs && currentSrs.reps > 0
                  ? `Интервал: ${formatIntervalRu(currentSrs.intervalDays)}`
                  : 'Новое слово'}
            </span>
            <span>Осталось в очереди: {queueIds.length}</span>
          </div>

          <div className="flip-scene">
            <button
              type="button"
              className={`flip-card ${flipped ? 'flipped' : ''}`}
              onClick={handleFlip}
              aria-label={flipped ? 'Показать лицевую сторону' : 'Перевернуть карточку'}
            >
              <div className="flip-face">
                {(() => {
                  const badge = getPosBadge(currentCard);
                  return <span className={`pos-pill ${badge.cls}`}>{badge.label}</span>;
                })()}

                <div className="card-word-wrap">
                  <h3 className="card-word">
                    {currentCard.article && (
                      <span className="card-article-inline">{currentCard.article}</span>
                    )}
                    {currentCard.word}
                  </h3>
                  {currentCard.wordNote && (
                    <div className="card-word-note">{currentCard.wordNote}</div>
                  )}
                </div>

                <span className="card-tap-hint">Нажмите, чтобы увидеть перевод</span>
              </div>

              <div className="flip-face flip-back">
                <div className="card-back-head">
                  {currentCard.article ? `${currentCard.article} ` : ''}
                  {currentCard.word}
                </div>
                <p className="card-translation">{currentCard.translationRu}</p>
                <div className="card-example-box">
                  <div className="card-example-de">{currentCard.exampleDe}</div>
                  <div className="card-example-ru">{currentCard.exampleRu}</div>
                </div>
              </div>
            </button>
          </div>

          {!flipped ? (
            <button type="button" className="btn-primary" onClick={handleFlip}>
              Показать перевод
            </button>
          ) : (
            <div className="srs-actions-row">
              <button
                type="button"
                className="srs-btn again"
                onClick={() => handleDecision('again')}
              >
                <span className="srs-btn-title">Повторить</span>
                <span className="srs-btn-sub">вернуть в сессию</span>
              </button>
              <button
                type="button"
                className="srs-btn know"
                onClick={() => handleDecision('know')}
              >
                <span className="srs-btn-title">Знаю</span>
                <span className="srs-btn-sub">
                  через {formatIntervalRu(previewKnowIntervalDays(currentSrs))}
                </span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
