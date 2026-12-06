import { useMemo, useState } from 'react';
import type { CardSection, LessonData } from '../types/lesson';
import { useUi } from '../utils/i18n';
import { formatCardSpeechText } from '../utils/speech';
import {
  IconArrowLeft,
  IconCheck,
  IconClose,
  IconPlay,
  IconReset,
  IconSearch,
  SwissFlagBadge,
} from './Icons';
import { SpeakButton } from './SpeakButton';

interface LessonWordsViewProps {
  lesson: LessonData;
  knownWordIds: string[];
  colorizeArticles: boolean;
  onBack: () => void;
  onStartStudy: () => void;
  onStartBrowse: () => void;
  onResetLessonWords: () => void;
}

type LessonDictFilter = 'ALL' | 'UNLEARNED' | 'SWISS' | CardSection;

const SECTION_ORDER: CardSection[] = ['Foto', 'A', 'B', 'C', 'D', 'E'];

/**
 * Independent per-lesson vocabulary screen (`#/lesson/N/words`).
 * Has its own dictionary + flashcard study progress completely decoupled from Global Anki.
 */
export function LessonWordsView({
  lesson,
  knownWordIds,
  colorizeArticles,
  onBack,
  onStartStudy,
  onStartBrowse,
  onResetLessonWords,
}: LessonWordsViewProps) {
  const { t } = useUi();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LessonDictFilter>('ALL');
  const [confirmReset, setConfirmReset] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const knownSet = useMemo(() => new Set(knownWordIds), [knownWordIds]);
  const knownCount = useMemo(
    () => lesson.cards.filter((c) => knownSet.has(c.id)).length,
    [lesson.cards, knownSet]
  );
  const remainingCount = lesson.cards.length - knownCount;
  const pct =
    lesson.cards.length > 0 ? Math.round((knownCount / lesson.cards.length) * 100) : 0;

  const availableSections = useMemo(() => {
    const present = new Set(lesson.cards.map((c) => c.section));
    return SECTION_ORDER.filter((sec) => present.has(sec));
  }, [lesson.cards]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lesson.cards.filter((card) => {
      if (filter === 'UNLEARNED' && knownSet.has(card.id)) return false;
      if (filter === 'SWISS' && !card.isSwiss) return false;
      if (SECTION_ORDER.includes(filter as CardSection) && card.section !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        card.word.toLowerCase().includes(q) ||
        card.translationRu.toLowerCase().includes(q) ||
        (card.wordNote?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [lesson.cards, filter, knownSet, query]);

  return (
    <div className="lesson-shell">
      <header className="lesson-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={onBack}
          aria-label={t.backToLesson}
        >
          <IconArrowLeft />
        </button>

        <div className="lesson-topbar-title lesson-topbar-centered">
          <span className="lesson-topbar-kicker">{t.lessonWordsHeader(lesson.id)}</span>
        </div>

        <span className="lesson-topbar-pct">{pct}%</span>
      </header>

      <main className="main-scroll">
        <div className="page-stack">
          {/* Launch Card for Lesson Flashcards */}
          <section className="card-block" aria-label={t.lessonCardsAria}>
            <div className="words-hero-head">
              <div className="words-hero-texts">
                <h1 className="words-hero-title" lang="de">
                  {lesson.titleDe}
                </h1>
                <p className="words-hero-sub">
                  {remainingCount > 0
                    ? t.lessonWordsProgress(knownCount, lesson.cards.length, remainingCount)
                    : t.lessonWordsAllDone(lesson.cards.length)}
                </p>
              </div>
              <span className="words-limit-pill">
                {knownCount}/{lesson.cards.length}
              </span>
            </div>

            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div className="hub-actions-stack">
              <button
                type="button"
                className="btn-primary"
                onClick={onStartStudy}
                disabled={lesson.cards.length === 0}
              >
                <IconPlay size={15} />
                <span>
                  {remainingCount > 0
                    ? t.studyCardsCount(remainingCount)
                    : t.repeatAllCards}
                </span>
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={onStartBrowse}
                disabled={lesson.cards.length === 0}
              >
                {t.browseAllCount(lesson.cards.length)}
              </button>
            </div>

            <p className="quiet-footnote">{t.lessonWordsFootnote}</p>
          </section>

          {/* Searchable Lesson Dictionary */}
          <section className="card-block" aria-label={t.lessonDictAria}>
            <label className="search-field">
              <IconSearch />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchLessonPlaceholder}
                aria-label={t.searchLessonAria}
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
              <span className="search-count">{filteredCards.length}</span>
            </label>

            <div className="chip-scroller">
              {(
                [
                  ['ALL', t.all],
                  ['UNLEARNED', t.filterLearn],
                  ['SWISS', 'CH'],
                  ...availableSections.map(
                    (sec) => [sec, t.sectionLabel(sec)] as [LessonDictFilter, string]
                  ),
                ] as [LessonDictFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-chip filter-chip-sm ${filter === key ? 'active' : ''}`}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredCards.length === 0 ? (
              <p className="empty-inline">{t.emptyFilterLesson}</p>
            ) : (
              <div className="dict-list">
                {filteredCards.map((card) => {
                  const isKnown = knownSet.has(card.id);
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
                                  !colorizeArticles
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
                            {isKnown && (
                              <span className="dict-known-mark" title={t.knownInLessonTitle}>
                                <IconCheck size={12} />
                              </span>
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
            )}
          </section>

          {knownCount > 0 && (
            <div className="practice-reset-row">
              {confirmReset ? (
                <div className="reset-confirm-bar">
                  <span>{t.resetLessonWordsConfirm(lesson.id)}</span>
                  <div className="confirm-bar-actions">
                    <button
                      type="button"
                      className="btn-ghost-sm"
                      onClick={() => setConfirmReset(false)}
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      className="btn-danger-sm"
                      onClick={() => {
                        onResetLessonWords();
                        setConfirmReset(false);
                      }}
                    >
                      {t.reset}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setConfirmReset(true)}
                >
                  <IconReset />
                  <span>{t.resetLessonWordsBtn(lesson.id)}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
