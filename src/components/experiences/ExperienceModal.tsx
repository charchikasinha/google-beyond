import React, { Suspense, lazy, useEffect } from 'react';
import type { WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';

const ProductInspector3D = lazy(() =>
  import('./ProductInspector3D').then((m) => ({ default: m.ProductInspector3D })),
);
const CafeMenuModal = lazy(() =>
  import('./CafeMenuModal').then((m) => ({ default: m.CafeMenuModal })),
);
const HuddleEventsModal = lazy(() =>
  import('./HuddleEventsModal').then((m) => ({ default: m.HuddleEventsModal })),
);
const ArchitectureHotspotModal = lazy(() =>
  import('./ArtAndArchModal').then((m) => ({ default: m.ArchitectureHotspotModal })),
);
const ArtDetailModal = lazy(() =>
  import('./ArtAndArchModal').then((m) => ({ default: m.ArtDetailModal })),
);
const PopupMakersModal = lazy(() =>
  import('./PopupMakersModal').then((m) => ({ default: m.PopupMakersModal })),
);
const DoodleGalleryModal = lazy(() =>
  import('./HistoryAndDoodlesModal').then((m) => ({ default: m.DoodleGalleryModal })),
);
const GoogleHistoryModal = lazy(() =>
  import('./HistoryAndDoodlesModal').then((m) => ({ default: m.GoogleHistoryModal })),
);
const ChromeDinoModal = lazy(() =>
  import('./ChromeDinoModal').then((m) => ({ default: m.ChromeDinoModal })),
);
const GeminiLiveModal = lazy(() =>
  import('./GeminiLiveModal').then((m) => ({ default: m.GeminiLiveModal })),
);
const AndroidMascotModal = lazy(() =>
  import('./AndroidMascotModal').then((m) => ({ default: m.AndroidMascotModal })),
);
const AvatarCustomizerModal = lazy(() =>
  import('./UtilityModals').then((m) => ({ default: m.AvatarCustomizerModal })),
);
const DiscoveryLogModal = lazy(() =>
  import('./UtilityModals').then((m) => ({ default: m.DiscoveryLogModal })),
);
const HelpControlsModal = lazy(() =>
  import('./UtilityModals').then((m) => ({ default: m.HelpControlsModal })),
);
const PhotoPreviewModal = lazy(() =>
  import('./UtilityModals').then((m) => ({ default: m.PhotoPreviewModal })),
);

export interface ExperienceModalProps {
  world: WorldControllerHandle | null;
}

/**
 * Root interactive showroom, venue, museum & Virtual Discovery modal orchestrator.
 * - Cleanly releases pointer lock on open
 * - Supports Esc to close (even while typing inside inputs)
 * - Blocks keyboard propagation while typing or interacting so 3D camera never moves
 * - Supports both canonical ModalExperienceType values AND discovery-log payload shortcuts
 */
export const ExperienceModal: React.FC<ExperienceModalProps> = ({ world }) => {
  const activeModal = useWorldStore((s) => s.activeModal);
  const closeModal = useWorldStore((s) => s.closeModal);

  // Release pointer lock cleanly whenever any experience modal opens
  useEffect(() => {
    if (!activeModal) return;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore browser exitPointerLock errors
      }
    }
  }, [activeModal]);

  // Esc closes active modal even when an input/textarea inside the modal has focus
  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeModal, closeModal]);

  if (!activeModal) return null;

  const playChime = (kind: 'click' | 'open' | 'discover' | 'order' = 'click') => {
    world?.playUiChime(kind);
  };

  const renderContent = () => {
    const payload = activeModal.payloadId?.toLowerCase().trim();

    switch (activeModal.type) {
      case 'product-inspector':
        return (
          <ProductInspector3D
            initialPayloadId={activeModal.payloadId}
            onClose={closeModal}
            onPlayChime={playChime}
          />
        );

      case 'cafe-menu':
        return <CafeMenuModal onClose={closeModal} onPlayChime={playChime} />;

      case 'huddle-events':
        return <HuddleEventsModal onClose={closeModal} onPlayChime={playChime} />;

      case 'art-detail':
        return (
          <ArtDetailModal
            payloadId={activeModal.payloadId}
            world={world}
            onClose={closeModal}
          />
        );

      case 'architecture-hotspot':
        return (
          <ArchitectureHotspotModal
            payloadId={activeModal.payloadId}
            world={world}
            onClose={closeModal}
          />
        );

      case 'popup-maker':
        return (
          <PopupMakersModal
            payloadId={activeModal.payloadId}
            onClose={closeModal}
            onPlayChime={playChime}
          />
        );

      case 'google-history':
        return <GoogleHistoryModal onClose={closeModal} onPlayChime={playChime} />;

      case 'doodle-gallery':
        return <DoodleGalleryModal onClose={closeModal} onPlayChime={playChime} />;

      case 'chrome-dino':
        return <ChromeDinoModal onClose={closeModal} />;

      case 'gemini-demo':
        return <GeminiLiveModal world={world} onClose={closeModal} />;

      case 'android-mascot':
        return <AndroidMascotModal onClose={closeModal} onPlayChime={playChime} />;

      case 'avatar-customizer':
        return <AvatarCustomizerModal onClose={closeModal} />;

      case 'photo-preview':
        return <PhotoPreviewModal onClose={closeModal} />;

      case 'help-controls':
        return <HelpControlsModal onClose={closeModal} />;

      case 'discovery-log':
        // Also support fallback payloadId shortcuts ('dino', 'gemini', 'android', 'history', 'doodles')
        if (payload === 'dino' || payload === 'chrome-dino') {
          return <ChromeDinoModal onClose={closeModal} />;
        }
        if (payload === 'gemini' || payload === 'gemini-demo') {
          return <GeminiLiveModal world={world} onClose={closeModal} />;
        }
        if (payload === 'android' || payload === 'android-mascot') {
          return <AndroidMascotModal onClose={closeModal} onPlayChime={playChime} />;
        }
        if (payload === 'history' || payload === 'google-history') {
          return <GoogleHistoryModal onClose={closeModal} onPlayChime={playChime} />;
        }
        if (payload === 'doodles' || payload === 'doodle-gallery') {
          return <DoodleGalleryModal onClose={closeModal} onPlayChime={playChime} />;
        }
        return <DiscoveryLogModal world={world} onClose={closeModal} />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          closeModal();
        }
      }}
      onKeyDown={(e) => {
        // Prevent any typing or modal shortcut from bubbling to canvas listeners
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          e.stopPropagation();
        }
      }}
      onKeyUp={(e) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          e.stopPropagation();
        }
      }}
    >
      <div className="max-h-full max-w-full" onMouseDown={(e) => e.stopPropagation()}>
        <Suspense
          fallback={
            <div className="rounded-2xl border border-white/15 bg-[#121924]/95 px-6 py-4 text-sm text-slate-200 shadow-2xl">
              Loading experience…
            </div>
          }
        >
          {renderContent()}
        </Suspense>
      </div>
    </div>
  );
};
