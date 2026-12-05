import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowsLeftRight,
  BookOpen,
  Briefcase,
  Cards,
  CaretLeft,
  CaretRight,
  ChatCircleDots,
  Check,
  CheckCircle,
  CheckSquareOffset,
  Circle,
  Compass,
  DownloadSimple,
  Eye,
  EyeSlash,
  Flame,
  GraduationCap,
  House,
  Lightbulb,
  LockSimple,
  MagnifyingGlass,
  Play,
  Question,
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

export function IconHome({ active = false }: { active?: boolean }) {
  return <House size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCourse({ active = false }: { active?: boolean }) {
  return <Compass size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCards({ active = false }: { active?: boolean }) {
  return <Cards size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconPractice({ active = false }: { active?: boolean }) {
  return (
    <CheckSquareOffset size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />
  );
}

export function IconGuide({ active = false }: { active?: boolean }) {
  return <BookOpen size={22} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconFlame({ active = false }: { active?: boolean }) {
  return <Flame size={17} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconPlay({ size = 18 }: { size?: number }) {
  return <Play size={size} weight="fill" aria-hidden="true" />;
}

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

export function IconCheck({ size = 16 }: { size?: number }) {
  return <Check size={size} weight="bold" aria-hidden="true" />;
}

export function IconTrophy({ size = 36 }: { size?: number }) {
  return <Trophy size={size} weight="fill" aria-hidden="true" />;
}

export function IconDoneCheck({ size = 36 }: { size?: number }) {
  return <CheckCircle size={size} weight="fill" aria-hidden="true" />;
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

export function IconQuestion() {
  return <Question size={21} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconLightbulb() {
  return <Lightbulb size={18} weight="fill" aria-hidden="true" />;
}

export function IconChat() {
  return <ChatCircleDots size={18} weight="fill" aria-hidden="true" />;
}

export function IconExam() {
  return <GraduationCap size={20} weight="fill" aria-hidden="true" />;
}

export function IconBriefcase() {
  return <Briefcase size={18} weight="fill" aria-hidden="true" />;
}

export function IconSearch() {
  return <MagnifyingGlass size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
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
  return <WarningCircle size={20} weight="fill" aria-hidden="true" />;
}

export function IconLock() {
  return <LockSimple size={16} weight={ICON_WEIGHT} aria-hidden="true" />;
}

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

export function AppLogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect width="36" height="36" rx="10" fill="#111827" />
      <rect x="7" y="12" width="17" height="14" rx="3.5" fill="#FFFFFF" />
      <rect x="10" y="16" width="8" height="2" rx="1" fill="#111827" />
      <rect x="10" y="20" width="5" height="2" rx="1" fill="#16A34A" />
      <rect x="20" y="6" width="11" height="11" rx="3" fill="#D52B1E" />
      <rect x="24.4" y="8.4" width="2.2" height="6.2" rx="0.5" fill="#FFFFFF" />
      <rect x="22.4" y="10.4" width="6.2" height="2.2" rx="0.5" fill="#FFFFFF" />
    </svg>
  );
}
