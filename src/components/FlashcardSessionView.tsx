import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppSettings, CardDirection, Flashcard, SrsRating, SrsState } from '../types/lesson';
import { getDirectionLabel, useUi } from '../utils/i18n';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { formatCardSpeechText, isSpeechSupported, speakGerman, stopSpeaking } from '../utils/speech';
import {
  buildDueQueue,
  computeDeckStats,
  formatIntervalRu,
  formatIntervalShortRu,
  previewRatingIntervalDays,
  reviewCard,
  shuffleItems,
} from '../utils/srs';
import { SwissVictoryBanner } from './BannerArtwork';
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconEye,
  IconFlip,
  IconReset,
  IconSwap,
  SwissFlagBadge,
} from './Icons';
import { SpeakButton } from './SpeakButton';

interface FlashcardSessionViewProps {
  cards: GlobalFlashcard[];
  initialMode: 'review' | 'all' | 'weak';
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onClose: () => void;
  onReviewCard: (cardId: string, nextState: SrsState, wasNew: boolean) => void;
  onUndoReviewCard: (cardId: string, prevState: SrsState | undefined, wasNew: boolean) => void;
  onResetCards: (cardIds: string[]) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

interface UndoEntry {
  cardId: string;
  word: string;
  prevSrs: SrsState | undefined;
  wasNew: boolean;
  prevQueue: string[];
}

function getArticleColorClass(article: Flashcard['article'], colorize: boolean): string {
  if (!colorize || !article) return '';
  if (article === 'der') return 'der';
  if (article === 'das') return 'das';
  return 'die';
}

function nextCardDirection(cur: CardDirection): CardDirection {
  if (cur === 'de-ru') return 'ru-de';
  if (cur === 'ru-de') return 'mixed';
  return 'de-ru';
}

function getPosBadgeCls(card: Flashcard, colorize: boolean): string {
  if (card.partOfSpeech === 'noun' && colorize) {
    if (card.article === 'der') return 'der';
    if (card.article === 'das') return 'das';
    if (card.article === 'die' || card.article === 'die (Pl.)') return 'die';
  }
  return 'neutral';
}

/**
 * Global Anki (SM-2) session view — completely independent from per-lesson word study.
 */
export function FlashcardSessionView({
  cards,
  initialMode,
  srsCards,
  introducedTodayIds,
  settings,
  dayTick,
  onClose,
  onReviewCard,
  onUndoReviewCard,
  onResetCards,
  onUpdateSettings,
}: FlashcardSessionViewProps) {
  const { lang, t } = useUi();
  const [mode, setMode] = useState<'review' | 'all' | 'weak'>(initialMode);
  const [extraNewBudget, setExtraNewBudget] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [sessionInitialLen, setSessionInitialLen] = useState(0);
  const [allOrderIds, setAllOrderIds] = useState<string[]>([]);
  const [allIdx, setAllIdx] = useState(0);
  const [turnId, setTurnId] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lastUndo, setLastUndo] = useState<UndoEntry | null>(null);
  const [mixedIsRuToDe, setMixedIsRuToDe] = useState(() => Math.random() < 0.5);
  const spokenTurnRef = useRef(-1);

  const canSpeak = isSpeechSupported();

  const cardMap = useMemo(() => {
    const map = new Map<string, GlobalFlashcard>();
    for (const c of cards) map.set(c.id, c);
    return map;
  }, [cards]);

  const stats = useMemo(
    () =>
      computeDeckStats(cards, srsCards, {
        dailyNewLimit: settings.dailyNewLimit,
        introducedTodayIds,
        extraNewBudget,
        cutoffHour: settings.dayCutoffHour,
      }),
    [
      cards,
      srsCards,
      settings.dailyNewLimit,
      settings.dayCutoffHour,
      introducedTodayIds,
      extraNewBudget,
      dayTick,
    ]
  );

