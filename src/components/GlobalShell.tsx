import type React from 'react';
import type { PrimaryTab } from '../utils/router';
import {
  AppLogoMark,
  IconCards,
  IconCourse,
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
          aria-label="На главную — Schritte A1.2"
        >
          <AppLogoMark size={34} />
          <div className="brand-logo-text">
            <span className="brand-logo-name">Schritte A1.2</span>
            <span className="brand-logo-region">Schweiz</span>
          </div>
        </button>

        <div className="brand-topbar-right">
          <div
            className={`streak-pill ${activeToday ? 'active' : ''}`}
            title="Серия календарных дней подряд"
          >
            <IconFlame active={activeToday} />
            <span>{streakDays}</span>
          </div>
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

      <nav className="global-tabbar" aria-label="Основная навигация">
        <button
          type="button"
          className={`gtab-btn ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => onSelectTab('home')}
        >
          <span className="gtab-icon-wrap">
            <IconHome active={activeTab === 'home'} />
          </span>
          <span className="gtab-label">Главная</span>
        </button>

        <button
          type="button"
          className={`gtab-btn ${activeTab === 'course' ? 'active' : ''}`}
          onClick={() => onSelectTab('course')}
        >
          <span className="gtab-icon-wrap">
            <IconCourse active={activeTab === 'course'} />
          </span>
          <span className="gtab-label">Курс</span>
        </button>

        <button
          type="button"
          className={`gtab-btn ${activeTab === 'words' ? 'active' : ''}`}
          onClick={() => onSelectTab('words')}
        >
          <span className="gtab-icon-wrap">
            <IconCards active={activeTab === 'words'} />
            {wordsDueBadge > 0 && (
              <span className="gtab-badge">{wordsDueBadge > 99 ? '99+' : wordsDueBadge}</span>
            )}
          </span>
          <span className="gtab-label">Слова</span>
        </button>

        <button
          type="button"
          className={`gtab-btn ${activeTab === 'practice' ? 'active' : ''}`}
          onClick={() => onSelectTab('practice')}
        >
          <span className="gtab-icon-wrap">
            <IconPractice active={activeTab === 'practice'} />
          </span>
          <span className="gtab-label">Практика</span>
        </button>
      </nav>
    </>
  );
}
