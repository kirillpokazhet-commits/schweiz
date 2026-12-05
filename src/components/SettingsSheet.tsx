import { useEffect, useRef, useState } from 'react';
import type { AppSettings, AppStorageState } from '../types/lesson';
import { getStudyDayKey } from '../utils/srs';
import { exportStorageJson, importStorageJson } from '../utils/storage';
import { IconClose, IconDownload, IconUpload } from './Icons';

interface SettingsSheetProps {
  storage: AppStorageState;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportState: (nextState: AppStorageState) => void;
}

const DAILY_LIMIT_OPTIONS = [10, 15, 20, 30];

export function SettingsSheet({
  storage,
  onClose,
  onUpdateSettings,
  onImportState,
}: SettingsSheetProps) {
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingImportText, setPendingImportText] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleExport = () => {
    try {
      const json = exportStorageJson(storage);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `schritte-a1-backup-${getStudyDayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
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

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Настройки и резервная копия"
      onClick={onClose}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 className="sheet-title">Настройки и прогресс</h2>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onClose}
            aria-label="Закрыть настройки"
          >
            <IconClose />
          </button>
        </div>

        <div className="sheet-section">
          <div className="sheet-label">Новых слов в день (общий Anki)</div>
          <p className="sheet-hint">
            Лимит действует только для вкладки «Слова» (интервальное повторение). Карточки внутри лекций не ограничены и не связаны с Anki.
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
            Сохрани JSON-файл, чтобы перенести прогресс лекций, практики и интервального повторения на другое устройство.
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
              <span>Текущий прогресс будет заменён файлом. Продолжить?</span>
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

          {backupMsg && <p className={`backup-status ${backupMsg.kind}`}>{backupMsg.text}</p>}
        </div>
      </div>
    </div>
  );
}
