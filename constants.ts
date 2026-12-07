import { Rules } from './types';

export const DEFAULT_5_PUNCH_RULES: Rules = {
  PUNCH_MODE: '5_punches',
  REQUIRED_PUNCHES_PER_SHIFT: 5,
  MAX_HOURS_BETWEEN_PUNCHES: 32,
  TIME_PERIODS: {
    "دخول صباحي": { start: "07:30", end: "09:30" },
    "بصمة وسطية": { start: "12:00", end: "15:59" },
    "بصمة مسائية": { start: "18:00", end: "21:59" },
    "بصمة ليلية": { start: "22:00", end: "03:00" },
    "بصمة خروج": { start: "07:30", end: "10:00" },
  }
};

export const DEFAULT_3_PUNCH_RULES: Rules = {
  PUNCH_MODE: '3_punches',
  REQUIRED_PUNCHES_PER_SHIFT: 3,
  MAX_HOURS_BETWEEN_PUNCHES: 32,
  TIME_PERIODS: {
    "دخول صباحي": { start: "07:30", end: "10:00" },
    "إثبات التواجد": { start: "12:00", end: "16:00" },
    "بصمة انصراف": { start: "14:30", end: "18:00" },
  }
};

// Default rule is 5 punches as confirmed by user in Phase 1
export const ATTENDANCE_RULES: Rules = DEFAULT_5_PUNCH_RULES;

// iOS 18 Navy & Turquoise System Colors
export const COLORS = {
  navyDark: '#080c16',
  navySurface: '#0f172a',
  navyCard: '#131e36',
  cyanAccent: '#06b6d4',
  tealAccent: '#14b8a6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8'
};
