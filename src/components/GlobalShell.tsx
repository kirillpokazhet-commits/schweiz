import type React from 'react';
import { useEffect, useState } from 'react';
import { useUi } from '../utils/i18n';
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
  backupReminderDot?: boolean;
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
  backupReminderDot = false,
  onGoHome,
  onSelectTab,
  onToggleStreak,
  onOpenSettings,
  children,
}: GlobalShellProps) {
  const { t } = useUi();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const isTextInput = (el: Element | null): boolean => {
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    let blurTimer: number | undefined;
    const onFocusIn = (e: FocusEvent) => {
      window.clearTimeout(blurTimer);
      if (isTextInput(e.target as Element | null)) {
        setKeyboardOpen(true);
      }
    };
    const onFocusOut = () => {
      window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!isTextInput(document.activeElement)) {
          setKeyboardOpen(false);
        }
      }, 60);
    };

    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      window.clearTimeout(blurTimer);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return (
    <>
      <header className="brand-topbar">
        <button
          type="button"
          className="brand-logo-btn"
          onClick={onGoHome}
          aria-label={t.goHomeAria}
        >
          <AppLogoMark size={32} />
          <div className="brand-logo-text">
            <span className="brand-logo-name">Schritte Plus</span>
            <span className="brand-logo-region">Schweiz · A1</span>
          </div>
        </button>

        <div className="brand-topbar-right">
          <button
            type="button"
            className={`streak-pill ${activeToday ? 'active' : ''}`}
            onClick={onToggleStreak}
            aria-label={t.streakAria(streakDays)}
            title={t.streakTitle}
          >
            <IconFlame active={activeToday} />
            <span>{streakDays}</span>
          </button>
          <button
            type="button"
            className="icon-circle-btn icon-btn-rel"
            onClick={onOpenSettings}
            aria-label={t.settingsAria}
          >
            <IconSettings />
            {backupReminderDot && <span className="settings-dot" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main className="main-scroll with-global-tabbar">{children}</main>

      <nav
        className={`global-tabbar-dock ${keyboardOpen ? 'is-hidden-kb' : ''}`}
        aria-label={t.mainNavAria}
      >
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
            <span className="gtab-label">{t.tabHome}</span>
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
            <span className="gtab-label">{t.tabWords}</span>
            {wordsDueBadge > 0 && (
              <span className="gtab-badge" aria-label={t.wordsDueBadgeAria(wordsDueBadge)}>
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
            <span className="gtab-label">{t.tabPractice}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
