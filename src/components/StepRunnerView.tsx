import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  BuilderExercise,
  ClozeExercise,
  Exercise,
  LearningStep,
  LessonData,
  LessonProgress,
  MatchExercise,
  StepInsight,
  StepItemRef,
} from '../types/lesson';
import { useUi } from '../utils/i18n';
import { getStepInsights } from '../utils/lessonMetrics';
import { stopSpeaking } from '../utils/speech';
import { ArticleCheatsheet, InsightArticle } from './ArticleBlocks';
import { SwissVictoryBanner } from './BannerArtwork';
import { FormattedText } from './FormattedText';
import {
  IconArrowLeft,
  IconArrowRight,
  IconChat,
  IconCheckCircle,
  IconCircleOutline,
  IconClose,
  IconQuestion,
  IconXCircle,
} from './Icons';
import { SpeakButton } from './SpeakButton';

interface StepRunnerViewProps {
  lesson: LessonData;
  allLessons?: LessonData[];
  lessonProgress?: Record<number, LessonProgress>;
  mode: 'step' | 'practice' | 'practice-mistakes';
  step?: LearningStep;
  practiceTopicId?: string;
  practiceCompletedIds?: string[];
  practiceMistakenIds?: string[];
  onClose: () => void;
  onCompleteExercise: (
    exerciseId: string,
    options?: { clearMistake?: boolean; lessonId?: number }
  ) => void;
  onMistakeExercise: (exerciseId: string, lessonId?: number) => void;
  onCompleteStep: (stepId: string) => void;
  onStartNextStep?: (nextStepId: string) => void;
}

type QueueItem = StepItemRef & { isRetry?: boolean };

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
 * Builds an interleaved practice queue across exercise formats and topics.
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

