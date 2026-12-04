import { useMemo, useState } from 'react';
import type {
  BuilderExercise,
  ClozeExercise,
  Exercise,
  LearningStep,
  LessonData,
  MatchExercise,
  StepInsight,
  StepItemRef,
} from '../types/lesson';
import { isSpeechSupported, speakGerman, stopSpeaking } from '../utils/speech';
import { FormattedText } from './FormattedText';
import { TheoryBlocksRenderer } from './GuideView';
import {
  IconArrowRight,
  IconChat,
  IconCheckCircle,
  IconChevronLeft,
  IconChevronRight,
  IconCircleOutline,
  IconClose,
  IconLightbulb,
  IconQuestion,
  IconSpeaker,
  IconTrophy,
  IconXCircle,
  SwissFlagBadge,
} from './Icons';

interface StepRunnerViewProps {
  lesson: LessonData;
  mode: 'step' | 'mistakes';
  step?: LearningStep;
  mistakenExerciseIds?: string[];
  onClose: () => void;
  onCompleteExercise: (exerciseId: string, options?: { clearMistake?: boolean }) => void;
  onMistakeExercise: (exerciseId: string) => void;
  onCompleteStep: (stepId: string) => void;
  onStartNextStep?: (nextStepId: string) => void;
}

interface CheckedStep {
  isCorrect: boolean;
  choiceIdx?: number;
  clozeBankIndices?: (number | null)[];
  builderSelectedIndices?: number[];
  matchPairs?: Record<number, number>;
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
    case 'dialogue':
      return 'Живой диалог';
    case 'cloze':
      return 'Вставка слова';
    case 'builder':
      return 'Сбор фразы';
    case 'match':
      return 'Соединение пар';
  }
}

