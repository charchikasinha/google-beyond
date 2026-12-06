import React, { useEffect } from 'react';
import {
  Armchair,
  Bike,
  Coffee,
  Compass,
  Gift,
  Info,
  Palette,
  Presentation,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import type { InteractableKind } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { getHudTheme } from './hudTheme';

function kindIcon(kind: InteractableKind): React.ReactNode {
  switch (kind) {
    case 'product':
      return <ShoppingBag className="h-3.5 w-3.5 text-[#4285F4]" />;
    case 'art':
      return <Palette className="h-3.5 w-3.5 text-[#A142F4]" />;
    case 'cafe-counter':
      return <Coffee className="h-3.5 w-3.5 text-[#D97706]" />;
    case 'huddle-board':
      return <Presentation className="h-3.5 w-3.5 text-[#34A853]" />;
    case 'popup-booth':
      return <Store className="h-3.5 w-3.5 text-[#EA4335]" />;
    case 'hotspot':
      return <Compass className="h-3.5 w-3.5 text-[#1a73e8]" />;
    case 'seat':
      return <Armchair className="h-3.5 w-3.5 text-[#34A853]" />;
    case 'easter-egg':
      return <Gift className="h-3.5 w-3.5 text-[#FBBC04]" />;
    case 'gbike':
      return <Bike className="h-3.5 w-3.5 text-[#34A853]" />;
    case 'history-wall':
    case 'doodle-gallery':
      return <Sparkles className="h-3.5 w-3.5 text-[#4285F4]" />;
    default:
      return <Info className="h-3.5 w-3.5 text-[#4285F4]" />;
  }
}

export const InteractionAndToasts: React.FC = () => {
  const cameraMode = useWorldStore((s) => s.cameraMode);
  const pointerLocked = useWorldStore((s) => s.pointerLocked);
  const hovered = useWorldStore((s) => s.hoveredInteractable);
  const activeModal = useWorldStore((s) => s.activeModal);
  const toast = useWorldStore((s) => s.toast);
  const clearToast = useWorldStore((s) => s.clearToast);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);

  const theme = getHudTheme(timeOfDay);

  // Auto-dismiss toasts gracefully after 4.4 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      clearToast();
    }, 4400);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  const showReticle = cameraMode === 'first-person' && !activeModal;
  const showHoverPill = Boolean(hovered) && !activeModal && cameraMode !== 'guided-tour';

  return (
    <>
      {/* Clean unobtrusive center reticle in First-Person mode */}
      {showReticle && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div
            className={`rounded-full transition-all duration-150 ${
              hovered
                ? 'h-4 w-4 border-2 border-[#4285F4] bg-[#4285F4]/25 shadow-[0_0_12px_rgba(66,133,244,0.65)] scale-110'
                : pointerLocked
                  ? 'h-2 w-2 border border-white/80 bg-white/60 shadow-sm'
                  : 'h-1.5 w-1.5 bg-white/55 shadow-[0_0_4px_rgba(0,0,0,0.45)]'
            }`}
          />
        </div>
      )}

      {/* Sleek floating interaction prompt pill */}
      {showHoverPill && hovered && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-10 flex justify-center px-4 ${
            cameraMode === 'seated' ? 'bottom-32' : 'bottom-20'
          }`}
        >
          <div
            className={`inline-flex max-w-md items-center gap-2.5 rounded-full px-4 py-2 text-xs transition-all duration-150 ${theme.surfaceElevated}`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                theme.isDark ? 'bg-white/10' : 'bg-black/[0.06]'
              }`}
            >
              {kindIcon(hovered.kind)}
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${theme.kbd}`}>
                  Click / E
                </span>
                <span className={`truncate font-semibold ${theme.textPrimary}`}>
                  {hovered.promptText}
                </span>
              </div>
              {hovered.subtitle && (
                <div className={`truncate text-[11px] ${theme.textMuted}`}>
                  {hovered.subtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Animated Toast Notification Banner */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div
            key={toast.id}
            className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl px-4 py-3 shadow-2xl transition-all duration-200 ${theme.surfaceElevated}`}
            role="status"
            aria-live="polite"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4285F4]/15 text-[#4285F4]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className={`text-xs font-semibold leading-snug ${theme.textPrimary}`}>
                {toast.title}
              </div>
              {toast.subtitle && (
                <div className={`mt-0.5 text-[11px] leading-snug ${theme.textSecondary}`}>
                  {toast.subtitle}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={clearToast}
              className={`shrink-0 rounded-full p-1 ${theme.pillButton}`}
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
