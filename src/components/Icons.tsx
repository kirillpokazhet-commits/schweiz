import {
  ArrowCounterClockwise,
  ArrowRight,
  BookOpen,
  Cards,
  CaretLeft,
  CaretRight,
  CheckCircle,
  CheckSquareOffset,
  Trophy,
  XCircle,
  type IconWeight,
} from 'phosphor-react';

/**
 * Unified Phosphor icon weight across the entire application (see DESIGN.md).
 */
export const ICON_WEIGHT: IconWeight = 'regular';

export function IconArrowLeft() {
  return <CaretLeft size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconChevronRight() {
  return <CaretRight size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconArrowRight() {
  return <ArrowRight size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconBook() {
  return <BookOpen size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconTrainer() {
  return <CheckSquareOffset size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCards() {
  return <Cards size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconReset() {
  return <ArrowCounterClockwise size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCheckCircle() {
  return <CheckCircle size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconXCircle() {
  return <XCircle size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconTrophy() {
  return <Trophy size={36} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconDoneCheck() {
  return <CheckCircle size={36} weight={ICON_WEIGHT} aria-hidden="true" />;
}
