import React, { useEffect, useRef } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { GoogleDotsEmblem } from './hudTheme';

interface CinematicLaunchOverlayProps {
  world: WorldControllerHandle | null;
}

const CINEMATIC_DURATION_MS = 7800;

export const CinematicLaunchOverlay: React.FC<CinematicLaunchOverlayProps> = ({ world }) => {
  const startGuidedTour = useWorldStore((s) => s.startGuidedTour);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const pct = Math.min(1, (now - start) / CINEMATIC_DURATION_MS);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${pct})`;
      }
      if (pct < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleEnterPlaza = () => {
    world?.unlockAudio();
    world?.playUiChime('click');
    world?.skipCinematic();
  };

  const handleStartTour = () => {
    world?.unlockAudio();
    world?.playUiChime('open');
    startGuidedTour(0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Subtle top atmospheric vignette */}
      <div className="h-28 bg-gradient-to-b from-[#0b111b]/55 via-[#0b111b]/20 to-transparent" />

      {/* Bottom architectural launch vignette */}
      <div className="bg-gradient-to-t from-[#090e17]/95 via-[#0b121e]/70 to-transparent px-6 pb-8 pt-20">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          {/* Brand eyebrow pill */}
          <div className="mb-3 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 backdrop-blur-md">
            <GoogleDotsEmblem size="sm" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90">
              Interactive 3D Digital Twin
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-white drop-shadow-sm sm:text-5xl">
            Google Visitor Experience
          </h1>
          <p className="mt-2 text-sm font-medium tracking-wide text-slate-200/90 sm:text-base">
            Gradient Canopy · Mountain View, California
          </p>
          <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-300/80 sm:text-[13px]">
            Explore BIG + Heatherwick Studio’s sweeping dragonscale solar canopy, public art plaza,
            Google Store, Café @ Mountain View, Pop-Up Shop, and The Huddle.
          </p>

          {/* Action buttons */}
          <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleEnterPlaza}
              className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#202124] shadow-[0_8px_28px_rgba(0,0,0,0.35)] transition-all duration-150 hover:bg-[#f1f3f4] active:scale-[0.98]"
            >
              <span>Enter Plaza</span>
              <ArrowRight className="h-4 w-4 text-[#1a73e8] transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={handleStartTour}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.12] px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-all duration-150 hover:bg-white/20 active:scale-[0.98]"
            >
              <Compass className="h-4 w-4 text-[#8ab4f8]" />
              <span>Start Guided Tour</span>
            </button>
          </div>

          {/* Warm virtual preview note & in-person invitation */}
          <div
            className="pointer-events-auto mt-4 max-w-xl rounded-2xl border border-white/15 bg-[#0b121e]/70 px-4 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs leading-relaxed text-slate-200/90">
              This virtual preview offers a creative glimpse of what you can expect—not an exact
              1:1 layout of the visitor center. Google warmly invites you to visit the Mountain View
              Visitor Experience in person.{' '}
              <a
                href="https://visit.withgoogle.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center whitespace-nowrap font-semibold text-[#8ab4f8] underline decoration-[#8ab4f8]/50 underline-offset-2 transition-colors hover:text-[#aecbfa] hover:decoration-[#aecbfa]"
              >
                visit.withgoogle.com ↗
              </a>
            </p>
          </div>

          {/* Subtle progress bar */}
          <div className="mt-4 flex w-60 flex-col items-center gap-1.5">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#4285F4] via-[#34A853] to-[#FBBC04]"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
            <span className="text-[11px] text-slate-300/75">
              Click anywhere or press Space to enter immediately
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
