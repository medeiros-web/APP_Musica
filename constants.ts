import { Difficulty } from './types';

export const COMMON_CHORDS = [
  'C', 'D', 'E', 'F', 'G', 'A', 'B',
  'Cm', 'Dm', 'Em', 'Fm', 'Gm', 'Am', 'Bm',
  'C7', 'D7', 'E7', 'G7', 'A7', 'B7'
];

export const SCROLL_SPEEDS = [3, 5, 8, 12];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  [Difficulty.SIMPLIFIED]: 'Médio (Simplificada)',
  [Difficulty.ADAPTED]: 'Super Fácil (Meus Acordes)',
  [Difficulty.ORIGINAL]: 'Difícil (Original)'
};

export const INITIAL_KNOWN_CHORDS = ['G', 'C', 'D', 'Am', 'Em'];