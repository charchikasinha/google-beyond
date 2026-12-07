import React, { useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import type { WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { type HudPopoverId } from './hudTheme';
import { CinematicLaunchOverlay } from './CinematicLaunchOverlay';
import { TopControlBar } from './TopControlBar';
import { ArchitecturalMinimap } from './ArchitecturalMinimap';
import { CameraDock } from './CameraDock';
import { GuidedTourBar } from './GuidedTourBar';
import { PhotoModeOverlay } from './PhotoModeOverlay';
import { InteractionAndToasts } from './InteractionAndToasts';

export interface HudOverlayProps {
  world: WorldControllerHandle | null;
}

/**
 * Architectural-grade Google Material 3 HUD for the Google Visitor Experience
 * at Gradient Canopy. Keeps outer wrappers strictly `pointer-events-none` so
 * 3D canvas dragging, clicking, orbiting, and raycasting are never blocked.
 */
export const HudOverlay: React.FC<HudOverlayProps> = ({ world }) => {
  const cameraMode = useWorldStore((s) => s.cameraMode);
  const uiVisible = useWorldStore((s) => s.uiVisible);
  const photoMode = useWorldStore((s) => s.photoMode);
  const activeModal = useWorldStore((s) => s.activeModal);
  const setUiVisible = useWorldStore((s) => s.setUiVisible);

  const [activePopover, setActivePopover] = useState<HudPopoverId>(null);
  const [minimapCollapsed, setMinimapCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [walkHintVisible, setWalkHintVisible] = useState(false);
  const walkHintShownRef = useRef(false);

  // Show a crisp one-time walking onboarding hint when first entering the plaza
  useEffect(() => {
    if (
      !walkHintShownRef.current &&
      cameraMode !== 'cinematic' &&
      cameraMode !== 'guided-tour'
    ) {
      walkHintShownRef.current = true;
      setWalkHintVisible(true);
    }
  }, [cameraMode]);

  useEffect(() => {
    if (!walkHintVisible) return;
    const timer = window.setTimeout(() => {
      setWalkHintVisible(false);
    }, 8500);
    return () => window.clearTimeout(timer);
  }, [walkHintVisible]);

  // Close open HUD popover when clicking directly on the 3D canvas
  useEffect(() => {
    if (activePopover === null) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('[data-hud-interactive="true"]')) {
        setActivePopover(null);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [activePopover]);

  // Close any open HUD popover whenever an Experience Modal opens or mode enters cinematic/photo
  useEffect(() => {
    if (activeModal || photoMode || cameraMode === 'cinematic') {
      setActivePopover(null);
    }
  }, [activeModal, photoMode, cameraMode]);

  // Accessible HUD shortcuts: Esc closes popovers, M toggles minimap, P toggles photo mode, E stands up when seated
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const state = useWorldStore.getState();

      if (e.code === 'Escape') {
        if (activePopover !== null) {
          setActivePopover(null);
        }
        return;
      }

      if (state.activeModal) return;

      if (e.code === 'KeyM' && state.cameraMode !== 'cinematic' && !state.photoMode) {
        setMinimapCollapsed((prev) => !prev);
      } else if (e.code === 'KeyP' && state.cameraMode !== 'cinematic') {
        state.setPhotoMode(!state.photoMode);
      } else if (e.code === 'KeyE' && state.cameraMode === 'seated') {
        world?.standUp();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePopover, world]);

  // Hidden HUD mode (triggered via H key) — tiny hover-reveal pill so recovery is effortless
  if (!uiVisible) {
    return (
      <div className="pointer-events-none fixed bottom-4 left-4 z-10">
        <button
          type="button"
          onClick={() => setUiVisible(true)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[11px] font-medium text-white/80 opacity-30 backdrop-blur-md transition-opacity duration-200 hover:opacity-100"
          title="Show HUD (H)"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Show HUD (H)</span>
        </button>
      </div>
    );
  }

  // Photo Mode Viewfinder hides all standard HUD controls
  if (photoMode) {
    return <PhotoModeOverlay world={world} />;
  }

  // Launch Cinematic Flyover Vignette
  if (cameraMode === 'cinematic') {
    return <CinematicLaunchOverlay world={world} />;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {/* Top Environment, Discovery Progress, Lucky & Quick Controls */}
      <div data-hud-interactive="true">
        <TopControlBar
          world={world}
          activePopover={activePopover}
          onTogglePopover={setActivePopover}
        />
      </div>

      {/* Center Reticle (1P), Hover Interaction Prompt & Toast Notifications */}
      <InteractionAndToasts />

      {/* Bottom Guided Tour Caption Card OR Camera Mode & Navigation Dock */}
      {cameraMode === 'guided-tour' ? (
        <GuidedTourBar world={world} />
      ) : (
        <div data-hud-interactive="true">
          <CameraDock
            world={world}
            activePopover={activePopover}
            onTogglePopover={setActivePopover}
            showWalkHint={walkHintVisible && !activeModal && activePopover === null}
            onDismissWalkHint={() => setWalkHintVisible(false)}
          />
        </div>
      )}

      {/* Interactive Architectural Minimap (Bottom-Right, Collapsible) */}
      {cameraMode !== 'guided-tour' && (
        <ArchitecturalMinimap
          world={world}
          collapsed={minimapCollapsed}
          onToggleCollapsed={() => setMinimapCollapsed((c) => !c)}
        />
      )}
    </div>
  );
};