  // Build queue on mount, mode switch, deck switch, or explicit "+10 new" budget bump
  // (never wipes an in-progress queue mid-session on midnight dayTick!)
  useEffect(() => {
    stopSpeaking();
    setRevealed(false);
    setConfirmReset(false);
    setLastUndo(null);
    const nextMixed = Math.random() < 0.5;
    setMixedIsRuToDe(nextMixed);
    spokenTurnRef.current = -1;
    setTurnId((v) => v + 1);
    if (mode === 'review') {
      const q = buildDueQueue(cards, srsCards, {
        newCardLimit: stats.newTodayRemaining,
        shuffle: true,
      }).map((c) => c.id);
      setQueueIds(q);
      setSessionInitialLen(q.length);
    } else if (mode === 'weak') {
      const weakCards = cards.filter((c) => {
        const st = srsCards[c.id];
        return Boolean(st && (st.reps === 0 || st.lapses > 0 || st.ease < 2.1));
      });
      const q = shuffleItems(weakCards).map((c) => c.id);
      setQueueIds(q);
      setSessionInitialLen(q.length);
    } else {
      setAllOrderIds(shuffleItems(cards).map((c) => c.id));
      setAllIdx(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cards, extraNewBudget, resetNonce]);

  const isQueueMode = mode === 'review' || mode === 'weak';
  const currentCard = isQueueMode
    ? queueIds.length > 0
      ? cardMap.get(queueIds[0])
      : undefined
    : allOrderIds.length > 0
      ? cardMap.get(allOrderIds[allIdx])
      : cards[allIdx];

  const currentSrs = currentCard ? srsCards[currentCard.id] : undefined;
  const isRuToDe =
    settings.cardDirection === 'ru-de'
      ? true
      : settings.cardDirection === 'mixed'
        ? mixedIsRuToDe
        : false;
  const hideArticle = settings.hideArticleOnFront && Boolean(currentCard?.article);

  const fullGermanText = currentCard
    ? formatCardSpeechText(currentCard.article, currentCard.word)
    : '';

  // Auto-speak initial card on mount when front is DE (desktop/Android; iOS handles on tap)
  useEffect(() => {
    if (!settings.autoSpeakCards || !canSpeak || !currentCard || isRuToDe) return;
    if (spokenTurnRef.current === turnId) return;
    spokenTurnRef.current = turnId;
    speakGerman(formatCardSpeechText(currentCard.article, currentCard.word));
  }, [currentCard, isRuToDe, turnId, settings.autoSpeakCards, canSpeak]);

  const triggerFlip = (nextRevealed: boolean) => {
    setRevealed(nextRevealed);
    if (nextRevealed) setLastUndo(null);
    if (nextRevealed && settings.autoSpeakCards && canSpeak && currentCard) {
      if (isRuToDe || spokenTurnRef.current !== turnId) {
        spokenTurnRef.current = turnId;
        speakGerman(fullGermanText);
      }
    }
  };

  const handleRating = (rating: SrsRating) => {
    if (!currentCard || !isQueueMode) return;
    const wasNew = !currentSrs;
    setLastUndo({
      cardId: currentCard.id,
      word: currentCard.word,
      prevSrs: currentSrs,
      wasNew,
      prevQueue: queueIds,
    });
    const nextSrs = reviewCard(currentSrs, rating, Date.now(), settings.dayCutoffHour);
    onReviewCard(currentCard.id, nextSrs, wasNew);

    const [head, ...rest] = queueIds;
    const nextQueue = !head
      ? []
      : rating === 'again'
        ? (() => {
            const insertAt = Math.min(3, rest.length);
            const updated = [...rest];
            updated.splice(insertAt, 0, head);
            return updated;
          })()
        : rest;

    const nextMixed = Math.random() < 0.5;
    const nextIsRu =
      settings.cardDirection === 'ru-de'
        ? true
        : settings.cardDirection === 'mixed'
          ? nextMixed
          : false;
    const nextTurn = turnId + 1;
    const nextCard = nextQueue.length > 0 ? cardMap.get(nextQueue[0]) : undefined;

    setMixedIsRuToDe(nextMixed);
    setRevealed(false);
    setTurnId(nextTurn);
    setQueueIds(nextQueue);

    if (settings.autoSpeakCards && canSpeak && nextCard && !nextIsRu) {
      spokenTurnRef.current = nextTurn;
      speakGerman(formatCardSpeechText(nextCard.article, nextCard.word));
    } else {
      stopSpeaking();
    }
  };

  const handleBrowseStep = (delta: number) => {
    if (cards.length === 0) return;
    const nextIdx = (allIdx + delta + cards.length) % cards.length;
    const nextMixed = Math.random() < 0.5;
    const nextIsRu =
      settings.cardDirection === 'ru-de'
        ? true
        : settings.cardDirection === 'mixed'
          ? nextMixed
          : false;
    const nextTurn = turnId + 1;
    const nextCard =
      allOrderIds.length > 0 ? cardMap.get(allOrderIds[nextIdx]) : cards[nextIdx];

    setMixedIsRuToDe(nextMixed);
    setRevealed(false);
    setTurnId(nextTurn);
    setAllIdx(nextIdx);

    if (settings.autoSpeakCards && canSpeak && nextCard && !nextIsRu) {
      spokenTurnRef.current = nextTurn;
      speakGerman(formatCardSpeechText(nextCard.article, nextCard.word));
    } else {
      stopSpeaking();
    }
  };

  const handleUndo = () => {
    if (!lastUndo) return;
    stopSpeaking();
    onUndoReviewCard(lastUndo.cardId, lastUndo.prevSrs, lastUndo.wasNew);
    setQueueIds(lastUndo.prevQueue);
    setRevealed(false);
    setTurnId((v) => v + 1);
    setLastUndo(null);
  };

  const handleConfirmReset = () => {
    onResetCards(cards.map((c) => c.id));
    setConfirmReset(false);
    setExtraNewBudget(0);
    setMode('review');
    setResetNonce((n) => n + 1);
  };

  const progressPct = isQueueMode
    ? sessionInitialLen > 0
      ? Math.min(100, Math.round(((sessionInitialLen - queueIds.length) / sessionInitialLen) * 100))
      : 100
    : cards.length > 0
      ? Math.round(((allIdx + 1) / cards.length) * 100)
      : 0;

  return (
    <div className="focus-shell">
      <header className="focus-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          aria-label={t.closeCardsAria}
        >
          <IconClose />
        </button>

        <div className="focus-progress-col">
          <div className="focus-progress-meta">
            <span>
              {mode === 'weak'
                ? t.weakReviewTitle
                : mode === 'review'
                  ? t.ankiReviewTitle
                  : t.freeBrowseTitle}
            </span>
            <span>
              {isQueueMode
                ? queueIds.length > 0
                  ? t.remainingCount(queueIds.length)
                  : t.done
                : cards.length > 0
                  ? `${allIdx + 1} / ${cards.length}`
                  : '0 / 0'}
            </span>
          </div>
          <div className="progress-track focus-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => setConfirmReset((v) => !v)}
          aria-label={t.resetAnkiAria}
          title={t.resetAnkiAria}
        >
          <IconReset />
        </button>
      </header>

      <main className="focus-main">
        {confirmReset && (
          <div className="reset-confirm-bar">
            <span>{t.resetAnkiConfirm}</span>
            <div className="confirm-bar-actions">
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => setConfirmReset(false)}
              >
                {t.cancel}
              </button>
              <button type="button" className="btn-danger-sm" onClick={handleConfirmReset}>
                {t.reset}
              </button>
            </div>
          </div>
        )}

        <div className="cards-options-row">
          <button
            type="button"
            className="option-pill-btn"
            onClick={() => {
              const nextDir = nextCardDirection(settings.cardDirection);
              if (nextDir === 'mixed') setMixedIsRuToDe(Math.random() < 0.5);
              onUpdateSettings({ cardDirection: nextDir });
            }}
          >
            <IconSwap />
            <span>{getDirectionLabel(settings.cardDirection, lang)}</span>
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
              <span>{settings.hideArticleOnFront ? t.articleHidden : t.hideArticle}</span>
            </button>
          )}

