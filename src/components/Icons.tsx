import {
  Armchair,
  ArrowCounterClockwise,
  ArrowRight,
  ArrowsClockwise,
  ArrowsLeftRight,
  ArrowUpRight,
  Backpack,
  Bank,
  BookOpen,
  Briefcase,
  Buildings,
  Cards,
  CaretLeft,
  CaretRight,
  ChatCircleDots,
  Check,
  CheckCircle,
  CheckSquareOffset,
  Circle,
  Clock,
  Compass,
  Confetti,
  DownloadSimple,
  Eye,
  EyeSlash,
  FirstAidKit,
  Flame,
  GraduationCap,
  HandWaving,
  House,
  Lightbulb,
  LockSimple,
  MagnifyingGlass,
  Mountains,
  Play,
  Question,
  ShoppingBag,
  SlidersHorizontal,
  SpeakerHigh,
  Train,
  Trophy,
  TShirt,
  UploadSimple,
  UsersThree,
  WarningCircle,
  X,
  XCircle,
  type IconWeight,
} from '@phosphor-icons/react';

export const ICON_WEIGHT: IconWeight = 'regular';

export function IconHome({ active = false }: { active?: boolean }) {
  return <House size={19} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCourse({ active = false }: { active?: boolean }) {
  return <Compass size={19} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCards({ active = false }: { active?: boolean }) {
  return <Cards size={19} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconPractice({ active = false }: { active?: boolean }) {
  return (
    <CheckSquareOffset size={19} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />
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
  return <ArrowRight size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconArrowUpRight({ size = 17 }: { size?: number }) {
  return <ArrowUpRight size={size} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconFlip({ size = 15 }: { size?: number }) {
  return <ArrowsClockwise size={size} weight={ICON_WEIGHT} aria-hidden="true" />;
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
  return <Lightbulb size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconChat() {
  return <ChatCircleDots size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconExam() {
  return <GraduationCap size={19} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconBriefcase() {
  return <Briefcase size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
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
  return <WarningCircle size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconLock() {
  return <LockSimple size={14} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function LessonTopicIcon({ lessonId, size = 19 }: { lessonId: number; size?: number }) {
  const props = { size, weight: ICON_WEIGHT, 'aria-hidden': true as const };
  switch (lessonId) {
    case 1:
      return <HandWaving {...props} />;
    case 2:
      return <UsersThree {...props} />;
    case 3:
      return <ShoppingBag {...props} />;
    case 4:
      return <Armchair {...props} />;
    case 5:
      return <Clock {...props} />;
    case 6:
      return <Mountains {...props} />;
    case 7:
      return <Backpack {...props} />;
    case 8:
      return <Briefcase {...props} />;
    case 9:
      return <Buildings {...props} />;
    case 10:
      return <FirstAidKit {...props} />;
    case 11:
      return <Train {...props} />;
    case 12:
      return <Bank {...props} />;
    case 13:
      return <TShirt {...props} />;
    case 14:
      return <Confetti {...props} />;
    default:
      return <BookOpen {...props} />;
  }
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
      <defs>
        <linearGradient id="appLogoSwissBg" x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#E53226" />
          <stop offset="100%" stopColor="#C41B12" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#appLogoSwissBg)" />
      <rect x="14.6" y="7" width="6.8" height="22" rx="1.2" fill="#FFFFFF" />
      <rect x="7" y="14.6" width="22" height="6.8" rx="1.2" fill="#FFFFFF" />
    </svg>
  );
}
