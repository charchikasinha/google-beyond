import React, { useState } from 'react';
import { Camera, Download, Grid3X3, X } from 'lucide-react';
import type { WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { LOCATIONS } from '../../scene/siteLayout';
import { TIME_OF_DAY_META } from './hudTheme';

interface PhotoModeOverlayProps {
  world: WorldControllerHandle | null;
}

export const PhotoModeOverlay: React.FC<PhotoModeOverlayProps> = ({ world }) => {
  const currentZone = useWorldStore((s) => s.currentZone);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const capturedPhotoUrl = useWorldStore((s) => s.capturedPhotoUrl);
  const setPhotoMode = useWorldStore((s) => s.setPhotoMode);
  const setCapturedPhotoUrl = useWorldStore((s) => s.setCapturedPhotoUrl);
  const showToast = useWorldStore((s) => s.showToast);

  const [showGrid, setShowGrid] = useState(true);
  const [flashActive, setFlashActive] = useState(false);

  const downloadPng = (dataUrl: string) => {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `gradient-canopy-${currentZone}-${stamp}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCapture = () => {
    if (!world) return;
    world.unlockAudio();
    const dataUrl = world.capturePhoto();
    setCapturedPhotoUrl(dataUrl);
    downloadPng(dataUrl);

    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 180);
    showToast(
      'Photo Captured!',
      `Saved PNG from ${LOCATIONS[currentZone]?.name ?? 'Gradient Canopy'}`,
    );
  };

  const handleExit = () => {
    world?.playUiChime('click');
    setCapturedPhotoUrl(null);
    setPhotoMode(false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5">
      {/* Shutter flash effect */}
      {flashActive && (
        <div className="pointer-events-none fixed inset-0 z-30 bg-white/80 transition-opacity duration-150" />
      )}

      {/* Subtle rule-of-thirds viewfinder grid */}
      {showGrid && (
        <div className="pointer-events-none fixed inset-6 overflow-hidden">
          <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/20" />
          <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/20" />
          <div className="absolute top-1/3 left-0 right-0 h-px bg-white/20" />
          <div className="absolute top-2/3 left-0 right-0 h-px bg-white/20" />
        </div>
      )}

      {/* Crisp minimal corner viewfinder brackets */}
      <div className="pointer-events-none fixed inset-6">
        <span className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-white/70" />
        <span className="absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2 border-white/70" />
        <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-white/70" />
        <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-white/70" />
      </div>

      {/* Top viewfinder metadata bar */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[11px] font-medium tracking-wider text-white/90 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-[#EA4335] animate-pulse" />
          <span>PHOTO MODE</span>
          <span className="text-white/40">·</span>
          <span>{LOCATIONS[currentZone]?.name ?? currentZone}</span>
          <span className="text-white/40">·</span>
          <span className="text-white/75">{TIME_OF_DAY_META[timeOfDay]?.photoLabel ?? timeOfDay}</span>
        </div>

        <div className="hidden rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] text-white/75 backdrop-blur-md sm:block">
          Drag to frame · WASD to reposition
        </div>
      </div>

      {/* Bottom shutter controls & optional captured thumbnail */}
      <div className="relative z-10 flex items-end justify-between gap-4 px-3 pb-3">
        {/* Last captured photo mini-card */}
        <div className="w-44">
          {capturedPhotoUrl && (
            <div className="pointer-events-auto overflow-hidden rounded-2xl border border-white/25 bg-black/65 p-1.5 shadow-2xl backdrop-blur-xl">
              <img
                src={capturedPhotoUrl}
                alt="Captured Gradient Canopy view"
                className="h-24 w-full rounded-xl object-cover"
              />
              <div className="mt-1.5 flex items-center justify-between px-1">
                <span className="text-[10px] font-medium text-white/80">PNG Saved</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => downloadPng(capturedPhotoUrl)}
                    className="rounded-md bg-white/15 p-1 text-white hover:bg-white/25 transition"
                    title="Download PNG again"
                  >
                    <Download className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCapturedPhotoUrl(null)}
                    className="rounded-md bg-white/10 p-1 text-white/75 hover:bg-white/20 transition"
                    title="Dismiss preview"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center shutter bar */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/20 bg-[#101622]/75 px-3 py-2 text-white shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition ${
              showGrid ? 'bg-white/20 text-white' : 'text-white/70 hover:bg-white/10'
            }`}
            title="Toggle rule-of-thirds grid"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>

          <button
            type="button"
            onClick={handleCapture}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#202124] shadow-lg transition hover:bg-[#f1f3f4] active:scale-95"
          >
            <Camera className="h-4 w-4 text-[#1a73e8]" />
            <span>Capture Photo</span>
          </button>

          <button
            type="button"
            onClick={handleExit}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-white/85 transition hover:bg-white/15"
            title="Exit Photo Mode (Esc)"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit</span>
          </button>
        </div>

        {/* Right spacer to keep shutter perfectly centered */}
        <div className="w-44" />
      </div>
    </div>
  );
};
