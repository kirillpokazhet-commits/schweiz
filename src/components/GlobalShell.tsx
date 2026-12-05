import type React from 'react';
import type { PrimaryTab } from '../utils/router';
import {
  AppLogoMark,
  IconCards,
  IconFlame,
  IconHome,
  IconPractice,
  IconSettings,
} from './Icons';

interface GlobalShellProps {
  activeTab: PrimaryTab;
  streakDays: number;
  activeToday: boolean;
  wordsDueBadge: number;
  onGoHome: () => void;
  onSelectTab: (tab: PrimaryTab) => void;
  onToggleStreak: () => void;
  onOpenSettings: () => void;
  children: React.ReactNode;
}

export function GlobalShell({
  activeTab,
  streakDays,
  activeToday,
  wordsDueBadge,
  onGoHome,
  onSelectTab,
  onToggleStreak,
  onOpenSettings,
  children,
}: GlobalShellProps) {
  return (
    <>
      <header className="brand-topbar">
        <button
          type="button"
          className="brand-logo-btn"
          onClick={onGoHome}
          aria-label="На главную — Schritte Plus"
        >
          <AppLogoMark size={34} />
          <div className="brand-logo-text">
            <span className="brand-logo-name">Schritte Plus</span>
            <span className="brand-logo-region">Schweiz</span>
          </div>
        </button>

        <div className="brand-topbar-right">
          <button
            type="button"
            className={`streak-pill ${activeToday ? 'active' : ''}`}
            onClick={onToggleStreak}
            aria-label="Показать календарь серии дней"
            title="Календарь серии дней"
          >
            <IconFlame active={activeToday} />
            <span>{streakDays}</span>
          </button>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onOpenSettings}
            aria-label="Настройки и резервная копия"
          >
            <IconSettings />
          </button>
        </div>
      </header>

      <main className="main-scroll with-global-tabbar">{children}</main>

      <nav className="global-tabbar-dock" aria-label="Основная навигация">
        <div className="global-tabbar-capsule">
          <button
            type="button"
            className={`gtab-btn ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => onSelectTab('home')}
            aria-current={activeTab === 'home' ? 'page' : undefined}
          >
            <span className="gtab-icon-wrap">
              <IconHome active={activeTab === 'home'} />
            </span>
            <span className="gtab-label">Главная</span>
          </button>

          <button
            type="button"
            className={`gtab-btn ${activeTab === 'words' ? 'active' : ''}`}
            onClick={() => onSelectTab('words')}
            aria-current={activeTab === 'words' ? 'page' : undefined}
          >
            <span className="gtab-icon-wrap">
              <IconCards active={activeTab === 'words'} />
            </span>
            <span className="gtab-label">Слова</span>
            {wordsDueBadge > 0 && (
              <span className="gtab-badge" aria-label={`Готово слов: ${wordsDueBadge}`}>
                {wordsDueBadge > 99 ? '99+' : wordsDueBadge}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`gtab-btn ${activeTab === 'practice' ? 'active' : ''}`}
            onClick={() => onSelectTab('practice')}
            aria-current={activeTab === 'practice' ? 'page' : undefined}
          >
            <span className="gtab-icon-wrap">
              <IconPractice active={activeTab === 'practice'} />
            </span>
            <span className="gtab-label">Практика</span>
          </button>
        </div>
      </nav>
    </>
  );
}
