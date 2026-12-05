import { useMemo, useState } from 'react';
import type { AppSettings, SrsState } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { isSpeechSupported, speakGerman } from '../utils/speech';
import { computeDeckStats, computeStrengthStats } from '../utils/srs';
import { BannerArtwork } from './BannerArtwork';
import {
  IconCards,
  IconPlay,
  IconSearch,
  IconSpeaker,
  SwissFlagBadge,
} from './Icons';

interface WordsHubViewProps {
  globalCards: GlobalFlashcard[];
  activeLessonId: number;
  srsCards: Record<string, SrsState>;
  introducedTodayIds: string[];
  settings: AppSettings;
  dayTick: number;
  onStartWords: (mode: 'review' | 'all', lessonId?: number) => void;
}

type DictFilter = 'ALL' | 'SWISS' | 'WEAK' | 'Foto' | 'A' | 'B' | 'C' | 'D' | 'E';

export function WordsHubView({
  globalCards,
  activeLessonId,
  srsCards,
  introducedTodayIds,
  settings,
  dayTick,
  onStartWords,
}: WordsHubViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DictFilter>('ALL');
  const [lessonScope, setLessonScope] = useState<'ALL' | number>(activeLessonId);
  const canSpeak = isSpeechSupported();

  const availableLessonIds = useMemo(() => {
    const ids = new Set<number>();
    for (const c of globalCards) ids.add(c.lessonId);
    return [...ids].sort((a, b) => a - b);
  }, [globalCards]);

  const effectiveScope =
    lessonScope !== 'ALL' && !availableLessonIds.includes(lessonScope) ? 'ALL' : lessonScope;

  const scopedCards = useMemo(() => {
    if (effectiveScope === 'ALL') return globalCards;
    return globalCards.filter((c) => c.lessonId === effectiveScope);
  }, [globalCards, effectiveScope]);

  const hasSectionE = useMemo(
    () => scopedCards.some((c) => c.section === 'E'),
    [scopedCards]
  );

  const stats = useMemo(
    () =>
      computeDeckStats(scopedCards, srsCards, {
        dailyNewLimit: settings.dailyNewLimit,
        introducedTodayIds,
      }),
    [scopedCards, srsCards, settings.dailyNewLimit, introducedTodayIds, dayTick]
  );

  const strength = useMemo(
    () => computeStrengthStats(scopedCards, srsCards),
    [scopedCards, srsCards]
  );

  const activeFilter: DictFilter = filter === 'E' && !hasSectionE ? 'ALL' : filter;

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

  const totalSafe = Math.max(1, strength.total);
  const strongPct = (strength.strongCount / totalSafe) * 100;
  const learningPct = (strength.learningCount / totalSafe) * 100;
  const weakPct = (strength.weakCount / totalSafe) * 100;

  return (
    <div className="page-stack">
      {/* Spaced-repetition Hero Banner (no "Anki" jargon) */}
      <section className="hero-banner accent-emerald">
        <BannerArtwork />
        <div className="hero-banner-top">
          <div className="hero-banner-meta">
            <span className="hero-pill">
              <IconCards />
              <span>Умное повторение</span>
            </span>
            <span className="hero-pill">лимит {settings.dailyNewLimit}/день</span>
          </div>
          <h1 className="hero-title">Тренировка слов</h1>
          <p className="hero-subtitle">
            {stats.dueTodayTotal > 0
              ? `На сегодня готово ${stats.dueTodayTotal} слов. Учим короткими раундами с озвучкой.`
              : `Все слова на сегодня повторены! В запасе ещё ${stats.unseenCount} новых.`}
          </p>
        </div>

        <div className="words-banner-actions">
          <button
            type="button"
            className="hero-cta-btn"
            onClick={() =>
              onStartWords('review', effectiveScope === 'ALL' ? undefined : effectiveScope)
            }
            disabled={scopedCards.length === 0}
          >
            <span className="hero-cta-main">
              <IconPlay size={16} />
              <span>
                {stats.dueTodayTotal > 0
                  ? `Учить слова (${stats.dueTodayTotal})`
                  : 'Открыть повторение'}
              </span>
            </span>
            <span className="hero-cta-time">~3 мин</span>
          </button>

          <button
            type="button"
            className="hero-secondary-btn"
            onClick={() =>
              onStartWords('all', effectiveScope === 'ALL' ? undefined : effectiveScope)
            }
            disabled={scopedCards.length === 0}
          >
            Свободно полистать все ({scopedCards.length})
          </button>
        </div>
      </section>

      {availableLessonIds.length > 1 && (
        <div className="chip-scroller" aria-label="Фильтр по лекции">
          <button
            type="button"
            className={`filter-chip ${effectiveScope === 'ALL' ? 'active' : ''}`}
            onClick={() => setLessonScope('ALL')}
          >
            Все лекции ({globalCards.length})
          </button>
          {availableLessonIds.map((lid) => (
            <button
              key={lid}
              type="button"
              className={`filter-chip ${effectiveScope === lid ? 'active' : ''}`}
              onClick={() => setLessonScope(lid)}
            >
              Lektion {lid}
            </button>
          ))}
        </div>
      )}

      {/* Memory Strength Card */}
      <section className="card-block" aria-label="Прочность памяти">
        <div className="card-block-head">
          <h2 className="card-block-title">Прочность памяти</h2>
          <span className="card-block-meta">{strength.total} слов</span>
        </div>

        <div className="strength-bar" aria-hidden="true">
          {strongPct > 0 && (
            <div className="strength-seg strong" style={{ width: `${strongPct}%` }} />
          )}
          {learningPct > 0 && (
            <div className="strength-seg learning" style={{ width: `${learningPct}%` }} />
          )}
          {weakPct > 0 && (
            <div className="strength-seg weak" style={{ width: `${weakPct}%` }} />
          )}
        </div>

        <div className="strength-legend">
          <div className="strength-item">
            <span className="str-dot strong" />
            <span className="str-name">Знаю</span>
            <span className="str-val">{strength.strongCount}</span>
          </div>
          <div className="strength-item">
            <span className="str-dot learning" />
            <span className="str-name">Учу</span>
            <span className="str-val">{strength.learningCount}</span>
          </div>
          <div className="strength-item">
            <span className="str-dot weak" />
            <span className="str-name">Слабые</span>
            <span className="str-val">{strength.weakCount}</span>
          </div>
          <div className="strength-item">
            <span className="str-dot unseen" />
            <span className="str-name">Новые</span>
            <span className="str-val">{strength.newCount}</span>
          </div>
        </div>
      </section>

      {/* Searchable Dictionary */}
      <section className="card-block" aria-label="Словарь урока">
        <div className="card-block-head">
          <h2 className="card-block-title">Словарь (Lernwortschatz)</h2>
          <span className="card-block-meta">{filteredDict.length}</span>
        </div>

        <label className="search-field">
          <IconSearch />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти слово (DE или RU)…"
            aria-label="Поиск по словарю"
          />
        </label>

        <div className="chip-scroller">
          {(
            [
              ['ALL', 'Все'],
              ['SWISS', 'Швейцария CH'],
              ['WEAK', 'Слабые'],
              ['Foto', 'История'],
              ['A', 'Раздел A'],
              ['B', 'Раздел B'],
              ['C', 'Раздел C'],
              ['D', 'Раздел D'],
              ...(hasSectionE ? ([['E', 'Раздел E']] as [DictFilter, string][]) : []),
            ] as [DictFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-chip ${activeFilter === key ? 'active' : ''}`}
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
              const st = srsCards[card.id];
              const statusCls = !st
                ? 'unseen'
                : st.reps === 0
                  ? 'weak'
                  : st.reps >= 2 || st.intervalDays >= 4
                    ? 'strong'
                    : 'learning';
              const speakText = `${
                card.article && card.article !== 'die (Pl.)' ? `${card.article} ` : ''
              }${card.word}`;

              return (
                <div key={card.id} className="dict-row">
                  <span className={`str-dot ${statusCls}`} aria-hidden="true" />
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
                      <span className="dict-word">{card.word}</span>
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
