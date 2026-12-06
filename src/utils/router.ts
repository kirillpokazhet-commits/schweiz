export type PrimaryTab = 'home' | 'words' | 'practice';
export type WordsScope = 'all' | 'A1.1' | 'A1.2' | number;

export type AppRoute =
  | { view: 'tab'; tab: PrimaryTab; lessonId?: number }
  | { view: 'lesson'; lessonId: number }
  | { view: 'lesson-words'; lessonId: number }
  | { view: 'lesson-words-session'; lessonId: number; mode: 'study' | 'browse' }
  | { view: 'step'; lessonId: number; stepId: string }
  | {
      view: 'practice-session';
      lessonId?: number;
      level?: 'A1.1' | 'A1.2';
      topicId?: string;
      mode?: 'all' | 'mistakes';
    }
  | { view: 'words-session'; scope: WordsScope; mode: 'review' | 'all' | 'weak' };

function parsePositiveInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

export function parseHashRoute(hash = window.location.hash): AppRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'tab', tab: 'home' };

  const parts = clean.split('/').filter(Boolean);
  const head = parts[0];

  if (head === 'course') return { view: 'tab', tab: 'home' };
  if (head === 'words') return { view: 'tab', tab: 'words' };

  if (head === 'practice') {
    return {
      view: 'tab',
      tab: 'practice',
      lessonId: parsePositiveInt(parts[1]),
    };
  }

  if (head === 'lesson') {
    const lessonId = parsePositiveInt(parts[1]);
    if (lessonId) {
      if (parts[2] === 'words') {
        if (parts[3] === 'study' || parts[3] === 'browse') {
          return { view: 'lesson-words-session', lessonId, mode: parts[3] };
        }
        return { view: 'lesson-words', lessonId };
      }
      return { view: 'lesson', lessonId };
    }
  }

  if (head === 'step' && parts[2]) {
    const lessonId = parsePositiveInt(parts[1]);
    if (lessonId) {
      return { view: 'step', lessonId, stepId: parts[2] };
    }
  }

  if (head === 'practice-session') {
    const sub1 = parts[1];
    if (!sub1) return { view: 'practice-session', mode: 'all' };
    if (sub1 === 'mistakes') return { view: 'practice-session', mode: 'mistakes' };
    if (sub1 === 'A1.1' || sub1 === 'A1.2') {
      const sub2 = parts[2];
      return {
        view: 'practice-session',
        level: sub1,
        mode: sub2 === 'mistakes' ? 'mistakes' : 'all',
      };
    }
    const lessonId = parsePositiveInt(sub1);
    if (lessonId) {
      const sub2 = parts[2];
      if (sub2 === 'mistakes') {
        return { view: 'practice-session', lessonId, mode: 'mistakes' };
      }
      return { view: 'practice-session', lessonId, mode: 'all', topicId: sub2 };
    }
  }

  if (head === 'words-session' || head === 'anki-session') {
    const mode = parts[1] === 'all' ? 'all' : parts[1] === 'weak' ? 'weak' : 'review';
    const rawScope = parts[2];
    let scope: WordsScope = 'all';
    if (rawScope === 'A1.1' || rawScope === 'A1.2') {
      scope = rawScope;
    } else {
      const lessonId = parsePositiveInt(rawScope);
      if (lessonId) scope = lessonId;
    }
    return { view: 'words-session', mode, scope };
  }

  return { view: 'tab', tab: 'home' };
}

export function routeToHash(route: AppRoute): string {
  if (route.view === 'tab') {
    if (route.tab === 'home') return '#/';
    if (route.tab === 'practice' && route.lessonId) {
      return `#/practice/${route.lessonId}`;
    }
    return `#/${route.tab}`;
  }
  if (route.view === 'lesson') return `#/lesson/${route.lessonId}`;
  if (route.view === 'lesson-words') return `#/lesson/${route.lessonId}/words`;
  if (route.view === 'lesson-words-session') {
    return `#/lesson/${route.lessonId}/words/${route.mode}`;
  }
  if (route.view === 'step') return `#/step/${route.lessonId}/${route.stepId}`;
  if (route.view === 'practice-session') {
    if (!route.lessonId) {
      if (route.level) {
        return route.mode === 'mistakes'
          ? `#/practice-session/${route.level}/mistakes`
          : `#/practice-session/${route.level}`;
      }
      return route.mode === 'mistakes' ? '#/practice-session/mistakes' : '#/practice-session';
    }
    if (route.mode === 'mistakes') return `#/practice-session/${route.lessonId}/mistakes`;
    return route.topicId
      ? `#/practice-session/${route.lessonId}/${route.topicId}`
      : `#/practice-session/${route.lessonId}`;
  }
  const suffix = route.scope === 'all' ? '' : `/${route.scope}`;
  return `#/words-session/${route.mode}${suffix}`;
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
