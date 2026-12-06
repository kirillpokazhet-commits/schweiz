import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { AppStorageState, LessonData, LessonsIndex } from '../types/lesson';
import { useUi } from '../utils/i18n';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { computeLessonMetrics } from '../utils/lessonMetrics';
import { formatCardSpeechText } from '../utils/speech';
import { getStudyDayKey } from '../utils/srs';
import { computeStreak } from '../utils/storage';
import { ProgressRing } from './BannerArtwork';
import {
  IconArrowUpRight,
  IconCheck,
  IconChevronRight,
  IconClose,
  IconLock,
  IconPlay,
  IconPractice,
  IconSearch,
  LessonTopicIcon,
  SwissFlagBadge,
} from './Icons';
import { SpeakButton } from './SpeakButton';

function getSwissGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Guten Morgen!';
  if (hour >= 12 && hour < 18) return 'Grüezi!';
  if (hour >= 18 && hour < 23) return 'Guten Abend!';
  return 'Gute Nacht!';
}

interface HomeViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  globalCards: GlobalFlashcard[];
  activeLesson: LessonData;
  failedLessonIds: number[];
  storage: AppStorageState;
  dayTick: number;
  streakOpen: boolean;
  onOpenLesson: (lessonId: number) => void;
  onStartStep: (lessonId: number, stepId: string) => void;
  onStartTopicPractice: (lessonId: number, topicId: string) => void;
  onOpenPractice: (lessonId: number) => void;
  onRetryLoad: () => void;
}

