import { useMemo, useState } from 'react';
import type { AppSettings, SrsState } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { computeDeckStats } from '../utils/srs';
import { FlashcardDeck, type DeckCard } from './FlashcardDeck';
import { IconArrowLeft } from './Icons';

interface AnkiSessionViewProps {
  globalCards: GlobalFlashcard[];
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onBack: () => void;
  onReviewCard: (cardId: string, nextState: SrsState, wasNew: boolean) => void;
  onResetCards: (cardIds: string[]) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export function AnkiSessionView({
  globalCards,
  srsCards,
  introducedTodayIds,
  settings,
  dayTick,
  onBack,
  onReviewCard,
  onResetCards,
  onUpdateSettings,
}: AnkiSessionViewProps) {
  const [lessonFilter, setLessonFilter] = useState<number | 'ALL'>('ALL');

  const availableLessonIds = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of globalCards) {
      if (!map.has(c.lessonId)) map.set(c.lessonId, c.lessonTitleDe);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [globalCards]);

  const deckCards: DeckCard[] = useMemo(() => {
    const base =
      lessonFilter === 'ALL'
        ? globalCards
        : globalCards.filter((c) => c.lessonId === lessonFilter);
    return base.map((c) => ({
      ...c,
      lessonLabel: `Лекция ${c.lessonId} · ${c.lessonTitleDe}`,
    }));
  }, [globalCards, lessonFilter]);

  const stats = useMemo(
    () =>
      computeDeckStats(deckCards, srsCards, {
        dailyNewLimit: settings.dailyNewLimit,
        introducedTodayIds,
      }),
    [deckCards, srsCards, settings.dailyNewLimit, introducedTodayIds, dayTick]
  );

  return (
    <>
      <header className="top-bar">
        <button type="button" className="back-btn" onClick={onBack} aria-label="На главный экран">
          <IconArrowLeft />
        </button>
        <div className="top-bar-titles">
          <h1 className="top-bar-title">Слова · Anki</h1>
          <p className="top-bar-subtitle">
            Изучено {stats.learnedCount} из {stats.total}
          </p>
        </div>
      </header>

      <main className="main-scroll">
        {availableLessonIds.length > 1 && (
          <div className="chip-scroller chip-scroller-tight" aria-label="Фильтр по лекциям">
            <button
              type="button"
              className={`jump-chip ${lessonFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setLessonFilter('ALL')}
            >
              Все лекции
            </button>
            {availableLessonIds.map(([id, titleDe]) => (
              <button
                key={id}
                type="button"
                className={`jump-chip ${lessonFilter === id ? 'active' : ''}`}
                onClick={() => setLessonFilter(id)}
              >
                L{id} · {titleDe}
              </button>
            ))}
          </div>
        )}

        <FlashcardDeck
          cards={deckCards}
          srsCards={srsCards}
          introducedTodayIds={introducedTodayIds}
          settings={settings}
          dayTick={dayTick}
          onReviewCard={onReviewCard}
          onResetCards={onResetCards}
          onUpdateSettings={onUpdateSettings}
          emptyDoneTitle="Все слова на сегодня повторены!"
        />
      </main>
    </>
  );
}