          <button
            type="button"
            className="option-pill-btn"
            onClick={() => setMode((m) => (m === 'all' ? 'review' : 'all'))}
          >
            <span>
              {isQueueMode
                ? t.allCount(cards.length)
                : t.reviewModeChip(stats.dueTodayTotal)}
            </span>
          </button>

          {lastUndo && (
            <button type="button" className="option-pill-btn undo-pill" onClick={handleUndo}>
              <IconReset />
              <span>{t.undoLabel}</span>
            </button>
          )}
        </div>

        {mode === 'all' && <div className="browse-notice">{t.browseNotice}</div>}

        {cards.length === 0 ? (
          <div className="empty-state-card">
            <h1 className="victory-title">{t.noWordsInSectionTitle}</h1>
            <p className="victory-sub">{t.noWordsInSectionSub}</p>
            <button type="button" className="btn-primary" onClick={onClose}>
              {t.backToWords}
            </button>
          </div>
        ) : !currentCard ? (
          <div className="victory-card victory-card-photo">
            <SwissVictoryBanner badge={t.ankiRoundDoneBadge} />
            <div className="victory-card-body">
              <h1 className="victory-title">{t.ankiAllDoneTitle}</h1>
              <p className="victory-sub">
                {t.ankiInMemory(stats.learnedCount, stats.total)}
                {stats.unseenCount > 0
                  ? t.ankiMoreUnseen(stats.unseenCount)
                  : stats.nextDueDays !== null
                    ? t.ankiNextDue(formatIntervalRu(stats.nextDueDays, lang))
                    : ''}
              </p>
              <div className="victory-actions">
                {stats.unseenCount > 0 && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setExtraNewBudget((prev) => prev + 10)}
                  >
                    {t.learnMoreNew(Math.min(10, stats.unseenCount))}
                  </button>
                )}
                <button type="button" className="btn-secondary" onClick={onClose}>
                  {t.backToWords}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div key={`${currentCard.id}-${turnId}`} className="flip-scene">
            <div
              className={`flip-card ${revealed ? 'is-flipped' : ''}`}
              onClick={() => triggerFlip(!revealed)}
              role="button"
              tabIndex={0}
              aria-label={revealed ? t.flipCardBackAria : t.flipCardAria}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerFlip(!revealed);
                }
              }}
            >
              {/* FRONT FACE */}
              <article
                className={`study-card flip-face flip-face-front ${revealed ? 'face-inactive' : ''}`}
                aria-hidden={revealed}
              >
                <div className="study-card-top">
                  <div className="study-card-badges">
                    {(() => {
                      const cls = getPosBadgeCls(currentCard, settings.colorizeArticles);
                      if (hideArticle && !isRuToDe) {
                        return <span className="pos-pill neutral">{t.articleHiddenBadge}</span>;
                      }
                      if (isRuToDe) {
                        return <span className="pos-pill neutral">{t.translateToDeBadge}</span>;
                      }
                      return <span className={`pos-pill ${cls}`}>{t.posBadgeLabel(currentCard)}</span>;
                    })()}
                    {currentCard.isSwiss && (
                      <span className="swiss-mini-pill">
                        <SwissFlagBadge size={13} />
                        <span>CH</span>
                      </span>
                    )}
                  </div>

                  {!isRuToDe && (
                    <SpeakButton
                      text={fullGermanText}
                      size={20}
                      ariaLabel={t.pronounceLabel(fullGermanText)}
                      stopPropagation
                    />
                  )}
                </div>

                <div className="study-card-front">
                  {!isRuToDe ? (
                    <>
                      <h2 className="card-word" lang="de">
                        {currentCard.article && !hideArticle && (
                          <span
                            className={`card-article-inline ${getArticleColorClass(
                              currentCard.article,
                              settings.colorizeArticles
                            )}`}
                          >
                            {currentCard.article}
                          </span>
                        )}
                        {currentCard.word}
                      </h2>
                      {currentCard.wordNote && (
                        <div className="card-word-note">{currentCard.wordNote}</div>
                      )}
                    </>
                  ) : (
                    <h2 className="card-word card-word-ru">{currentCard.translationRu}</h2>
                  )}
                </div>

                <div className="card-tap-hint">
                  <IconFlip size={15} />
                  <span>{t.tapToFlip}</span>
                </div>
              </article>

              {/* BACK FACE */}
              <article
                className={`study-card flip-face flip-face-back ${!revealed ? 'face-inactive' : ''}`}
                aria-hidden={!revealed}
              >
                <div className="study-card-top">
                  <div className="study-card-badges">
                    <span
                      className={`pos-pill ${getPosBadgeCls(
                        currentCard,
                        settings.colorizeArticles
                      )}`}
                    >
                      {t.posBadgeLabel(currentCard)}
                    </span>
                    {currentCard.isSwiss && (
                      <span className="swiss-mini-pill">
                        <SwissFlagBadge size={13} />
                        <span>CH</span>
                      </span>
                    )}
                  </div>

                  <SpeakButton
                    text={fullGermanText}
                    size={20}
                    ariaLabel={t.pronounceLabel(fullGermanText)}
                    stopPropagation
                  />
                </div>

                <div className="study-card-back-main">
                  <div className="card-back-term" lang="de">
                    {currentCard.article && (
                      <span
                        className={`card-article-inline ${getArticleColorClass(
                          currentCard.article,
                          settings.colorizeArticles
                        )}`}
                      >
                        {currentCard.article}
                      </span>
                    )}
                    <span>{currentCard.word}</span>
                  </div>
                  {currentCard.wordNote && (
                    <div className="card-word-note">{currentCard.wordNote}</div>
                  )}
                  <p className="card-translation">{currentCard.translationRu}</p>
                </div>

                <div className="example-card" onClick={(e) => e.stopPropagation()}>
                  <div className="example-main">
                    <div className="example-de" lang="de">
                      {currentCard.exampleDe}
                    </div>
                    <div className="example-ru">{currentCard.exampleRu}</div>
                  </div>
                  <SpeakButton
                    text={currentCard.exampleDe}
                    size={19}
                    ariaLabel={t.speakExampleAria(currentCard.exampleDe)}
                    stopPropagation
                  />
                </div>
              </article>
            </div>
          </div>
        )}
      </main>

      {currentCard && (
        <footer className="focus-dock focus-dock-stack">
          {mode === 'all' ? (
            <div className="browse-nav-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => handleBrowseStep(-1)}
              >
                <IconChevronLeft />
                <span>{t.back}</span>
              </button>
              {!revealed ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => triggerFlip(true)}
                >
                  {t.showAnswer}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleBrowseStep(1)}
                >
                  <span>{t.nextShort}</span>
                  <IconChevronRight />
                </button>
              )}
            </div>
          ) : !revealed ? (
            <button type="button" className="btn-primary" onClick={() => triggerFlip(true)}>
              {t.showAnswer}
            </button>
          ) : (
            <div className="srs-grid-4">
              <button
                type="button"
                className="srs-rate-btn again"
                onClick={() => handleRating('again')}
              >
                <span className="srs-rate-title">{t.rateAgain}</span>
                <span className="srs-rate-sub">{t.rateNow}</span>
              </button>
              <button
                type="button"
                className="srs-rate-btn hard"
                onClick={() => handleRating('hard')}
              >
                <span className="srs-rate-title">{t.rateHard}</span>
                <span className="srs-rate-sub">
                  {formatIntervalShortRu(previewRatingIntervalDays(currentSrs, 'hard'), lang)}
                </span>
              </button>
              <button
                type="button"
                className="srs-rate-btn good"
                onClick={() => handleRating('good')}
              >
                <span className="srs-rate-title">{t.rateGood}</span>
                <span className="srs-rate-sub">
                  {formatIntervalShortRu(previewRatingIntervalDays(currentSrs, 'good'), lang)}
                </span>
              </button>
              <button
                type="button"
                className="srs-rate-btn easy"
                onClick={() => handleRating('easy')}
              >
                <span className="srs-rate-title">{t.rateEasy}</span>
                <span className="srs-rate-sub">
                  {formatIntervalShortRu(previewRatingIntervalDays(currentSrs, 'easy'), lang)}
                </span>
              </button>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}
