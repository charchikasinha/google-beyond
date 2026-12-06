import React from 'react';
import type { TimeOfDay } from '../../types/world';

export type HudPopoverId =
  | 'explore'
  | 'activity'
  | 'audio'
  | 'settings'
  | 'avatar'
  | 'controls'
  | null;

export interface HudThemeClasses {
  isDark: boolean;
  surface: string;
  surfaceElevated: string;
  pillButton: string;
  pillButtonActive: string;
  subtleButton: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  kbd: string;
  badge: string;
}

export function isDarkHudTime(timeOfDay: TimeOfDay): boolean {
  return timeOfDay === 'sunset' || timeOfDay === 'night';
}

export const TIME_OF_DAY_META: Record<
  TimeOfDay,
  { label: string; shortLabel: string; photoLabel: string }
> = {
  morning: { label: 'Morning', shortLabel: 'Morning', photoLabel: 'Morning Light' },
  afternoon: { label: 'Afternoon', shortLabel: 'Afternoon', photoLabel: 'California Sun' },
  'golden-hour': { label: 'Golden Hour', shortLabel: 'Golden', photoLabel: 'Golden Hour' },
  sunset: { label: 'Sunset', shortLabel: 'Sunset', photoLabel: 'Dusk Sunset' },
  night: { label: 'Night', shortLabel: 'Night', photoLabel: 'Starry Night' },
};

/**
 * Adaptive Material 3 glassmorphism palette:
 * - Sunlit frosted white/warm glass during morning / afternoon / golden-hour
 * - Rich obsidian / dusk-tinted glass during sunset and night
 */
export function getHudTheme(timeOfDay: TimeOfDay): HudThemeClasses {
  const isDark = isDarkHudTime(timeOfDay);

  if (isDark) {
    const isSunset = timeOfDay === 'sunset';
    return {
      isDark: true,
      surface: isSunset
        ? 'bg-[#191524]/[0.78] backdrop-blur-xl border border-amber-200/15 text-slate-100 shadow-[0_10px_32px_rgba(0,0,0,0.42)]'
        : 'bg-[#0e1522]/[0.82] backdrop-blur-xl border border-white/15 text-slate-100 shadow-[0_10px_32px_rgba(0,0,0,0.48)]',
      surfaceElevated: isSunset
        ? 'bg-[#1c1728]/[0.92] backdrop-blur-2xl border border-amber-200/15 text-slate-100 shadow-[0_18px_48px_rgba(0,0,0,0.55)]'
        : 'bg-[#111927]/[0.94] backdrop-blur-2xl border border-white/15 text-slate-100 shadow-[0_18px_48px_rgba(0,0,0,0.6)]',
      pillButton:
        'text-slate-200 hover:bg-white/[0.12] active:scale-[0.98] transition-all duration-150',
      pillButtonActive:
        'bg-[#4285F4] text-white shadow-[0_2px_10px_rgba(66,133,244,0.42)]',
      subtleButton:
        'bg-white/[0.08] hover:bg-white/15 text-slate-100 border border-white/10 transition-all duration-150',
      divider: 'bg-white/[0.12]',
      textPrimary: 'text-slate-50',
      textSecondary: 'text-slate-300',
      textMuted: 'text-slate-400',
      kbd: 'bg-white/[0.12] border border-white/20 text-slate-100',
      badge: 'bg-white/10 text-slate-200 border border-white/10',
    };
  }

  return {
    isDark: false,
    surface:
      timeOfDay === 'golden-hour'
        ? 'bg-[#fffbf3]/[0.86] backdrop-blur-xl border border-amber-900/10 text-[#202124] shadow-[0_8px_28px_rgba(60,40,18,0.14)]'
        : 'bg-white/[0.86] backdrop-blur-xl border border-[#202124]/10 text-[#202124] shadow-[0_8px_28px_rgba(15,23,42,0.12)]',
    surfaceElevated:
      'bg-white/[0.94] backdrop-blur-2xl border border-[#202124]/10 text-[#202124] shadow-[0_18px_48px_rgba(15,23,42,0.18)]',
    pillButton:
      'text-[#3c4043] hover:bg-[#202124]/[0.06] active:scale-[0.98] transition-all duration-150',
    pillButtonActive:
      'bg-[#1a73e8] text-white shadow-[0_2px_10px_rgba(26,115,232,0.32)]',
    subtleButton:
      'bg-[#f1f3f4]/90 hover:bg-[#e8eaed] text-[#202124] border border-[#202124]/[0.08] transition-all duration-150',
    divider: 'bg-[#202124]/10',
    textPrimary: 'text-[#202124]',
    textSecondary: 'text-[#3c4043]',
    textMuted: 'text-[#5f6368]',
    kbd: 'bg-[#f1f3f4] border border-[#dadce0] text-[#3c4043]',
    badge: 'bg-[#f1f3f4] text-[#3c4043] border border-[#202124]/[0.06]',
  };
}

/**
 * Refined four-dot Google architectural emblem used tastefully in HUD headers.
 */
export const GoogleDotsEmblem: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => {
  const dim = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2';
  const gap = size === 'sm' ? 'gap-[3px]' : 'gap-1';
  return (
    <span className={`inline-grid grid-cols-2 ${gap} shrink-0`} aria-hidden="true">
      <span className={`${dim} rounded-full bg-[#4285F4]`} />
      <span className={`${dim} rounded-full bg-[#EA4335]`} />
      <span className={`${dim} rounded-full bg-[#FBBC04]`} />
      <span className={`${dim} rounded-full bg-[#34A853]`} />
    </span>
  );
};
