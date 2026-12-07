import React, { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Eye,
  Footprints,
  HelpCircle,
  Orbit,
  Plane,
  RotateCcw,
  Shirt,
  User,
  X,
} from 'lucide-react';
import type {
  AvatarAccessory,
  AvatarHairStyle,
  AvatarOutfitStyle,
  CameraMode,
  MoveControlDirection,
  WorldControllerHandle,
} from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { LOCATIONS } from '../../scene/siteLayout';
import { getHudTheme, type HudPopoverId } from './hudTheme';

interface CameraDockProps {
  world: WorldControllerHandle | null;
  activePopover: HudPopoverId;
  onTogglePopover: (id: HudPopoverId) => void;
  showWalkHint?: boolean;
  onDismissWalkHint?: () => void;
}

const SKIN_TONES = ['#f2cbb0', '#e3b38f', '#d9a47c', '#b77f56', '#8d5939', '#5a3825'];
const HAIR_COLORS = ['#1d1917', '#3b2b23', '#6b4933', '#b88b4a', '#9e472a', '#d7dce2'];
const OUTFIT_COLORS = ['#2c5da9', '#202124', '#34A853', '#b84b39', '#5c6b73', '#d97706', '#f1f3f4'];
const PANTS_COLORS = ['#2c3542', '#1f2328', '#5c4d3d', '#3e4c59'];

const HAIR_STYLES: Array<{ id: AvatarHairStyle; label: string }> = [
  { id: 'short', label: 'Short' },
  { id: 'wavy', label: 'Wavy' },
  { id: 'bun', label: 'Bun' },
  { id: 'curly', label: 'Curly' },
  { id: 'cap', label: 'Cap' },
];

const OUTFIT_STYLES: Array<{ id: AvatarOutfitStyle; label: string }> = [
  { id: 'smart-jacket', label: 'Jacket' },
  { id: 'casual-hoodie', label: 'Hoodie' },
  { id: 'google-tee', label: 'Google Tee' },
  { id: 'sweater', label: 'Sweater' },
];

function computeAccessory(hasCoffee: boolean, hasTote: boolean): AvatarAccessory {
  if (hasCoffee && hasTote) return 'both';
  if (hasCoffee) return 'coffee-cup';
  if (hasTote) return 'google-tote';
  return 'none';
}

