import { useEffect, useMemo, useState } from 'react';
import type {
  BuilderExercise,
  ClozeExercise,
  Exercise,
  MatchExercise,
} from '../types/lesson';
import {
  IconCheckCircle,
  IconChevronRight,
  IconReset,
  IconTrophy,
  IconXCircle,
} from './Icons';

interface TrainerTabProps {
  exercises: Exercise[];
  completedIds: string[];
  onCompleteExercise: (exerciseId: string) => void;
  onResetProgress: () => void;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const j = Math.abs(seed) % (i + 1);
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
  exercises,
  completedIds,
  onCompleteExercise,
  onResetProgress,
}: TrainerTabProps) {
  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of exercises) map.set(ex.id, ex);
    return map;
  }, [exercises]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const [queueIds, setQueueIds] = useState<string[]>(() =>
    exercises.filter((ex) => !completedSet.has(ex.id)).map((ex) => ex.id)
  );
  const [confirmReset, setConfirmReset] = useState(false);

  // Per-exercise interaction state
  const [choiceIdx, setChoiceIdx] = useState<number | null>(null);
  const [clozeBankIndices, setClozeBankIndices] = useState<(number | null)[]>([]);
  const [builderSelectedIndices, setBuilderSelectedIndices] = useState<number[]>([]);
  const [matchSelectedLeft, setMatchSelectedLeft] = useState<number | null>(null);
  const [matchPairs, setMatchPairs] = useState<Record<number, number>>({});
  const [checkedResult, setCheckedResult] = useState<{
    isCorrect: boolean;
    correctLabel: string;
  } | null>(null);

  const currentId = queueIds[0];
  const currentEx = currentId ? exerciseMap.get(currentId) : undefined;

  // Keep queue aligned if external reset clears completedIds
  useEffect(() => {
    if (completedIds.length === 0 && queueIds.length === 0 && exercises.length > 0) {
      setQueueIds(exercises.map((ex) => ex.id));
    }
  }, [completedIds.length, queueIds.length, exercises]);

  const resetInputsFor = (ex: Exercise | undefined) => {
    setChoiceIdx(null);
    setBuilderSelectedIndices([]);
    setMatchSelectedLeft(null);
    setMatchPairs({});
    setCheckedResult(null);
    if (ex?.type === 'cloze') {
      setClozeBankIndices(new Array(ex.answers.length).fill(null));
    } else {
      setClozeBankIndices([]);
    }
  };

  // Reset per-question inputs whenever current exercise changes
  useEffect(() => {
    resetInputsFor(currentEx);
  }, [currentId, currentEx]);

  const clozeBank = useMemo(() => {
    if (currentEx?.type !== 'cloze') return [];
    return seededShuffle(currentEx.bank, `${currentEx.id}-cloze`);
  }, [currentEx]);

  const builderBank = useMemo(() => {
    if (currentEx?.type !== 'builder') return [];
    const combined = [...currentEx.correctTokens, ...(currentEx.distractors ?? [])];
    return seededShuffle(combined, `${currentEx.id}-builder`);
  }, [currentEx]);

  const matchRightOptions = useMemo(() => {
    if (currentEx?.type !== 'match') return [];
    return seededShuffle(
      currentEx.pairs.map((p, origIdx) => ({ text: p.right, origIdx })),
      `${currentEx.id}-match`
    );
  }, [currentEx]);

  const validCompletedCount = exercises.filter((ex) => completedSet.has(ex.id)).length;
  const totalCount = exercises.length;
  const pct = totalCount > 0 ? Math.round((validCompletedCount / totalCount) * 100) : 0;

  const canCheck = (() => {
    if (!currentEx || checkedResult !== null) return false;
    switch (currentEx.type) {
      case 'choice':
        return choiceIdx !== null;
      case 'cloze':
        return clozeBankIndices.length === currentEx.answers.length && clozeBankIndices.every((v) => v !== null);
      case 'builder':
        return builderSelectedIndices.length > 0;
      case 'match':
        return Object.keys(matchPairs).length === currentEx.pairs.length;
    }
  })();

  const handleClozeTapBank = (bankIdx: number) => {
    if (checkedResult || currentEx?.type !== 'cloze') return;
    if (clozeBankIndices.includes(bankIdx)) return;

    const next = [...clozeBankIndices];
    const emptySlot = next.findIndex((v) => v === null);
    if (emptySlot !== -1) {
      next[emptySlot] = bankIdx;
    } else if (next.length === 1) {
      // Single-gap convenience: replace in one tap without requiring clearing first
      next[0] = bankIdx;
    }
    setClozeBankIndices(next);
  };

  const handleClozeClearGap = (gapIdx: number) => {
    if (checkedResult) return;
    const next = [...clozeBankIndices];
    next[gapIdx] = null;
    setClozeBankIndices(next);
  };

  const handleBuilderTapBank = (bankIdx: number) => {
    if (checkedResult || builderSelectedIndices.includes(bankIdx)) return;
    setBuilderSelectedIndices((prev) => [...prev, bankIdx]);
  };

  const handleBuilderRemoveToken = (posInAnswer: number) => {
    if (checkedResult) return;
    setBuilderSelectedIndices((prev) => prev.filter((_, i) => i !== posInAnswer));
  };

  const handleMatchTapLeft = (leftIdx: number) => {
    if (checkedResult) return;
    if (matchPairs[leftIdx] !== undefined) {
      // Unpair existing connection
      const next = { ...matchPairs };
      delete next[leftIdx];
      setMatchPairs(next);
      setMatchSelectedLeft(leftIdx);
      return;
    }
    setMatchSelectedLeft((prev) => (prev === leftIdx ? null : leftIdx));
  };

  const handleMatchTapRight = (rightDisplayIdx: number) => {
    if (checkedResult) return;

    // Check if this right item is already paired
    const existingLeft = Object.entries(matchPairs).find(([, r]) => r === rightDisplayIdx)?.[0];
    if (existingLeft !== undefined && matchSelectedLeft === null) {
      const next = { ...matchPairs };
      delete next[Number(existingLeft)];
      setMatchPairs(next);
      return;
    }

    if (matchSelectedLeft === null) return;

    const next = { ...matchPairs };
    // Remove previous owner of this right item if any
    if (existingLeft !== undefined) {
      delete next[Number(existingLeft)];
    }
    next[matchSelectedLeft] = rightDisplayIdx;
    setMatchPairs(next);
    setMatchSelectedLeft(null);
  };

  const handleCheck = () => {
    if (!currentEx || !canCheck) return;

    let isCorrect = false;
    let correctLabel = '';

    if (currentEx.type === 'choice') {
      isCorrect = choiceIdx === currentEx.correctIndex;
      correctLabel = currentEx.options[currentEx.correctIndex];
    } else if (currentEx.type === 'cloze') {
      const ex = currentEx as ClozeExercise;
      const userWords = clozeBankIndices.map((idx) => (idx !== null ? clozeBank[idx] : ''));
      isCorrect = userWords.every((w, i) => w === ex.answers[i]);
      correctLabel = ex.parts.reduce((acc, part, idx) => {
        return acc + part + (idx < ex.answers.length ? `[${ex.answers[idx]}]` : '');
      }, '');
    } else if (currentEx.type === 'builder') {
      const ex = currentEx as BuilderExercise;
      const userTokens = builderSelectedIndices.map((idx) => builderBank[idx]);
      const userJoined = userTokens.join(' ');
      const acceptedList = [ex.correctTokens, ...(ex.altAccepted ?? [])];
      isCorrect = acceptedList.some((seq) => seq.join(' ') === userJoined);
      correctLabel = ex.correctTokens.join(' ');
    } else if (currentEx.type === 'match') {
      const ex = currentEx as MatchExercise;
      isCorrect = ex.pairs.every((_, leftIdx) => {
        const rightDisplayIdx = matchPairs[leftIdx];
        if (rightDisplayIdx === undefined) return false;
        return matchRightOptions[rightDisplayIdx]?.origIdx === leftIdx;
      });
      correctLabel = ex.pairs.map((p) => `${p.left} — ${p.right}`).join(' · ');
    }

    setCheckedResult({ isCorrect, correctLabel });
    if (isCorrect) {
      onCompleteExercise(currentEx.id);
    }
  };

  const handleNext = () => {
    if (!currentEx || !checkedResult) return;
    const wasCorrect = checkedResult.isCorrect;
    const [head, ...rest] = queueIds;
    if (!head) return;

    let nextQueue: string[];
    if (wasCorrect) {
      nextQueue = rest;
    } else {
      // Wrong answer: re-queue 4 questions later (or at end) so it doesn't repeat immediately.
      const insertAt = Math.min(4, rest.length);
      nextQueue = [...rest];
      nextQueue.splice(insertAt, 0, head);
    }

    const nextId = nextQueue[0];
    setQueueIds(nextQueue);
    resetInputsFor(nextId ? exerciseMap.get(nextId) : undefined);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetProgress();
    setConfirmReset(false);
    setQueueIds(exercises.map((ex) => ex.id));
  };

  return (
    <div>
      {!currentEx ? (
        <div className="done-card">
          <div className="done-icon ok">
            <IconTrophy />
          </div>
          <h3 className="done-title">100% — все {totalCount} заданий выполнены!</h3>
          <p className="done-desc">
            Вы без повторов прошли всю практику этой лекции. Можно сбросить прогресс и пройти
            тренажер ещё раз для закрепления.
          </p>
          <div className="done-actions">
            <button type="button" className="btn-primary" onClick={handleReset}>
              {confirmReset ? 'Подтвердить сброс на 0%' : 'Пройти тренажер заново'}
            </button>
          </div>
        </div>
      ) : (
        <div className="exercise-card">
          <div className="trainer-card-head">
            <div className="trainer-card-head-left">
              <span className="trainer-head-label">Практика · {currentEx.topic}</span>
            </div>
            <div className="trainer-card-head-right">
              {validCompletedCount > 0 && (
                <button
                  type="button"
                  className="btn-ghost btn-ghost-compact"
                  onClick={handleReset}
                  aria-label="Сбросить прогресс тренажера"
                >
                  <IconReset />
                  <span>{confirmReset ? 'Сбросить?' : 'Сброс'}</span>
                </button>
              )}
              <span className={`trainer-pct ${pct === 100 ? 'done' : ''}`}>{pct}%</span>
            </div>
          </div>

          <div className="progress-track trainer-progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>

          <div className="exercise-meta">
            <span className="exercise-counter">
              Задание {Math.min(validCompletedCount + 1, totalCount)} из {totalCount}
            </span>
            <span className="type-badge">{getTypeLabel(currentEx.type)}</span>
          </div>

          {currentEx.type === 'choice' ? (
            <>
              {currentEx.contextDe ? (
                <>
                  <h2 className="exercise-prompt exercise-prompt-de">{currentEx.contextDe}</h2>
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
                  const isCorrectOpt = checkedResult !== null && idx === currentEx.correctIndex;
                  const isWrongOpt =
                    checkedResult !== null && idx === choiceIdx && idx !== currentEx.correctIndex;
                  const isSelected = checkedResult === null && idx === choiceIdx;

                  let cls = 'option-btn';
                  if (isCorrectOpt) cls += ' correct';
                  else if (isWrongOpt) cls += ' wrong';
                  else if (isSelected) cls += ' selected';

                  return (
                    <button
                      key={idx}
                      type="button"
                      className={cls}
                      onClick={() => !checkedResult && setChoiceIdx(idx)}
                      disabled={checkedResult !== null}
                    >
                      <span className="option-text">{opt}</span>
                      <span className="option-indicator" aria-hidden="true">
                        {isCorrectOpt ? (
                          <IconCheckCircle />
                        ) : isWrongOpt ? (
                          <IconXCircle />
                        ) : (
                          <span className={`option-dot ${isSelected ? 'selected' : ''}`} />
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

          {currentEx.type === 'cloze' && (
            <>
              <div className="cloze-sentence">
                {currentEx.parts.map((part, idx) => (
                  <span key={idx}>
                    {part}
                    {idx < currentEx.answers.length && (
                      <button
                        type="button"
                        className={`cloze-gap ${clozeBankIndices[idx] !== null ? 'filled' : ''} ${
                          checkedResult
                            ? clozeBankIndices[idx] !== null &&
                              clozeBank[clozeBankIndices[idx]!] === currentEx.answers[idx]
                              ? 'correct'
                              : 'wrong'
                            : ''
                        }`}
                        onClick={() => handleClozeClearGap(idx)}
                        disabled={checkedResult !== null}
                      >
                        {clozeBankIndices[idx] !== null
                          ? clozeBank[clozeBankIndices[idx]!]
                          : '_____'}
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <div className="chips-zone" aria-label="Варианты для вставки">
                {clozeBank.map((word, bIdx) => {
                  const isUsed = clozeBankIndices.includes(bIdx);
                  return (
                    <button
                      key={bIdx}
                      type="button"
                      className={`word-chip ${isUsed ? 'used' : ''}`}
                      onClick={() => handleClozeTapBank(bIdx)}
                      disabled={checkedResult !== null || isUsed}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {currentEx.type === 'builder' && (
            <>
              <div className="context-box">{currentEx.translationRu}</div>

              <div className="builder-dropzone" aria-label="Собранная фраза">
                {builderSelectedIndices.length === 0 ? (
                  <span className="builder-placeholder">
                    Нажимайте на слова ниже, чтобы собрать фразу…
                  </span>
                ) : (
                  builderSelectedIndices.map((bIdx, pos) => (
                    <button
                      key={`${bIdx}-${pos}`}
                      type="button"
                      className="word-chip in-answer"
                      onClick={() => handleBuilderRemoveToken(pos)}
                      disabled={checkedResult !== null}
                    >
                      {builderBank[bIdx]}
                    </button>
                  ))
                )}
              </div>

              <div className="chips-zone" aria-label="Банк слов">
                {builderBank.map((tok, bIdx) => {
                  const isUsed = builderSelectedIndices.includes(bIdx);
                  return (
                    <button
                      key={bIdx}
                      type="button"
                      className={`word-chip ${isUsed ? 'used' : ''}`}
                      onClick={() => handleBuilderTapBank(bIdx)}
                      disabled={checkedResult !== null || isUsed}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {currentEx.type === 'match' && (
            <div className="match-grid">
              <div className="match-col">
                {currentEx.pairs.map((pair, leftIdx) => {
                  const pairedRight = matchPairs[leftIdx];
                  let cls = 'match-item';
                  if (checkedResult) {
                    const ok =
                      pairedRight !== undefined &&
                      matchRightOptions[pairedRight]?.origIdx === leftIdx;
                    cls += ok ? ' correct' : ' wrong';
                  } else if (matchSelectedLeft === leftIdx) {
                    cls += ' active';
                  } else if (pairedRight !== undefined) {
                    cls += ' paired';
                  }

                  return (
                    <button
                      key={leftIdx}
                      type="button"
                      className={cls}
                      onClick={() => handleMatchTapLeft(leftIdx)}
                      disabled={checkedResult !== null}
                    >
                      <span>{pair.left}</span>
                      {pairedRight !== undefined && <span className="pair-tag">{leftIdx + 1}</span>}
                    </button>
                  );
                })}
              </div>

              <div className="match-col">
                {matchRightOptions.map((item, rightDisplayIdx) => {
                  const ownerEntry = Object.entries(matchPairs).find(
                    ([, r]) => r === rightDisplayIdx
                  );
                  const ownerLeft = ownerEntry ? Number(ownerEntry[0]) : null;
                  let cls = 'match-item';
                  if (checkedResult) {
                    const ok = ownerLeft !== null && item.origIdx === ownerLeft;
                    cls += ok ? ' correct' : ' wrong';
                  } else if (ownerLeft !== null) {
                    cls += ' paired';
                  }

                  return (
                    <button
                      key={rightDisplayIdx}
                      type="button"
                      className={cls}
                      onClick={() => handleMatchTapRight(rightDisplayIdx)}
                      disabled={checkedResult !== null}
                    >
                      <span>{item.text}</span>
                      {ownerLeft !== null && <span className="pair-tag">{ownerLeft + 1}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {checkedResult && (
            <div className={`feedback-box ${checkedResult.isCorrect ? 'ok' : 'err'}`}>
              <div className="feedback-head">
                {checkedResult.isCorrect ? 'Правильно!' : 'Есть ошибка — разберём правило'}
              </div>
              {!checkedResult.isCorrect && (
                <div className="feedback-answer">Правильно: {checkedResult.correctLabel}</div>
              )}
              {currentEx.type === 'cloze' && (
                <div className="feedback-translation">{currentEx.translationRu}</div>
              )}
              <div className="feedback-explain">{currentEx.explanationRu}</div>
            </div>
          )}

          <div className="trainer-action-dock">
            {!checkedResult ? (
              <button
                type="button"
                className="btn-primary"
                onClick={handleCheck}
                disabled={!canCheck}
              >
                Проверить
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={handleNext}>
                <span>{checkedResult.isCorrect ? 'Далее' : 'Понятно, далее'}</span>
                <IconChevronRight />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
