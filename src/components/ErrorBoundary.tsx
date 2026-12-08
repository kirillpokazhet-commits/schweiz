import { Component, type ErrorInfo, type ReactNode } from 'react';
import { UI_STRINGS, UiLangContext } from '../utils/i18n';
import { clearLoaderCaches } from '../utils/lessonLoader';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static contextType = UiLangContext;
  declare context: React.ContextType<typeof UiLangContext>;

  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled via fallback UI
  }

  private handleReload = () => {
    clearLoaderCaches();
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    const lang = this.context ?? 'ru';
    const t = UI_STRINGS[lang];
    return (
      <div className="app-shell">
        <main className="main-scroll">
          <div className="error-panel">
            <strong>{t.errorBoundaryTitle}</strong>
            <p style={{ marginTop: 8, marginBottom: 0 }}>{t.errorBoundarySub}</p>
            <div style={{ marginTop: 16 }}>
              <button type="button" className="btn-primary" onClick={this.handleReload}>
                {t.errorBoundaryReload}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }
}
