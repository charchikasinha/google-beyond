import React from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { GUIDED_TOUR_STOPS } from '../../scene/siteLayout';
import { getHudTheme, GoogleDotsEmblem } from './hudTheme';

interface GuidedTourBarProps {
  world: WorldControllerHandle | null;
}

export const GuidedTourBar: React.FC<GuidedTourBarProps> = ({ world }) => {
  const stopIndex = useWorldStore((s) => s.guidedTourStopIndex);
  const paused = useWorldStore((s) => s.guidedTourPaused);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const setStopIndex = useWorldStore((s) => s.setGuidedTourStopIndex);
  const setPaused = useWorldStore((s) => s.setGuidedTourPaused);
  const stopGuidedTour = useWorldStore((s) => s.stopGuidedTour);

  const theme = getHudTheme(timeOfDay);
  const total = GUIDED_TOUR_STOPS.length;
  const clampedIndex = Math.max(0, Math.min(total - 1, stopIndex));
  const stop = GUIDED_TOUR_STOPS[clampedIndex];

  if (!stop) return null;

  const goPrev = () => {
    world?.playUiChime('click');
    setStopIndex(clampedIndex > 0 ? clampedIndex - 1 : total - 1);
  };

  const goNext = () => {
    world?.playUiChime('click');
    if (clampedIndex + 1 < total) {
      setStopIndex(clampedIndex + 1);
    } else {
      stopGuidedTour();
    }
  };

  const togglePause = () => {
    world?.playUiChime('click');
    setPaused(!paused);
  };

  const handleExit = () => {
    world?.playUiChime('click');
    stopGuidedTour();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4">
      <div
        className={`pointer-events-auto w-full max-w-2xl rounded-3xl px-5 py-4 transition-all duration-300 ${theme.surfaceElevated}`}
      >
        {/* Top row: eyebrow + stop counter + exit */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <GoogleDotsEmblem size="sm" />
              <span
                className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                  theme.isDark ? 'text-[#8ab4f8]' : 'text-[#1a73e8]'
                }`}
              >
                Guided Tour · Stop {clampedIndex + 1} of {total}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${theme.badge}`}>
                {stop.subtitle}
              </span>
            </div>
            <h2 className={`mt-1.5 font-display text-lg font-semibold leading-snug ${theme.textPrimary}`}>
              {stop.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleExit}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${theme.subtleButton}`}
            title="Exit Guided Tour"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit Tour</span>
          </button>
        </div>

        {/* Story narration */}
        <p className={`mt-2 text-[13px] leading-relaxed ${theme.textSecondary}`}>
          {stop.narration}
        </p>

        {/* Bottom row: clickable step dots + navigation controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Guided tour stops">
            {GUIDED_TOUR_STOPS.map((s, idx) => {
              const active = idx === clampedIndex;
              return (
                <button
                  key={`${s.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    world?.playUiChime('click');
                    setStopIndex(idx);
                  }}
                  title={`${idx + 1}. ${s.title}`}
                  aria-label={`Jump to stop ${idx + 1}: ${s.title}`}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    active
                      ? 'w-7 bg-[#1a73e8]'
                      : theme.isDark
                        ? 'w-2 bg-white/25 hover:bg-white/50'
                        : 'w-2 bg-[#202124]/20 hover:bg-[#202124]/45'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${theme.subtleButton}`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={togglePause}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${theme.subtleButton}`}
              title={paused ? 'Resume auto-advance' : 'Pause auto-advance'}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={goNext}
              className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold ${theme.pillButtonActive} transition-all duration-150 hover:brightness-105`}
            >
              <span>{clampedIndex + 1 < total ? 'Next Stop' : 'Finish Tour'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
