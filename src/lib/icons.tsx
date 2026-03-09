'use client';

import {
  Trees, Globe, LockKeyhole, Skull, Briefcase, Drama,
  Palmtree, Car, ChefHat, Mic, Swords, Sparkles,
  Flame, Laugh, HelpCircle, Award, Spade,
} from 'lucide-react';
import { ComponentProps } from 'react';

type IconProps = ComponentProps<typeof Flame>;

const scenarioIconMap: Record<string, React.FC<IconProps>> = {
  trees: Trees,
  globe: Globe,
  'lock-keyhole': LockKeyhole,
  skull: Skull,
  briefcase: Briefcase,
  drama: Drama,
  'palm-tree': Palmtree,
  car: Car,
  'chef-hat': ChefHat,
  mic: Mic,
  swords: Swords,
  sparkles: Sparkles,
};

export function ScenarioIcon({ icon, ...props }: { icon: string } & IconProps) {
  const Icon = scenarioIconMap[icon] || Sparkles;
  return <Icon {...props} />;
}

// Reaction icons (replacing emojis)
export const REACTION_TYPES = [
  { key: 'fire', label: 'Fire', Icon: Flame },
  { key: 'skull', label: 'Dead', Icon: Skull },
  { key: 'laugh', label: 'Hilarious', Icon: Laugh },
  { key: 'think', label: 'Hmm', Icon: HelpCircle },
  { key: 'trophy', label: 'Perfect', Icon: Award },
  { key: 'wild', label: 'Wild Card', Icon: Spade },
] as const;

// Card suit SVG components
export function SuitSpade({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2C12 2 4 10 4 14c0 2.5 2 4 4 4 1.5 0 2.5-.5 3.2-1.5C10.5 18.5 10 20 9 22h6c-1-2-1.5-3.5-2.2-5.5C13.5 17.5 14.5 18 16 18c2 0 4-1.5 4-4C20 10 12 2 12 2z" />
    </svg>
  );
}

export function SuitHeart({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function SuitDiamond({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2L2 12l10 10 10-10L12 2z" />
    </svg>
  );
}

export function SuitClub({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2c-2.5 0-4.5 2-4.5 4.5 0 1.5.7 2.8 1.8 3.7C7.3 10.5 5.5 12 5.5 14c0 2.5 2 4.5 4.5 4.5.8 0 1.5-.2 2.1-.5C11.5 19.5 11 21 10 22h4c-1-1-1.5-2.5-2.1-4 .6.3 1.3.5 2.1.5 2.5 0 4.5-2 4.5-4.5 0-2-1.8-3.5-3.8-3.8 1.1-.9 1.8-2.2 1.8-3.7C16.5 4 14.5 2 12 2z" />
    </svg>
  );
}

const suits = [SuitSpade, SuitHeart, SuitDiamond, SuitClub];

export function RandomSuit({ className, index }: { className?: string; index?: number }) {
  const Suit = suits[(index ?? 0) % 4];
  return <Suit className={className} />;
}