export function StepRunnerView({
  lesson,
  allLessons,
  lessonProgress,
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
  const { t } = useUi();
  const isPracticeMode = mode === 'practice' || mode === 'practice-mistakes';
  const isGlobalPractice = isPracticeMode && Boolean(allLessons && allLessons.length > 0);

  const sourceLessons = useMemo(
    () => (isGlobalPractice && allLessons ? allLessons : [lesson]),
    [isGlobalPractice, allLessons, lesson]
  );

  const lessonByExerciseId = useMemo(() => {
    const map = new Map<string, LessonData>();
    for (const l of sourceLessons) {
      const list = isPracticeMode ? l.practiceExercises : l.exercises;
      for (const ex of list) map.set(ex.id, l);
    }
    return map;
  }, [sourceLessons, isPracticeMode]);

  const exercisePool = useMemo(() => {
    if (!isPracticeMode) return lesson.exercises;
    return sourceLessons.flatMap((l) => l.practiceExercises);
  }, [isPracticeMode, lesson.exercises, sourceLessons]);

  const effectiveCompletedIds = useMemo(() => {
    if (isGlobalPractice && lessonProgress) {
      return sourceLessons.flatMap((l) => lessonProgress[l.id]?.practiceCompletedIds ?? []);
    }
    return practiceCompletedIds;
  }, [isGlobalPractice, lessonProgress, sourceLessons, practiceCompletedIds]);

  const effectiveMistakenIds = useMemo(() => {
    if (isGlobalPractice && lessonProgress) {
      return sourceLessons.flatMap((l) => lessonProgress[l.id]?.practiceMistakenIds ?? []);
    }
    return practiceMistakenIds;
  }, [isGlobalPractice, lessonProgress, sourceLessons, practiceMistakenIds]);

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

  const scopedPracticePool = useMemo(() => {
    if (!isPracticeMode) return [];
    if (mode === 'practice-mistakes') {
      const mSet = new Set(effectiveMistakenIds);
      return exercisePool.filter((e) => mSet.has(e.id));
    }
    if (practiceTopicId && !isGlobalPractice) {
      return exercisePool.filter((e) => e.practiceTopicId === practiceTopicId);
    }
    return exercisePool;
  }, [
    isPracticeMode,
    mode,
    effectiveMistakenIds,
    exercisePool,
    practiceTopicId,
    isGlobalPractice,
  ]);

  const [nonce] = useState(() => Date.now());

  const { initialQueue, isReplayPractice } = useMemo(() => {
    if (mode === 'step') {
      const validItems = (step?.items ?? []).filter((it) =>
        it.kind === 'insight' ? insightMap.has(it.insightId) : exerciseMap.has(it.exerciseId)
      );
      return {
        initialQueue: validItems.map((it) => ({ ...it, isRetry: false })),
        isReplayPractice: false,
      };
    }
    const sessionSeed = `${nonce}-${isGlobalPractice ? 'all' : lesson.id}-${practiceTopicId ?? 'all'}-${mode}`;
    if (mode === 'practice-mistakes') {
      const varied = buildVariedPracticeQueue(scopedPracticePool, sessionSeed);
      return {
        initialQueue: varied.map((e) => ({
          kind: 'exercise' as const,
          exerciseId: e.id,
          isRetry: false,
        })),
        isReplayPractice: false,
      };
    }
    const doneSet = new Set(effectiveCompletedIds);
    const pending = scopedPracticePool.filter((e) => !doneSet.has(e.id));
    const list = pending.length > 0 ? pending : scopedPracticePool;
    const varied = buildVariedPracticeQueue(list, sessionSeed);
    return {
      initialQueue: varied.map((e) => ({
        kind: 'exercise' as const,
        exerciseId: e.id,
        isRetry: false,
      })),
      isReplayPractice: pending.length === 0 && scopedPracticePool.length > 0,
    };
    // Build queue once per session mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [queue, setQueue] = useState<QueueItem[]>(initialQueue);
  const [cursor, setCursor] = useState(0);
  const [stepsOutcome, setStepsOutcome] = useState<Record<number, CheckedStep>>({});
  const [requeuedExIds, setRequeuedExIds] = useState<Record<string, boolean>>({});
  const [stepMarkedDone, setStepMarkedDone] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [hintTabId, setHintTabId] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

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

  const resetDraftForRef = (ref: QueueItem | undefined) => {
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

  const isEmptySession = initialQueue.length === 0;
  const isFinished = !isEmptySession && cursor >= queue.length;
  const currentRef = !isEmptySession && !isFinished ? queue[cursor] : undefined;
  const currentInsight =
    currentRef?.kind === 'insight' ? insightMap.get(currentRef.insightId) : undefined;
  const currentEx =
    currentRef?.kind === 'exercise' ? exerciseMap.get(currentRef.exerciseId) : undefined;
  const currentOutcome = stepsOutcome[cursor];
  const isRetryStep = Boolean(currentRef?.isRetry);

  useEffect(() => {
    if (!currentOutcome) return;
    const raf = window.requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [currentOutcome, cursor]);

  useEffect(() => {
    if (!hintOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHintOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hintOpen]);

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

  const activeLessonForCurrentEx =
    (currentEx ? lessonByExerciseId.get(currentEx.id) : undefined) ?? lesson;

  const defaultHintTabId = useMemo(() => {
    if (step) return step.id;
    if (currentEx?.practiceTopicId) {
      const pt = activeLessonForCurrentEx.practiceTopics.find(
        (t) => t.id === currentEx.practiceTopicId
      );
      if (pt) return pt.stepId;
    }
    if (currentEx?.stepId) return currentEx.stepId;
    return activeLessonForCurrentEx.steps[0]?.id ?? 'CHEAT';
  }, [activeLessonForCurrentEx, step, currentEx]);

  const effectiveHintTabId = hintTabId ?? defaultHintTabId;
  const activeHintStep = useMemo(
    () =>
      activeLessonForCurrentEx.steps.find((s) => s.id === effectiveHintTabId) ??
      activeLessonForCurrentEx.steps[0],
    [activeLessonForCurrentEx.steps, effectiveHintTabId]
  );

  const nextStep = useMemo(() => {
    if (mode !== 'step' || !step) return undefined;
    const idx = lesson.steps.findIndex((s) => s.id === step.id);
    return idx >= 0 && idx + 1 < lesson.steps.length ? lesson.steps[idx + 1] : undefined;
  }, [mode, step, lesson.steps]);

  const recordOutcome = (outcome: CheckedStep) => {
    if (!currentEx) return;
    const targetLessonId = lessonByExerciseId.get(currentEx.id)?.id ?? lesson.id;

    if (outcome.isCorrect) {
      const wasMissedEarlier = Boolean(requeuedExIds[currentEx.id]);
      onCompleteExercise(currentEx.id, {
        clearMistake: mode === 'practice-mistakes' ? true : !wasMissedEarlier,
        lessonId: targetLessonId,
      });
    } else {
      onMistakeExercise(currentEx.id, targetLessonId);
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
        next.splice(insertAt, 0, {
          kind: 'exercise',
          exerciseId: currentEx.id,
          isRetry: true,
        });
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
      const isCorrect = ex.pairs.every((pair, leftIdx) => {
        const r = matchPairs[leftIdx];
        if (r === undefined) return false;
        const chosen = matchRightOptions[r];
        return Boolean(chosen && (chosen.origIdx === leftIdx || chosen.text === pair.right));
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

  // Monotonic progress percentage (strictly % — never raw counts in Practice)
  const progressPct = useMemo(() => {
    if (isEmptySession) return 0;
    if (mode === 'practice' && !isReplayPractice) {
      const total = scopedPracticePool.length;
      if (total === 0) return 100;
      const doneSet = new Set(effectiveCompletedIds);
      const done = scopedPracticePool.filter((e) => doneSet.has(e.id)).length;
      return Math.min(100, Math.round((done / total) * 100));
    }
    if (mode === 'practice-mistakes' || (mode === 'practice' && isReplayPractice)) {
      const uniqueSolved = new Set<string>();
      for (const [idxStr, out] of Object.entries(stepsOutcome)) {
        const item = queue[Number(idxStr)];
        if (out.isCorrect && item?.kind === 'exercise') {
          uniqueSolved.add(item.exerciseId);
        }
      }
      return Math.min(100, Math.round((uniqueSolved.size / initialQueue.length) * 100));
    }
    // Step mode: count unique initial items completed/viewed so retries never push bar backwards
    if (isFinished) return 100;
    const completedUnique = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.kind === 'insight' && i < cursor) {
        completedUnique.add(`i:${item.insightId}`);
      } else if (item.kind === 'exercise' && stepsOutcome[i]?.isCorrect) {
        completedUnique.add(`e:${item.exerciseId}`);
      }
    }
    return Math.min(100, Math.round((completedUnique.size / initialQueue.length) * 100));
  }, [
    isEmptySession,
    mode,
    isReplayPractice,
    scopedPracticePool,
    effectiveCompletedIds,
    stepsOutcome,
    queue,
    initialQueue.length,
    isFinished,
    cursor,
  ]);

  const correctAudioDe = useMemo(() => {
    if (!currentEx) return '';
    if (currentEx.type === 'dialogue') {
      return currentEx.options[currentEx.correctIndex] ?? '';
    }
    if (currentEx.type === 'choice') {
      const ans = currentEx.options[currentEx.correctIndex] ?? '';
      if (currentEx.contextDe && /_{2,}/.test(currentEx.contextDe)) {
        return currentEx.contextDe.replace(/_{2,}/, ans);
      }
      return ans;
    }
    if (currentEx.type === 'cloze') {
      return currentEx.parts
        .map((part, i) => part + (i < currentEx.answers.length ? currentEx.answers[i] : ''))
        .join('');
    }
    if (currentEx.type === 'builder') {
      return currentEx.correctTokens.join(' ');
    }
    return '';
  }, [currentEx]);

  const headerLabel = useMemo(() => {
    if (mode === 'step' && step) return step.badge;
    if (mode === 'practice-mistakes') return t.practiceMistakesHeader;
    if (isGlobalPractice) {
      return currentEx
        ? t.practiceLessonHeader(activeLessonForCurrentEx.id)
        : t.practiceAllHeader;
    }
    if (practiceTopicId) {
      const topic = lesson.practiceTopics.find((p) => p.id === practiceTopicId);
      if (topic) return t.practiceTopicHeader(topic.badge);
    }
    return t.practiceLessonHeader(lesson.id);
  }, [
    mode,
    step,
    isGlobalPractice,
    currentEx,
    activeLessonForCurrentEx.id,
    practiceTopicId,
    lesson.practiceTopics,
    lesson.id,
    t,
  ]);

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
          aria-label={t.exit}
        >
          <IconClose />
        </button>

        <div className="focus-progress-col">
          <div className="focus-progress-meta">
            <span>{headerLabel}</span>
            <span>{isFinished ? '100%' : `${progressPct}%`}</span>
          </div>
          <div className="progress-track focus-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            setHintTabId(defaultHintTabId);
            setHintOpen(true);
          }}
          aria-label={t.openCheatsheetAria}
          title={t.openCheatsheetTitle}
        >
          <IconQuestion />
        </button>
      </header>

      <main className="focus-main">
        {isEmptySession ? (
          <div className="empty-state-card">
            <h1 className="victory-title">
              {mode === 'practice-mistakes' ? t.noMistakesTitle : t.noExercisesTitle}
            </h1>
            <p className="victory-sub">
              {mode === 'practice-mistakes' ? t.noMistakesSub : t.noExercisesSub}
            </p>
            <button type="button" className="btn-primary" onClick={onClose}>
              {isPracticeMode ? t.backToPractice : t.backToLesson}
            </button>
          </div>
        ) : isFinished ? (
          <div className="victory-card victory-card-photo">
            <SwissVictoryBanner
              badge={
                mode === 'step' && step
                  ? t.stepPassedBadge(step.badge)
                  : mode === 'practice-mistakes'
                    ? t.mistakesClosedBadge
                    : t.practice100Badge
              }
            />
            <div className="victory-card-body">
              <h1 className="victory-title">
                {mode === 'step' && step
                  ? t.stepPassedTitle(step.badge)
                  : mode === 'practice-mistakes'
                    ? t.mistakesWorkedTitle
                    : t.practice100Title}
              </h1>
              <p className="victory-sub">
                {mode === 'step' && step
                  ? t.stepPassedSub(step.title)
                  : mode === 'practice-mistakes'
                    ? t.mistakesWorkedSub
                    : t.practice100Sub}
              </p>
              {(() => {
                const answered = Object.values(stepsOutcome);
                const okCount = answered.filter((o) => o.isCorrect).length;
                const acc = answered.length > 0 ? Math.round((okCount / answered.length) * 100) : 100;
                return (
                  <div className="victory-stats">
                    <div className="victory-stat">
                      <span className="victory-stat-num">100%</span>
                      <span className="victory-stat-label">{t.progressLabel}</span>
                    </div>
                    <div className="victory-stat">
                      <span className="victory-stat-num">{acc}%</span>
                      <span className="victory-stat-label">{t.accuracyLabel}</span>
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
                    <span>{t.nextStepBtn(nextStep.badge)}</span>
                    <IconArrowRight />
                  </button>
                )}
                <button
                  type="button"
                  className={nextStep && onStartNextStep ? 'btn-secondary' : 'btn-primary'}
                  onClick={onClose}
                >
                  {isPracticeMode ? t.backToPractice : t.backToLesson}
                </button>
              </div>
            </div>
          </div>
        ) : currentInsight ? (
          <InsightArticle insight={currentInsight} headingLevel="h1" showExamples={true} />
        ) : currentEx ? (
          <article className="exercise-stage">
            <div className="exercise-stage-meta">
              <span className="stage-type-pill">{t.exerciseTypeLabel(currentEx.type)}</span>
              {isRetryStep && <span className="stage-retry-pill">{t.retryBadge}</span>}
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
                    <SpeakButton
                      text={currentEx.speakerLineDe}
                      size={18}
                      ariaLabel={t.speakReplicaAria}
                    />
                  </div>
                  <div className="chat-line-de" lang="de">
                    {currentEx.speakerLineDe}
                  </div>
                  {currentEx.speakerLineRu && (
                    <div className="chat-line-ru">{currentEx.speakerLineRu}</div>
                  )}
                </div>

                <div className="dialogue-prompt-label">{t.chooseNaturalReply}</div>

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
                        <span className="option-text" lang="de">
                          {opt}
                        </span>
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
                      <h1 className="exercise-prompt exercise-prompt-de" lang="de">
                        {currentEx.contextDe}
                      </h1>
                      <SpeakButton
                        text={currentEx.contextDe}
                        size={19}
                        ariaLabel={t.speakSentenceAria}
                      />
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
                <div className="cloze-sentence" lang="de">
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

                <div className="chips-zone" aria-label={t.clozeBankAria}>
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

                <div className="builder-dropzone" aria-label={t.builderZoneAria}>
                  {activeBuilderIndices.length === 0 ? (
                    <span className="builder-placeholder">{t.builderPlaceholder}</span>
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

                <div className="chips-zone" aria-label={t.wordBankAria}>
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
                <p className="match-hint">{t.matchHint}</p>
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
                        const chosen = pairedRight !== undefined ? matchRightOptions[pairedRight] : undefined;
                        const ok = Boolean(
                          chosen && (chosen.origIdx === leftIdx || chosen.text === pair.right)
                        );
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
                        const ok =
                          ownerLeft !== null &&
                          (item.origIdx === ownerLeft ||
                            currentEx.pairs[ownerLeft]?.right === item.text);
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
              <div
                ref={feedbackRef}
                className={`feedback-box ${currentOutcome.isCorrect ? 'ok' : 'err'}`}
              >
                <div className="feedback-head-row">
                  <div className="feedback-head">
                    {currentOutcome.isCorrect ? t.feedbackCorrect : t.feedbackWrong}
                  </div>
                  {correctAudioDe && (
                    <SpeakButton
                      text={correctAudioDe}
                      size={18}
                      ariaLabel={t.speakCorrectAria}
                    />
                  )}
                </div>

                {!currentOutcome.isCorrect && currentEx.type === 'cloze' && (
                  <div className="feedback-answer" lang="de">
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
                  <div className="feedback-answer" lang="de">
                    {t.correctPrefix} {currentEx.correctTokens.join(' ')}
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

      {!isEmptySession && !isFinished && (
        <footer className="focus-dock">
          <button
            type="button"
            className="btn-nav-back"
            onClick={handlePrev}
            disabled={cursor === 0}
          >
            <IconArrowLeft size={17} />
            <span>{t.back}</span>
          </button>

          {currentInsight ? (
            <button type="button" className="btn-primary btn-nav-next" onClick={handleNext}>
              <span>{t.understoodNext}</span>
              <IconArrowRight size={17} />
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
              {t.check}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary btn-nav-next"
              onClick={handleNext}
              disabled={!currentOutcome}
            >
              <span>{cursor + 1 >= queue.length ? t.finish : t.next}</span>
              <IconArrowRight size={17} />
            </button>
          )}
        </footer>
      )}

      {/* Contextual "?" Cheat-Sheet Bottom Sheet (powered by single-source insights + cheatsheet) */}
      {hintOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.cheatsheetDialogAria}
          onClick={() => setHintOpen(false)}
        >
          <div className="sheet-panel sheet-panel-tall" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" aria-hidden="true" />
            <div className="sheet-header">
              <h2 className="sheet-title">{t.cheatsheetTitle(activeLessonForCurrentEx.id)}</h2>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setHintOpen(false)}
                aria-label={t.closeCheatsheetAria}
              >
                <IconClose />
              </button>
            </div>

            <div className="chip-scroller sheet-chips">
              {activeLessonForCurrentEx.steps.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  className={`filter-chip filter-chip-sm ${effectiveHintTabId === st.id ? 'active' : ''}`}
                  onClick={() => setHintTabId(st.id)}
                >
                  {st.badge}
                </button>
              ))}
              <button
                type="button"
                className={`filter-chip filter-chip-sm ${effectiveHintTabId === 'CHEAT' ? 'active' : ''}`}
                onClick={() => setHintTabId('CHEAT')}
              >
                {t.tenPhrases}
              </button>
            </div>

            <div className="sheet-scroll-body">
              {effectiveHintTabId === 'CHEAT' ? (
                <ArticleCheatsheet cheatsheet={activeLessonForCurrentEx.cheatsheet} />
              ) : activeHintStep ? (
                <div className="theory-chapter-insights">
                  {getStepInsights(activeLessonForCurrentEx, activeHintStep).map((ins) => (
                    <InsightArticle
                      key={ins.id}
                      insight={ins}
                      headingLevel="h3"
                      showExamples={false}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
