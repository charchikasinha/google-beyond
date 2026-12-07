import React, { useEffect, useRef, useState } from 'react';
import { WorldApp } from './engine/WorldApp';
import type { WorldControllerHandle } from './types/world';
import { useWorldStore } from './state/useWorldStore';
import { HudOverlay } from './components/hud/HudOverlay';
import { ExperienceModal } from './components/experiences/ExperienceModal';

export const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [worldHandle, setWorldHandle] = useState<WorldControllerHandle | null>(null);
  const [loadProgress, setLoadProgress] = useState(0.05);
  const [loadLabel, setLoadLabel] = useState('Initializing Gradient Canopy…');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const app = new WorldApp(el, (progress, label) => {
      setLoadProgress(progress);
      setLoadLabel(label);
      if (progress >= 1) {
        setIsLoaded(true);
      }
    });
    setWorldHandle(app);

    const onFullscreenChange = () => {
      useWorldStore.getState().setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    // Global convenience shortcuts (H toggles HUD, Esc closes modal)
    const onGlobalKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        const s = useWorldStore.getState();
        if (s.activeModal) {
          s.closeModal();
        } else if (s.photoMode) {
          s.setPhotoMode(false);
        } else if (s.cameraMode === 'seated') {
          app.standUp();
        }
      } else if (e.code === 'KeyH') {
        useWorldStore.getState().toggleUiVisible();
      }
    };
    window.addEventListener('keydown', onGlobalKey);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onGlobalKey);
      app.dispose();
      setWorldHandle(null);
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e141b]">
      {/* 3D WebGL Canvas Mount */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        data-testid="gve-canvas-container"
      />

      {/* Progressive Non-Blocking Startup Splash */}
      {!isLoaded && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b111b] px-6 text-center">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4285F4]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#EA4335]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FBBC04]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#34A853]" />
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Google Visitor Experience
          </h1>
          <p className="mt-1.5 text-xs tracking-wide text-slate-400">
            Gradient Canopy · Mountain View, California
          </p>
          <div className="mt-6 w-64 overflow-hidden rounded-full bg-white/10 h-1.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4285F4] via-[#34A853] to-[#FBBC04] transition-[width] duration-150 ease-out"
              style={{ width: `${Math.round(loadProgress * 100)}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-slate-300/80">{loadLabel}</p>
        </div>
      )}

      {/* Wave 2 HUD Overlay */}
      {isLoaded && <HudOverlay world={worldHandle} />}

      {/* Wave 2 Interactive Experience Modals */}
      <ExperienceModal world={worldHandle} />
    </div>
  );
};
