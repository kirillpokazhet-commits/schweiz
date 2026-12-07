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
  UiLang,
} from '../types/lesson';
import { useUi } from '../utils/i18n';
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

const UI_LANG_OPTIONS: { value: UiLang; label: string; spanishLabel: string }[] = [
  { value: 'ru', label: 'Русский', spanishLabel: 'Ruso' },
  { value: 'uk', label: 'Українська', spanishLabel: 'Ucraniano' },
  { value: 'es', label: 'Español', spanishLabel: 'Español' },
];

const SPEECH_LANG_SAMPLES: Record<SpeechLangPref, string> = {
  auto: 'Grüezi! Ich wohne in der Schweiz.',
  'de-CH': 'Grüezi! Ich fahre mit dem Velo auf das Amt.',
  'de-DE': 'Guten Tag! Ich lerne jeden Tag Deutsch.',
  'de-AT': 'Grüss Gott! Wie geht es Ihnen heute?',
};

const CUTOFF_OPTIONS: { value: DayCutoffHour; label: string }[] = [
  { value: 0, label: '00:00' },
  { value: 3, label: '03:00' },
  { value: 5, label: '05:00' },
];

type ResetTarget =
  | { kind: 'anki' }
  | { kind: 'lesson'; lessonId: number }
  | { kind: 'all' };

