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
import { SwissVictoryBanner } from './BannerArtwork';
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
  IconXCircle,
  SwissFlagBadge,
} from './Icons';

interface StepRunnerViewProps {
  lesson: LessonData;
  mode: 'step' | 'practice' | 'practice-mistakes';
  step?: LearningStep;
  practiceTopicId?: string;
  practiceCompletedIds?: string[];
  practiceMistakenIds?: string[];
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

/**
 * Builds a fresh, varied practice queue:
 * - Deduplicates by exercise ID
 * - Shuffles within each exercise type using a session seed
 * - Interleaves exercise types (choice / cloze / builder / match / dialogue)
 *   and topics so consecutive exercises do not repeat the same format or topic.
 */
function buildVariedPracticeQueue(exercises: Exercise[], seedStr: string): Exercise[] {
  const seen = new Set<string>();
  const unique = exercises.filter((ex) => {
    if (seen.has(ex.id)) return false;
    seen.add(ex.id);
    return true;
  });

  const buckets = new Map<Exercise['type'], Exercise[]>();
  for (const ex of unique) {
    const list = buckets.get(ex.type) ?? [];
    list.push(ex);
    buckets.set(ex.type, list);
  }
  for (const [type, list] of buckets.entries()) {
    buckets.set(type, seededShuffle(list, `${seedStr}-${type}`));
  }

  const result: Exercise[] = [];
  let lastType: Exercise['type'] | null = null;
  let lastTopic: string | undefined;

  // First pass: guarantee an opening burst showing every available exercise type once
  const openingTypes = seededShuffle([...buckets.keys()], `${seedStr}-open`);
  for (const type of openingTypes) {
    const list = buckets.get(type);
    if (!list || list.length === 0) continue;
    const diffTopicIdx = list.findIndex((e) => e.practiceTopicId !== lastTopic);
    const pickIdx = diffTopicIdx !== -1 ? diffTopicIdx : 0;
    const [picked] = list.splice(pickIdx, 1);
    result.push(picked);
    lastType = picked.type;
    lastTopic = picked.practiceTopicId;
  }

  // Remaining items: always pick from the largest bucket whose type !== lastType
  while (result.length < unique.length) {
    const nonEmpty = [...buckets.entries()].filter(([, list]) => list.length > 0);
    if (nonEmpty.length === 0) break;

    const preferred = nonEmpty.filter(([type]) => type !== lastType);
    const candidates = preferred.length > 0 ? preferred : nonEmpty;
    candidates.sort((a, b) => b[1].length - a[1].length);

    const [, chosenList] = candidates[0];
    const diffTopicIdx = chosenList.findIndex((e) => e.practiceTopicId !== lastTopic);
    const pickIdx = diffTopicIdx !== -1 ? diffTopicIdx : 0;
    const [picked] = chosenList.splice(pickIdx, 1);
    result.push(picked);
    lastType = picked.type;
    lastTopic = picked.practiceTopicId;
  }

  return result;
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
  practiceTopicId,
  practiceCompletedIds = [],
  practiceMistakenIds = [],
  onClose,
  onCompleteExercise,
  onMistakeExercise,
  onCompleteStep,
  onStartNextStep,
}: StepRunnerViewProps) {
  const isPracticeMode = mode === 'practice' || mode === 'practice-mistakes';

  const exercisePool = useMemo(
    () => (isPracticeMode ? lesson.practiceExercises : lesson.exercises),
    [isPracticeMode, lesson.practiceExercises, lesson.exercises]
  );

  const exerciseMap = useMemo(() => {
    const map = new Map<string, Exercise>();
    for (const ex of exercisePool) map.set(ex.id, ex);
    return map;
  }, [exercisePool]);

  const insightMap = useMemo(() => {
    const map = new Map<string, StepInsight>();
    for (const ins of lesson.insights) map.set(ins.id, ins);
    return map;
  }, [lesson.insights]);

  // For full practice, calculate overall baseline so percentage reflects true progress
  const scopedPracticePool = useMemo(() => {
    if (!isPracticeMode) return [];
    if (mode === 'practice-mistakes') {
      const mSet = new Set(practiceMistakenIds);
      return lesson.practiceExercises.filter((e) => mSet.has(e.id));
    }
    if (practiceTopicId) {
      return lesson.practiceExercises.filter((e) => e.practiceTopicId === practiceTopicId);
    }
    return lesson.practiceExercises;
  }, [isPracticeMode, mode, practiceTopicId, practiceMistakenIds, lesson.practiceExercises]);

  const [nonce] = useState(() => Date.now());

  const { initialQueue, isReplayPractice } = useMemo(() => {
    if (mode === 'step' && step) return { initialQueue: step.items, isReplayPractice: false };
    const sessionSeed = `${nonce}-${lesson.id}-${practiceTopicId ?? 'all'}-${mode}`;
    if (mode === 'practice-mistakes') {
      const varied = buildVariedPracticeQueue(scopedPracticePool, sessionSeed);
      return {
        initialQueue: varied.map((e) => ({
          kind: 'exercise' as const,
          exerciseId: e.id,
        })),
        isReplayPractice: false,
      };
    }
    // Practice mode: run uncompleted exercises first (or replay full pool if already 100%),
    // interleaved by exercise type & topic so tasks stay varied and never feel repetitive.
    const doneSet = new Set(practiceCompletedIds);
    const pending = scopedPracticePool.filter((e) => !doneSet.has(e.id));
    const list = pending.length > 0 ? pending : scopedPracticePool;
    const varied = buildVariedPracticeQueue(list, sessionSeed);
    return {
      initialQueue: varied.map((e) => ({ kind: 'exercise' as const, exerciseId: e.id })),
      isReplayPractice: pending.length === 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [queue, setQueue] = useState<StepItemRef[]>(initialQueue);
  const [cursor, setCursor] = useState(0);
  const [stepsOutcome, setStepsOutcome] = useState<Record<number, CheckedStep>>({});
  const [requeuedExIds, setRequeuedExIds] = useState<Record<string, boolean>>({});
  const [stepMarkedDone, setStepMarkedDone] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [hintSectionId, setHintSectionId] = useState<string | null>(null);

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

  const defaultHintSectionId = useMemo(() => {
    if (step?.theorySectionId) return step.theorySectionId;
    if (currentEx?.practiceTopicId) {
      const pt = lesson.practiceTopics.find((t) => t.id === currentEx.practiceTopicId);
      if (pt) return pt.theorySectionId;
    }
    if (currentEx) {
      const st = lesson.steps.find((s) => s.id === currentEx.stepId);
      if (st) return st.theorySectionId;
    }
    return lesson.theory[0]?.id ?? '';
  }, [lesson.theory, lesson.steps, lesson.practiceTopics, step, currentEx]);

  const activeHintSection = useMemo(() => {
    const id = hintSectionId ?? defaultHintSectionId;
    return lesson.theory.find((t) => t.id === id) ?? lesson.theory[0];
  }, [lesson.theory, hintSectionId, defaultHintSectionId]);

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
        clearMistake: mode === 'practice-mistakes' && !wasMissedEarlier,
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

  // Compute progress percentage:
  // In Practice mode: STRICTLY percentage of the scoped practice pool (never shows total count!)
  const progressPct = useMemo(() => {
    if (mode === 'practice' && !isReplayPractice) {
      const total = scopedPracticePool.length;
      if (total === 0) return 100;
      const doneSet = new Set(practiceCompletedIds);
      const done = scopedPracticePool.filter((e) => doneSet.has(e.id)).length;
      return Math.min(100, Math.round((done / total) * 100));
    }
    if (mode === 'practice-mistakes' || (mode === 'practice' && isReplayPractice)) {
      if (initialQueue.length === 0) return 100;
      const solved = Object.values(stepsOutcome).filter((o) => o.isCorrect).length;
      return Math.min(100, Math.round((solved / initialQueue.length) * 100));
    }
    if (queue.length === 0) return 100;
    return Math.min(
      100,
      Math.round(((isFinished ? queue.length : cursor + (currentOutcome ? 1 : 0)) / queue.length) * 100)
    );
  }, [
    mode,
    isReplayPractice,
    scopedPracticePool,
    practiceCompletedIds,
    queue.length,
    stepsOutcome,
    initialQueue.length,
    isFinished,
    cursor,
    currentOutcome,
  ]);

  const isRetryStep = cursor >= initialQueue.length;

  const headerLabel = useMemo(() => {
    if (mode === 'step' && step) return step.badge;
    if (mode === 'practice-mistakes') return 'Работа над ошибками';
    if (practiceTopicId) {
      const t = lesson.practiceTopics.find((p) => p.id === practiceTopicId);
      if (t) return `Практика · ${t.badge}`;
    }
    return `Практика · Lektion ${lesson.id}`;
  }, [mode, step, practiceTopicId, lesson.practiceTopics, lesson.id]);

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
          aria-label="Выйти"
        >
          <IconClose />
        </button>

        <div className="focus-progress-col">
          <div className="focus-progress-meta">
            <span>{headerLabel}</span>
            <span>
              {isPracticeMode
                ? `${progressPct}%`
                : isFinished
                  ? '100%'
                  : `${progressPct}%`}
            </span>
          </div>
          <div className="progress-track focus-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            setHintSectionId(defaultHintSectionId);
            setHintOpen(true);
          }}
          aria-label="Подсмотреть шпаргалку"
          title="Шпаргалка по правилу"
        >
          <IconQuestion />
        </button>
      </header>

      <main className="focus-main">
        {isFinished ? (
          <div className="victory-card victory-card-photo">
            <SwissVictoryBanner
              badge={
                mode === 'step' && step
                  ? `${step.badge} · вершина пройдена`
                  : mode === 'practice-mistakes'
                    ? 'Ошибки закрыты'
                    : 'Практика · 100%'
              }
            />
            <div className="victory-card-body">
              <h1 className="victory-title">
                {mode === 'step' && step
                  ? `${step.badge} пройден!`
                  : mode === 'practice-mistakes'
                    ? 'Ошибки отработаны!'
                    : '100% — практика пройдена!'}
              </h1>
              <p className="victory-sub">
                {mode === 'step' && step
                  ? `Ты разобрал(а) теорию и закрепил(а) тему «${step.title}».`
                  : mode === 'practice-mistakes'
                    ? 'Сложные задания успешно закрыты. Отличная работа!'
                    : 'Все задания этого блока пройдены без пропусков.'}
              </p>
              {(() => {
                const answered = Object.values(stepsOutcome);
                const okCount = answered.filter((o) => o.isCorrect).length;
                const acc = answered.length > 0 ? Math.round((okCount / answered.length) * 100) : 100;
                return (
                  <div className="victory-stats">
                    <div className="victory-stat">
                      <span className="victory-stat-num">{progressPct}%</span>
                      <span className="victory-stat-label">Прогресс</span>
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
                    className="btn-primary btn-brand"
                    onClick={() => onStartNextStep(nextStep.id)}
                  >
                    <span>Дальше: {nextStep.badge}</span>
                    <IconArrowRight />
                  </button>
                )}
                <button
                  type="button"
                  className={nextStep && onStartNextStep ? 'btn-secondary' : 'btn-primary btn-brand'}
                  onClick={onClose}
                >
                  {isPracticeMode ? 'Вернуться в практику' : 'Вернуться в лекцию'}
                </button>
              </div>
            </div>
          </div>
        ) : currentInsight ? (
          /* RICH, CLEAR, HUMAN-FRIENDLY THEORY SCREEN */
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

            {currentInsight.table && (
              <>
                <div className="insight-divider" aria-hidden="true" />
                <div className="insight-table-box">
                  {currentInsight.table.caption && (
                    <div className="guide-subcaption">{currentInsight.table.caption}</div>
                  )}
                  <table className="guide-table">
                    <thead>
                      <tr>
                        {currentInsight.table.headers.map((head, hIdx) => (
                          <th key={hIdx}>{head}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {currentInsight.table.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx}>
                              <FormattedText text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {currentInsight.cards && currentInsight.cards.length > 0 && (
              <>
                <div className="insight-divider" aria-hidden="true" />
                <div className="guide-cards-stack">
                  {currentInsight.cards.map((card, cIdx) => (
                    <div key={cIdx} className="compare-card compare-card-white">
                      <div className="compare-card-head">
                        {card.badge && <span className="compare-badge">{card.badge}</span>}
                        <span className="compare-card-title">{card.title}</span>
                        {card.subtitle && (
                          <div className="compare-card-sub">{card.subtitle}</div>
                        )}
                      </div>
                      <div className="compare-items">
                        {card.lines.map((line, lIdx) => {
                          const [mainLine, ...subLines] = line.split('\n');
                          return (
                            <div key={lIdx} className="compare-item">
                              <div className="compare-item-main">
                                <FormattedText text={mainLine} />
                              </div>
                              {subLines.map((sub, sIdx) => (
                                <div key={sIdx} className="compare-item-note">
                                  <FormattedText text={sub} />
                                </div>
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {currentInsight.tip && (
              <div className="insight-tip-box">
                <div className="insight-tip-head">
                  {currentInsight.variant === 'swiss' ? (
                    <SwissFlagBadge size={15} />
                  ) : (
                    <IconLightbulb />
                  )}
                  <span className="insight-tip-title">{currentInsight.tip.title}</span>
                </div>
                <div className="insight-tip-text">
                  <FormattedText text={currentInsight.tip.text} />
                </div>
              </div>
            )}

            {currentInsight.examples && currentInsight.examples.length > 0 && (
              <div className="insight-examples-section">
                <div className="insight-section-divider">
                  <span>Примеры с озвучкой</span>
                </div>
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

      {/* Contextual "?" Cheat-Sheet Bottom Sheet (only accessible during Practice / Steps!) */}
      {hintOpen && activeHintSection && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Шпаргалка по лекции"
          onClick={() => setHintOpen(false)}
        >
          <div className="sheet-panel sheet-panel-tall" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="sheet-header">
              <h2 className="sheet-title">Шпаргалка · Lektion {lesson.id}</h2>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setHintOpen(false)}
                aria-label="Закрыть шпаргалку"
              >
                <IconClose />
              </button>
            </div>

            <div className="chip-scroller sheet-chips">
              {lesson.theory.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  className={`filter-chip ${sec.id === activeHintSection.id ? 'active' : ''}`}
                  onClick={() => setHintSectionId(sec.id)}
                >
                  {sec.badge}
                </button>
              ))}
            </div>

            <div className="sheet-scroll-body">
              <h3 className="guide-section-title">{activeHintSection.title}</h3>
              <TheoryBlocksRenderer section={activeHintSection} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
