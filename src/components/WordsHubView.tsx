import { useMemo, useState } from 'react';
import type { AppSettings, CardSection, SrsState } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import type { WordsScope } from '../utils/router';
import { formatCardSpeechText, isSpeechSupported, speakGerman } from '../utils/speech';
import { computeDeckStats } from '../utils/srs';
import { IconPlay, IconSearch, IconSpeaker, SwissFlagBadge } from './Icons';

interface WordsHubViewProps {
  globalCards: GlobalFlashcard[];
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onStartWords: (mode: 'review' | 'all', scope: WordsScope) => void;
}

type DictFilter = 'ALL' | 'SWISS' | 'WEAK' | CardSection;

const SECTION_ORDER: CardSection[] = ['Foto', 'A', 'B', 'C', 'D', 'E'];
const SECTION_LABELS: Record<CardSection, string> = {
  Foto: 'История',
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
  E: 'E',
};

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
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DictFilter>('ALL');
  const [lessonScope, setLessonScope] = useState<WordsScope>('all');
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

  const filteredDict = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedCards.filter((card) => {
      if (activeFilter === 'SWISS' && !card.isSwiss) return false;
      if (activeFilter === 'WEAK') {
        const st = srsCards[card.id];
        if (!st || st.reps > 0) return false;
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
  }, [scopedCards, srsCards, activeFilter, query]);

  return (
    <div className="page-stack">
      {/* Scope Filter: Все / A1.1 / A1.2 / L8 / L9 */}
      {availableLessons.length > 1 && (
        <div className="chip-scroller" aria-label="Фильтр Anki по лекции">
          <button
            type="button"
            className={`filter-chip ${effectiveScope === 'all' ? 'active' : ''}`}
            onClick={() => setLessonScope('all')}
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

      {/* Global Anki Launch Card */}
      <section className="card-block" aria-label="Интервальное повторение Anki">
        <div className="words-hero-head">
          <div className="words-hero-texts">
            <span className="quiet-kicker">Интервальное повторение · Anki</span>
            <h1 className="words-hero-title">
              {selectedLessonMeta
                ? `Lektion ${selectedLessonMeta.id} · ${selectedLessonMeta.titleDe}`
                : effectiveScope === 'A1.1' || effectiveScope === 'A1.2'
                  ? `Слова · ${effectiveScope}`
                  : 'Все слова курса'}
            </h1>
            <p className="words-hero-sub">
              {stats.dueTodayTotal > 0
                ? `На сегодня готово ${stats.dueTodayTotal} слов · в памяти ${stats.learnedCount} из ${stats.total}`
                : `На сегодня всё повторено · в запасе ${stats.unseenCount} новых`}
            </p>
          </div>
          <span className="words-limit-pill">{settings.dailyNewLimit}/день</span>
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
                ? `Повторить слова (${stats.dueTodayTotal})`
                : 'Открыть повторение'}
            </span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => onStartWords('all', effectiveScope)}
            disabled={scopedCards.length === 0}
          >
            Полистать все ({scopedCards.length})
          </button>
        </div>

        <p className="quiet-footnote">
          Независимый график Anki · не связан со словами внутри лекций
        </p>
      </section>

      {/* Searchable Course Dictionary */}
      <section className="card-block" aria-label="Словарь курса">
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
              ['WEAK', 'Сложные'],
              ...availableSections.map(
                (sec) => [sec, SECTION_LABELS[sec]] as [DictFilter, string]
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
          <p className="empty-inline">Ничего не найдено по этому фильтру.</p>
        ) : (
          <div className="dict-list">
            {filteredDict.map((card) => {
              const speakText = formatCardSpeechText(card.article, card.word);

              return (
                <div key={card.id} className="dict-row">
                  <div className="dict-main">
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
