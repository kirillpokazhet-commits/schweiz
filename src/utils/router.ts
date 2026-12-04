export type PrimaryTab = 'home' | 'course' | 'words' | 'guide';

export type AppRoute =
  | { view: 'tab'; tab: PrimaryTab; lessonId?: number; sectionId?: string }
  | { view: 'step'; lessonId: number; stepId: string }
  | { view: 'mistakes'; lessonId: number }
  | { view: 'anki-session'; lessonId?: number; mode?: 'anki' | 'all' };

export function parseHashRoute(hash = window.location.hash): AppRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'tab', tab: 'home' };

  const parts = clean.split('/').filter(Boolean);
  const head = parts[0];

  if (head === 'course') return { view: 'tab', tab: 'course' };
  if (head === 'words') return { view: 'tab', tab: 'words' };
  if (head === 'guide') {
    const lessonId = parts[1] ? Number(parts[1]) : undefined;
    return {
      view: 'tab',
      tab: 'guide',
      lessonId: lessonId && Number.isInteger(lessonId) ? lessonId : undefined,
      sectionId: parts[2],
    };
  }

  if (head === 'step' && parts[1] && parts[2]) {
    const lessonId = Number(parts[1]);
    if (Number.isInteger(lessonId) && lessonId > 0) {
      return { view: 'step', lessonId, stepId: parts[2] };
    }
  }

  if (head === 'mistakes' && parts[1]) {
    const lessonId = Number(parts[1]);
    if (Number.isInteger(lessonId) && lessonId > 0) {
      return { view: 'mistakes', lessonId };
    }
  }

  if (head === 'anki-session') {
    const mode = parts[1] === 'all' ? 'all' : 'anki';
    const lessonId = parts[2] ? Number(parts[2]) : undefined;
    return {
      view: 'anki-session',
      mode,
      lessonId: lessonId && Number.isInteger(lessonId) ? lessonId : undefined,
    };
  }

  return { view: 'tab', tab: 'home' };
}

export function routeToHash(route: AppRoute): string {
  if (route.view === 'tab') {
    if (route.tab === 'home') return '#/';
    if (route.tab === 'guide' && route.lessonId) {
      return route.sectionId
        ? `#/guide/${route.lessonId}/${route.sectionId}`
        : `#/guide/${route.lessonId}`;
    }
    return `#/${route.tab}`;
  }
  if (route.view === 'step') return `#/step/${route.lessonId}/${route.stepId}`;
  if (route.view === 'mistakes') return `#/mistakes/${route.lessonId}`;
  const mode = route.mode ?? 'anki';
  return route.lessonId ? `#/anki-session/${mode}/${route.lessonId}` : `#/anki-session/${mode}`;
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
