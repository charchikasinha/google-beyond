import React, { useEffect, useRef, useState } from 'react';
import { WorldApp } from './engine/WorldApp';
import type { WorldControllerHandle } from './types/world';
import { useWorldStore } from './state/useWorldStore';
import { HudOverlay } from './components/hud/HudOverlay';
import { ExperienceModal } from './components/experiences/ExperienceModal';

export const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [worldHandle, setWorldHandle] = useState<WorldControllerHandle | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const app = new WorldApp(el);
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

      {/* Wave 2 HUD Overlay */}
      <HudOverlay world={worldHandle} />

      {/* Wave 2 Interactive Experience Modals */}
      <ExperienceModal world={worldHandle} />
    </div>
  );
};
