import {
  Utensils, Bus, Gamepad2, HeartPulse, GraduationCap, Home, Shirt, Package,
  type LucideIcon,
} from 'lucide-react';
import { CATS } from './constants';

export const CAT_VARS = [
  'var(--cat-1)', 'var(--cat-2)', 'var(--cat-3)', 'var(--cat-4)',
  'var(--cat-5)', 'var(--cat-6)', 'var(--cat-7)', 'var(--cat-8)',
];

export const CAT_LUCIDE: LucideIcon[] = [
  Utensils, Bus, Gamepad2, HeartPulse, GraduationCap, Home, Shirt, Package,
];

export function catIndex(cat?: string | null) {
  const i = cat ? CATS.indexOf(cat) : -1;
  return i >= 0 ? i : CATS.length - 1;
}

export function catColor(cat?: string | null) {
  return CAT_VARS[catIndex(cat)];
}

export function catIcon(cat?: string | null) {
  return CAT_LUCIDE[catIndex(cat)];
}
