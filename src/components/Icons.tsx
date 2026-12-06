import {
  Armchair,
  ArrowCounterClockwise,
  ArrowLeft,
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
  TShirt,
  UploadSimple,
  UsersThree,
  WarningCircle,
  X,
  XCircle,
  type IconWeight,
} from '@phosphor-icons/react';
import type { LessonIconKey } from '../types/lesson';

export const ICON_WEIGHT: IconWeight = 'regular';

export function IconHome({ active = false }: { active?: boolean }) {
  return <House size={19} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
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
  return <BookOpen size={20} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconFlame({ active = false }: { active?: boolean }) {
  return <Flame size={17} weight={active ? 'fill' : ICON_WEIGHT} aria-hidden="true" />;
}

export function IconPlay({ size = 16 }: { size?: number }) {
  return <Play size={size} weight="fill" aria-hidden="true" />;
}

export function IconArrowLeft({ size = 18 }: { size?: number }) {
  return <ArrowLeft size={size} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconChevronLeft() {
  return <CaretLeft size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconChevronRight() {
  return <CaretRight size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconArrowRight({ size = 18 }: { size?: number }) {
  return <ArrowRight size={size} weight={ICON_WEIGHT} aria-hidden="true" />;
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
  return <Circle size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconCheckCircle() {
  return <CheckCircle size={20} weight="fill" aria-hidden="true" />;
}

export function IconXCircle() {
  return <XCircle size={20} weight="fill" aria-hidden="true" />;
}

export function IconCheck({ size = 15 }: { size?: number }) {
  return <Check size={size} weight="bold" aria-hidden="true" />;
}

export function IconSpeaker({ size = 19 }: { size?: number }) {
  return <SpeakerHigh size={size} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconSettings() {
  return <SlidersHorizontal size={19} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconClose() {
  return <X size={19} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconQuestion() {
  return <Question size={20} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconLightbulb({ size = 17 }: { size?: number }) {
  return <Lightbulb size={size} weight="duotone" aria-hidden="true" />;
}

export function IconSwiss({ size = 17 }: { size?: number }) {
  return <Mountains size={size} weight="duotone" aria-hidden="true" />;
}

export function IconChat() {
  return <ChatCircleDots size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconExam() {
  return <GraduationCap size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconSearch() {
  return <MagnifyingGlass size={18} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconSwap() {
  return <ArrowsLeftRight size={17} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconEye({ hidden = false }: { hidden?: boolean }) {
  return hidden ? (
    <EyeSlash size={17} weight={ICON_WEIGHT} aria-hidden="true" />
  ) : (
    <Eye size={17} weight={ICON_WEIGHT} aria-hidden="true" />
  );
}

export function IconDownload() {
  return <DownloadSimple size={19} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconUpload() {
  return <UploadSimple size={19} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconWarning() {
  return <WarningCircle size={19} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function IconLock() {
  return <LockSimple size={14} weight={ICON_WEIGHT} aria-hidden="true" />;
}

export function LessonTopicIcon({
  icon = 'book',
  size = 19,
}: {
  icon?: LessonIconKey;
  size?: number;
}) {
  const props = { size, weight: ICON_WEIGHT, 'aria-hidden': true as const };
  switch (icon) {
    case 'hand-waving':
      return <HandWaving {...props} />;
    case 'users':
      return <UsersThree {...props} />;
    case 'shopping-bag':
      return <ShoppingBag {...props} />;
    case 'armchair':
      return <Armchair {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'mountains':
      return <Mountains {...props} />;
    case 'backpack':
      return <Backpack {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'buildings':
      return <Buildings {...props} />;
    case 'first-aid':
      return <FirstAidKit {...props} />;
    case 'train':
      return <Train {...props} />;
    case 'bank':
      return <Bank {...props} />;
    case 'tshirt':
      return <TShirt {...props} />;
    case 'confetti':
      return <Confetti {...props} />;
    default:
      return <BookOpen {...props} />;
  }
}

export function SwissFlagBadge({ size = 15 }: { size?: number }) {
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
