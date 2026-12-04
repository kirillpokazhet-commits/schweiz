import { useMemo, useState } from 'react';
import type {
  BuilderExercise,
  ClozeExercise,
  Exercise,
  ExerciseSet,
  MatchExercise,
} from '../types/lesson';
import { isSpeechSupported, speakGerman, stopSpeaking } from '../utils/speech';
import { FormattedText } from './FormattedText';
import {
  IconCheck,
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconCircleOutline,
  IconReset,
  IconSpeaker,
  IconTrophy,
  IconWarning,
  IconXCircle,
} from './Icons';

interface TrainerTabProps {
  lessonId: number;
  exerciseSets: ExerciseSet[];
  exercises: Exercise[];
  completedIds: string[];
  mistakenIds: string[];
  onCompleteExercise: (exerciseId: string, options?: { clearMistake?: boolean }) => void;
  onMistakeExercise: (exerciseId: string) => void;
  onResetProgress: (exerciseIdsSubset?: string[]) => void;
}

interface CheckedStep {
  isCorrect: boolean;
  choiceIdx?: number;
  clozeBankIndices?: (number | null)[];
  builderSelectedIndices?: number[];
  matchPairs?: Record<number, number>;
}

interface ActiveSession {
  id: string;
  title: string;
  isMistakeReview: boolean;
  nonce: number;
  initialTotal: number;
  queue: string[];
  cursor: number;
  steps: Record<number, CheckedStep>;
  requeuedSet: Record<string, boolean>;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getTypeLabel(type: Exercise['type']): string {
  switch (type) {
    case 'choice':
      return 'Выбор ответа';
    case 'cloze':
      return 'Вставка слова';
    case 'builder':
      return 'Сбор фразы';
    case 'match':
      return 'Соединение пар';
  }
}

export function TrainerTab({
  exerciseSets,
  exercises,
  completedIds,
  mistakenIds,
  onCompleteExercise,
  onMistakeExercise,
  onResetProgress,
}: TrainerTabProps) {
  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of exercises) map.set(ex.id, ex);
    return map;
  }, [exercises]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const validMistakenIds = useMemo(
    () => mistakenIds.filter((id) => exerciseMap.has(id)),
    [mistakenIds, exerciseMap]
  );

  const [session, setSession] = useState<ActiveSession | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  // Live draft inputs for the active unchecked step
  const [clozeBankIndices, setClozeBankIndices] = useState<(number | null)[]>([]);
  const [builderSelectedIndices, setBuilderSelectedIndices] = useState<number[]>([]);
  const [matchSelected, setMatchSelected] = useState<{
    side: 'left' | 'right';
    idx: number;
  } | null>(null);
  const [matchPairs, setMatchPairs] = useState<Record<number, number>>({});

  const canSpeak = isSpeechSupported();

  const resetDraftFor = (ex: Exercise | undefined) => {
    setBuilderSelectedIndices([]);
    setMatchSelected(null);
    setMatchPairs({});
    if (ex?.type === 'cloze') {
      setClozeBankIndices(new Array(ex.answers.length).fill(null));
    } else {
      setClozeBankIndices([]);
    }
  };

  const startSession = (
    id: string,
    title: string,
    ids: string[],
    isMistakeReview = false
  ) => {
    if (ids.length === 0) return;
    stopSpeaking();
    const firstEx = exerciseMap.get(ids[0]);
    resetDraftFor(firstEx);
    setSession({
      id,
      title,
      isMistakeReview,
      nonce: Date.now(),
      initialTotal: ids.length,
      queue: ids,
      cursor: 0,
      steps: {},
      requeuedSet: {},
    });
    window.scrollTo({ top: 0 });
  };

  const handleStartSet = (set: ExerciseSet) => {
    const setExercises = exercises.filter((ex) => ex.setId === set.id);
    const pending = setExercises.filter((ex) => !completedSet.has(ex.id));
    const list = (pending.length > 0 ? pending : setExercises).map((ex) => ex.id);
    startSession(set.id, set.badge, list, false);
  };

  const handleStartAllPending = () => {
    const pending = exercises.filter((ex) => !completedSet.has(ex.id));
    const list = (pending.length > 0 ? pending : exercises).map((ex) => ex.id);
    startSession('all', 'Вся лекция', list, false);
  };

  const handleStartMistakes = () => {
    startSession('mistakes', 'Работа над ошибками', validMistakenIds, true);
  };

  const isSessionFinished = session !== null && session.cursor >= session.queue.length;
  const currentId =
    session && !isSessionFinished ? session.queue[session.cursor] : undefined;
  const currentEx = currentId ? exerciseMap.get(currentId) : undefined;
  const currentStep = session ? session.steps[session.cursor] : undefined;

  const shuffleSeed = session ? `${session.nonce}-${session.cursor}-${currentId ?? ''}` : '';

  const clozeBank = useMemo(() => {
    if (currentEx?.type !== 'cloze') return [];
    return seededShuffle(currentEx.bank, `${shuffleSeed}-cloze`);
  }, [currentEx, shuffleSeed]);

  const builderBank = useMemo(() => {
    if (currentEx?.type !== 'builder') return [];
    const combined = [...currentEx.correctTokens, ...(currentEx.distractors ?? [])];
    return seededShuffle(combined, `${shuffleSeed}-builder`);
  }, [currentEx, shuffleSeed]);

  const matchRightOptions = useMemo(() => {
    if (currentEx?.type !== 'match') return [];
    return seededShuffle(
      currentEx.pairs.map((p, origIdx) => ({ text: p.right, origIdx })),
      `${shuffleSeed}-match`
    );
  }, [currentEx, shuffleSeed]);

  const activeClozeIndices = currentStep?.clozeBankIndices ?? clozeBankIndices;
  const activeBuilderIndices = currentStep?.builderSelectedIndices ?? builderSelectedIndices;
  const activeMatchPairs = currentStep?.matchPairs ?? matchPairs;

  const recordOutcome = (stepData: CheckedStep) => {
    if (!session || !currentEx) return;

    if (stepData.isCorrect) {
      const wasPreviouslyMissedInSession = Boolean(session.requeuedSet[currentEx.id]);
      onCompleteExercise(currentEx.id, {
        clearMistake: session.isMistakeReview && !wasPreviouslyMissedInSession,
      });
    } else {
      onMistakeExercise(currentEx.id);
    }

    setSession((prev) => {
      if (!prev) return prev;
      const nextQueue = [...prev.queue];
      const nextRequeued = { ...prev.requeuedSet };

      if (!stepData.isCorrect) {
        // Schedule a retry 3 questions later inside the session (if not already upcoming)
        const alreadyAhead = nextQueue.slice(prev.cursor + 1).includes(currentEx.id);
        if (!alreadyAhead) {
          const insertAt = Math.min(prev.cursor + 4, nextQueue.length);
          nextQueue.splice(insertAt, 0, currentEx.id);
        }
        nextRequeued[currentEx.id] = true;
      }

      return {
        ...prev,
        queue: nextQueue,
        requeuedSet: nextRequeued,
        steps: {
          ...prev.steps,
          [prev.cursor]: stepData,
        },
      };
    });
  };

  // Instant 1-tap check for choice questions (matches ChatGPT reference)
  const handleChoiceTap = (idx: number) => {
    if (!currentEx || currentEx.type !== 'choice' || currentStep) return;
    const isCorrect = idx === currentEx.correctIndex;
    recordOutcome({ isCorrect, choiceIdx: idx });
  };

  const handleClozeTapBank = (bankIdx: number) => {
    if (currentStep || currentEx?.type !== 'cloze') return;
    if (clozeBankIndices.includes(bankIdx)) return;

    const next = [...clozeBankIndices];
    const emptySlot = next.findIndex((v) => v === null);
    if (emptySlot !== -1) {
      next[emptySlot] = bankIdx;
    } else if (next.length === 1) {
      next[0] = bankIdx;
    }
    setClozeBankIndices(next);
  };

  const handleClozeClearGap = (gapIdx: number) => {
    if (currentStep) return;
    const next = [...clozeBankIndices];
    next[gapIdx] = null;
    setClozeBankIndices(next);
  };

  const handleBuilderTapBank = (bankIdx: number) => {
    if (currentStep || builderSelectedIndices.includes(bankIdx)) return;
    setBuilderSelectedIndices((prev) => [...prev, bankIdx]);
  };

  const handleBuilderRemoveToken = (posInAnswer: number) => {
    if (currentStep) return;
    setBuilderSelectedIndices((prev) => prev.filter((_, i) => i !== posInAnswer));
  };

  // Bidirectional match: tap either left OR right column first!
  const handleMatchTapLeft = (leftIdx: number) => {
    if (currentStep) return;

    if (matchSelected?.side === 'right') {
      const rightIdx = matchSelected.idx;
      const next = { ...matchPairs };
      const existingLeft = Object.entries(next).find(([, r]) => r === rightIdx)?.[0];
      if (existingLeft !== undefined) delete next[Number(existingLeft)];
      next[leftIdx] = rightIdx;
      setMatchPairs(next);
      setMatchSelected(null);
      return;
    }

    if (matchPairs[leftIdx] !== undefined) {
      const next = { ...matchPairs };
      delete next[leftIdx];
      setMatchPairs(next);
      setMatchSelected({ side: 'left', idx: leftIdx });
      return;
    }

    setMatchSelected((prev) =>
      prev?.side === 'left' && prev.idx === leftIdx ? null : { side: 'left', idx: leftIdx }
    );
  };

  const handleMatchTapRight = (rightDisplayIdx: number) => {
    if (currentStep) return;

    if (matchSelected?.side === 'left') {
      const leftIdx = matchSelected.idx;
      const next = { ...matchPairs };
      const existingLeft = Object.entries(next).find(([, r]) => r === rightDisplayIdx)?.[0];
      if (existingLeft !== undefined) delete next[Number(existingLeft)];
      next[leftIdx] = rightDisplayIdx;
      setMatchPairs(next);
      setMatchSelected(null);
      return;
    }

    const existingLeft = Object.entries(matchPairs).find(([, r]) => r === rightDisplayIdx)?.[0];
    if (existingLeft !== undefined) {
      const next = { ...matchPairs };
      delete next[Number(existingLeft)];
      setMatchPairs(next);
      setMatchSelected({ side: 'right', idx: rightDisplayIdx });
      return;
    }

    setMatchSelected((prev) =>
      prev?.side === 'right' && prev.idx === rightDisplayIdx
        ? null
        : { side: 'right', idx: rightDisplayIdx }
    );
  };

  const canCheckManual = (() => {
    if (!currentEx || currentStep) return false;
    switch (currentEx.type) {
      case 'choice':
        return false;
      case 'cloze':
        return (
          clozeBankIndices.length === currentEx.answers.length &&
          clozeBankIndices.every((v) => v !== null)
        );
      case 'builder':
        return builderSelectedIndices.length > 0;
      case 'match':
        return Object.keys(matchPairs).length === currentEx.pairs.length;
    }
  })();

  const handleCheckManual = () => {
    if (!currentEx || !canCheckManual) return;

    if (currentEx.type === 'cloze') {
      const ex = currentEx as ClozeExercise;
      const userWords = clozeBankIndices.map((idx) => (idx !== null ? clozeBank[idx] : ''));
      const isCorrect = userWords.every((w, i) => w === ex.answers[i]);
      recordOutcome({ isCorrect, clozeBankIndices: [...clozeBankIndices] });
    } else if (currentEx.type === 'builder') {
      const ex = currentEx as BuilderExercise;
      const userTokens = builderSelectedIndices.map((idx) => builderBank[idx]);
      const userNormalized = userTokens.join(' ').trim().toLowerCase();
      const acceptedList = [ex.correctTokens, ...(ex.altAccepted ?? [])];
      const isCorrect = acceptedList.some(
        (seq) => seq.join(' ').trim().toLowerCase() === userNormalized
      );
      recordOutcome({ isCorrect, builderSelectedIndices: [...builderSelectedIndices] });
    } else if (currentEx.type === 'match') {
      const ex = currentEx as MatchExercise;
      const isCorrect = ex.pairs.every((_, leftIdx) => {
        const rightDisplayIdx = matchPairs[leftIdx];
        if (rightDisplayIdx === undefined) return false;
        return matchRightOptions[rightDisplayIdx]?.origIdx === leftIdx;
      });
      recordOutcome({ isCorrect, matchPairs: { ...matchPairs } });
    }
  };

  const handleGoPrev = () => {
    if (!session || session.cursor <= 0) return;
    stopSpeaking();
    const prevCursor = session.cursor - 1;
    setSession((prev) => (prev ? { ...prev, cursor: prevCursor } : prev));
  };

  const handleGoNext = () => {
    if (!session || !currentStep) return;
    stopSpeaking();
    const nextCursor = session.cursor + 1;
    const nextEx = nextCursor < session.queue.length ? exerciseMap.get(session.queue[nextCursor]) : undefined;
    if (!session.steps[nextCursor]) {
      resetDraftFor(nextEx);
    }
    setSession((prev) => (prev ? { ...prev, cursor: nextCursor } : prev));
    window.scrollTo({ top: 0 });
  };

  const handleResetAll = () => {
    if (!confirmResetAll) {
      setConfirmResetAll(true);
      return;
    }
    onResetProgress();
    setConfirmResetAll(false);
    setSession(null);
  };

  // --- HUB VIEW (Set Picker) ---
  if (!session) {
    const validCompletedCount = exercises.filter((ex) => completedSet.has(ex.id)).length;
    const totalCount = exercises.length;
    const totalPct = totalCount > 0 ? Math.round((validCompletedCount / totalCount) * 100) : 0;
    const remainingCount = totalCount - validCompletedCount;

    return (
      <div className="trainer-hub">
        <div className="trainer-overview-card">
          <div className="trainer-overview-head">
            <div>
              <h2 className="trainer-overview-title">Практика лекции</h2>
              <p className="trainer-overview-sub">
                Выполнено {validCompletedCount} из {totalCount} заданий
              </p>
            </div>
            <span className={`trainer-pct ${totalPct === 100 ? 'done' : ''}`}>{totalPct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${totalPct}%` }} />
          </div>

          <div className="trainer-overview-actions">
            {validMistakenIds.length > 0 && (
              <button
                type="button"
                className="btn-mistake"
                onClick={handleStartMistakes}
              >
                <IconWarning />
                <span>Повторить ошибки ({validMistakenIds.length})</span>
              </button>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={handleStartAllPending}
            >
              {remainingCount > 0
                ? `Продолжить практику (${remainingCount})`
                : 'Пройти всю лекцию ещё раз'}
            </button>
          </div>
        </div>

        <div className="section-heading-row">
          <h3 className="section-heading">Темы и мини-тест</h3>
        </div>

        <div className="set-list">
          {exerciseSets.map((set) => {
            const items = exercises.filter((ex) => ex.setId === set.id);
            const done = items.filter((ex) => completedSet.has(ex.id)).length;
            const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
            const isComplete = items.length > 0 && done === items.length;

            return (
              <button
                key={set.id}
                type="button"
                className={`set-card ${isComplete ? 'complete' : ''}`}
                onClick={() => handleStartSet(set)}
              >
                <div className="set-card-body">
                  <div className="set-card-top">
                    <span className={`set-badge ${isComplete ? 'ok' : ''}`}>
                      {isComplete && <IconCheck />}
                      <span>{set.badge}</span>
                    </span>
                    <span className="set-count">
                      {done}/{items.length}
                    </span>
                  </div>
                  <div className="set-title">{set.title}</div>
                  {set.subtitle && <div className="set-subtitle">{set.subtitle}</div>}
                  <div className="progress-track set-progress">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <span className="chevron-icon">
                  <IconChevronRight />
                </span>
              </button>
            );
          })}
        </div>

        {validCompletedCount > 0 && (
          <div className="trainer-reset-footer">
            <button
              type="button"
              className="btn-ghost"
              onClick={handleResetAll}
              onBlur={() => setConfirmResetAll(false)}
            >
              <IconReset />
              <span>
                {confirmResetAll
                  ? 'Нажми ещё раз, чтобы сбросить на 0%'
                  : 'Сбросить прогресс тренажёра'}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // --- DONE VIEW ---
  if (isSessionFinished || !currentEx) {
    const correctFirstTry = Object.values(session.steps).filter((s) => s.isCorrect).length;
    const totalSteps = Object.keys(session.steps).length;

    return (
      <div className="done-card">
        <div className="done-icon ok">
          <IconTrophy />
        </div>
        <h3 className="done-title">{session.title} — готово!</h3>
        <p className="done-desc">
          Верных ответов в сессии: {correctFirstTry} из {totalSteps}.
          {validMistakenIds.length > 0
            ? ` Есть задания с ошибками (${validMistakenIds.length}) — можно сразу разобрать их отдельно.`
            : ' Отличный результат — все задания пройдены уверенно.'}
        </p>
        <div className="done-actions">
          {validMistakenIds.length > 0 && !session.isMistakeReview && (
            <button type="button" className="btn-primary" onClick={handleStartMistakes}>
              Разобрать ошибки ({validMistakenIds.length})
            </button>
          )}
          <button
            type="button"
            className={validMistakenIds.length > 0 && !session.isMistakeReview ? 'btn-secondary' : 'btn-primary'}
            onClick={() => setSession(null)}
          >
            К списку тем
          </button>
        </div>
      </div>
    );
  }

  // --- ACTIVE EXERCISE CARD (ChatGPT Practice Widget style) ---
  const solvedUnique = new Set(
    Object.entries(session.steps)
      .filter(([, s]) => s.isCorrect)
      .map(([stepIdx]) => session.queue[Number(stepIdx)])
  ).size;
  const sessionPct =
    session.initialTotal > 0
      ? Math.min(100, Math.round((solvedUnique / session.initialTotal) * 100))
      : 0;
  const isRetryStep = session.cursor >= session.initialTotal;

  return (
    <div className="trainer-session-wrap">
      <div className="exercise-card">
        <div className="trainer-card-head">
          <button
            type="button"
            className="trainer-back-chip"
            onClick={() => {
              stopSpeaking();
              setSession(null);
            }}
          >
            <IconChevronLeft />
            <span>Темы</span>
          </button>
          <span className="trainer-head-label">
            Практика · {session.title}
          </span>
          <span className={`trainer-pct ${sessionPct === 100 ? 'done' : ''}`}>
            {sessionPct}%
          </span>
        </div>

        <div className="progress-track trainer-progress-track">
          <div className="progress-fill" style={{ width: `${sessionPct}%` }} />
        </div>

        <div className="exercise-meta">
          <span className="exercise-counter">
            {isRetryStep
              ? 'Повтор после ошибки'
              : `Задание ${session.cursor + 1} из ${session.initialTotal}`}
          </span>
          <span className="type-badge">{getTypeLabel(currentEx.type)}</span>
        </div>

        {/* CHOICE */}
        {currentEx.type === 'choice' ? (
          <>
            {currentEx.contextDe ? (
              <>
                <div className="prompt-with-audio">
                  <h2 className="exercise-prompt exercise-prompt-de">{currentEx.contextDe}</h2>
                  {canSpeak && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={() => speakGerman(currentEx.contextDe!)}
                      aria-label="Озвучить предложение"
                    >
                      <IconSpeaker size={19} />
                    </button>
                  )}
                </div>
                <p className="exercise-subprompt">{currentEx.promptRu}</p>
                {currentEx.hintRu && <p className="exercise-hint">{currentEx.hintRu}</p>}
              </>
            ) : (
              <>
                <h2 className="exercise-prompt">{currentEx.promptRu}</h2>
                {currentEx.hintRu && <p className="exercise-hint">{currentEx.hintRu}</p>}
              </>
            )}

            <div className="options-stack">
              {currentEx.options.map((opt, idx) => {
                const isChecked = Boolean(currentStep);
                const isCorrectOpt = isChecked && idx === currentEx.correctIndex;
                const isWrongOpt =
                  isChecked &&
                  idx === currentStep?.choiceIdx &&
                  idx !== currentEx.correctIndex;

                let cls = 'option-btn';
                if (isCorrectOpt) cls += ' correct';
                else if (isWrongOpt) cls += ' wrong';

                return (
                  <button
                    key={idx}
                    type="button"
                    className={cls}
                    onClick={() => handleChoiceTap(idx)}
                    disabled={isChecked}
                  >
                    <span className="option-text">{opt}</span>
                    <span className="option-indicator" aria-hidden="true">
                      {isCorrectOpt ? (
                        <IconCheckCircle />
                      ) : isWrongOpt ? (
                        <IconXCircle />
                      ) : (
                        <IconCircleOutline />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <h2 className="exercise-prompt">{currentEx.promptRu}</h2>
        )}

        {/* CLOZE */}
        {currentEx.type === 'cloze' && (
          <>
            <div className="cloze-sentence">
              {currentEx.parts.map((part, idx) => (
                <span key={idx}>
                  {part}
                  {idx < currentEx.answers.length && (
                    <button
                      type="button"
                      className={`cloze-gap ${activeClozeIndices[idx] !== null && activeClozeIndices[idx] !== undefined ? 'filled' : ''} ${
                        currentStep
                          ? activeClozeIndices[idx] !== null &&
                            activeClozeIndices[idx] !== undefined &&
                            clozeBank[activeClozeIndices[idx]!] === currentEx.answers[idx]
                            ? 'correct'
                            : 'wrong'
                          : ''
                      }`}
                      onClick={() => handleClozeClearGap(idx)}
                      disabled={Boolean(currentStep)}
                    >
                      {activeClozeIndices[idx] !== null && activeClozeIndices[idx] !== undefined
                        ? clozeBank[activeClozeIndices[idx]!]
                        : '_____'}
                    </button>
                  )}
                </span>
              ))}
            </div>

            <div className="chips-zone" aria-label="Варианты для вставки">
              {clozeBank.map((word, bIdx) => {
                const isUsed = activeClozeIndices.includes(bIdx);
                return (
                  <button
                    key={bIdx}
                    type="button"
                    className={`word-chip ${isUsed ? 'used' : ''}`}
                    onClick={() => handleClozeTapBank(bIdx)}
                    disabled={Boolean(currentStep) || isUsed}
                  >
                    {word}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* BUILDER */}
        {currentEx.type === 'builder' && (
          <>
            <div className="context-box">{currentEx.translationRu}</div>

            <div className="builder-dropzone" aria-label="Собранная фраза">
              {activeBuilderIndices.length === 0 ? (
                <span className="builder-placeholder">
                  Нажимай на слова ниже, чтобы собрать фразу…
                </span>
              ) : (
                activeBuilderIndices.map((bIdx, pos) => (
                  <button
                    key={`${bIdx}-${pos}`}
                    type="button"
                    className={`word-chip in-answer ${
                      currentStep ? (currentStep.isCorrect ? 'correct' : 'wrong') : ''
                    }`}
                    onClick={() => handleBuilderRemoveToken(pos)}
                    disabled={Boolean(currentStep)}
                  >
                    {builderBank[bIdx]}
                  </button>
                ))
              )}
            </div>

            <div className="chips-zone" aria-label="Банк слов">
              {builderBank.map((tok, bIdx) => {
                const isUsed = activeBuilderIndices.includes(bIdx);
                return (
                  <button
                    key={bIdx}
                    type="button"
                    className={`word-chip ${isUsed ? 'used' : ''}`}
                    onClick={() => handleBuilderTapBank(bIdx)}
                    disabled={Boolean(currentStep) || isUsed}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* MATCH */}
        {currentEx.type === 'match' && (
          <>
            <p className="match-hint">Выбери элемент в любой колонке, затем пару к нему.</p>
            <div className="match-grid">
              <div className="match-col">
                {currentEx.pairs.map((pair, leftIdx) => {
                  const pairedRight = activeMatchPairs[leftIdx];
                  const isActive =
                    !currentStep &&
                    matchSelected?.side === 'left' &&
                    matchSelected.idx === leftIdx;
                  let cls = 'match-item';
                  if (currentStep) {
                    const ok =
                      pairedRight !== undefined &&
                      matchRightOptions[pairedRight]?.origIdx === leftIdx;
                    cls += ok ? ' correct' : ' wrong';
                  } else if (isActive) {
                    cls += ' active';
                  } else if (pairedRight !== undefined) {
                    cls += ` paired pair-border-${leftIdx % 4}`;
                  }

                  return (
                    <button
                      key={leftIdx}
                      type="button"
                      className={cls}
                      onClick={() => handleMatchTapLeft(leftIdx)}
                      disabled={Boolean(currentStep)}
                    >
                      <span className="match-item-text">{pair.left}</span>
                      {pairedRight !== undefined && (
                        <span className={`pair-tag pair-bg-${leftIdx % 4}`}>
                          {leftIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="match-col">
                {matchRightOptions.map((item, rightDisplayIdx) => {
                  const ownerEntry = Object.entries(activeMatchPairs).find(
                    ([, r]) => r === rightDisplayIdx
                  );
                  const ownerLeft = ownerEntry ? Number(ownerEntry[0]) : null;
                  const isActive =
                    !currentStep &&
                    matchSelected?.side === 'right' &&
                    matchSelected.idx === rightDisplayIdx;

                  let cls = 'match-item';
                  if (currentStep) {
                    const ok = ownerLeft !== null && item.origIdx === ownerLeft;
                    cls += ok ? ' correct' : ' wrong';
                  } else if (isActive) {
                    cls += ' active';
                  } else if (ownerLeft !== null) {
                    cls += ` paired pair-border-${ownerLeft % 4}`;
                  }

                  return (
                    <button
                      key={rightDisplayIdx}
                      type="button"
                      className={cls}
                      onClick={() => handleMatchTapRight(rightDisplayIdx)}
                      disabled={Boolean(currentStep)}
                    >
                      <span className="match-item-text">{item.text}</span>
                      {ownerLeft !== null && (
                        <span className={`pair-tag pair-bg-${ownerLeft % 4}`}>
                          {ownerLeft + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* FEEDBACK */}
        {currentStep && (
          <div className={`feedback-box ${currentStep.isCorrect ? 'ok' : 'err'}`}>
            <div className="feedback-head">
              {currentStep.isCorrect ? 'Правильно!' : 'Есть ошибка — разберём'}
            </div>

            {!currentStep.isCorrect && currentEx.type === 'cloze' && (
              <div className="feedback-answer">
                {currentEx.parts.map((part, idx) => (
                  <span key={idx}>
                    {part}
                    {idx < currentEx.answers.length && (
                      <span className="feedback-answer-highlight">{currentEx.answers[idx]}</span>
                    )}
                  </span>
                ))}
              </div>
            )}

            {!currentStep.isCorrect && currentEx.type === 'builder' && (
              <div className="feedback-answer">
                Правильно: {currentEx.correctTokens.join(' ')}
              </div>
            )}

            {!currentStep.isCorrect && currentEx.type === 'match' && (
              <ul className="feedback-pairs-list">
                {currentEx.pairs.map((p, i) => (
                  <li key={i}>
                    <strong>{p.left}</strong> — {p.right}
                  </li>
                ))}
              </ul>
            )}

            {currentEx.type === 'cloze' && (
              <div className="feedback-translation">{currentEx.translationRu}</div>
            )}

            <div className="feedback-explain">
              <FormattedText text={currentEx.explanationRu} />
            </div>
          </div>
        )}

        {/* CHATGPT-STYLE BOTTOM NAVIGATION ROW */}
        <div className="trainer-nav-row">
          <button
            type="button"
            className="btn-nav-back"
            onClick={handleGoPrev}
            disabled={session.cursor === 0}
          >
            <IconChevronLeft />
            <span>Назад</span>
          </button>

          {!currentStep && currentEx.type !== 'choice' ? (
            <button
              type="button"
              className="btn-primary btn-nav-next"
              onClick={handleCheckManual}
              disabled={!canCheckManual}
            >
              Проверить
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary btn-nav-next"
              onClick={handleGoNext}
              disabled={!currentStep}
            >
              <span>
                {session.cursor + 1 >= session.queue.length ? 'Завершить' : 'Далее'}
              </span>
              <IconChevronRight />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
