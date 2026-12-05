import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppSettings, CardDirection, Flashcard, LessonData } from '../types/lesson';
import { formatCardSpeechText, isSpeechSupported, speakGerman, stopSpeaking } from '../utils/speech';
import { shuffleItems } from '../utils/srs';
import { SwissVictoryBanner } from './BannerArtwork';
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconEye,
  IconFlip,
  IconReset,
  IconSpeaker,
  IconSwap,
  SwissFlagBadge,
} from './Icons';

interface LessonWordsSessionViewProps {
  lesson: LessonData;
  initialMode: 'study' | 'browse';
  knownWordIds: string[];
  settings: AppSettings;
  onClose: () => void;
  onMarkWord: (cardId: string, known: boolean) => void;
  onResetLessonWords: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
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

function getDirectionLabel(dir: CardDirection): string {
  if (dir === 'ru-de') return 'RU → DE';
  if (dir === 'mixed') return 'Смешанно';
  return 'DE → RU';
}

function getPosBadge(card: Flashcard, colorize: boolean): { label: string; cls: string } {
  if (card.partOfSpeech === 'noun') {
    if (card.article === 'der') return { label: 'der · м. р.', cls: colorize ? 'der' : 'neutral' };
    if (card.article === 'die') return { label: 'die · ж. р.', cls: colorize ? 'die' : 'neutral' };
    if (card.article === 'das') return { label: 'das · ср. р.', cls: colorize ? 'das' : 'neutral' };
    if (card.article === 'die (Pl.)') {
      return { label: 'die · мн. ч.', cls: colorize ? 'die' : 'neutral' };
    }
  }
  const map: Record<Flashcard['partOfSpeech'], string> = {
    noun: 'сущ.',
    verb: 'глагол',
    adj: 'прилаг.',
    adv: 'наречие',
    prep: 'предлог',
    pron: 'местоим.',
    phrase: 'фраза',
  };
  return { label: map[card.partOfSpeech], cls: 'neutral' };
}

/**
 * Independent per-lesson flashcard study session (`#/lesson/N/words/study` or `browse`).
 * Never touches Global Anki SRS state.
 */
export function LessonWordsSessionView({
  lesson,
  initialMode,
  knownWordIds,
  settings,
  onClose,
  onMarkWord,
  onResetLessonWords,
  onUpdateSettings,
}: LessonWordsSessionViewProps) {
  const [mode, setMode] = useState<'study' | 'browse'>(initialMode);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [sessionInitialLen, setSessionInitialLen] = useState(0);
  const [browseIds, setBrowseIds] = useState<string[]>([]);
  const [browseIdx, setBrowseIdx] = useState(0);
  const [turnId, setTurnId] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mixedIsRuToDe, setMixedIsRuToDe] = useState(() => Math.random() < 0.5);
  const spokenTurnRef = useRef(-1);

  const canSpeak = isSpeechSupported();

  const cardMap = useMemo(() => {
    const map = new Map<string, Flashcard>();
    for (const c of lesson.cards) map.set(c.id, c);
    return map;
  }, [lesson.cards]);