export function StepRunnerView({
  lesson,
  mode,
  step,
  mistakenExerciseIds = [],
  onClose,
  onCompleteExercise,
  onMistakeExercise,
  onCompleteStep,
  onStartNextStep,
}: StepRunnerViewProps) {
  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of lesson.exercises) map.set(ex.id, ex);
    return map;
  }, [lesson.exercises]);

  const insightMap = useMemo(() => {
    const map = new Map<string, StepInsight>();
    for (const ins of lesson.insights) map.set(ins.id, ins);
    return map;
  }, [lesson.insights]);

  const initialQueue: StepItemRef[] = useMemo(() => {
    if (mode === 'step' && step) return step.items;
    return mistakenExerciseIds
      .filter((id) => exerciseMap.has(id))
      .map((exerciseId) => ({ kind: 'exercise' as const, exerciseId }));
  }, [mode, step, mistakenExerciseIds, exerciseMap]);

  const [nonce] = useState(() => Date.now());
  const [queue, setQueue] = useState<StepItemRef[]>(initialQueue);
  const [cursor, setCursor] = useState(0);
  const [stepsOutcome, setStepsOutcome] = useState<Record<number, CheckedStep>>({});
  const [requeuedExIds, setRequeuedExIds] = useState<Record<string, boolean>>({});
  const [stepMarkedDone, setStepMarkedDone] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  // Draft input state for current unchecked manual exercise
  const [clozeBankIndices, setClozeBankIndices] = useState<(number | null)[]>(() => {
    const first = initialQueue[0];
    if (first?.kind === 'exercise') {
      const ex = exerciseMap.get(first.exerciseId);
      if (ex?.type === 'cloze') return new Array(ex.answers.length).fill(null);
    }
    return [];
  });
  const [builderSelectedIndices, setBuilderSelectedIndices] = useState<number[]>([]);
  const [matchSelected, setMatchSelected] = useState<{
    side: 'left' | 'right';
    idx: number;
  } | null>(null);
  const [matchPairs, setMatchPairs] = useState<Record<number, number>>({});

  const canSpeak = isSpeechSupported();

  const resetDraftForRef = (ref: StepItemRef | undefined) => {
    setBuilderSelectedIndices([]);
    setMatchSelected(null);
    setMatchPairs({});
    if (ref?.kind === 'exercise') {
      const ex = exerciseMap.get(ref.exerciseId);
      if (ex?.type === 'cloze') {
        setClozeBankIndices(new Array(ex.answers.length).fill(null));
        return;
      }
    }
    setClozeBankIndices([]);
  };

  const isFinished = cursor >= queue.length;
  const currentRef = !isFinished ? queue[cursor] : undefined;
  const currentInsight =
    currentRef?.kind === 'insight' ? insightMap.get(currentRef.insightId) : undefined;
  const currentEx =
    currentRef?.kind === 'exercise' ? exerciseMap.get(currentRef.exerciseId) : undefined;
  const currentOutcome = stepsOutcome[cursor];

  const shuffleSeed = `${nonce}-${cursor}-${currentEx?.id ?? ''}`;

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

  const activeClozeIndices = currentOutcome?.clozeBankIndices ?? clozeBankIndices;
  const activeBuilderIndices = currentOutcome?.builderSelectedIndices ?? builderSelectedIndices;
  const activeMatchPairs = currentOutcome?.matchPairs ?? matchPairs;

  // Resolve matching hint theory section for "?" button
  const hintTheorySection = useMemo(() => {
    const targetId =
      step?.theorySectionId ??
      (currentEx
        ? lesson.steps.find((s) => s.id === currentEx.stepId)?.theorySectionId
        : undefined) ??
      lesson.theory[0]?.id;
    return lesson.theory.find((t) => t.id === targetId) ?? lesson.theory[0];
  }, [lesson.theory, lesson.steps, step, currentEx]);

  // Next step in lesson path
  const nextStep = useMemo(() => {
    if (mode !== 'step' || !step) return undefined;
    const idx = lesson.steps.findIndex((s) => s.id === step.id);
    return idx >= 0 && idx + 1 < lesson.steps.length ? lesson.steps[idx + 1] : undefined;
  }, [mode, step, lesson.steps]);

  const recordOutcome = (outcome: CheckedStep) => {
    if (!currentEx) return;

    if (outcome.isCorrect) {
      const wasMissedEarlier = Boolean(requeuedExIds[currentEx.id]);
      onCompleteExercise(currentEx.id, {
        clearMistake: mode === 'mistakes' && !wasMissedEarlier,
      });
    } else {
      onMistakeExercise(currentEx.id);
    }

    setStepsOutcome((prev) => ({ ...prev, [cursor]: outcome }));

    if (!outcome.isCorrect) {
      setRequeuedExIds((prev) => ({ ...prev, [currentEx.id]: true }));
      setQueue((prev) => {
        const alreadyAhead = prev
          .slice(cursor + 1)
          .some((item) => item.kind === 'exercise' && item.exerciseId === currentEx.id);
        if (alreadyAhead) return prev;
        const next = [...prev];
        const insertAt = Math.min(cursor + 3, next.length);
        next.splice(insertAt, 0, { kind: 'exercise', exerciseId: currentEx.id });
        return next;
      });
    }
  };

  const handleInstantChoice = (idx: number) => {
    if (
      !currentEx ||
      (currentEx.type !== 'choice' && currentEx.type !== 'dialogue') ||
      currentOutcome
    ) {
      return;
    }
    recordOutcome({ isCorrect: idx === currentEx.correctIndex, choiceIdx: idx });
  };

  const handleClozeTapBank = (bankIdx: number) => {
    if (currentOutcome || currentEx?.type !== 'cloze') return;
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
    if (currentOutcome) return;
    const next = [...clozeBankIndices];
    next[gapIdx] = null;
    setClozeBankIndices(next);
  };

  const handleBuilderTapBank = (bankIdx: number) => {
    if (currentOutcome || builderSelectedIndices.includes(bankIdx)) return;
    setBuilderSelectedIndices((prev) => [...prev, bankIdx]);
  };

  const handleBuilderRemoveToken = (pos: number) => {
    if (currentOutcome) return;
    setBuilderSelectedIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const handleMatchTapLeft = (leftIdx: number) => {
    if (currentOutcome) return;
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
    if (currentOutcome) return;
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
    if (!currentEx || currentOutcome) return false;
    switch (currentEx.type) {
      case 'choice':
      case 'dialogue':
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
      recordOutcome({
        isCorrect: userWords.every((w, i) => w === ex.answers[i]),
        clozeBankIndices: [...clozeBankIndices],
      });
    } else if (currentEx.type === 'builder') {
      const ex = currentEx as BuilderExercise;
      const userNorm = builderSelectedIndices
        .map((idx) => builderBank[idx])
        .join(' ')
        .trim()
        .toLowerCase();
      const accepted = [ex.correctTokens, ...(ex.altAccepted ?? [])];
      recordOutcome({
        isCorrect: accepted.some((seq) => seq.join(' ').trim().toLowerCase() === userNorm),
        builderSelectedIndices: [...builderSelectedIndices],
      });
    } else if (currentEx.type === 'match') {
      const ex = currentEx as MatchExercise;
      const isCorrect = ex.pairs.every((_, leftIdx) => {
        const r = matchPairs[leftIdx];
        return r !== undefined && matchRightOptions[r]?.origIdx === leftIdx;
      });
      recordOutcome({ isCorrect, matchPairs: { ...matchPairs } });
    }
  };

  const handlePrev = () => {
    if (cursor <= 0) return;
    stopSpeaking();
    setCursor((c) => c - 1);
  };

  const handleNext = () => {
    stopSpeaking();
    const nextCursor = cursor + 1;
    if (nextCursor >= queue.length) {
      if (mode === 'step' && step && !stepMarkedDone) {
        onCompleteStep(step.id);
        setStepMarkedDone(true);
      }
      setCursor(nextCursor);
      window.scrollTo({ top: 0 });
      return;
    }
    if (!stepsOutcome[nextCursor]) {
      resetDraftForRef(queue[nextCursor]);
    }
    setCursor(nextCursor);
    window.scrollTo({ top: 0 });
  };

  const progressPct =
    queue.length > 0
      ? Math.min(100, Math.round(((isFinished ? queue.length : cursor + (currentOutcome ? 1 : 0)) / queue.length) * 100))
      : 100;

  const isRetryStep = cursor >= initialQueue.length;
  const headerLabel = mode === 'step' && step ? step.badge : 'Ошибки';

  return (
    <div className="focus-shell">
      {/* Focused Distraction-Free Top Bar (Duolingo / Babbel) */}
      <header className="focus-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          aria-label="Выйти на главную"
        >
          <IconClose />
        </button>

        <div className="focus-progress-col">
          <div className="focus-progress-meta">
            <span>{headerLabel}</span>
            <span>
              {isFinished
                ? 'Готово'
                : isRetryStep
                  ? 'Повтор'
                  : `${cursor + 1} / ${initialQueue.length}`}
            </span>
          </div>
          <div className="progress-track focus-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => setHintOpen(true)}
          aria-label="Открыть шпаргалку по теме"
        >
          <IconQuestion />
        </button>
      </header>

      {/* Main Content */}
      <main className="focus-main">
        {isFinished ? (
          <div className="victory-card">
            <div className="victory-icon">
              <IconTrophy size={40} />
            </div>
            <h1 className="victory-title">
              {mode === 'step' && step ? `${step.badge} пройден!` : 'Ошибки разобраны!'}
            </h1>
            <p className="victory-sub">
              {mode === 'step' && step
                ? `Отличная работа: «${step.title}» в копилке.`
                : 'Ты закрепил(а) сложные задания. Так держать!'}
            </p>
            {(() => {
              const answered = Object.values(stepsOutcome);
              const okCount = answered.filter((o) => o.isCorrect).length;
              const acc = answered.length > 0 ? Math.round((okCount / answered.length) * 100) : 100;
              return (
                <div className="victory-stats">
                  <div className="victory-stat">
                    <span className="victory-stat-num">{okCount}/{answered.length}</span>
                    <span className="victory-stat-label">Верно</span>
                  </div>
                  <div className="victory-stat">
                    <span className="victory-stat-num">{acc}%</span>
                    <span className="victory-stat-label">Точность</span>
                  </div>
                </div>
              );
            })()}
            <div className="victory-actions">
              {nextStep && onStartNextStep && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onStartNextStep(nextStep.id)}
                >
                  <span>Дальше: {nextStep.badge}</span>
                  <IconArrowRight />
                </button>
              )}
              <button
                type="button"
                className={nextStep && onStartNextStep ? 'btn-secondary' : 'btn-primary'}
                onClick={onClose}
              >
                Вернуться к пути
              </button>
            </div>
          </div>
        ) : currentInsight ? (
          /* BITE-SIZED INSIGHT SCREEN (Babbel / Busuu style) */
          <article className={`insight-screen variant-${currentInsight.variant}`}>
            <div className="insight-badge-row">
              <span className={`insight-badge variant-${currentInsight.variant}`}>
                {currentInsight.variant === 'swiss' ? (
                  <SwissFlagBadge size={14} />
                ) : (
                  <IconLightbulb />
                )}
                <span>{currentInsight.badge}</span>
              </span>
            </div>

            <h1 className="insight-title">{currentInsight.title}</h1>

            <div className="insight-body">
              <FormattedText text={currentInsight.body} />
            </div>

            {currentInsight.examples && currentInsight.examples.length > 0 && (
              <div className="example-stack insight-examples">
                {currentInsight.examples.map((ex, i) => (
                  <div key={i} className="example-card">
                    <div className="example-main">
                      <div className="example-de">{ex.de}</div>
                      <div className="example-ru">{ex.ru}</div>
                    </div>
                    {canSpeak && (
                      <button
                        type="button"
                        className="speak-icon-btn"
                        onClick={() => speakGerman(ex.de)}
                        aria-label={`Озвучить: ${ex.de}`}
                      >
                        <IconSpeaker size={19} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </article>
        ) : currentEx ? (
          /* EXERCISE SCREEN */
          <article className="exercise-stage">
            <div className="exercise-stage-meta">
              <span className="stage-type-pill">{getTypeLabel(currentEx.type)}</span>
              {isRetryStep && <span className="stage-retry-pill">Повтор</span>}
            </div>

            {/* DIALOGUE (Berlitz / Babbel live chat bubbles!) */}
            {currentEx.type === 'dialogue' && (
              <>
                <div className="dialogue-situation">
                  <IconChat />
                  <span>{currentEx.situationRu}</span>
                </div>

                <div className="chat-bubble-incoming">
                  <div className="chat-bubble-top">
                    <span className="chat-speaker">{currentEx.speakerName}</span>
                    {canSpeak && (
                      <button
                        type="button"
                        className="speak-icon-btn speak-compact"
                        onClick={() => speakGerman(currentEx.speakerLineDe)}
                        aria-label="Озвучить реплику"
                      >
                        <IconSpeaker size={18} />
                      </button>
                    )}
                  </div>
                  <div className="chat-line-de">{currentEx.speakerLineDe}</div>
                  {currentEx.speakerLineRu && (
                    <div className="chat-line-ru">{currentEx.speakerLineRu}</div>
                  )}
                </div>

                <div className="dialogue-prompt-label">Выбери естественный ответ:</div>

                <div className="options-stack">
                  {currentEx.options.map((opt, idx) => {
                    const isChecked = Boolean(currentOutcome);
                    const isCorrectOpt = isChecked && idx === currentEx.correctIndex;
                    const isWrongOpt =
                      isChecked &&
                      idx === currentOutcome?.choiceIdx &&
                      idx !== currentEx.correctIndex;

                    let cls = 'option-btn';
                    if (isCorrectOpt) cls += ' correct';
                    else if (isWrongOpt) cls += ' wrong';

                    return (
                      <button
                        key={idx}
                        type="button"
                        className={cls}
                        onClick={() => handleInstantChoice(idx)}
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
            )}

            {/* CHOICE */}
            {currentEx.type === 'choice' && (
              <>
                {currentEx.contextDe ? (
                  <>
                    <div className="prompt-with-audio">
                      <h1 className="exercise-prompt exercise-prompt-de">
                        {currentEx.contextDe}
                      </h1>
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
                    <h1 className="exercise-prompt">{currentEx.promptRu}</h1>
                    {currentEx.hintRu && <p className="exercise-hint">{currentEx.hintRu}</p>}
                  </>
                )}

                <div className="options-stack">
                  {currentEx.options.map((opt, idx) => {
                    const isChecked = Boolean(currentOutcome);
                    const isCorrectOpt = isChecked && idx === currentEx.correctIndex;
                    const isWrongOpt =
                      isChecked &&
                      idx === currentOutcome?.choiceIdx &&
                      idx !== currentEx.correctIndex;

                    let cls = 'option-btn';
                    if (isCorrectOpt) cls += ' correct';
                    else if (isWrongOpt) cls += ' wrong';

                    return (
                      <button
                        key={idx}
                        type="button"
                        className={cls}
                        onClick={() => handleInstantChoice(idx)}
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
            )}

            {/* CLOZE */}
            {currentEx.type === 'cloze' && (
              <>
                <h1 className="exercise-prompt">{currentEx.promptRu}</h1>
                <div className="cloze-sentence">
                  {currentEx.parts.map((part, idx) => (
                    <span key={idx}>
                      {part}
                      {idx < currentEx.answers.length && (
                        <button
                          type="button"
                          className={`cloze-gap ${
                            activeClozeIndices[idx] !== null &&
                            activeClozeIndices[idx] !== undefined
                              ? 'filled'
                              : ''
                          } ${
                            currentOutcome
                              ? activeClozeIndices[idx] !== null &&
                                activeClozeIndices[idx] !== undefined &&
                                clozeBank[activeClozeIndices[idx]!] === currentEx.answers[idx]
                                ? 'correct'
                                : 'wrong'
                              : ''
                          }`}
                          onClick={() => handleClozeClearGap(idx)}
                          disabled={Boolean(currentOutcome)}
                        >
                          {activeClozeIndices[idx] !== null &&
                          activeClozeIndices[idx] !== undefined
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
                        disabled={Boolean(currentOutcome) || isUsed}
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
                <h1 className="exercise-prompt">{currentEx.promptRu}</h1>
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
                          currentOutcome
                            ? currentOutcome.isCorrect
                              ? 'correct'
                              : 'wrong'
                            : ''
                        }`}
                        onClick={() => handleBuilderRemoveToken(pos)}
                        disabled={Boolean(currentOutcome)}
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
                        disabled={Boolean(currentOutcome) || isUsed}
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
                <h1 className="exercise-prompt">{currentEx.promptRu}</h1>
                <p className="match-hint">Выбери карточку в любой колонке, затем пару к ней.</p>
                <div className="match-grid">
                  <div className="match-col">
                    {currentEx.pairs.map((pair, leftIdx) => {
                      const pairedRight = activeMatchPairs[leftIdx];
                      const isActive =
                        !currentOutcome &&
                        matchSelected?.side === 'left' &&
                        matchSelected.idx === leftIdx;
                      let cls = 'match-item';
                      if (currentOutcome) {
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
                          disabled={Boolean(currentOutcome)}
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
                        !currentOutcome &&
                        matchSelected?.side === 'right' &&
                        matchSelected.idx === rightDisplayIdx;

                      let cls = 'match-item';
                      if (currentOutcome) {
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
                          disabled={Boolean(currentOutcome)}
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
            {currentOutcome && (
              <div className={`feedback-box ${currentOutcome.isCorrect ? 'ok' : 'err'}`}>
                <div className="feedback-head">
                  {currentOutcome.isCorrect ? 'Правильно!' : 'Есть ошибка — разберём'}
                </div>

                {!currentOutcome.isCorrect && currentEx.type === 'cloze' && (
                  <div className="feedback-answer">
                    {currentEx.parts.map((part, idx) => (
                      <span key={idx}>
                        {part}
                        {idx < currentEx.answers.length && (
                          <span className="feedback-answer-highlight">
                            {currentEx.answers[idx]}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                {!currentOutcome.isCorrect && currentEx.type === 'builder' && (
                  <div className="feedback-answer">
                    Правильно: {currentEx.correctTokens.join(' ')}
                  </div>
                )}

                {!currentOutcome.isCorrect && currentEx.type === 'match' && (
                  <ul className="fmt-list feedback-pairs-list">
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
          </article>
        ) : null}
      </main>

      {/* Fixed Thumb-Zone Bottom Dock (zero tabbar conflict!) */}
      {!isFinished && (
        <footer className="focus-dock">
          <button
            type="button"
            className="btn-nav-back"
            onClick={handlePrev}
            disabled={cursor === 0}
          >
            <IconChevronLeft />
            <span>Назад</span>
          </button>

          {currentInsight ? (
            <button type="button" className="btn-primary btn-nav-next" onClick={handleNext}>
              <span>Понятно, дальше</span>
              <IconChevronRight />
            </button>
          ) : currentEx &&
            !currentOutcome &&
            currentEx.type !== 'choice' &&
            currentEx.type !== 'dialogue' ? (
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
              onClick={handleNext}
              disabled={!currentOutcome}
            >
              <span>{cursor + 1 >= queue.length ? 'Завершить' : 'Далее'}</span>
              <IconChevronRight />
            </button>
          )}
        </footer>
      )}

      {/* Contextual "?" Rule Bottom Sheet */}
      {hintOpen && hintTheorySection && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Шпаргалка по теме"
          onClick={() => setHintOpen(false)}
        >
          <div className="sheet-panel sheet-panel-tall" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="sheet-header">
              <h2 className="sheet-title">{hintTheorySection.badge}</h2>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setHintOpen(false)}
                aria-label="Закрыть шпаргалку"
              >
                <IconClose />
              </button>
            </div>
            <div className="sheet-scroll-body">
              <h3 className="guide-section-title">{hintTheorySection.title}</h3>
              <TheoryBlocksRenderer section={hintTheorySection} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
