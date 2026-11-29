import type { ComponentType } from 'react';

type IconProps = {
  color?: string;
  fill?: string;
  size?: number;
  strokeWidth?: number;
};

function createIcon(): ComponentType<IconProps> {
  return function TestIcon(_props: IconProps) {
    return null;
  };
}

export const ArrowLeft = createIcon();
export const ArrowRight = createIcon();
export const ArrowUp = createIcon();
export const AlertTriangle = createIcon();
export const BookOpen = createIcon();
export const CircleDot = createIcon();
export const Code2 = createIcon();
export const Dice5 = createIcon();
export const Flag = createIcon();
export const Leaf = createIcon();
export const MapPin = createIcon();
export const Music2 = createIcon();
export const Palette = createIcon();
export const Bell = createIcon();
export const Check = createIcon();
export const ChevronLeft = createIcon();
export const ChevronRight = createIcon();
export const Eye = createIcon();
export const EyeOff = createIcon();
export const Flame = createIcon();
export const Heart = createIcon();
export const House = createIcon();
export const LockKeyhole = createIcon();
export const KeyRound = createIcon();
export const Mail = createIcon();
export const MessageCircle = createIcon();
export const Phone = createIcon();
export const Search = createIcon();
export const ShieldCheck = createIcon();
export const Sparkles = createIcon();
export const Trash2 = createIcon();
export const UserRound = createIcon();
export const UsersRound = createIcon();
export const X = createIcon();