export function HomeView({
  index,
  availableLessons,
  globalCards,
  activeLesson,
  failedLessonIds,
  storage,
  dayTick,
  streakOpen,
  onOpenLesson,
  onStartStep,
  onStartTopicPractice,
  onOpenPractice,
  onRetryLoad,
}: HomeViewProps) {
  const { lang, t } = useUi();
  const [selectedLevel, setSelectedLevel] = useState<'A1.1' | 'A1.2'>(activeLesson.level);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    setSelectedLevel(activeLesson.level);
  }, [activeLesson.level]);

  const [greeting, setGreeting] = useState(() => getSwissGreeting());

  useEffect(() => {
    const refreshGreeting = () => setGreeting(getSwissGreeting());
    refreshGreeting();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshGreeting();
    };
    window.addEventListener('focus', refreshGreeting);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = window.setInterval(refreshGreeting, 5 * 60_000);
    return () => {
      window.removeEventListener('focus', refreshGreeting);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(timer);
    };
  }, [dayTick]);

  const streakInfo = useMemo(
    () => computeStreak(storage.activityLog, Date.now(), storage.settings.dayCutoffHour, lang),
    [storage.activityLog, storage.settings.dayCutoffHour, lang, dayTick]
  );

  const todayActivity = useMemo(() => {
    const key = getStudyDayKey(Date.now(), storage.settings.dayCutoffHour);
    return storage.activityLog[key] ?? { practice: 0, cards: 0, steps: 0 };
  }, [storage.activityLog, storage.settings.dayCutoffHour, dayTick]);

  const resumeInfo = useMemo(
    () => computeLessonMetrics(activeLesson, storage),
    [activeLesson, storage]
  );

  const levelLessons = useMemo(
    () => index.lessons.filter((meta) => meta.level === selectedLevel),
    [index.lessons, selectedLevel]
  );

  const openInLevel = useMemo(
    () => levelLessons.filter((m) => m.status === 'available' && availableLessons[m.id]),
    [levelLessons, availableLessons]
  );
  const soonInLevel = useMemo(
    () => levelLessons.filter((m) => m.status !== 'available' || !availableLessons[m.id]),
    [levelLessons, availableLessons]
  );

  const handleResume = () => {
    if (resumeInfo.nextStep) {
      onStartStep(activeLesson.id, resumeInfo.nextStep.id);
    } else {
      onOpenPractice(activeLesson.id);
    }
  };

  const trimmedQuery = deferredQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return null;
    const allLessons = Object.values(availableLessons).sort((a, b) => a.id - b.id);

    const topics: Array<{
      key: string;
      lessonId: number;
      level: 'A1.1' | 'A1.2';
      badge: string;
      title: string;
      stepId?: string;
      topicId?: string;
    }> = [];

    for (const lesson of allLessons) {
      const matchedStepIds = new Set<string>();
      for (const step of lesson.steps) {
        const hay = `${step.title} ${step.badge}`.toLowerCase();
        if (hay.includes(trimmedQuery)) {
          matchedStepIds.add(step.id);
          const linkedTopic = lesson.practiceTopics.find((pt) => pt.stepId === step.id);
          topics.push({
            key: `step-${lesson.id}-${step.id}`,
            lessonId: lesson.id,
            level: lesson.level,
            badge: `${t.lessonN(lesson.id)} · ${step.badge}`,
            title: step.title,
            stepId: step.id,
            topicId: linkedTopic?.id,
          });
        }
      }
      for (const pt of lesson.practiceTopics) {
        if (pt.stepId && matchedStepIds.has(pt.stepId)) continue;
        const hay = `${pt.title} ${pt.badge}`.toLowerCase();
        if (hay.includes(trimmedQuery)) {
          topics.push({
            key: `pt-${lesson.id}-${pt.id}`,
            lessonId: lesson.id,
            level: lesson.level,
            badge: `${t.lessonN(lesson.id)} · ${pt.badge}`,
            title: pt.title,
            stepId: pt.stepId,
            topicId: pt.id,
          });
        }
      }
    }

    const words = globalCards
      .filter(
        (c) =>
          c.word.toLowerCase().includes(trimmedQuery) ||
          c.translationRu.toLowerCase().includes(trimmedQuery) ||
          (c.wordNote?.toLowerCase().includes(trimmedQuery) ?? false)
      )
      .slice(0, 8);

    const lessons = index.lessons.filter((m) => {
      if (m.status !== 'available' || !availableLessons[m.id]) return false;
      const hay = `${m.titleDe} ${m.titleRu} ${m.subtitleRu}`.toLowerCase();
      return hay.includes(trimmedQuery);
    });

    return { topics: topics.slice(0, 8), words, lessons };
  }, [trimmedQuery, availableLessons, globalCards, index.lessons, t]);

  const hasAnyResults =
    searchResults !== null &&
    (searchResults.topics.length > 0 ||
      searchResults.words.length > 0 ||
      searchResults.lessons.length > 0);

  return (
    <div className="page-stack">
      {failedLessonIds.length > 0 && (
        <div className="retry-banner">
          <span>{t.failedLessonsBanner(failedLessonIds.join(', '))}</span>
          <button type="button" className="btn-ghost" onClick={onRetryLoad}>
            {t.retry}
          </button>
        </div>
      )}

      {/* 1. GREETING + OPTIONAL STREAK DRAWER + GLOBAL SEARCH + CONTINUE CARD */}
      <section className="home-hero-group" aria-label={t.homeHeroAria}>
        <div className="home-greeting-block">
          <h1 className="home-greeting-title" lang="de">
            {greeting}
          </h1>
        </div>

        {streakOpen && (
          <div className="week-drawer" aria-label={t.weekActivityAria}>
            <div className="week-strip">
              {streakInfo.weekDays.map((d) => (
                <div
                  key={d.key}
                  className={`week-day ${d.active ? 'active' : ''} ${d.isToday ? 'today' : ''}`}
                >
                  <span className="week-dot">{d.active ? <IconCheck size={12} /> : ''}</span>
                  <span className="week-label">{d.label}</span>
                </div>
              ))}
            </div>
            <p className={`week-drawer-note ${streakInfo.activeToday ? 'done' : ''}`}>
              {streakInfo.activeToday
                ? `${t.todayGoalDone} ✓`
                : todayActivity.practice > 0 || todayActivity.cards > 0
                  ? t.todayGoalProgress(todayActivity.practice, todayActivity.cards)
                  : t.weekRuleNote}
            </p>
          </div>
        )}

        <label className="search-field home-search-field">
          <IconSearch />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.homeSearchPlaceholder}
            aria-label={t.homeSearchAria}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchQuery('')}
              aria-label={t.clearSearchAria}
            >
              <IconClose />
            </button>
          )}
        </label>

        {!trimmedQuery && (
          <button type="button" className="continue-hero-card" onClick={handleResume}>
            <span className="resume-play-badge" aria-hidden="true">
              {resumeInfo.nextStep ? <IconPlay size={13} /> : <IconPractice />}
            </span>
            <span className="resume-row-body">
              <span className="resume-row-kicker">
                {resumeInfo.doneSteps === 0 && resumeInfo.practicePct === 0
                  ? t.startLabel
                  : t.continueLabel}
                {' · '}
                {t.lessonN(activeLesson.id)}
                {resumeInfo.nextStep ? ` · ${resumeInfo.nextStep.badge}` : ''}
              </span>
              <span className="resume-row-title">
                {resumeInfo.nextStep
                  ? resumeInfo.nextStep.title
                  : t.practicePct(resumeInfo.practicePct)}
              </span>
            </span>
            <span className="resume-row-arrow" aria-hidden="true">
              <IconArrowUpRight size={17} />
            </span>
          </button>
        )}
      </section>

      {/* SEARCH RESULTS (when query is active) */}
      {searchResults && (
        <section className="home-search-results" aria-label={t.homeSearchAria}>
          {!hasAnyResults && (
            <div className="card-block">
              <p className="empty-inline">{t.searchEmpty}</p>
            </div>
          )}

          {searchResults.topics.length > 0 && (
            <div className="card-block">
              <span className="quiet-kicker">{t.searchTopicsSection}</span>
              <div className="search-result-list">
                {searchResults.topics.map((item) => (
                  <div key={item.key} className="search-topic-row">
                    <div className="search-topic-meta">
                      <span className="search-topic-badge">
                        {item.badge} · {item.level}
                      </span>
                      <span className="search-topic-title">{item.title}</span>
                    </div>
                    <div className="search-topic-actions">
                      {item.stepId && (
                        <button
                          type="button"
                          className="btn-chip-action"
                          onClick={() => onStartStep(item.lessonId, item.stepId!)}
                        >
                          {t.openTheoryBtn}
                        </button>
                      )}
                      {item.topicId && (
                        <button
                          type="button"
                          className="btn-chip-action primary"
                          onClick={() => onStartTopicPractice(item.lessonId, item.topicId!)}
                        >
                          {t.openPracticeBtn}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {searchResults.words.length > 0 && (
            <div className="card-block">
              <span className="quiet-kicker">{t.searchWordsSection}</span>
              <div className="dict-list">
                {searchResults.words.map((card) => {
                  const speakText = formatCardSpeechText(card.article, card.word);
                  return (
                    <div key={card.id} className="dict-row-wrap">
                      <div className="dict-row">
                        <div className="dict-main">
                          <div className="dict-de-line">
                            {card.article && (
                              <span
                                className={`dict-art ${
                                  !storage.settings.colorizeArticles
                                    ? 'neutral'
                                    : card.article === 'der'
                                      ? 'der'
                                      : card.article === 'das'
                                        ? 'das'
                                        : 'die'
                                }`}
                              >
                                {card.article}
                              </span>
                            )}
                            <span className="dict-word" lang="de">
                              {card.word}
                            </span>
                            {card.wordNote && <span className="dict-note">{card.wordNote}</span>}
                            {card.isSwiss && <SwissFlagBadge size={13} />}
                            <span className="dict-lesson-tag">L{card.lessonId}</span>
                          </div>
                          <div className="dict-ru">{card.translationRu}</div>
                        </div>
                        <SpeakButton
                          text={speakText}
                          size={19}
                          ariaLabel={t.speakLabel(speakText)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {searchResults.lessons.length > 0 && (
            <div className="card-block">
              <span className="quiet-kicker">{t.searchLessonsSection}</span>
              <div className="search-result-list">
                {searchResults.lessons.map((meta) => (
                  <button
                    key={meta.id}
                    type="button"
                    className="search-lesson-row"
                    onClick={() => onOpenLesson(meta.id)}
                  >
                    <span className="search-topic-meta">
                      <span className="search-topic-badge">
                        {t.lessonN(meta.id)} · {meta.level}
                      </span>
                      <span className="search-topic-title" lang="de">
                        {meta.titleDe} — {meta.titleRu}
                      </span>
                    </span>
                    <IconChevronRight />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 2. LESSONS LIST WITH A1.1 / A1.2 SEGMENT SWITCH */}
      {!trimmedQuery && (
      <section className="lessons-section" aria-label={t.lessonsListAria}>
        <div className="segmented-control" role="tablist" aria-label={t.levelSwitchAria}>
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === 'A1.1'}
            className={`seg-btn ${selectedLevel === 'A1.1' ? 'active' : ''}`}
            onClick={() => setSelectedLevel('A1.1')}
          >
            A1.1 · 1–7
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selectedLevel === 'A1.2'}
            className={`seg-btn ${selectedLevel === 'A1.2' ? 'active' : ''}`}
            onClick={() => setSelectedLevel('A1.2')}
          >
            A1.2 · 8–14
          </button>
        </div>

        {openInLevel.length > 0 && (
          <div className="equal-lesson-list">
            {openInLevel.map((meta) => {
              const lesson = availableLessons[meta.id]!;
              const m = computeLessonMetrics(lesson, storage);
              const numLabel = String(meta.id).padStart(2, '0');
              const coverSrc = meta.coverImage ?? lesson.coverImage;
              const coverPos = meta.coverPosition ?? lesson.coverPosition ?? 'center';

              if (coverSrc) {
                return (
                  <button
                    key={meta.id}
                    type="button"
                    className="lesson-photo-card"
                    onClick={() => onOpenLesson(meta.id)}
                  >
                    <img
                      src={coverSrc}
                      alt=""
                      className="lesson-photo-img"
                      style={{ objectPosition: coverPos }}
                      loading="eager"
                      decoding="async"
                    />
                    <div className="lesson-photo-scrim" aria-hidden="true" />

                    <div className="lesson-photo-top">
                      <span className="lesson-photo-kicker">{t.lessonNPadded(numLabel)}</span>
                      <span className="lesson-pct-chip">{m.combinedPct}%</span>
                    </div>

                    <div className="lesson-photo-bottom">
                      <div className="lesson-photo-texts">
                        <span className="lesson-photo-de" lang="de">
                          {meta.titleDe}
                        </span>
                        <span className="lesson-photo-ru">{meta.titleRu}</span>
                      </div>
                    </div>

                    <div className="lesson-photo-bar" aria-hidden="true">
                      <div
                        className="lesson-photo-bar-fill"
                        style={{ width: `${m.combinedPct}%` }}
                      />
                    </div>
                  </button>
                );
              }

              return (
                <button
                  key={meta.id}
                  type="button"
                  className="lesson-peer-card"
                  onClick={() => onOpenLesson(meta.id)}
                >
                  <span className="lesson-num-badge">{numLabel}</span>

                  <span className="lesson-peer-body">
                    <span className="lesson-peer-de" lang="de">
                      {meta.titleDe}
                    </span>
                    <span className="lesson-peer-ru">{meta.titleRu}</span>
                    <span className="lesson-peer-meta">
                      {t.theoryPracticeMeta(m.doneSteps, m.totalSteps, m.practicePct)}
                    </span>
                  </span>

                  <span className="lesson-peer-right">
                    <ProgressRing percent={m.combinedPct} size={44} strokeWidth={4} />
                    <IconChevronRight />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {soonInLevel.length > 0 && (
          <div className="soon-grouped-card" aria-label={t.soonAria}>
            {soonInLevel.map((meta) => (
              <div key={meta.id} className="soon-grouped-row">
                <span className="soon-topic-icon" aria-hidden="true">
                  <LessonTopicIcon icon={meta.icon} size={19} />
                </span>
                <span className="soon-texts">
                  <span className="soon-title">
                    <span className="soon-num-inline">{String(meta.id).padStart(2, '0')}</span>
                    <span lang="de">{meta.titleDe}</span>
                  </span>
                  <span className="soon-sub">{meta.titleRu}</span>
                </span>
                <span className="soon-pill">
                  <IconLock />
                  <span>{t.soonLabel}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
      )}
    </div>
  );
}