  useEffect(() => {
    stopSpeaking();
    setRevealed(false);
    setConfirmReset(false);
    setMixedIsRuToDe(Math.random() < 0.5);
    spokenTurnRef.current = -1;
    setTurnId((t) => t + 1);

    if (mode === 'study') {
      const knownSet = new Set(knownWordIds);
      const unlearned = lesson.cards.filter((c) => !knownSet.has(c.id));
      const pool = unlearned.length > 0 ? unlearned : lesson.cards;
      const shuffled = shuffleItems(pool).map((c) => c.id);
      setQueueIds(shuffled);
      setSessionInitialLen(shuffled.length);
    } else {
      setBrowseIds(shuffleItems(lesson.cards).map((c) => c.id));
      setBrowseIdx(0);
    }
    // Intentionally rebuild only when switching mode or lesson, not mid-round on mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, lesson.id]);

  const currentCard =
    mode === 'study'
      ? queueIds.length > 0
        ? cardMap.get(queueIds[0])
        : undefined
      : browseIds.length > 0
        ? cardMap.get(browseIds[browseIdx])
        : lesson.cards[browseIdx];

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

  useEffect(() => {
    if (!settings.autoSpeakCards || !canSpeak || !currentCard || isRuToDe) return;
    if (spokenTurnRef.current === turnId) return;
    spokenTurnRef.current = turnId;
    speakGerman(formatCardSpeechText(currentCard.article, currentCard.word));
  }, [currentCard, isRuToDe, turnId, settings.autoSpeakCards, canSpeak]);

  const triggerFlip = (nextRevealed: boolean) => {
    setRevealed(nextRevealed);
    if (nextRevealed && settings.autoSpeakCards && canSpeak && currentCard) {
      if (isRuToDe || spokenTurnRef.current !== turnId) {
        spokenTurnRef.current = turnId;
        speakGerman(fullGermanText);
      }
    }
  };

  const handleDecision = (known: boolean) => {
    if (!currentCard || mode !== 'study') return;
    onMarkWord(currentCard.id, known);

    const [head, ...rest] = queueIds;
    const nextQueue = !head
      ? []
      : !known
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
    if (lesson.cards.length === 0) return;
    const nextIdx = (browseIdx + delta + lesson.cards.length) % lesson.cards.length;
    const nextMixed = Math.random() < 0.5;
    const nextIsRu =
      settings.cardDirection === 'ru-de'
        ? true
        : settings.cardDirection === 'mixed'
          ? nextMixed
          : false;
    const nextTurn = turnId + 1;
    const nextCard =
      browseIds.length > 0 ? cardMap.get(browseIds[nextIdx]) : lesson.cards[nextIdx];

    setMixedIsRuToDe(nextMixed);
    setRevealed(false);
    setTurnId(nextTurn);
    setBrowseIdx(nextIdx);

    if (settings.autoSpeakCards && canSpeak && nextCard && !nextIsRu) {
      spokenTurnRef.current = nextTurn;
      speakGerman(formatCardSpeechText(nextCard.article, nextCard.word));
    } else {
      stopSpeaking();
    }
  };

  const handleConfirmReset = () => {
    onResetLessonWords();
    setConfirmReset(false);
    setRevealed(false);
    setMode('study');
    const shuffled = shuffleItems(lesson.cards).map((c) => c.id);
    setQueueIds(shuffled);
    setSessionInitialLen(shuffled.length);
    setTurnId((t) => t + 1);
  };

  const progressPct =
    mode === 'study'
      ? sessionInitialLen > 0
        ? Math.min(100, Math.round(((sessionInitialLen - queueIds.length) / sessionInitialLen) * 100))
        : 100
      : lesson.cards.length > 0
        ? Math.round(((browseIdx + 1) / lesson.cards.length) * 100)
        : 0;

  const knownCount = useMemo(() => {
    const set = new Set(knownWordIds);
    return lesson.cards.filter((c) => set.has(c.id)).length;
  }, [lesson.cards, knownWordIds]);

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
          aria-label="Вернуться к словам лекции"
        >
          <IconClose />
        </button>

        <div className="focus-progress-col">
          <div className="focus-progress-meta">
            <span>
              Lektion {lesson.id} · {mode === 'study' ? 'Карточки лекции' : 'Просмотр'}
            </span>
            <span>
              {mode === 'study'
                ? queueIds.length > 0
                  ? `Осталось: ${queueIds.length}`
                  : 'Готово'
                : `${browseIdx + 1} / ${lesson.cards.length}`}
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
          aria-label="Сбросить слова этой лекции"
          title="Сбросить слова этой лекции"
        >
          <IconReset />
        </button>
      </header>

      <main className="focus-main">
        {confirmReset && (
          <div className="reset-confirm-bar">
            <span>Сбросить прогресс карточек Lektion {lesson.id}?</span>
            <div className="confirm-bar-actions">
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => setConfirmReset(false)}
              >
                Отмена
              </button>
              <button type="button" className="btn-danger-sm" onClick={handleConfirmReset}>
                Сбросить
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
            <span>{getDirectionLabel(settings.cardDirection)}</span>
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

          <button
            type="button"
            className="option-pill-btn"
            onClick={() => setMode((m) => (m === 'study' ? 'browse' : 'study'))}
          >
            <span>
              {mode === 'study' ? `Просмотр (${lesson.cards.length})` : 'Учить карточки'}
            </span>
          </button>
        </div>

        {!currentCard ? (
          <div className="victory-card victory-card-photo">
            <SwissVictoryBanner badge={`Lektion ${lesson.id} · слова пройдены`} />
            <div className="victory-card-body">
              <h1 className="victory-title">Карточки лекции пройдены!</h1>
              <p className="victory-sub">
                В Lektion {lesson.id} отмечено как изученные: {knownCount} из {lesson.cards.length}.
              </p>
              <div className="victory-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const shuffled = shuffleItems(lesson.cards).map((c) => c.id);
                    setQueueIds(shuffled);
                    setSessionInitialLen(shuffled.length);
                    setRevealed(false);
                    setTurnId((t) => t + 1);
                  }}
                >
                  Повторить всю лекцию ещё раз
                </button>
                <button type="button" className="btn-secondary" onClick={onClose}>
                  Вернуться к списку слов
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
              aria-label={revealed ? 'Перевернуть карточку обратно' : 'Перевернуть карточку'}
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
                      const badge = getPosBadge(currentCard, settings.colorizeArticles);
                      if (hideArticle && !isRuToDe) {
                        return <span className="pos-pill neutral">артикль скрыт</span>;
                      }
                      if (isRuToDe) {
                        return <span className="pos-pill neutral">переведи на DE</span>;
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

                  {canSpeak && !isRuToDe && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakGerman(fullGermanText);
                      }}
                      aria-label={`Произнести ${fullGermanText}`}
                    >
                      <IconSpeaker size={20} />
                    </button>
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
                  <span>Нажми, чтобы перевернуть</span>
                </div>
              </article>

              {/* BACK FACE */}
              <article
                className={`study-card flip-face flip-face-back ${!revealed ? 'face-inactive' : ''}`}
                aria-hidden={!revealed}
              >
                <div className="study-card-top">
                  <div className="study-card-badges">
                    {(() => {
                      const badge = getPosBadge(currentCard, settings.colorizeArticles);
                      return <span className={`pos-pill ${badge.cls}`}>{badge.label}</span>;
                    })()}
                    {currentCard.isSwiss && (
                      <span className="swiss-mini-pill">
                        <SwissFlagBadge size={13} />
                        <span>CH</span>
                      </span>
                    )}
                  </div>

                  {canSpeak && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakGerman(fullGermanText);
                      }}
                      aria-label={`Произнести ${fullGermanText}`}
                    >
                      <IconSpeaker size={20} />
                    </button>
                  )}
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
                  {canSpeak && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakGerman(currentCard.exampleDe);
                      }}
                      aria-label={`Озвучить пример: ${currentCard.exampleDe}`}
                    >
                      <IconSpeaker size={19} />
                    </button>
                  )}
                </div>
              </article>
            </div>
          </div>
        )}
      </main>

      {currentCard && (
        <footer className="focus-dock focus-dock-stack">
          {mode === 'browse' ? (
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
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => triggerFlip(true)}
                >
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
            <button type="button" className="btn-primary" onClick={() => triggerFlip(true)}>
              Показать ответ
            </button>
          ) : (
            <div className="lesson-word-grid-2">
              <button
                type="button"
                className="srs-rate-btn again"
                onClick={() => handleDecision(false)}
              >
                <span className="srs-rate-title">Ещё раз</span>
                <span className="srs-rate-sub">вернётся скоро</span>
              </button>
              <button
                type="button"
                className="srs-rate-btn good"
                onClick={() => handleDecision(true)}
              >
                <span className="srs-rate-title">Знаю</span>
                <span className="srs-rate-sub">отметить в лекции</span>
              </button>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}
