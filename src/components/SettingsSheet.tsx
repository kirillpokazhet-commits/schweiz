import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  AppStorageState,
  CardDirection,
  DayCutoffHour,
  LessonData,
  SpeechEngine,
  SpeechLangPref,
  SpeechRate,
} from '../types/lesson';
import {
  getGermanVoices,
  type GermanVoiceOption,
  isSpeechSupported,
  isSystemSpeechSupported,
  speakGerman,
  stopSpeaking,
  subscribeVoicesChanged,
} from '../utils/speech';
import { getStudyDayKey } from '../utils/srs';
import { exportStorageJson, importStorageJson } from '../utils/storage';
import { IconClose, IconDownload, IconPlay, IconReset, IconUpload } from './Icons';

interface SettingsSheetProps {
  storage: AppStorageState;
  availableLessons: LessonData[];
  streakDays: number;
  totalActiveDays: number;
  ankiLearnedCount: number;
  ankiTotalCount: number;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportState: (nextState: AppStorageState) => void;
  onMarkBackupSaved: () => void;
  onResetAllAnki: () => void;
  onResetLessonAll: (lessonId: number) => void;
  onResetAllProgress: () => void;
}

const DAILY_LIMIT_OPTIONS = [10, 15, 20, 30];

const SPEECH_ENGINE_OPTIONS: { value: SpeechEngine; label: string }[] = [
  { value: 'swiss', label: 'Встроенный (Katja)' },
  { value: 'system', label: 'Голос устройства' },
];

const SPEECH_LANG_OPTIONS: { value: SpeechLangPref; label: string; sample: string }[] = [
  { value: 'auto', label: 'Авто', sample: 'Grüezi! Ich wohne in der Schweiz.' },
  { value: 'de-CH', label: 'CH', sample: 'Grüezi! Ich fahre mit dem Velo auf das Amt.' },
  { value: 'de-DE', label: 'DE', sample: 'Guten Tag! Ich lerne jeden Tag Deutsch.' },
  { value: 'de-AT', label: 'AT', sample: 'Grüss Gott! Wie geht es Ihnen heute?' },
];

const SPEECH_RATE_OPTIONS: { value: SpeechRate; label: string }[] = [
  { value: 0.7, label: 'Медленно' },
  { value: 0.92, label: 'Обычно' },
  { value: 1.1, label: 'Быстро' },
];

const DIRECTION_OPTIONS: { value: CardDirection; label: string }[] = [
  { value: 'de-ru', label: 'DE → RU' },
  { value: 'ru-de', label: 'RU → DE' },
  { value: 'mixed', label: 'Смешанно' },
];

const CUTOFF_OPTIONS: { value: DayCutoffHour; label: string }[] = [
  { value: 0, label: '00:00' },
  { value: 3, label: '03:00' },
  { value: 5, label: '05:00' },
];

type ResetTarget =
  | { kind: 'anki' }
  | { kind: 'lesson'; lessonId: number }
  | { kind: 'all' };

function formatBackupDateRu(ts: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ts));
  } catch {
    return getStudyDayKey(ts);
  }
}

