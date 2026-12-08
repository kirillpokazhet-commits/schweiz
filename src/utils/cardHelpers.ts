import type { CardDirection, Flashcard } from '../types/lesson';

export function getArticleColorClass(article: Flashcard['article'], colorize: boolean): string {
  if (!colorize || !article) return '';
  if (article === 'der') return 'der';
  if (article === 'das') return 'das';
  return 'die';
}

export function nextCardDirection(cur: CardDirection): CardDirection {
  if (cur === 'de-ru') return 'ru-de';
  if (cur === 'ru-de') return 'mixed';
  return 'de-ru';
}

export function getPosBadgeCls(card: Flashcard, colorize: boolean): string {
  if (card.partOfSpeech === 'noun' && colorize) {
    if (card.article === 'der') return 'der';
    if (card.article === 'das') return 'das';
    if (card.article === 'die' || card.article === 'die (Pl.)') return 'die';
  }
  return 'neutral';
}
