import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowsLeftRight,
  BookOpen,
  Cards,
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  CheckSquareOffset,
  Circle,
  DownloadSimple,
  Eye,
  EyeSlash,
  LockSimple,
  SlidersHorizontal,
  SpeakerHigh,
  Trophy,
  UploadSimple,
  WarningCircle,
  X,
  XCircle,
  type IconWeight,
} from '@phosphor-icons/react';

export const ICON_WEIGHT: IconWeight = 'regular';

export function IconArrowLeft() {
  return <CaretLeft size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconChevronLeft() {
  return <CaretLeft size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconChevronRight() {
  return <CaretRight size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconArrowRight() {
  return <ArrowRight size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconBook({ active = false }: { active?: boolean }) {
  return <BookOpen size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconTrainer({ active = false }: { active?: boolean }) {
  return <CheckSquareOffset size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCards({ active = false }: { active?: boolean }) {
  return <Cards size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconReset() {
  return <ArrowCounterClockwise size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCircleOutline() {
  return <Circle size={22} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCheckCircle() {
  return <CheckCircle size={22} weight="fill" aria-hidden="true" />;
}

export function IconXCircle() {
  return <XCircle size={22} weight="fill" aria-hidden="true" />;
}

export function IconCheck() {
  return <Check size={16} weight="bold" aria-hidden="true" />;
}

export function IconTrophy() {
  return <Trophy size={36} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconDoneCheck() {
  return <CheckCircle size={36} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconSpeaker({ size = 20 }: { size?: number }) {
  return <SpeakerHigh size={size} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconSettings() {
  return <SlidersHorizontal size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconClose() {
  return <X size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconSwap() {
  return <ArrowsLeftRight size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconEye({ hidden = false }: { hidden?: boolean }) {
  return hidden ? (
    <EyeSlash size={18} weight={ICON_WEIGHT} aria-hidden="true" />
  ) : (
    <Eye size={18} weight={ICON_WEIGHT} aria-hidden="true" />
  );
}

export function IconDownload() {
  return <DownloadSimple size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconUpload() {
  return <UploadSimple size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconWarning() {
  return <WarningCircle size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconLock() {
  return <LockSimple size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

/**
 * Authentic Swiss flag badge (white cross on red square) for regional indicators.
 */
export function SwissFlagBadge({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ display: 'inline-block', flexShrink: 0, borderRadius: 4 }}
    >
      <rect width="24" height="24" rx="5" fill="#D52B1E" />
      <rect x="10" y="5" width="4" height="14" rx="0.8" fill="#FFFFFF" />
      <rect x="5" y="10" width="14" height="4" rx="0.8" fill="#FFFFFF" />
    </svg>
  );
}
