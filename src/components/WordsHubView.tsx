import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { AppSettings, CardSection, SrsState } from '../types/lesson';
import { useUi } from '../utils/i18n';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import type { WordsScope } from '../utils/router';
import { formatCardSpeechText } from '../utils/speech';
import { computeDeckStats } from '../utils/srs';
import { IconClose, IconPlay, IconSearch, SwissFlagBadge } from './Icons';
import { SpeakButton } from './SpeakButton';

interface WordsHubViewProps {
  globalCards: GlobalFlashcard[];
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onStartWords: (mode: 'review' | 'all' | 'weak', scope: WordsScope) => void;
}

type DictFilter = 'ALL' | 'SWISS' | 'WEAK' | CardSection;

const SECTION_ORDER: CardSection[] = ['Foto', 'A', 'B', 'C', 'D', 'E'];

/**
 * Global Anki (SM-2) vocabulary tab — completely independent from per-lesson word study.
 */
export function WordsHubView({
  globalCards,
  srsCards,
  introducedTodayIds,
  settings,
  dayTick,
  onStartWords,
}: WordsHubViewProps) {
  const { t } = useUi();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [filter, setFilter] = useState<DictFilter>('ALL');
  const [lessonScope, setLessonScope] = useState<WordsScope>('all');
  const [visibleCount, setVisibleCount] = useState(80);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const availableLessons = useMemo(() => {
    const map = new Map<number, { id: number; level: 'A1.1' | 'A1.2'; titleDe: string }>();
    for (const c of globalCards) {
      if (!map.has(c.lessonId)) {
        map.set(c.lessonId, { id: c.lessonId, level: c.lessonLevel, titleDe: c.lessonTitleDe });
      }
    }
    return [...map.values()].sort((a, b) => a.id - b.id);
  }, [globalCards]);

  const hasBothLevels = useMemo(() => {
    const levels = new Set(availableLessons.map((l) => l.level));
    return levels.has('A1.1') && levels.has('A1.2');
  }, [availableLessons]);

  const effectiveScope: WordsScope = useMemo(() => {
    if (typeof lessonScope === 'number') {
      return availableLessons.some((l) => l.id === lessonScope) ? lessonScope : 'all';
    }
    if ((lessonScope === 'A1.1' || lessonScope === 'A1.2') && !hasBothLevels) {
      return 'all';
    }
    return lessonScope;
  }, [lessonScope, availableLessons, hasBothLevels]);

  const scopedCards = useMemo(() => {
    if (effectiveScope === 'all') return globalCards;
    if (effectiveScope === 'A1.1' || effectiveScope === 'A1.2') {
      return globalCards.filter((c) => c.lessonLevel === effectiveScope);
    }
    return globalCards.filter((c) => c.lessonId === effectiveScope);
  }, [globalCards, effectiveScope]);

  const selectedLessonMeta =
    typeof effectiveScope === 'number'
      ? availableLessons.find((l) => l.id === effectiveScope)
      : undefined;

  const availableSections = useMemo(() => {
    const present = new Set(scopedCards.map((c) => c.section));
    return SECTION_ORDER.filter((sec) => present.has(sec));
  }, [scopedCards]);

  const activeFilter: DictFilter =
    SECTION_ORDER.includes(filter as CardSection) &&
    !availableSections.includes(filter as CardSection)
      ? 'ALL'
      : filter;

  const stats = useMemo(
    () =>
      computeDeckStats(scopedCards, srsCards, {
        dailyNewLimit: settings.dailyNewLimit,
        introducedTodayIds,
        cutoffHour: settings.dayCutoffHour,
      }),
    [
      scopedCards,
      srsCards,
      settings.dailyNewLimit,
      settings.dayCutoffHour,
      introducedTodayIds,
      dayTick,
    ]
  );

  const weakCount = useMemo(
    () =>
      scopedCards.filter((card) => {
        const st = srsCards[card.id];
        return Boolean(st && (st.reps === 0 || st.lapses > 0 || st.ease < 2.1));
      }).length,
    [scopedCards, srsCards]
  );

  const filteredDict = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return scopedCards.filter((card) => {
      if (activeFilter === 'SWISS' && !card.isSwiss) return false;
      if (activeFilter === 'WEAK') {
        const st = srsCards[card.id];
        if (!st || (st.reps > 0 && st.lapses === 0 && st.ease >= 2.1)) return false;
      }
      if (SECTION_ORDER.includes(activeFilter as CardSection) && card.section !== activeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        card.word.toLowerCase().includes(q) ||
        card.translationRu.toLowerCase().includes(q) ||
        (card.wordNote?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedCards, srsCards, activeFilter, deferredQuery]);

  useEffect(() => {
    setVisibleCount(80);
  }, [deferredQuery, activeFilter, effectiveScope]);

  const visibleDict = useMemo(
    () => filteredDict.slice(0, visibleCount),
    [filteredDict, visibleCount]
  );
  const showLessonTag = typeof effectiveScope !== 'number';

  return (
    <div className="page-stack">
      {/* Scope Filter: Все / A1.1 / A1.2 / L8 / L9 */}
      {availableLessons.length > 1 && (
        <div className="chip-scroller" aria-label={t.ankiScopeAria}>
          <button
            type="button"
            className={`filter-chip ${effectiveScope === 'all' ? 'active' : ''}`}
            onClick={() => setLessonScope('all')}
          >
            {t.allCount(globalCards.length)}
          </button>
          {hasBothLevels && (
            <>
              <button
                type="button"
                className={`filter-chip ${effectiveScope === 'A1.1' ? 'active' : ''}`}
                onClick={() => setLessonScope('A1.1')}
              >
                A1.1
              </button>
              <button
                type="button"
                className={`filter-chip ${effectiveScope === 'A1.2' ? 'active' : ''}`}
                onClick={() => setLessonScope('A1.2')}
              >
                A1.2
              </button>
            </>
          )}
          {availableLessons.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`filter-chip ${effectiveScope === l.id ? 'active' : ''}`}
              onClick={() => setLessonScope(l.id)}
            >
              L{l.id}
            </button>
          ))}
        </div>
      )}

      {/* Global Anki Launch Card */}
      <section className="card-block" aria-label={t.ankiHeroAria}>
        <div className="words-hero-head">
          <div className="words-hero-texts">
            <span className="quiet-kicker">{t.ankiKicker}</span>
            <h1 className="words-hero-title">
              {selectedLessonMeta
                ? `${t.lessonN(selectedLessonMeta.id)} · ${selectedLessonMeta.titleDe}`
                : effectiveScope === 'A1.1' || effectiveScope === 'A1.2'
                  ? t.wordsLevelTitle(effectiveScope)
                  : t.allCourseWordsTitle}
            </h1>
            <p className="words-hero-sub">
              {stats.dueTodayTotal > 0
                ? t.ankiDueSummary(stats.dueTodayTotal, stats.learnedCount, stats.total)
                : t.ankiDoneSummary(stats.unseenCount)}
            </p>
          </div>
          <span className="words-limit-pill">{t.perDay(settings.dailyNewLimit)}</span>
        </div>

        <div className="hub-actions-stack">
          <button
            type="button"
            className="btn-primary"
            onClick={() => onStartWords('review', effectiveScope)}
            disabled={scopedCards.length === 0}
          >
            <IconPlay size={15} />
            <span>
              {stats.dueTodayTotal > 0
                ? t.reviewWordsCount(stats.dueTodayTotal)
                : t.openReview}
            </span>
          </button>

          {weakCount > 0 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onStartWords('weak', effectiveScope)}
            >
              {t.reviewWeakCount(weakCount)}
            </button>
          )}

          <button
            type="button"
            className="btn-secondary"
            onClick={() => onStartWords('all', effectiveScope)}
            disabled={scopedCards.length === 0}
          >
            {t.browseAllCount(scopedCards.length)}
          </button>
        </div>

        <p className="quiet-footnote">{t.ankiFootnote}</p>
      </section>

      {/* Searchable Course Dictionary */}
      <section className="card-block" aria-label={t.courseDictAria}>
        <label className="search-field">
          <IconSearch />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchCoursePlaceholder}
            aria-label={t.searchCourseAria}
          />
          {query && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setQuery('')}
              aria-label={t.clearSearchAria}
            >
              <IconClose />
            </button>
          )}
          <span className="search-count">{filteredDict.length}</span>
        </label>

        <div className="chip-scroller">
          {(
            [
              ['ALL', t.all],
              ['SWISS', 'CH'],
              ['WEAK', t.filterWeak],
              ...availableSections.map(
                (sec) => [sec, t.sectionLabel(sec)] as [DictFilter, string]
              ),
            ] as [DictFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-chip filter-chip-sm ${activeFilter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredDict.length === 0 ? (
          <p className="empty-inline">{t.emptyFilterCourse}</p>
        ) : (
          <>
            <div className="dict-list">
              {visibleDict.map((card) => {
                const speakText = formatCardSpeechText(card.article, card.word);

                const isExpanded = expandedId === card.id;

                return (
                  <div key={card.id} className={`dict-row-wrap ${isExpanded ? 'expanded' : ''}`}>
                    <div className="dict-row">
                      <button
                        type="button"
                        className="dict-main dict-main-btn"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedId((cur) => (cur === card.id ? null : card.id))}
                      >
                        <div className="dict-de-line">
                          {card.article && (
                            <span
                              className={`dict-art ${
                                !settings.colorizeArticles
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
                          {showLessonTag && (
                            <span className="dict-lesson-tag">L{card.lessonId}</span>
                          )}
                        </div>
                        <div className="dict-ru">{card.translationRu}</div>
                      </button>
                      <SpeakButton text={speakText} size={19} ariaLabel={t.speakLabel(speakText)} />
                    </div>
                    {isExpanded && (
                      <div className="dict-example-box">
                        <div className="dict-example-texts">
                          <div className="dict-example-de" lang="de">
                            {card.exampleDe}
                          </div>
                          <div className="dict-example-ru">{card.exampleRu}</div>
                        </div>
                        <SpeakButton
                          text={card.exampleDe}
                          size={18}
                          ariaLabel={t.speakExampleAria(card.exampleDe)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {visibleDict.length < filteredDict.length && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setVisibleCount((c) => c + 80)}
              >
                {t.showMore(
                  Math.min(80, filteredDict.length - visibleDict.length),
                  filteredDict.length - visibleDict.length
                )}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
