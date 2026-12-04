import type { LessonTab } from '../types/lesson';

export type AppRoute =
  | { view: 'home' }
  | { view: 'anki' }
  | { view: 'lesson'; lessonId: number; tab?: LessonTab };

export function parseHashRoute(hash = window.location.hash): AppRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'home' };

  const parts = clean.split('/').filter(Boolean);
  if (parts[0] === 'anki') {
    return { view: 'anki' };
  }

  if (parts[0] === 'lesson' && parts[1]) {
    const lessonId = Number(parts[1]);
    if (Number.isInteger(lessonId) && lessonId > 0) {
      const maybeTab = parts[2];
      const tab: LessonTab | undefined =
        maybeTab === 'theory' || maybeTab === 'trainer' || maybeTab === 'cards'
          ? maybeTab
          : undefined;
      return { view: 'lesson', lessonId, tab };
    }
  }

  return { view: 'home' };
}

export function routeToHash(route: AppRoute): string {
  if (route.view === 'home') return '#/';
  if (route.view === 'anki') return '#/anki';
  return route.tab ? `#/lesson/${route.lessonId}/${route.tab}` : `#/lesson/${route.lessonId}`;
}

export function navigateToRoute(route: AppRoute, options: { replace?: boolean } = {}): void {
  const nextHash = routeToHash(route);
  if (window.location.hash === nextHash) return;
  if (options.replace) {
    window.history.replaceState(null, '', nextHash);
  } else {
    window.location.hash = nextHash;
  }
}
