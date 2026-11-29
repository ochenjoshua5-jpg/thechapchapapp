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
export const Eye = createIcon();
export const EyeOff = createIcon();
export const Flame = createIcon();
export const Heart = createIcon();
export const House = createIcon();
export const KeyRound = createIcon();
export const Mail = createIcon();
export const MessageCircle = createIcon();
export const Phone = createIcon();
export const ShieldCheck = createIcon();
export const Sparkles = createIcon();
export const UserRound = createIcon();