function resolveSeatLabel(activeSeatId: string | null, fallbackZone: string): string {
  if (!activeSeatId) return fallbackZone;
  const seats = window.__GVE__?.listSeats?.() ?? [];
  const found = seats.find((s) => s.id === activeSeatId);
  if (found?.label) return found.label;
  return activeSeatId
    .replace(/^seat[-_]?/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const CameraDock: React.FC<CameraDockProps> = ({
  world,
  activePopover,
  onTogglePopover,
  showWalkHint = false,
  onDismissWalkHint,
}) => {
  const cameraMode = useWorldStore((s) => s.cameraMode);
  const currentZone = useWorldStore((s) => s.currentZone);
  const activeSeatId = useWorldStore((s) => s.activeSeatId);
  const hoveredInteractable = useWorldStore((s) => s.hoveredInteractable);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const avatarConfig = useWorldStore((s) => s.avatarConfig);

  const setCameraMode = useWorldStore((s) => s.setCameraMode);
  const startGuidedTour = useWorldStore((s) => s.startGuidedTour);
  const setAvatarConfig = useWorldStore((s) => s.setAvatarConfig);
  const resetAvatarConfig = useWorldStore((s) => s.resetAvatarConfig);

  const [activeMoveDir, setActiveMoveDir] = useState<MoveControlDirection | null>(null);
  const activeDirRef = useRef<MoveControlDirection | null>(null);
  const pressStartRef = useRef<number>(0);

  const theme = getHudTheme(timeOfDay);

  // Release virtual hold-to-walk controls cleanly on blur, mode change to orbit, or unmount
  useEffect(() => {
    const releaseAll = () => {
      activeDirRef.current = null;
      setActiveMoveDir(null);
      world?.clearMoveControls();
    };
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('blur', releaseAll);
      releaseAll();
    };
  }, [world]);

  const handleMovePointerDown = (
    dir: MoveControlDirection,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
    pressStartRef.current = performance.now();
    activeDirRef.current = dir;
    setActiveMoveDir(dir);
    world?.unlockAudio();
    world?.setMoveControl(dir, true);
  };

  const handleMovePointerEnd = (dir: MoveControlDirection, isCancel: boolean) => {
    if (activeDirRef.current !== dir) return;
    const heldMs = performance.now() - pressStartRef.current;
    activeDirRef.current = null;
    setActiveMoveDir(null);
    world?.setMoveControl(dir, false);

    // Quick tap (< 165ms) gives a natural smooth single step or gentle turn
    if (!isCancel && heldMs < 165) {
      if (dir === 'forward') world?.scrollWalk(95);
      else if (dir === 'backward') world?.scrollWalk(-95);
      else if (dir === 'turnLeft') world?.scrollWalk(0, -135);
      else if (dir === 'turnRight') world?.scrollWalk(0, 135);
    }
  };

  const showMovePad =
    cameraMode === 'first-person' ||
    cameraMode === 'third-person' ||
    cameraMode === 'drone' ||
    cameraMode === 'seated';

  const moveButtons: Array<{
    dir: MoveControlDirection;
    label: string;
    title: string;
    icon: React.ReactNode;
  }> = [
    {
      dir: 'turnLeft',
      label: 'Turn Left',
      title: 'Turn Left (←)',
      icon: <ArrowLeft className="h-3.5 w-3.5" />,
    },
    {
      dir: 'forward',
      label: 'Walk Forward',
      title: 'Walk Forward (↑ / W / Scroll Up)',
      icon: <ArrowUp className="h-3.5 w-3.5" />,
    },
    {
      dir: 'backward',
      label: 'Walk Backward',
      title: 'Walk Backward (↓ / S / Scroll Down)',
      icon: <ArrowDown className="h-3.5 w-3.5" />,
    },
    {
      dir: 'turnRight',
      label: 'Turn Right',
      title: 'Turn Right (→)',
      icon: <ArrowRight className="h-3.5 w-3.5" />,
    },
  ];

  const hasCoffee =
    avatarConfig.accessory === 'coffee-cup' || avatarConfig.accessory === 'both';
  const hasTote =
    avatarConfig.accessory === 'google-tote' || avatarConfig.accessory === 'both';

  const selectMode = (mode: CameraMode) => {
    world?.unlockAudio();
    world?.playUiChime('click');
    if (mode !== 'third-person' && activePopover === 'avatar') {
      onTogglePopover(null);
    }
    if (mode === 'guided-tour') {
      startGuidedTour(0);
    } else {
      setCameraMode(mode);
    }
  };

  const modes: Array<{
    id: CameraMode;
    label: string;
    shortHint: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'first-person',
      label: 'Walk',
      shortHint: 'First-Person (1)',
      icon: <Eye className="h-3.5 w-3.5" />,
    },
    {
      id: 'third-person',
      label: 'Avatar',
      shortHint: 'Third-Person Avatar (2)',
      icon: <User className="h-3.5 w-3.5" />,
    },
    {
      id: 'drone',
      label: 'Drone',
      shortHint: 'Free-Fly Drone (3)',
      icon: <Plane className="h-3.5 w-3.5" />,
    },
    {
      id: 'orbit',
      label: 'Orbit',
      shortHint: 'Architectural Orbit (4)',
      icon: <Orbit className="h-3.5 w-3.5" />,
    },
    {
      id: 'guided-tour',
      label: 'Tour',
      shortHint: 'Start Guided Tour',
      icon: <Compass className="h-3.5 w-3.5" />,
    },
  ];

  const seatLabel = resolveSeatLabel(
    activeSeatId,
    LOCATIONS[currentZone]?.name ?? 'Campus Seat',
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-10 flex flex-col items-center gap-2.5 px-4">
      {/* Crisp 1-line Onboarding Walk Hint Toast (first time entering the plaza) */}
      {showWalkHint &&
        !hoveredInteractable &&
        activePopover === null &&
        cameraMode !== 'seated' && (
          <div
            role="status"
            aria-live="polite"
            data-testid="walk-onboarding-hint"
            className={`pointer-events-auto flex max-w-full items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium ${theme.surfaceElevated}`}
          >
            <Footprints className="h-3.5 w-3.5 shrink-0 text-[#4285F4]" />
            <span className={`truncate ${theme.textPrimary}`}>
              Scroll or click the ground to walk · Drag to look · WASD / Arrows
            </span>
            {onDismissWalkHint && (
              <button
                type="button"
                onClick={onDismissWalkHint}
                className={`ml-0.5 shrink-0 rounded-full p-0.5 ${theme.pillButton}`}
                aria-label="Dismiss walking hint"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

      {/* Seated Floating Pill */}
      {cameraMode === 'seated' && (
        <div
          className={`pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-full px-4 py-2 text-xs ${theme.surfaceElevated}`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Armchair className="h-4 w-4 text-[#1a73e8]" />
            <span className={theme.textPrimary}>Seated at {seatLabel}</span>
            <span className={`hidden sm:inline ${theme.textMuted}`}>
              · Scroll forward to walk · Drag to look · E or Stand Up
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              world?.playUiChime('click');
              world?.standUp();
            }}
            className="rounded-full bg-[#1a73e8] px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1765cc] active:scale-95"
          >
            Stand Up
          </button>
        </div>
      )}

      {/* Avatar Customizer Popover (only in Third-Person) */}
      {cameraMode === 'third-person' && activePopover === 'avatar' && (
        <div
          className={`pointer-events-auto w-full max-w-[348px] rounded-3xl p-4 ${theme.surfaceElevated}`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shirt className="h-4 w-4 text-[#1a73e8]" />
              <span className={`text-xs font-semibold ${theme.textPrimary}`}>
                Customize Visitor Avatar
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  world?.playUiChime('click');
                  resetAvatarConfig();
                }}
                className={`rounded-full p-1.5 ${theme.pillButton}`}
                title="Reset avatar"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onTogglePopover(null)}
                className={`rounded-full p-1.5 ${theme.pillButton}`}
                title="Close"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-3 text-[11px]">
            {/* Skin tone */}
            <div>
              <div className={`mb-1.5 font-medium ${theme.textMuted}`}>Skin Tone</div>
              <div className="flex items-center gap-2">
                {SKIN_TONES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarConfig({ skinTone: hex })}
                    className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
                      avatarConfig.skinTone === hex
                        ? 'border-[#1a73e8] scale-110 ring-2 ring-[#1a73e8]/30'
                        : 'border-white/50'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Skin tone ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Hair Style & Color */}
            <div>
              <div className={`mb-1.5 font-medium ${theme.textMuted}`}>Hair Style & Color</div>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setAvatarConfig({ hairStyle: st.id })}
                    className={`rounded-full px-2.5 py-1 font-medium ${
                      avatarConfig.hairStyle === st.id
                        ? theme.pillButtonActive
                        : theme.subtleButton
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center gap-2">
                {HAIR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarConfig({ hairColor: hex })}
                    className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                      avatarConfig.hairColor === hex
                        ? 'border-[#1a73e8] scale-110'
                        : 'border-white/40'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Hair color ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Outfit Style & Color */}
            <div>
              <div className={`mb-1.5 font-medium ${theme.textMuted}`}>Outfit & Colors</div>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setAvatarConfig({ outfitStyle: st.id })}
                    className={`rounded-full px-2.5 py-1 font-medium ${
                      avatarConfig.outfitStyle === st.id
                        ? theme.pillButtonActive
                        : theme.subtleButton
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {OUTFIT_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAvatarConfig({ outfitColor: hex })}
                      className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                        avatarConfig.outfitColor === hex
                          ? 'border-[#1a73e8] scale-110'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Outfit color ${hex}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {PANTS_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAvatarConfig({ pantsColor: hex })}
                      className={`h-4 w-4 rounded-md border transition-transform hover:scale-110 ${
                        avatarConfig.pantsColor === hex
                          ? 'border-[#1a73e8] ring-1 ring-[#1a73e8]'
                          : 'border-white/30'
                      }`}
                      style={{ backgroundColor: hex }}
                      title="Pants color"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Accessories */}
            <div>
              <div className={`mb-1.5 font-medium ${theme.textMuted}`}>Campus Accessories</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setAvatarConfig({ accessory: computeAccessory(!hasCoffee, hasTote) })
                  }
                  className={`rounded-xl px-3 py-1.5 text-center font-medium ${
                    hasCoffee ? theme.pillButtonActive : theme.subtleButton
                  }`}
                >
                  ☕ Café Coffee Cup
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAvatarConfig({ accessory: computeAccessory(hasCoffee, !hasTote) })
                  }
                  className={`rounded-xl px-3 py-1.5 text-center font-medium ${
                    hasTote ? theme.pillButtonActive : theme.subtleButton
                  }`}
                >
                  🛍️ Google Tote Bag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Controls Hint Popover */}
      {activePopover === 'controls' && (
        <div
          className={`pointer-events-auto w-full max-w-[332px] rounded-3xl p-4 ${theme.surfaceElevated}`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className={`text-xs font-semibold ${theme.textPrimary}`}>
              Navigation & Shortcuts
            </span>
            <button
              type="button"
              onClick={() => onTogglePopover(null)}
              className={`rounded-full p-1 ${theme.pillButton}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Scroll to Walk</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                Wheel / 2-Finger
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Click to Walk</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                Click Ground
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Walk & Steer</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                WASD / ↑↓←→
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Look Around</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                Drag / 2-Finger ↔
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Interact / Sit</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                Click / E
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Sprint / Boost</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                Shift
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Camera Modes</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                1 · 2 · 3 · 4
              </kbd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className={theme.textMuted}>Map / Photo / HUD</span>
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.kbd}`}>
                M / P / H
              </kbd>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Camera Mode Pill Dock */}
      <div
        className={`pointer-events-auto flex items-center gap-1 rounded-full p-1.5 ${theme.surface}`}
      >
        {modes.map((m) => {
          const isActive = cameraMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => selectMode(m.id)}
              title={m.shortHint}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                isActive ? theme.pillButtonActive : theme.pillButton
              }`}
            >
              {m.icon}
              <span className="hidden sm:inline">{m.label}</span>
            </button>
          );
        })}

        {/* Compact Hold-to-Walk / Tap-to-Step Move Controls Mini-Cluster */}
        {showMovePad && (
          <>
            <span className={`mx-0.5 h-5 w-px ${theme.divider}`} />
            <div
              data-testid="move-controls-pad"
              aria-label="On-screen movement controls"
              className={`flex items-center gap-0.5 rounded-full px-1 py-0.5 ${
                theme.isDark ? 'bg-white/[0.06]' : 'bg-[#202124]/[0.04]'
              }`}
            >
              {moveButtons.map((btn) => {
                const isHeld = activeMoveDir === btn.dir;
                return (
                  <button
                    key={btn.dir}
                    type="button"
                    title={btn.title}
                    aria-label={btn.label}
                    onPointerDown={(e) => handleMovePointerDown(btn.dir, e)}
                    onPointerUp={() => handleMovePointerEnd(btn.dir, false)}
                    onPointerCancel={() => handleMovePointerEnd(btn.dir, true)}
                    onLostPointerCapture={() => handleMovePointerEnd(btn.dir, true)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`inline-flex h-7 w-7 select-none items-center justify-center rounded-full touch-none ${
                      isHeld ? theme.pillButtonActive : theme.pillButton
                    }`}
                  >
                    {btn.icon}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Contextual Customize Avatar trigger when Third-Person is active */}
        {cameraMode === 'third-person' && (
          <>
            <span className={`mx-0.5 h-5 w-px ${theme.divider}`} />
            <button
              type="button"
              onClick={() => {
                world?.playUiChime('click');
                onTogglePopover(activePopover === 'avatar' ? null : 'avatar');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                activePopover === 'avatar' ? theme.pillButtonActive : theme.subtleButton
              }`}
              title="Customize your 3D avatar"
            >
              <Shirt className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Customize</span>
            </button>
          </>
        )}

        <span className={`mx-0.5 h-5 w-px ${theme.divider}`} />

        {/* Subtle Controls Hint toggle */}
        <button
          type="button"
          onClick={() => {
            world?.playUiChime('click');
            onTogglePopover(activePopover === 'controls' ? null : 'controls');
          }}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
            activePopover === 'controls' ? theme.pillButtonActive : theme.pillButton
          }`}
          title="Keyboard & Mouse Controls"
          aria-label="Keyboard & Mouse Controls"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
