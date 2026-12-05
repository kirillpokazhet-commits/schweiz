export type PrimaryTab = 'home' | 'course' | 'words' | 'practice';

export type AppRoute =
  | { view: 'tab'; tab: PrimaryTab }
  | { view: 'step'; lessonId: number; stepId: string }
  | { view: 'practice-session'; lessonId: number; topicId?: string; mode?: 'all' | 'mistakes' }
  | { view: 'words-session'; lessonId?: number; mode?: 'review' | 'all' };

export function parseHashRoute(hash = window.location.hash): AppRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'tab', tab: 'home' };

  const parts = clean.split('/').filter(Boolean);
  const head = parts[0];

  if (head === 'course') return { view: 'tab', tab: 'course' };
  if (head === 'words') return { view: 'tab', tab: 'words' };
  if (head === 'practice') return { view: 'tab', tab: 'practice' };

  if (head === 'step' && parts[1] && parts[2]) {
    const lessonId = Number(parts[1]);
    if (Number.isInteger(lessonId) && lessonId > 0) {
      return { view: 'step', lessonId, stepId: parts[2] };
    }
  }

  if (head === 'practice-session' && parts[1]) {
    const lessonId = Number(parts[1]);
    if (Number.isInteger(lessonId) && lessonId > 0) {
      const sub = parts[2];
      if (sub === 'mistakes') {
        return { view: 'practice-session', lessonId, mode: 'mistakes' };
      }
      return { view: 'practice-session', lessonId, mode: 'all', topicId: sub };
    }
  }

  if (head === 'words-session' || head === 'anki-session') {
    const mode = parts[1] === 'all' ? 'all' : 'review';
    const lessonId = parts[2] ? Number(parts[2]) : undefined;
    return {
      view: 'words-session',
      mode,
      lessonId: lessonId && Number.isInteger(lessonId) ? lessonId : undefined,
    };
  }

  return { view: 'tab', tab: 'home' };
}

export function routeToHash(route: AppRoute): string {
  if (route.view === 'tab') {
    return route.tab === 'home' ? '#/' : `#/${route.tab}`;
  }
  if (route.view === 'step') return `#/step/${route.lessonId}/${route.stepId}`;
  if (route.view === 'practice-session') {
    if (route.mode === 'mistakes') return `#/practice-session/${route.lessonId}/mistakes`;
    return route.topicId
      ? `#/practice-session/${route.lessonId}/${route.topicId}`
      : `#/practice-session/${route.lessonId}`;
  }
  const mode = route.mode ?? 'review';
  return route.lessonId ? `#/words-session/${mode}/${route.lessonId}` : `#/words-session/${mode}`;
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
