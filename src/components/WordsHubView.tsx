import { useMemo, useState } from 'react';
import type { AppSettings, SrsState } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { computeDeckStats } from '../utils/srs';
import { IconPlay, IconSearch, IconSpeaker, SwissFlagBadge } from './Icons';

interface WordsHubViewProps {
  globalCards: GlobalFlashcard[];
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onStartWords: (mode: 'review' | 'all', lessonId?: number) => void;
}

type LessonScope = 'ALL' | 'A1.1' | 'A1.2' | number;
type DictFilter = 'ALL' | 'SWISS' | 'WEAK' | 'Foto' | 'A' | 'B' | 'C' | 'D' | 'E';

export function WordsHubView({
  globalCards,
  srsCards,
  introducedTodayIds,
  settings,
  dayTick,
  onStartWords,
}: WordsHubViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DictFilter>('ALL');
  const [lessonScope, setLessonScope] = useState<LessonScope>('ALL');
  const canSpeak = isSpeechSupported();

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

  const effectiveScope: LessonScope = useMemo(() => {
    if (typeof lessonScope === 'number') {
      return availableLessons.some((l) => l.id === lessonScope) ? lessonScope : 'ALL';
    }
    if ((lessonScope === 'A1.1' || lessonScope === 'A1.2') && !hasBothLevels) {
      return 'ALL';
    }
    return lessonScope;
  }, [lessonScope, availableLessons, hasBothLevels]);

  const scopedCards = useMemo(() => {
    if (effectiveScope === 'ALL') return globalCards;
    if (effectiveScope === 'A1.1' || effectiveScope === 'A1.2') {
      return globalCards.filter((c) => c.lessonLevel === effectiveScope);
    }
    return globalCards.filter((c) => c.lessonId === effectiveScope);
  }, [globalCards, effectiveScope]);

  const selectedLessonMeta =
    typeof effectiveScope === 'number'
      ? availableLessons.find((l) => l.id === effectiveScope)
      : undefined;

  const hasSectionE = useMemo(
    () => scopedCards.some((c) => c.section === 'E'),
    [scopedCards]
  );

  const activeFilter: DictFilter = filter === 'E' && !hasSectionE ? 'ALL' : filter;

  const stats = useMemo(
    () =>
      computeDeckStats(scopedCards, srsCards, {
        dailyNewLimit: settings.dailyNewLimit,
        introducedTodayIds,
      }),
    [scopedCards, srsCards, settings.dailyNewLimit, introducedTodayIds, dayTick]
  );

  const filteredDict = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedCards.filter((card) => {
      if (activeFilter === 'SWISS' && !card.isSwiss) return false;
      if (activeFilter === 'WEAK') {
        const st = srsCards[card.id];
        if (!st || st.reps > 0) return false;
      }
      if (
        (activeFilter === 'Foto' ||
          activeFilter === 'A' ||
          activeFilter === 'B' ||
          activeFilter === 'C' ||
          activeFilter === 'D' ||
          activeFilter === 'E') &&
        card.section !== activeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        card.word.toLowerCase().includes(q) ||
        card.translationRu.toLowerCase().includes(q)
      );
    });
  }, [scopedCards, srsCards, activeFilter, query]);

  const sessionLessonId = typeof effectiveScope === 'number' ? effectiveScope : undefined;

  return (
    <div className="page-stack">
      {/* Equal Lesson Scope Selector (scales smoothly up to 14 lessons) */}
      {availableLessons.length > 1 && (
        <div className="chip-scroller" aria-label="Фильтр слов по лекции">
          <button
            type="button"
            className={`filter-chip ${effectiveScope === 'ALL' ? 'active' : ''}`}
            onClick={() => setLessonScope('ALL')}
          >
            Все ({globalCards.length})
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

      {/* Clean Spaced-Repetition Launch Card */}
      <section className="card-block" aria-label="Повторение слов">
        <div className="words-hero-head">
          <div className="words-hero-texts">
            <h1 className="words-hero-title">
              {selectedLessonMeta
                ? `Lektion ${selectedLessonMeta.id} · ${selectedLessonMeta.titleDe}`
                : effectiveScope === 'A1.1' || effectiveScope === 'A1.2'
                  ? `Слова · ${effectiveScope}`
                  : 'Повторение слов'}
            </h1>
            <p className="words-hero-sub">
              {stats.dueTodayTotal > 0
                ? `На сегодня готово ${stats.dueTodayTotal} слов · короткие раунды`
                : `На сегодня всё повторено · в запасе ${stats.unseenCount} новых`}
            </p>
          </div>
          <span className="words-limit-pill">{settings.dailyNewLimit}/день</span>
        </div>

        <div className="hub-actions-stack">
          <button
            type="button"
            className="btn-primary btn-brand"
            onClick={() => onStartWords('review', sessionLessonId)}
            disabled={scopedCards.length === 0}
          >
            <IconPlay size={16} />
            <span>
              {stats.dueTodayTotal > 0
                ? `Учить слова (${stats.dueTodayTotal})`
                : 'Открыть повторение'}
            </span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => onStartWords('all', sessionLessonId)}
            disabled={scopedCards.length === 0}
          >
            Полистать все ({scopedCards.length})
          </button>
        </div>
      </section>

      {/* Searchable Dictionary Card */}
      <section className="card-block" aria-label="Словарь">
        <label className="search-field">
          <IconSearch />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти слово (DE или RU)…"
            aria-label="Поиск по словарю"
          />
          <span className="search-count">{filteredDict.length}</span>
        </label>

        <div className="chip-scroller">
          {(
            [
              ['ALL', 'Все'],
              ['SWISS', 'CH'],
              ['WEAK', 'Слабые'],
              ['Foto', 'История'],
              ['A', 'A'],
              ['B', 'B'],
              ['C', 'C'],
              ['D', 'D'],
              ...(hasSectionE ? ([['E', 'E']] as [DictFilter, string][]) : []),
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
          <p className="empty-inline">Ничего не найдено по этому фильтру.</p>
        ) : (
          <div className="dict-list">
            {filteredDict.map((card) => {
              const speakText = `${
                card.article && card.article !== 'die (Pl.)' ? `${card.article} ` : ''
              }${card.word}`;

              return (
                <div key={card.id} className="dict-row">
                  <div className="dict-main">
                    <div className="dict-de-line">
                      {card.article && (
                        <span
                          className={`dict-art ${
                            card.article === 'der'
                              ? 'der'
                              : card.article === 'das'
                                ? 'das'
                                : 'die'
                          }`}
                        >
                          {card.article}
                        </span>
                      )}
                      <span className="dict-word" lang="de">{card.word}</span>
                      {card.wordNote && <span className="dict-note">{card.wordNote}</span>}
                      {card.isSwiss && <SwissFlagBadge size={13} />}
                    </div>
                    <div className="dict-ru">{card.translationRu}</div>
                  </div>
                  {canSpeak && (
                    <button
                      type="button"
                      className="speak-icon-btn"
                      onClick={() => speakGerman(speakText)}
                      aria-label={`Озвучить ${speakText}`}
                    >
                      <IconSpeaker size={19} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
