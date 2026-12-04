import { useEffect, useMemo, useState } from 'react';
import type { AppSettings, Flashcard, SrsRating, SrsState } from '../types/lesson';
import { isSpeechSupported, speakGerman, stopSpeaking } from '../utils/speech';
import {
  buildDueQueue,
  computeDeckStats,
  formatIntervalRu,
  formatIntervalShortRu,
  previewRatingIntervalDays,
  reviewCard,
} from '../utils/srs';
import {
  IconChevronLeft,
  IconChevronRight,
  IconDoneCheck,
  IconEye,
  IconReset,
  IconSpeaker,
  IconSwap,
  SwissFlagBadge,
} from './Icons';

export interface DeckCard extends Flashcard {
  lessonLabel?: string;
}

interface FlashcardDeckProps {
  cards: DeckCard[];
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onReviewCard: (cardId: string, nextState: SrsState, wasNew: boolean) => void;
  onResetCards: (cardIds: string[]) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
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
  introducedTodayIds,
  settings,
  dayTick,
  onReviewCard,
  onResetCards,
  onUpdateSettings,
  emptyDoneTitle = 'На сегодня все слова повторены!',
}: FlashcardDeckProps) {
  const [mode, setMode] = useState<'anki' | 'all'>('anki');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [extraNewBudget, setExtraNewBudget] = useState(0);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [allIdx, setAllIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const canSpeak = isSpeechSupported();

  const availableSections = useMemo(() => {
    const seen = new Set<string>();
    for (const c of cards) {
      if (c.section) seen.add(c.section);
    }
    return Array.from(seen);
  }, [cards]);

  const filteredCards = useMemo(() => {
    if (sectionFilter === 'ALL') return cards;
    return cards.filter((c) => c.section === sectionFilter);
  }, [cards, sectionFilter]);

  const cardMap = useMemo(() => {
    const map = new Map<string, DeckCard>();
    for (const c of filteredCards) map.set(c.id, c);
    return map;
  }, [filteredCards]);

  const stats = useMemo(
    () =>
      computeDeckStats(filteredCards, srsCards, {
        dailyNewLimit: settings.dailyNewLimit,
        introducedTodayIds,
        extraNewBudget,
      }),
    [filteredCards, srsCards, settings.dailyNewLimit, introducedTodayIds, extraNewBudget, dayTick]
  );

  // Rebuild Anki queue when mode, card subset, daily limit, extra budget, or day rollover changes.
  useEffect(() => {
    stopSpeaking();
    setRevealed(false);
    setConfirmReset(false);
    if (mode === 'anki') {
      const q = buildDueQueue(filteredCards, srsCards, {
        newCardLimit: stats.newTodayRemaining,
      });
      setQueueIds(q.map((c) => c.id));
    } else {
      setAllIdx(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, filteredCards, settings.dailyNewLimit, extraNewBudget, dayTick]);

  const currentCard =
    mode === 'anki'
      ? queueIds.length > 0
        ? cardMap.get(queueIds[0])
        : undefined
      : filteredCards[allIdx];

  const currentSrs = currentCard ? srsCards[currentCard.id] : undefined;
  const isRuToDe = settings.cardDirection === 'ru-de';
  const hideArticle = settings.hideArticleOnFront && Boolean(currentCard?.article);

  const fullGermanText = currentCard
    ? `${currentCard.article && currentCard.article !== 'die (Pl.)' ? `${currentCard.article} ` : ''}${currentCard.word}`
    : '';

  const handleReveal = () => {
    setRevealed((prev) => !prev);
  };

  const handleAnkiRating = (rating: SrsRating) => {
    if (!currentCard || mode !== 'anki') return;
    stopSpeaking();
    const wasNew = !currentSrs;
    const nextSrs = reviewCard(currentSrs, rating);
    onReviewCard(currentCard.id, nextSrs, wasNew);
    setRevealed(false);

    setQueueIds((prev) => {
      const [head, ...rest] = prev;
      if (!head) return [];
      if (rating === 'again') {
        const insertAt = Math.min(3, rest.length);
        const updated = [...rest];
        updated.splice(insertAt, 0, head);
        return updated;
      }
      return rest;
    });
  };

  const handleBrowseStep = (delta: number) => {
    if (filteredCards.length === 0) return;
    stopSpeaking();
    setRevealed(false);
    setAllIdx((prev) => (prev + delta + filteredCards.length) % filteredCards.length);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetCards(filteredCards.map((c) => c.id));
    setConfirmReset(false);
    setExtraNewBudget(0);
    setRevealed(false);
    setMode('anki');
    const q = buildDueQueue(filteredCards, {}, { newCardLimit: settings.dailyNewLimit });
    setQueueIds(q.map((c) => c.id));
  };

  const handleAddMoreNew = () => {
    setExtraNewBudget((prev) => prev + 10);
  };

  return (
    <div className="cards-container">
      <div className="cards-toolbar">
        <div className="segmented" role="tablist" aria-label="Режим карточек">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'anki'}
            className={`seg-btn ${mode === 'anki' ? 'active' : ''}`}
            onClick={() => setMode('anki')}
          >
            Anki ({stats.dueTodayTotal})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'all'}
            className={`seg-btn ${mode === 'all' ? 'active' : ''}`}
            onClick={() => setMode('all')}
          >
            Все ({filteredCards.length})
          </button>
        </div>

        <button
          type="button"
          className="btn-ghost"
          onClick={handleReset}
          onBlur={() => setConfirmReset(false)}
        >
          <IconReset />
          <span>{confirmReset ? 'Сбросить?' : 'Сброс'}</span>
        </button>
      </div>

      {/* Direction & Article-hide controls */}
      <div className="cards-options-row">
        <button
          type="button"
          className="option-pill-btn"
          onClick={() =>
            onUpdateSettings({ cardDirection: isRuToDe ? 'de-ru' : 'ru-de' })
          }
        >
          <IconSwap />
          <span>{isRuToDe ? 'RU → DE' : 'DE → RU'}</span>
        </button>

        {!isRuToDe && (
          <button
            type="button"
            className={`option-pill-btn ${settings.hideArticleOnFront ? 'active' : ''}`}
            onClick={() =>
              onUpdateSettings({ hideArticleOnFront: !settings.hideArticleOnFront })
            }
          >
            <IconEye hidden={settings.hideArticleOnFront} />
            <span>{settings.hideArticleOnFront ? 'Артикль скрыт' : 'Скрыть артикль'}</span>
          </button>
        )}
      </div>

      {/* Section filter chips when sections exist */}
      {availableSections.length > 1 && (
        <div className="chip-scroller chip-scroller-tight" aria-label="Фильтр слов по разделу">
          <button
            type="button"
            className={`jump-chip ${sectionFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setSectionFilter('ALL')}
          >
            Все ({cards.length})
          </button>
          {availableSections.map((sec) => {
            const count = cards.filter((c) => c.section === sec).length;
            return (
              <button
                key={sec}
                type="button"
                className={`jump-chip ${sectionFilter === sec ? 'active' : ''}`}
                onClick={() => setSectionFilter(sec)}
              >
                {sec === 'Foto' ? 'История' : `Раздел ${sec}`} ({count})
              </button>
            );
          })}
        </div>
      )}

      {mode === 'all' && (
        <div className="browse-notice">
          Свободный просмотр: листай слова для повторения — расписание Anki не меняется.
        </div>
      )}

      {!currentCard ? (
        <div className="done-card">
          <div className="done-icon ok">
            <IconDoneCheck />
          </div>
          <h3 className="done-title">{emptyDoneTitle}</h3>
          <p className="done-desc">
            Изучено слов: {stats.learnedCount} из {stats.total}.
            {stats.unseenCount > 0
              ? ` В запасе ещё ${stats.unseenCount} новых слов (дневной лимит: ${settings.dailyNewLimit}).`
              : stats.nextDueDays !== null
                ? ` Ближайшее повторение примерно через ${formatIntervalRu(stats.nextDueDays)}.`
                : ''}
          </p>
          <div className="done-actions">
            {stats.unseenCount > 0 && (
              <button type="button" className="btn-primary" onClick={handleAddMoreNew}>
                Учить ещё +{Math.min(10, stats.unseenCount)} новых слов
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={() => setMode('all')}>
              Свободный просмотр всех ({filteredCards.length})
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
            <span>
              {mode === 'anki'
                ? `Осталось: ${queueIds.length}`
                : `${allIdx + 1} из ${filteredCards.length}`}
            </span>
          </div>

          <article className="study-card" onClick={handleReveal}>
            <div className="study-card-top">
              <div className="study-card-badges">
                {(() => {
                  const badge = getPosBadge(currentCard);
                  if (hideArticle && !revealed && !isRuToDe) {
                    return <span className="pos-pill neutral">артикль скрыт</span>;
                  }
                  if (isRuToDe && !revealed) {
                    return <span className="pos-pill neutral">переведи на немецкий</span>;
                  }
                  return <span className={`pos-pill ${badge.cls}`}>{badge.label}</span>;
                })()}
                {currentCard.isSwiss && (
                  <span className="swiss-mini-pill">
                    <SwissFlagBadge size={13} />
                    <span>CH</span>
                  </span>
                )}
              </div>

              {canSpeak && (!isRuToDe || revealed) && (
                <button
                  type="button"
                  className="speak-icon-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakGerman(fullGermanText);
                  }}
                  aria-label={`Произнести слово ${fullGermanText}`}
                >
                  <IconSpeaker size={20} />
                </button>
              )}
            </div>

            <div className="study-card-front">
              {!isRuToDe ? (
                <>
                  <h3 className="card-word">
                    {currentCard.article && (!hideArticle || revealed) && (
                      <span className="card-article-inline">{currentCard.article}</span>
                    )}
                    {currentCard.word}
                  </h3>
                  {currentCard.wordNote && (
                    <div className="card-word-note">{currentCard.wordNote}</div>
                  )}
                </>
              ) : (
                <h3 className="card-word card-word-ru">{currentCard.translationRu}</h3>
              )}
            </div>

            {!revealed ? (
              <div className="card-tap-hint">Нажми на карточку, чтобы увидеть ответ</div>
            ) : (
              <div className="study-card-reveal" onClick={(e) => e.stopPropagation()}>
                {!isRuToDe ? (
                  <p className="card-translation">{currentCard.translationRu}</p>
                ) : (
                  <div className="card-translation-de-wrap">
                    <p className="card-translation">
                      {currentCard.article ? `${currentCard.article} ` : ''}
                      {currentCard.word}
                    </p>
                    {currentCard.wordNote && (
                      <div className="card-word-note">{currentCard.wordNote}</div>
                    )}
                  </div>
                )}

                <div className="card-example-box">
                  <div className="card-example-texts">
                    <div className="card-example-de">{currentCard.exampleDe}</div>
                    <div className="card-example-ru">{currentCard.exampleRu}</div>
                  </div>
                  {canSpeak && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={() => speakGerman(currentCard.exampleDe)}
                      aria-label={`Озвучить пример: ${currentCard.exampleDe}`}
                    >
                      <IconSpeaker size={19} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </article>

          <div className="cards-action-dock">
            {mode === 'all' ? (
              <div className="browse-nav-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleBrowseStep(-1)}
                >
                  <IconChevronLeft />
                  <span>Назад</span>
                </button>
                {!revealed ? (
                  <button type="button" className="btn-primary" onClick={handleReveal}>
                    Показать ответ
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleBrowseStep(1)}
                  >
                    <span>Дальше</span>
                    <IconChevronRight />
                  </button>
                )}
              </div>
            ) : !revealed ? (
              <button type="button" className="btn-primary" onClick={handleReveal}>
                Показать ответ
              </button>
            ) : (
              <div className="srs-grid-4">
                <button
                  type="button"
                  className="srs-rate-btn again"
                  onClick={() => handleAnkiRating('again')}
                >
                  <span className="srs-rate-title">Снова</span>
                  <span className="srs-rate-sub">сейчас</span>
                </button>
                <button
                  type="button"
                  className="srs-rate-btn hard"
                  onClick={() => handleAnkiRating('hard')}
                >
                  <span className="srs-rate-title">Трудно</span>
                  <span className="srs-rate-sub">
                    {formatIntervalShortRu(previewRatingIntervalDays(currentSrs, 'hard'))}
                  </span>
                </button>
                <button
                  type="button"
                  className="srs-rate-btn good"
                  onClick={() => handleAnkiRating('good')}
                >
                  <span className="srs-rate-title">Хорошо</span>
                  <span className="srs-rate-sub">
                    {formatIntervalShortRu(previewRatingIntervalDays(currentSrs, 'good'))}
                  </span>
                </button>
                <button
                  type="button"
                  className="srs-rate-btn easy"
                  onClick={() => handleAnkiRating('easy')}
                >
                  <span className="srs-rate-title">Легко</span>
                  <span className="srs-rate-sub">
                    {formatIntervalShortRu(previewRatingIntervalDays(currentSrs, 'easy'))}
                  </span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
