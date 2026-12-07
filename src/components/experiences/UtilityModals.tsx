import React, { useMemo } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  Gamepad2,
  HelpCircle,
  Keyboard,
  MapPin,
  Palette,
  RotateCcw,
  Smile,
  Sparkles,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type {
  AvatarAccessory,
  AvatarHairStyle,
  AvatarOutfitStyle,
  WorldControllerHandle,
} from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { LOCATION_ORDER } from '../../scene/siteLayout';
import {
  getArchitectureHotspots,
  getEasterEggs,
  getPublicArtworks,
} from './experienceData';

// ============================================================================
// 1. AVATAR CUSTOMIZER MODAL
// ============================================================================

const SKIN_TONES = ['#f5d5bc', '#e2b48d', '#d9a47c', '#b77d56', '#8a583b', '#5d3a27'];
const HAIR_COLORS = ['#1c1917', '#4a3525', '#8c5a32', '#d4a657', '#a63c2c', '#9ca3af'];
const OUTFIT_COLORS = ['#2c5da9', '#34A853', '#EA4335', '#FBBC04', '#334155', '#e2e8f0', '#7c3aed', '#c89d70'];
const PANTS_COLORS = ['#1e293b', '#2c3542', '#475569', '#574c41', '#18181b'];

export const AvatarCustomizerModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const avatarConfig = useWorldStore((s) => s.avatarConfig);
  const setAvatarConfig = useWorldStore((s) => s.setAvatarConfig);
  const resetAvatarConfig = useWorldStore((s) => s.resetAvatarConfig);
  const setCameraMode = useWorldStore((s) => s.setCameraMode);

  return (
    <div className="flex w-[min(95vw,600px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#101620]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Customize Visitor Avatar</h2>
            <p className="text-xs text-slate-400">Live updates your 3rd-person campus avatar</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="max-h-[70vh] space-y-4 overflow-y-auto p-6">
        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Skin Tone</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {SKIN_TONES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setAvatarConfig({ skinTone: hex })}
                className={`h-8 w-8 rounded-full border-2 ${avatarConfig.skinTone === hex ? 'scale-110 border-white' : 'border-white/20'}`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Hair Style</label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(['short', 'wavy', 'bun', 'curly', 'cap'] as AvatarHairStyle[]).map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setAvatarConfig({ hairStyle: style })}
                  className={`rounded-xl border px-3 py-1.5 text-xs capitalize transition ${
                    avatarConfig.hairStyle === style
                      ? 'border-blue-400 bg-blue-500/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Hair Color</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {HAIR_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarConfig({ hairColor: hex })}
                  className={`h-7 w-7 rounded-full border-2 ${avatarConfig.hairColor === hex ? 'scale-110 border-white' : 'border-white/20'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Outfit Style</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {(['casual-hoodie', 'smart-jacket', 'google-tee', 'sweater'] as AvatarOutfitStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setAvatarConfig({ outfitStyle: style })}
                className={`rounded-xl border px-3 py-1.5 text-xs capitalize transition ${
                  avatarConfig.outfitStyle === style
                    ? 'border-blue-400 bg-blue-500/20 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
              >
                {style.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Top Color</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {OUTFIT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarConfig({ outfitColor: hex })}
                  className={`h-7 w-7 rounded-full border-2 ${avatarConfig.outfitColor === hex ? 'scale-110 border-white' : 'border-white/20'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Pants Color</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {PANTS_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarConfig({ pantsColor: hex })}
                  className={`h-7 w-7 rounded-full border-2 ${avatarConfig.pantsColor === hex ? 'scale-110 border-white' : 'border-white/20'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Carried Accessories</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {(
              [
                { id: 'none', label: 'None' },
                { id: 'coffee-cup', label: 'Café Coffee Cup' },
                { id: 'google-tote', label: 'Google MV Tote' },
                { id: 'both', label: 'Coffee + MV Tote' },
              ] as Array<{ id: AvatarAccessory; label: string }>
            ).map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => setAvatarConfig({ accessory: acc.id })}
                className={`rounded-xl border px-3 py-1.5 text-xs transition ${
                  avatarConfig.accessory === acc.id
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-slate-300'
                }`}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 bg-black/30 px-6 py-4">
        <button
          type="button"
          onClick={resetAvatarConfig}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-slate-300 hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Default
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCameraMode('third-person');
              onClose();
            }}
            className="rounded-xl bg-[#4285F4] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            View in Third-Person
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. DISCOVERY PROGRESS LOG & VIRTUAL EXPERIENCES LAUNCHER
// ============================================================================

export const DiscoveryLogModal: React.FC<{
  world: WorldControllerHandle | null;
  onClose: () => void;
}> = ({ world, onClose }) => {
  const visitedZones = useWorldStore((s) => s.visitedZones);
  const inspectedArtIds = useWorldStore((s) => s.inspectedArtIds);
  const discoveredHotspots = useWorldStore((s) => s.discoveredHotspots);
  const collectedEggs = useWorldStore((s) => s.collectedEggs);
  const openModal = useWorldStore((s) => s.openModal);

  const artworks = useMemo(() => getPublicArtworks(), []);
  const hotspots = useMemo(() => getArchitectureHotspots(), []);
  const eggs = useMemo(() => getEasterEggs(), []);

  return (
    <div className="flex h-[min(86vh,730px)] w-[min(96vw,960px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#101520]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Campus Discovery Log & Virtual Experiences Hub
            </h2>
            <p className="text-xs text-slate-400">
              Track your Gradient Canopy exploration progress or jump straight into any interactive experience
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto p-6">
        {/* Summary Counters */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Zones Visited', value: `${visitedZones.length} / ${LOCATION_ORDER.length}`, color: 'text-blue-300' },
            { label: 'Artworks Inspected', value: `${inspectedArtIds.length} / ${artworks.length}`, color: 'text-amber-300' },
            { label: 'Architecture Hotspots', value: `${discoveredHotspots.length} / ${hotspots.length}`, color: 'text-emerald-300' },
            { label: 'Campus Easter Eggs', value: `${collectedEggs.length} / ${eggs.length}`, color: 'text-purple-300' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <div className="text-[11px] text-slate-400">{stat.label}</div>
              <div className={`mt-1 font-display text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            </div>
          ))}
        </div>

        {/* 5 Virtual Discovery Experiences Launcher */}
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            <Sparkles className="h-4 w-4" />
            Virtual Discovery Experiences
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'Google History Timeline', sub: '1998–2026 Interactive Rail', icon: <Clock className="h-4 w-4" />, type: 'google-history' as const },
              { title: 'Google Doodles Archive', sub: '8 Iconic Interactive Doodles', icon: <Palette className="h-4 w-4" />, type: 'doodle-gallery' as const },
              { title: 'Chrome Dinosaur Runner', sub: 'Playable 60fps Canvas Game', icon: <Gamepad2 className="h-4 w-4" />, type: 'chrome-dino' as const },
              { title: 'Simulated Gemini Live', sub: 'Offline Gradient Canopy AI Guide', icon: <Sparkles className="h-4 w-4" />, type: 'gemini-demo' as const },
              { title: 'Android Mascot Studio', sub: 'Customize Bot + 16 Lawn Statues', icon: <Smile className="h-4 w-4" />, type: 'android-mascot' as const },
            ].map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => openModal(item.type)}
                className="flex items-center gap-3 rounded-2xl border border-purple-400/20 bg-purple-500/10 p-3.5 text-left transition hover:border-purple-300/60 hover:bg-purple-500/20"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/25 text-purple-200">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">{item.title}</div>
                  <div className="truncate text-[11px] text-purple-200/80">{item.sub}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Hidden Easter Eggs Checklist */}
        <div>
          <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            Hidden Mountain View Collectibles ({collectedEggs.length}/{eggs.length})
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {eggs.map((egg) => {
              const found = collectedEggs.includes(egg.id);
              return (
                <div
                  key={egg.id}
                  className={`flex items-start justify-between gap-2 rounded-2xl border p-3 ${
                    found
                      ? 'border-emerald-400/35 bg-emerald-500/10'
                      : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${found ? 'text-emerald-400' : 'text-slate-600'}`}
                      />
                      {egg.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {found ? egg.fact : `Hint: ${egg.hint}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      world?.teleportToLocation(egg.zone, false);
                      onClose();
                    }}
                    className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/20"
                  >
                    <Compass className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. PHOTO PREVIEW MODAL
// ============================================================================

export const PhotoPreviewModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const capturedPhotoUrl = useWorldStore((s) => s.capturedPhotoUrl);

  const handleDownload = () => {
    if (!capturedPhotoUrl) return;
    const link = document.createElement('a');
    link.href = capturedPhotoUrl;
    link.download = `gradient-canopy-mountain-view-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="flex w-[min(95vw,820px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0f141d]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <Camera className="h-5 w-5 text-blue-300" />
          <h2 className="font-display text-lg font-semibold text-white">Campus Snapshot</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="p-5">
        {capturedPhotoUrl ? (
          <img
            src={capturedPhotoUrl}
            alt="Captured view of Gradient Canopy"
            className="max-h-[62vh] w-full rounded-2xl border border-white/15 object-contain bg-black"
          />
        ) : (
          <div className="flex h-56 items-center justify-center rounded-2xl border border-white/10 bg-black/40 text-sm text-slate-400">
            No photo captured yet. Use Photo Mode in the HUD to snap a high-res shot!
          </div>
        )}
      </div>
      <div className="flex items-center justify-end gap-2.5 border-t border-white/10 bg-black/30 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
        >
          Close
        </button>
        {capturedPhotoUrl && (
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4285F4] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </button>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. HELP & CONTROLS MODAL
// ============================================================================

export const HelpControlsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const shortcuts = [
    { keys: 'W A S D / Arrows', desc: 'Walk smoothly across plaza & seamlessly inside rooms' },
    { keys: 'Shift', desc: 'Sprint (or boost speed in Drone mode)' },
    { keys: 'Click & Drag', desc: 'Look around smoothly in 1P, 3P, Seated, or Drone mode' },
    { keys: 'Click Object / E', desc: 'Inspect artwork, hardware, café counter, seats & collectibles' },
    { keys: '1 · 2 · 3 · 4', desc: 'Switch between 1st-Person, 3rd-Person, Drone & Orbit cameras' },
    { keys: 'Space / E · Q / C', desc: 'Ascend / Descend smoothly while flying in Drone mode' },
    { keys: 'H', desc: 'Toggle HUD overlay visibility for clean cinematic views' },
    { keys: 'Esc', desc: 'Close active modal, exit Photo Mode, or stand up from a seat' },
  ];

  return (
    <div className="flex max-h-[88vh] w-[min(95vw,660px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#101620]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Visitor Navigation & Controls
            </h2>
            <p className="text-xs text-slate-400">2000 N. Shoreline Blvd · Mountain View, CA</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-5 sm:px-6">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-300">
          <Keyboard className="h-4 w-4" />
          Keyboard & Mouse Controls
        </div>
        {shortcuts.map((s) => (
          <div
            key={s.keys}
            className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5"
          >
            <span className="shrink-0 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-xs font-semibold text-blue-200">
              {s.keys}
            </span>
            <span className="text-right text-xs text-slate-300">{s.desc}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 border-t border-white/10 bg-black/30 px-6 py-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-blue-400/20 bg-blue-500/10 px-4 py-3 text-left">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
          <p className="text-xs leading-relaxed text-slate-200/90">
            <span className="font-semibold text-white">About this experience:</span> This virtual
            preview offers a creative glimpse of what you can expect—not an exact 1:1 layout of the
            visitor center. Google warmly invites you to visit the Mountain View Visitor Experience
            in person.{' '}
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
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Google Visitor Experience · Gradient Canopy
          </span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl bg-[#4285F4] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Got It — Back to Campus
          </button>
        </div>
      </div>
    </div>
  );
};
