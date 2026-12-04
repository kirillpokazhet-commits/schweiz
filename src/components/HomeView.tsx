import { useMemo, useRef, useState } from 'react';
import type { AppSettings, AppStorageState, LessonData, LessonsIndex } from '../types/lesson';
import type { GlobalFlashcard } from '../utils/lessonLoader';
import { computeDeckStats } from '../utils/srs';
import { exportStorageJson, importStorageJson } from '../utils/storage';
import {
  IconCards,
  IconChevronRight,
  IconClose,
  IconDownload,
  IconLock,
  IconSettings,
  IconUpload,
  SwissFlagBadge,
} from './Icons';

interface HomeViewProps {
  index: LessonsIndex;
  availableLessons: Record<number, LessonData>;
  failedLessonIds: number[];
  globalCards: GlobalFlashcard[];
  storage: AppStorageState;
  introducedTodayIds: string[];
  dayTick: number;
  onOpenLesson: (lessonId: number) => void;
  onOpenGlobalAnki: () => void;
  onRetryLoad: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportState: (nextState: AppStorageState) => void;
}

const DAILY_LIMIT_OPTIONS = [10, 15, 20, 30];

export function HomeView({
  index,
  availableLessons,
  failedLessonIds,
  globalCards,
  storage,
  introducedTodayIds,
  dayTick,
  onOpenLesson,
  onOpenGlobalAnki,
  onRetryLoad,
  onUpdateSettings,
  onImportState,
}: HomeViewProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const deckStats = useMemo(
    () =>
      computeDeckStats(globalCards, storage.srsCards, {
        dailyNewLimit: storage.settings.dailyNewLimit,
        introducedTodayIds,
      }),
    [globalCards, storage.srsCards, storage.settings.dailyNewLimit, introducedTodayIds, dayTick]
  );

  const handleExport = () => {
    try {
      const json = exportStorageJson(storage);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `schritte-a12-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupMsg({ kind: 'ok', text: 'Резервная копия сохранена в файл.' });
    } catch {
      setBackupMsg({ kind: 'err', text: 'Не удалось сохранить файл.' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = importStorageJson(text);
      onImportState(restored);
      setBackupMsg({ kind: 'ok', text: 'Прогресс успешно восстановлен!' });
    } catch (err) {
      setBackupMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Файл повреждён или неверного формата.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <header className="home-topbar">
        <div className="home-brand">
          <SwissFlagBadge size={20} />
          <div>
            <h1 className="home-brand-title">{index.courseTitle}</h1>
            <p className="home-brand-sub">Schweiz · Тренажёр и Anki</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            setBackupMsg(null);
            setSettingsOpen(true);
          }}
          aria-label="Настройки и резервная копия"
        >
          <IconSettings />
        </button>
      </header>

      <main className="main-scroll home-scroll">
        {failedLessonIds.length > 0 && (
          <div className="retry-banner">
            <span>Часть материалов не загрузилась (лекции: {failedLessonIds.join(', ')}).</span>
            <button type="button" className="btn-ghost" onClick={onRetryLoad}>
              Повторить
            </button>
          </div>
        )}

        {/* Compact Anki Hero Card */}
        <section className="anki-card" aria-label="Интервальное повторение слов">
          <div className="anki-card-head">
            <div className="anki-card-title-row">
              <IconCards />
              <h2 className="anki-card-title">Повторение слов · Anki</h2>
            </div>
            <span className="anki-limit-tag">
              лимит {storage.settings.dailyNewLimit}/день
            </span>
          </div>

          <div className="anki-stats-grid">
            <div className="anki-stat">
              <span className="anki-stat-num">{deckStats.dueTodayTotal}</span>
              <span className="anki-stat-label">На сегодня</span>
            </div>
            <div className="anki-stat">
              <span className="anki-stat-num">{deckStats.unseenCount}</span>
              <span className="anki-stat-label">Новых</span>
            </div>
            <div className="anki-stat">
              <span className="anki-stat-num">
                {deckStats.learnedCount}/{deckStats.total}
              </span>
              <span className="anki-stat-label">Изучено</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={onOpenGlobalAnki}
            disabled={deckStats.total === 0}
          >
            {deckStats.dueTodayTotal > 0
              ? `Учить слова (${deckStats.dueTodayTotal})`
              : 'На сегодня всё · Открыть колоду'}
          </button>
        </section>

        <div className="section-heading-row">
          <h2 className="section-heading">Лекции A1.2 (8–14)</h2>
          <span className="edition-caption">ss вместо ß</span>
        </div>

        <div className="lesson-list">
          {index.lessons.map((meta) => {
            const isAvailable = meta.status === 'available';
            const lesson = availableLessons[meta.id];
            const totalEx = lesson?.exercises.length ?? 0;
            const prog = storage.lessonProgress[meta.id];
            const completedCount = (prog?.completedExerciseIds ?? []).filter((id) =>
              lesson ? lesson.exercises.some((ex) => ex.id === id) : true
            ).length;
            const mistakeCount = (prog?.mistakenExerciseIds ?? []).filter((id) =>
              lesson ? lesson.exercises.some((ex) => ex.id === id) : false
            ).length;
            const pct = totalEx > 0 ? Math.round((completedCount / totalEx) * 100) : 0;

            const cardStats = lesson
              ? computeDeckStats(lesson.cards, storage.srsCards, {
                  dailyNewLimit: storage.settings.dailyNewLimit,
                  introducedTodayIds,
                })
              : null;

            if (!isAvailable) {
              return (
                <div key={meta.id} className="lesson-card soon" aria-disabled="true">
                  <div className="lesson-num">{meta.id}</div>
                  <div className="lesson-body">
                    <p className="lesson-title-de">{meta.titleDe}</p>
                    <p className="lesson-title-ru">{meta.titleRu}</p>
                  </div>
                  <span className="soon-badge">
                    <IconLock />
                    <span>Скоро</span>
                  </span>
                </div>
              );
            }

            return (
              <button
                key={meta.id}
                type="button"
                className="lesson-card available"
                onClick={() => onOpenLesson(meta.id)}
              >
                <div className="lesson-num">{meta.id}</div>
                <div className="lesson-body">
                  <p className="lesson-title-de">{meta.titleDe}</p>
                  <p className="lesson-title-ru">{meta.titleRu}</p>
                  <p className="lesson-subtitle-ru">{meta.subtitleRu}</p>
                  {lesson && (
                    <div className="lesson-progress-row">
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="lesson-progress-caption">
                        <span>Практика: {pct}%</span>
                        {mistakeCount > 0 && (
                          <span className="mistake-inline-pill">Ошибки: {mistakeCount}</span>
                        )}
                        {cardStats && (
                          <span>
                            Слова: {cardStats.learnedCount}/{cardStats.total}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <span className="chevron-icon">
                  <IconChevronRight />
                </span>
              </button>
            );
          })}
        </div>
      </main>

      {/* Settings & Progress Backup Bottom Sheet */}
      {settingsOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Настройки и резервная копия"
          onClick={() => setSettingsOpen(false)}
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <h2 className="sheet-title">Настройки и прогресс</h2>
              <button
                type="button"
                className="icon-circle-btn"
                onClick={() => setSettingsOpen(false)}
                aria-label="Закрыть настройки"
              >
                <IconClose />
              </button>
            </div>

            <div className="sheet-section">
              <div className="sheet-label">Новых слов Anki в день</div>
              <p className="sheet-hint">
                Учебный день обновляется в 04:00. Если захочешь больше, можно добавить +10 слов прямо в колоде.
              </p>
              <div className="limit-chips">
                {DAILY_LIMIT_OPTIONS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`limit-chip ${storage.settings.dailyNewLimit === num ? 'active' : ''}`}
                    onClick={() => onUpdateSettings({ dailyNewLimit: num })}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <div className="sheet-section">
              <div className="sheet-label">Резервная копия прогресса</div>
              <p className="sheet-hint">
                Сохрани файл JSON, чтобы не потерять историю Anki при смене телефона или чистке браузера.
              </p>
              <div className="backup-actions">
                <button type="button" className="btn-secondary" onClick={handleExport}>
                  <IconDownload />
                  <span>Скачать копию</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <IconUpload />
                  <span>Восстановить из файла</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  style={{ display: 'none' }}
                />
              </div>
              {backupMsg && (
                <p className={`backup-status ${backupMsg.kind}`}>{backupMsg.text}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
