import { useRef, useState } from 'react';
import type { AppSettings, AppStorageState } from '../types/lesson';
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
          <div className="sheet-label">Новых слов в день</div>
          <p className="sheet-hint">
            Счётчик дней и план обновляются по локальному календарю. В любой момент можно добавить +10 слов прямо в раунде.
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
            Сохрани JSON-файл, чтобы не потерять историю повторения слов, серию дней и прогресс практики при смене телефона.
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
          {backupMsg && <p className={`backup-status ${backupMsg.kind}`}>{backupMsg.text}</p>}
        </div>
      </div>
    </div>
  );
}