export function SettingsSheet({
  storage,
  availableLessons,
  streakDays,
  totalActiveDays,
  ankiLearnedCount,
  ankiTotalCount,
  onClose,
  onUpdateSettings,
  onImportState,
  onMarkBackupSaved,
  onResetAllAnki,
  onResetLessonAll,
  onResetAllProgress,
}: SettingsSheetProps) {
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingImportText, setPendingImportText] = useState<string | null>(null);
  const [pendingReset, setPendingReset] = useState<ResetTarget | null>(null);
  const [voices, setVoices] = useState<GermanVoiceOption[]>(() => getGermanVoices());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canSpeak = isSpeechSupported();
  const canSystemSpeak = isSystemSpeechSupported();
  const { settings } = storage;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!canSystemSpeak) return;
    setVoices(getGermanVoices());
    return subscribeVoicesChanged(() => {
      setVoices(getGermanVoices());
    });
  }, [canSystemSpeak]);

  const hasAnyProgress = useMemo(() => {
    if (Object.keys(storage.srsCards).length > 0) return true;
    if (Object.keys(storage.activityLog).length > 0) return true;
    return Object.values(storage.lessonProgress).some(
      (p) =>
        p.completedStepIds.length > 0 ||
        p.practiceCompletedIds.length > 0 ||
        p.knownWordIds.length > 0
    );
  }, [storage.srsCards, storage.activityLog, storage.lessonProgress]);

  const backupAgeDays = storage.lastBackupAt
    ? Math.floor((Date.now() - storage.lastBackupAt) / (24 * 60 * 60 * 1000))
    : null;
  const shouldRemindBackup =
    hasAnyProgress && (backupAgeDays === null || backupAgeDays >= 14);

  const sampleText =
    settings.speechEngine === 'swiss'
      ? 'Grüezi! Ich fahre mit dem Velo auf das Amt.'
      : (SPEECH_LANG_OPTIONS.find((o) => o.value === settings.speechLang)?.sample ??
        'Grüezi! Ich wohne in der Schweiz.');

  const handleTestSpeech = () => {
    speakGerman(sampleText, {
      engine: settings.speechEngine,
      lang: settings.speechLang,
      voiceURI: settings.speechVoiceURI,
      rate: settings.speechRate,
    });
  };

  const handleExport = () => {
    try {
      const now = Date.now();
      const nextStateForFile: AppStorageState = { ...storage, lastBackupAt: now };
      const json = exportStorageJson(nextStateForFile);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `schritte-a1-backup-${getStudyDayKey(now, settings.dayCutoffHour)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onMarkBackupSaved();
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
      JSON.parse(text);
      setPendingImportText(text);
      setBackupMsg(null);
    } catch {
      setBackupMsg({ kind: 'err', text: 'Файл повреждён или не является JSON.' });
    } finally {
      e.target.value = '';
    }
  };

  const confirmImport = () => {
    if (!pendingImportText) return;
    try {
      const restored = importStorageJson(pendingImportText);
      onImportState(restored);
      setPendingImportText(null);
      setBackupMsg({ kind: 'ok', text: 'Прогресс успешно восстановлен.' });
    } catch (err) {
      setPendingImportText(null);
      setBackupMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Файл повреждён или неверного формата.',
      });
    }
  };

  const confirmResetAction = () => {
    if (!pendingReset) return;
    if (pendingReset.kind === 'anki') {
      onResetAllAnki();
      setBackupMsg({ kind: 'ok', text: 'История общего Anki сброшена.' });
    } else if (pendingReset.kind === 'lesson') {
      onResetLessonAll(pendingReset.lessonId);
      setBackupMsg({
        kind: 'ok',
        text: `Прогресс Лекции ${pendingReset.lessonId} сброшен.`,
      });
    } else {
      onResetAllProgress();
      setBackupMsg({ kind: 'ok', text: 'Весь прогресс очищен (настройки сохранены).' });
    }
    setPendingReset(null);
  };

  const resetConfirmText = pendingReset
    ? pendingReset.kind === 'anki'
      ? 'Сбросить всю историю повторений во вкладке «Слова» (общий Anki)?'
      : pendingReset.kind === 'lesson'
        ? `Сбросить теорию, практику и слова Лекции ${pendingReset.lessonId}?`
        : 'Удалить весь прогресс по курсу? Настройки сохранятся.'
    : '';

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Настройки и прогресс"
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
    >
      <div className="sheet-panel sheet-panel-tall" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 className="sheet-title">Настройки и прогресс</h2>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Закрыть настройки"
          >
            <IconClose />
          </button>
        </div>

        <div className="sheet-scroll-body">
          {/* Compact progress summary */}
          <div className="settings-stats-grid" aria-label="Сводка прогресса">
            <div className="settings-stat-box">
              <span className="settings-stat-num">{streakDays}</span>
              <span className="settings-stat-label">Серия дней</span>
            </div>
            <div className="settings-stat-box">
              <span className="settings-stat-num">{totalActiveDays}</span>
              <span className="settings-stat-label">Дней занятий</span>
            </div>
            <div className="settings-stat-box">
              <span className="settings-stat-num">
                {ankiLearnedCount}/{ankiTotalCount}
              </span>
              <span className="settings-stat-label">Слов в Anki</span>
            </div>
          </div>

          {/* 1. SPEECH / TTS */}
          <section className="sheet-section">
            <div className="sheet-label">Озвучка</div>
            {!canSpeak ? (
              <p className="voice-warning">
                Этот браузер не поддерживает воспроизведение озвучки.
              </p>
            ) : (
              <>
                <div className="setting-sublabel" style={{ marginTop: 10 }}>
                  Голос
                </div>
                <div className="seg-grid-2">
                  {SPEECH_ENGINE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`limit-chip limit-chip-sm ${
                        settings.speechEngine === opt.value ? 'active' : ''
                      }`}
                      onClick={() => onUpdateSettings({ speechEngine: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {settings.speechEngine === 'swiss' ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ marginTop: 10 }}
                    onClick={handleTestSpeech}
                  >
                    <IconPlay size={14} />
                    <span>Проверить голос Katja</span>
                  </button>
                ) : !canSystemSpeak ? (
                  <p className="voice-warning" style={{ marginTop: 10 }}>
                    Этот браузер не поддерживает системный синтез речи.
                  </p>
                ) : (
                  <>
                    <div className="setting-sublabel" style={{ marginTop: 14 }}>
                      Регион немецкого
                    </div>
                    <div className="seg-grid-4">
                      {SPEECH_LANG_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`limit-chip ${settings.speechLang === opt.value ? 'active' : ''}`}
                          onClick={() =>
                            onUpdateSettings({ speechLang: opt.value, speechVoiceURI: null })
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="setting-sublabel" style={{ marginTop: 14 }}>
                      Голос устройства
                    </div>
                    {voices.length === 0 ? (
                      <p className="voice-warning">
                        В системе не найдены немецкие голоса (de). На iPhone: Настройки →
                        Универсальный доступ → Устный контент → Голоса → Немецкий. На Android:
                        Настройки → Синтез речи Google → Установить голосовые данные (Deutsch).
                      </p>
                    ) : (
                      <div className="voice-select-row">
                        <select
                          className="voice-select"
                          aria-label="Выбор голоса озвучки"
                          value={settings.speechVoiceURI ?? ''}
                          onChange={(e) => {
                            const val = e.target.value || null;
                            const picked = val ? voices.find((v) => v.voiceURI === val) : null;
                            const matchedLang: SpeechLangPref | undefined = picked
                              ? picked.lang.toLowerCase() === 'de-ch'
                                ? 'de-CH'
                                : picked.lang.toLowerCase() === 'de-de'
                                  ? 'de-DE'
                                  : picked.lang.toLowerCase() === 'de-at'
                                    ? 'de-AT'
                                    : undefined
                              : undefined;
                            onUpdateSettings({
                              speechVoiceURI: val,
                              ...(matchedLang ? { speechLang: matchedLang } : {}),
                            });
                          }}
                        >
                          <option value="">
                            Авто ({settings.speechLang === 'auto' ? 'CH → DE' : settings.speechLang})
                          </option>
                          {voices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              {v.name} ({v.lang})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="voice-test-btn"
                          onClick={handleTestSpeech}
                          aria-label="Проверить выбранный голос"
                        >
                          <IconPlay size={14} />
                          <span>Тест</span>
                        </button>
                      </div>
                    )}

                    {voices.length === 0 && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ marginTop: 10 }}
                        onClick={handleTestSpeech}
                      >
                        <IconPlay size={14} />
                        <span>Проверить озвучку</span>
                      </button>
                    )}
                  </>
                )}

                <div className="setting-sublabel" style={{ marginTop: 14 }}>
                  Скорость речи
                </div>
                <div className="seg-grid-3">
                  {SPEECH_RATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`limit-chip limit-chip-sm ${
                        settings.speechRate === opt.value ? 'active' : ''
                      }`}
                      onClick={() => onUpdateSettings({ speechRate: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="setting-row-toggle" style={{ marginTop: 14 }}>
                  <div className="setting-toggle-texts">
                    <span className="setting-toggle-title">Автоозвучка карточек</span>
                    <span className="setting-toggle-sub">
                      Произносить немецкое слово при показе и перевороте
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoSpeakCards}
                    className={`toggle-switch ${settings.autoSpeakCards ? 'on' : ''}`}
                    onClick={() =>
                      onUpdateSettings({ autoSpeakCards: !settings.autoSpeakCards })
                    }
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>
              </>
            )}
          </section>

          {/* 2. STUDY & CARDS */}
          <section className="sheet-section">
            <div className="sheet-label">Карточки и ритм</div>

            <div className="setting-sublabel" style={{ marginTop: 10 }}>
              Новых слов в день (общий Anki)
            </div>
            <p className="sheet-hint">
              Действует только во вкладке «Слова». Карточки внутри лекций без лимита.
            </p>
            <div className="seg-grid-4">
              {DAILY_LIMIT_OPTIONS.map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`limit-chip ${settings.dailyNewLimit === num ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ dailyNewLimit: num })}
                >
                  {num}
                </button>
              ))}
            </div>

            <div className="setting-sublabel" style={{ marginTop: 16 }}>
              Направление карточек
            </div>
            <div className="seg-grid-3" style={{ marginTop: 6 }}>
              {DIRECTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`limit-chip limit-chip-sm ${
                    settings.cardDirection === opt.value ? 'active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ cardDirection: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="setting-row-toggle" style={{ marginTop: 14 }}>
              <div className="setting-toggle-texts">
                <span className="setting-toggle-title">Скрывать артикль до ответа</span>
                <span className="setting-toggle-sub">
                  Тренируй род (der / die / das) до переворота карточки
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.hideArticleOnFront}
                className={`toggle-switch ${settings.hideArticleOnFront ? 'on' : ''}`}
                onClick={() =>
                  onUpdateSettings({ hideArticleOnFront: !settings.hideArticleOnFront })
                }
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="setting-row-toggle">
              <div className="setting-toggle-texts">
                <span className="setting-toggle-title">Подсвечивать род цветом</span>
                <span className="setting-toggle-sub">
                  <span className="art-swatch der">der</span> ·{' '}
                  <span className="art-swatch die">die</span> ·{' '}
                  <span className="art-swatch das">das</span> на карточках и в словаре
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.colorizeArticles}
                className={`toggle-switch ${settings.colorizeArticles ? 'on' : ''}`}
                onClick={() =>
                  onUpdateSettings({ colorizeArticles: !settings.colorizeArticles })
                }
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            <div className="setting-sublabel" style={{ marginTop: 16 }}>
              Начало учебного дня
            </div>
            <p className="sheet-hint">
              Если занимаешься после полуночи, выбери 03:00 или 05:00 — ночной заход не разорвёт серию.
            </p>
            <div className="seg-grid-3">
              {CUTOFF_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`limit-chip ${settings.dayCutoffHour === opt.value ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ dayCutoffHour: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 3. BACKUP & RESET */}
          <section className="sheet-section">
            <div className="sheet-label">Резервная копия и сброс</div>
            <p className="sheet-hint">
              {storage.lastBackupAt
                ? `Последняя копия: ${formatBackupDateRu(storage.lastBackupAt)}.`
                : 'Резервная копия ещё не сохранялась.'}
              {shouldRemindBackup &&
                ' Сохрани JSON-файл, чтобы не потерять прогресс при смене телефона.'}
            </p>

            <div className="backup-actions">
              <button type="button" className="btn-secondary" onClick={handleExport}>
                <IconDownload />
                <span>Скачать резервную копию</span>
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

            {pendingImportText && (
              <div className="reset-confirm-bar" style={{ marginTop: 12 }}>
                <span>Данные из файла заменят текущий прогресс. Продолжить?</span>
                <div className="confirm-bar-actions">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => setPendingImportText(null)}
                  >
                    Отмена
                  </button>
                  <button type="button" className="btn-danger-sm" onClick={confirmImport}>
                    Заменить
                  </button>
                </div>
              </div>
            )}

            <div className="setting-sublabel" style={{ marginTop: 16 }}>
              Точечный сброс прогресса
            </div>
            <div className="reset-pills-row">
              <button
                type="button"
                className="reset-target-btn"
                onClick={() => setPendingReset({ kind: 'anki' })}
              >
                <IconReset />
                <span>Общий Anki</span>
              </button>
              {availableLessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  className="reset-target-btn"
                  onClick={() => setPendingReset({ kind: 'lesson', lessonId: lesson.id })}
                >
                  <IconReset />
                  <span>Лекция {lesson.id}</span>
                </button>
              ))}
              <button
                type="button"
                className="reset-target-btn danger"
                onClick={() => setPendingReset({ kind: 'all' })}
              >
                <IconReset />
                <span>Всё</span>
              </button>
            </div>

            {pendingReset && (
              <div className="reset-confirm-bar" style={{ marginTop: 10 }}>
                <span>{resetConfirmText}</span>
                <div className="confirm-bar-actions">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => setPendingReset(null)}
                  >
                    Отмена
                  </button>
                  <button type="button" className="btn-danger-sm" onClick={confirmResetAction}>
                    Сбросить
                  </button>
                </div>
              </div>
            )}

            {backupMsg && <p className={`backup-status ${backupMsg.kind}`}>{backupMsg.text}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