function formatBackupDate(ts: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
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
  const { t } = useUi();
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingImportText, setPendingImportText] = useState<string | null>(null);
  const [pendingReset, setPendingReset] = useState<ResetTarget | null>(null);
  const [voices, setVoices] = useState<GermanVoiceOption[]>(() => getGermanVoices());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canSpeak = isSpeechSupported();
  const canSystemSpeak = isSystemSpeechSupported();
  const { settings } = storage;

  const speechEngineOptions: { value: SpeechEngine; label: string }[] = [
    { value: 'swiss', label: t.engineKatja },
    { value: 'system', label: t.engineSystem },
  ];

  const speechLangOptions: { value: SpeechLangPref; label: string }[] = [
    { value: 'auto', label: t.regionAuto },
    { value: 'de-CH', label: 'CH' },
    { value: 'de-DE', label: 'DE' },
    { value: 'de-AT', label: 'AT' },
  ];

  const speechRateOptions: { value: SpeechRate; label: string }[] = [
    { value: 0.7, label: t.rateSlow },
    { value: 0.92, label: t.rateNormal },
    { value: 1.1, label: t.rateFast },
  ];

  const langCode = settings.uiLang === 'es' ? 'ES' : settings.uiLang === 'uk' ? 'UK' : 'RU';
  const directionOptions: { value: CardDirection; label: string }[] = [
    { value: 'de-ru', label: `DE → ${langCode}` },
    { value: 'ru-de', label: `${langCode} → DE` },
    { value: 'mixed', label: t.dirMixed },
  ];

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
      : (SPEECH_LANG_SAMPLES[settings.speechLang] ?? 'Grüezi! Ich wohne in der Schweiz.');

  const handleTestSpeech = () => {
    speakGerman(sampleText, {
      engine: settings.speechEngine,
      lang: settings.speechLang,
      voiceURI: settings.speechVoiceURI,
      rate: settings.speechRate,
    });
  };

  const handleExport = async () => {
    try {
      const now = Date.now();
      const nextStateForFile: AppStorageState = { ...storage, lastBackupAt: now };
      const json = exportStorageJson(nextStateForFile);
      const filename = `schritte-a1-backup-${getStudyDayKey(now, settings.dayCutoffHour)}.json`;
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });

      if (typeof File === 'function' && typeof navigator !== 'undefined' && navigator.share) {
        const shareFile = new File([blob], filename, { type: 'application/json' });
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [shareFile] });
        if (canShareFiles) {
          try {
            await navigator.share({
              files: [shareFile],
              title: settings.uiLang === 'es' ? 'Copia de seguridad de Schritte Plus A1' : 'Schritte Plus A1 Backup',
            });
            onMarkBackupSaved();
            setBackupMsg({ kind: 'ok', text: t.msgBackupSaved });
            return;
          } catch (err) {
            if (err instanceof DOMException && err.name === 'AbortError') {
              return;
            }
            // Fall through to standard download if share fails
          }
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onMarkBackupSaved();
      setBackupMsg({ kind: 'ok', text: t.msgBackupSaved });
    } catch {
      setBackupMsg({ kind: 'err', text: t.msgBackupSaveErr });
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
      setBackupMsg({ kind: 'err', text: t.msgInvalidJson });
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
      setBackupMsg({ kind: 'ok', text: t.msgRestoreOk });
    } catch (err) {
      setPendingImportText(null);
      setBackupMsg({
        kind: 'err',
        text: settings.uiLang !== 'es' && err instanceof Error ? err.message : t.msgRestoreErr,
      });
    }
  };

  const confirmResetAction = () => {
    if (!pendingReset) return;
    if (pendingReset.kind === 'anki') {
      onResetAllAnki();
      setBackupMsg({ kind: 'ok', text: t.msgAnkiReset });
    } else if (pendingReset.kind === 'lesson') {
      onResetLessonAll(pendingReset.lessonId);
      setBackupMsg({
        kind: 'ok',
        text: t.msgLessonReset(pendingReset.lessonId),
      });
    } else {
      onResetAllProgress();
      setBackupMsg({ kind: 'ok', text: t.msgAllReset });
    }
    setPendingReset(null);
  };

  const resetConfirmText = pendingReset
    ? pendingReset.kind === 'anki'
      ? t.confirmResetAnki
      : pendingReset.kind === 'lesson'
        ? t.confirmResetLesson(pendingReset.lessonId)
        : t.confirmResetAll
    : '';

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsDialogAria}
      onClick={() => {
        stopSpeaking();
        onClose();
      }}
    >
      <div className="sheet-panel sheet-panel-tall" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 className="sheet-title">{t.settingsTitle}</h2>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label={t.closeSettingsAria}
          >
            <IconClose />
          </button>
        </div>

        <div className="sheet-scroll-body">
          {/* Compact progress summary */}
          <div className="settings-stats-grid" aria-label={t.progressSummaryAria}>
            <div className="settings-stat-box">
              <span className="settings-stat-num">{streakDays}</span>
              <span className="settings-stat-label">{t.statStreakDays}</span>
            </div>
            <div className="settings-stat-box">
              <span className="settings-stat-num">{totalActiveDays}</span>
              <span className="settings-stat-label">{t.statActiveDays}</span>
            </div>
            <div className="settings-stat-box">
              <span className="settings-stat-num">
                {ankiLearnedCount}/{ankiTotalCount}
              </span>
              <span className="settings-stat-label">{t.statAnkiWords}</span>
            </div>
          </div>

          {/* 0. UI LANGUAGE */}
          <section className="sheet-section">
            <div className="sheet-label">{t.sectionLanguage}</div>
            <div className="seg-grid-2" style={{ marginTop: 10 }}>
              {UI_LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`limit-chip limit-chip-sm ${
                    settings.uiLang === opt.value ? 'active' : ''
                  }`}
                  onClick={() => onUpdateSettings({ uiLang: opt.value })}
                >
                  {settings.uiLang === 'es' ? opt.spanishLabel : opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 1. SPEECH / TTS */}
          <section className="sheet-section">
            <div className="sheet-label">{t.sectionSpeech}</div>
            {!canSpeak ? (
              <p className="voice-warning">{t.speechUnsupported}</p>
            ) : (
              <>
                <div className="setting-sublabel" style={{ marginTop: 10 }}>
                  {t.voiceLabel}
                </div>
                <div className="seg-grid-2">
                  {speechEngineOptions.map((opt) => (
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
                    <span>{t.testKatjaBtn}</span>
                  </button>
                ) : !canSystemSpeak ? (
                  <p className="voice-warning" style={{ marginTop: 10 }}>
                    {t.systemSpeechUnsupported}
                  </p>
                ) : (
                  <>
                    <div className="setting-sublabel" style={{ marginTop: 14 }}>
                      {t.germanRegionLabel}
                    </div>
                    <div className="seg-grid-4">
                      {speechLangOptions.map((opt) => (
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
                      {t.deviceVoiceLabel}
                    </div>
                    {voices.length === 0 ? (
                      <p className="voice-warning">{t.noGermanVoicesWarning}</p>
                    ) : (
                      <div className="voice-select-row">
                        <select
                          className="voice-select"
                          aria-label={t.voiceSelectAria}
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
                          <option value="">{t.voiceAutoOption(settings.speechLang)}</option>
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
                          aria-label={t.testVoiceAria}
                        >
                          <IconPlay size={14} />
                          <span>{t.testVoiceBtn}</span>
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
                        <span>{t.testSpeechBtn}</span>
                      </button>
                    )}
                  </>
                )}

                <div className="setting-sublabel" style={{ marginTop: 14 }}>
                  {t.speechRateLabel}
                </div>
                <div className="seg-grid-3">
                  {speechRateOptions.map((opt) => (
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

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.autoSpeakCards}
                  className="setting-row-toggle"
                  style={{ marginTop: 14 }}
                  onClick={() =>
                    onUpdateSettings({ autoSpeakCards: !settings.autoSpeakCards })
                  }
                >
                  <span className="setting-toggle-texts">
                    <span className="setting-toggle-title">{t.autoSpeakTitle}</span>
                    <span className="setting-toggle-sub">{t.autoSpeakSub}</span>
                  </span>
                  <span
                    className={`toggle-switch ${settings.autoSpeakCards ? 'on' : ''}`}
                    aria-hidden="true"
                  >
                    <span className="toggle-thumb" />
                  </span>
                </button>
              </>
            )}
          </section>

          {/* 2. STUDY & CARDS */}
          <section className="sheet-section">
            <div className="sheet-label">{t.sectionCards}</div>

            <div className="setting-sublabel" style={{ marginTop: 10 }}>
              {t.dailyNewLimitLabel}
            </div>
            <p className="sheet-hint">{t.dailyNewLimitHint}</p>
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
              {t.cardDirectionLabel}
            </div>
            <div className="seg-grid-3" style={{ marginTop: 6 }}>
              {directionOptions.map((opt) => (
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

            <button
              type="button"
              role="switch"
              aria-checked={settings.hideArticleOnFront}
              className="setting-row-toggle"
              style={{ marginTop: 14 }}
              onClick={() =>
                onUpdateSettings({ hideArticleOnFront: !settings.hideArticleOnFront })
              }
            >
              <span className="setting-toggle-texts">
                <span className="setting-toggle-title">{t.hideArticleTitle}</span>
                <span className="setting-toggle-sub">{t.hideArticleSub}</span>
              </span>
              <span
                className={`toggle-switch ${settings.hideArticleOnFront ? 'on' : ''}`}
                aria-hidden="true"
              >
                <span className="toggle-thumb" />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={settings.colorizeArticles}
              className="setting-row-toggle"
              onClick={() =>
                onUpdateSettings({ colorizeArticles: !settings.colorizeArticles })
              }
            >
              <span className="setting-toggle-texts">
                <span className="setting-toggle-title">{t.colorizeArticlesTitle}</span>
                <span className="setting-toggle-sub">
                  <span className="art-swatch der">der</span> ·{' '}
                  <span className="art-swatch die">die</span> ·{' '}
                  <span className="art-swatch das">das</span> {t.colorizeArticlesSubSuffix}
                </span>
              </span>
              <span
                className={`toggle-switch ${settings.colorizeArticles ? 'on' : ''}`}
                aria-hidden="true"
              >
                <span className="toggle-thumb" />
              </span>
            </button>

            <div className="setting-sublabel" style={{ marginTop: 16 }}>
              {t.dayCutoffLabel}
            </div>
            <p className="sheet-hint">{t.dayCutoffHint}</p>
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
            <div className="sheet-label">{t.sectionBackup}</div>
            <p className="sheet-hint">
              {storage.lastBackupAt
                ? t.lastBackupLine(formatBackupDate(storage.lastBackupAt, t.dateLocale))
                : t.noBackupYet}
              {shouldRemindBackup && t.backupReminder}
            </p>

            <div className="backup-actions">
              <button type="button" className="btn-secondary" onClick={handleExport}>
                <IconDownload />
                <span>{t.downloadBackupBtn}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                <IconUpload />
                <span>{t.restoreBackupBtn}</span>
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
                <span>{t.importConfirmText}</span>
                <div className="confirm-bar-actions">
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={() => setPendingImportText(null)}
                  >
                    {t.cancel}
                  </button>
                  <button type="button" className="btn-danger-sm" onClick={confirmImport}>
                    {t.replace}
                  </button>
                </div>
              </div>
            )}

            <div className="setting-sublabel" style={{ marginTop: 16 }}>
              {t.targetedResetLabel}
            </div>
            <div className="reset-pills-row">
              <button
                type="button"
                className="reset-target-btn"
                onClick={() => setPendingReset({ kind: 'anki' })}
              >
                <IconReset />
                <span>{t.resetGlobalAnkiBtn}</span>
              </button>
              {availableLessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  className="reset-target-btn"
                  onClick={() => setPendingReset({ kind: 'lesson', lessonId: lesson.id })}
                >
                  <IconReset />
                  <span>{t.lessonN(lesson.id)}</span>
                </button>
              ))}
              <button
                type="button"
                className="reset-target-btn danger"
                onClick={() => setPendingReset({ kind: 'all' })}
              >
                <IconReset />
                <span>{t.resetAllBtn}</span>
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
                    {t.cancel}
                  </button>
                  <button type="button" className="btn-danger-sm" onClick={confirmResetAction}>
                    {t.reset}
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
