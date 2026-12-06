import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Compass,
  Droplets,
  Eye,
  Flame,
  Layers,
  Leaf,
  MapPin,
  Palette,
  RefreshCw,
  RotateCw,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import type { ArtworkItem } from '../../data/siteContent';
import type { Hotspot, WorldControllerHandle } from '../../types/world';
import { useWorldStore } from '../../state/useWorldStore';
import { getArchitectureHotspots, getPublicArtworks } from './experienceData';

interface ArtDetailModalProps {
  payloadId?: string;
  world: WorldControllerHandle | null;
  onClose: () => void;
}

interface ArchitectureModalProps {
  payloadId?: string;
  world: WorldControllerHandle | null;
  onClose: () => void;
}

function resolveArtwork(artworks: ArtworkItem[], payloadId?: string): ArtworkItem {
  if (!payloadId) return artworks[0];
  const q = payloadId.toLowerCase().trim();
  const exact = artworks.find((a) => a.id.toLowerCase() === q);
  if (exact) return exact;
  const fuzzy = artworks.find(
    (a) =>
      a.id.toLowerCase().includes(q) ||
      a.title.toLowerCase().includes(q) ||
      q.includes(a.id.replace(/^art-/, '').toLowerCase()),
  );
  return fuzzy ?? artworks[0];
}

function resolveHotspot(hotspots: Hotspot[], payloadId?: string): Hotspot {
  if (!payloadId) return hotspots[0];
  const q = payloadId.toLowerCase().trim();
  const exact = hotspots.find((h) => h.id.toLowerCase() === q);
  if (exact) return exact;
  const fuzzy = hotspots.find(
    (h) =>
      h.id.toLowerCase().includes(q) ||
      h.title.toLowerCase().includes(q) ||
      h.category.toLowerCase() === q,
  );
  return fuzzy ?? hotspots[0];
}

function getArtAccentGradient(id: string): string {
  switch (id) {
    case 'art-the-orb':
      return 'from-slate-200/20 via-sky-400/15 to-slate-900';
    case 'art-halo':
      return 'from-amber-400/25 via-fuchsia-500/20 to-indigo-950';
    case 'art-curious':
      return 'from-amber-600/30 via-orange-700/20 to-stone-950';
    case 'art-rockspinner':
      return 'from-stone-400/25 via-slate-600/20 to-stone-950';
    case 'art-quantum-meditation':
      return 'from-cyan-300/20 via-slate-400/20 to-slate-950';
    case 'art-go':
      return 'from-zinc-200/20 via-zinc-700/20 to-zinc-950';
    case 'art-farm-to-table':
      return 'from-emerald-500/25 via-amber-500/20 to-stone-950';
    case 'art-maka-oniye':
      return 'from-rose-500/20 via-amber-600/20 to-stone-950';
    default:
      return 'from-blue-500/25 via-purple-500/20 to-slate-950';
  }
}

function getMaterialHighlights(materials: string): string[] {
  return materials
    .split(/[·,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
    .slice(0, 5);
}

export const ArtDetailModal: React.FC<ArtDetailModalProps> = ({
  payloadId,
  world,
  onClose,
}) => {
  const artworks = useMemo(() => getPublicArtworks(), []);
  const inspectedArtIds = useWorldStore((s) => s.inspectedArtIds);
  const markArtInspected = useWorldStore((s) => s.markArtInspected);
  const triggerArtAction = useWorldStore((s) => s.triggerArtAction);
  const showToast = useWorldStore((s) => s.showToast);

  const [selected, setSelected] = useState<ArtworkItem>(() =>
    resolveArtwork(artworks, payloadId),
  );

  useEffect(() => {
    if (payloadId) {
      setSelected(resolveArtwork(artworks, payloadId));
    }
  }, [payloadId, artworks]);

  // Automatically record inspection in discovery progress
  useEffect(() => {
    if (selected?.id) {
      markArtInspected(selected.id);
    }
  }, [selected?.id, markArtInspected]);

  const handleSpecialAction = () => {
    if (!selected) return;
    const id = selected.id;

    if (id === 'art-rockspinner') {
      triggerArtAction('art-rockspinner');
      window.dispatchEvent(
        new CustomEvent('gve:art-action', { detail: { artId: 'art-rockspinner', action: 'spin' } }),
      );
      world?.teleportTo([-31.5, 0, 41.5], [-36, 1.8, 38], 'first-person', false);
      world?.playUiChime('discover');
      showToast('Rockspinner Spinning!', 'A fingertip impulse sets the multi-ton granite boulder rotating.');
      onClose();
      return;
    }

    if (id === 'art-go') {
      triggerArtAction('art-go');
      window.dispatchEvent(
        new CustomEvent('gve:art-action', { detail: { artId: 'art-go', action: 'flip' } }),
      );
      world?.teleportTo([34, 0, 28.5], [34, 1.8, 22], 'first-person', false);
      world?.playUiChime('discover');
      showToast('Go Discs Flipped!', 'Watch a ripple cascade across 600 black & white question discs.');
      onClose();
      return;
    }

    if (id === 'art-halo') {
      world?.teleportTo([38, 0, 44], [38, 3.6, 41.5], 'first-person', false);
      world?.playUiChime('discover');
      showToast('Inside Halo', 'Look around & up at SOFTlab’s 200+ faceted dichroic acrylic geode panels.');
      onClose();
      return;
    }

    if (id === 'art-the-orb') {
      world?.teleportTo([2, 0, 30], [2, 6.0, 28.5], 'first-person', false);
      world?.playUiChime('discover');
      showToast('Inside The Orb', 'Look up through 6,441 perforated aluminum parts & dappled light.');
      onClose();
      return;
    }

    if (id === 'art-quantum-meditation') {
      // Positioned directly along the vanishing slab-alignment axis
      world?.teleportTo([16, 0, 49.5], [16, 1.6, 44], 'first-person', false);
      world?.playUiChime('discover');
      showToast('Quantum Meditation II', 'Sidestep left & right to watch the sliced steel figure materialize and vanish!');
      onClose();
      return;
    }

    // Default: teleport smoothly to view artwork
    const [ax, ay, az] = selected.position;
    const viewPos: [number, number, number] = selected.indoor
      ? [ax, ay, az + 3.2]
      : [ax - 4.5, 0, az + 4.5];
    world?.teleportTo(viewPos, [ax, ay + 1.6, az], 'first-person', false);
    world?.playUiChime('click');
    onClose();
  };

  const getSpecialActionMeta = (art: ArtworkItem): { label: string; icon: React.ReactNode; style: string } => {
    switch (art.id) {
      case 'art-rockspinner':
        return {
          label: 'Spin Rockspinner',
          icon: <RotateCw className="h-4 w-4" />,
          style: 'bg-amber-500 text-stone-950 hover:bg-amber-400',
        };
      case 'art-go':
        return {
          label: 'Flip Go Discs',
          icon: <RefreshCw className="h-4 w-4" />,
          style: 'bg-white text-slate-950 hover:bg-slate-200',
        };
      case 'art-halo':
        return {
          label: 'Teleport Inside Halo',
          icon: <Sparkles className="h-4 w-4" />,
          style: 'bg-gradient-to-r from-amber-500 via-fuchsia-500 to-indigo-500 text-white hover:brightness-110',
        };
      case 'art-the-orb':
        return {
          label: 'Step Inside The Orb',
          icon: <Compass className="h-4 w-4" />,
          style: 'bg-sky-500 text-slate-950 hover:bg-sky-400',
        };
      case 'art-quantum-meditation':
        return {
          label: 'View Vanishing Angle',
          icon: <Eye className="h-4 w-4" />,
          style: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
        };
      default:
        return {
          label: `Visit ${art.title}`,
          icon: <MapPin className="h-4 w-4" />,
          style: 'bg-[#4285F4] text-white hover:bg-blue-500',
        };
    }
  };

  if (!selected) return null;
  const actionMeta = getSpecialActionMeta(selected);
  const materialTags = getMaterialHighlights(selected.materials);

  return (
    <div className="flex h-[min(88vh,740px)] w-[min(96vw,960px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#10141c]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Museum Banner Header */}
      <div
        className={`relative border-b border-white/10 bg-gradient-to-br ${getArtAccentGradient(selected.id)} px-6 py-5`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/35 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Palette className="h-3 w-3 text-amber-300" />
                {selected.indoor ? 'Indoor Artist-in-Residence / Digital Art' : 'Burning Man Project · Permanent Public Art'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                Inspected ({inspectedArtIds.length}/{artworks.length})
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white">
              {selected.title}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-slate-200">
              {selected.artist} · <span className="text-slate-300">{selected.year}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/35 text-slate-200 transition hover:bg-black/55"
            aria-label="Close Art Drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Artwork Switcher Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-black/25 px-5 py-2.5">
        {artworks.map((art) => {
          const active = art.id === selected.id;
          const seen = inspectedArtIds.includes(art.id);
          return (
            <button
              key={art.id}
              type="button"
              onClick={() => {
                setSelected(art);
                world?.playUiChime('click');
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'border-white/60 bg-white text-slate-950'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/15'
              }`}
            >
              {seen && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-600' : 'bg-emerald-400'}`}
                />
              )}
              {art.title}
            </button>
          );
        })}
      </div>

      {/* Museum Curatorial Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {/* Material Highlights Badges */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-blue-300" />
            Materiality & Fabrication (ILFI Red List Free)
          </div>
          <div className="flex flex-wrap gap-2">
            {materialTags.map((tag) => (
              <span
                key={tag}
                className="rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-slate-100"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Dimensions:</span> {selected.dimensions}
          </p>
        </div>

        {/* Curatorial Story */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              Artist Story & Inspiration
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{selected.story}</p>
            {selected.description && selected.description !== selected.story && (
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                {selected.description}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                <Sun className="h-3.5 w-3.5" />
                Light & Atmospheric Interaction
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-200">
                {selected.lightInteraction}
              </p>
            </div>

            {selected.interactiveHint && (
              <div className="rounded-2xl border border-blue-400/25 bg-blue-500/10 p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Visitor Tip
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-blue-100">
                  {selected.interactiveHint}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/30 px-6 py-4">
        <span className="text-xs text-slate-400">
          Location: <span className="capitalize text-slate-200">{selected.zone.replace('-', ' ')}</span>
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
          >
            Back to Plaza
          </button>
          <button
            type="button"
            onClick={handleSpecialAction}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-lg transition ${actionMeta.style}`}
          >
            {actionMeta.icon}
            {actionMeta.label}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ArchitectureHotspotModal: React.FC<ArchitectureModalProps> = ({
  payloadId,
  world,
  onClose,
}) => {
  const hotspots = useMemo(() => getArchitectureHotspots(), []);
  const discoveredHotspots = useWorldStore((s) => s.discoveredHotspots);
  const markHotspotDiscovered = useWorldStore((s) => s.markHotspotDiscovered);

  const [selected, setSelected] = useState<Hotspot>(() =>
    resolveHotspot(hotspots, payloadId),
  );

  useEffect(() => {
    if (payloadId) {
      setSelected(resolveHotspot(hotspots, payloadId));
    }
  }, [payloadId, hotspots]);

  useEffect(() => {
    if (selected?.id) {
      markHotspotDiscovered(selected.id);
    }
  }, [selected?.id, markHotspotDiscovered]);

  const categoryIcon = (cat: Hotspot['category']) => {
    switch (cat) {
      case 'solar':
        return <Sun className="h-4 w-4 text-amber-300" />;
      case 'water':
        return <Droplets className="h-4 w-4 text-sky-300" />;
      case 'energy':
        return <Zap className="h-4 w-4 text-yellow-300" />;
      case 'ecology':
        return <Leaf className="h-4 w-4 text-emerald-300" />;
      case 'structure':
        return <Building2 className="h-4 w-4 text-slate-200" />;
      default:
        return <Flame className="h-4 w-4 text-blue-300" />;
    }
  };

  if (!selected) return null;

  return (
    <div className="flex h-[min(86vh,720px)] w-[min(96vw,960px)] flex-col overflow-hidden rounded-3xl border border-emerald-300/20 bg-[#0e151a]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-white/10 bg-gradient-to-r from-[#13232c] via-[#101c24] to-[#0e151a] px-6 py-5">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-400/35">
            {categoryIcon(selected.category)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Gradient Canopy Sustainability & Engineering
              </span>
              <span className="text-xs text-slate-400">
                Discovered {discoveredHotspots.length}/{hotspots.length}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
              {selected.title}
            </h2>
            <p className="text-xs text-slate-400">
              BIG (Bjarke Ingels Group) + Heatherwick Studio · LEED-NC v4 Platinum · LBC Materials Petal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Architecture Discovery"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Hotspot Selector Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 bg-black/25 px-5 py-2.5">
        {hotspots.map((hs) => {
          const active = hs.id === selected.id;
          const seen = discoveredHotspots.includes(hs.id);
          return (
            <button
              key={hs.id}
              type="button"
              onClick={() => {
                setSelected(hs);
                world?.playUiChime('click');
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/15'
              }`}
            >
              {seen && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-slate-950' : 'bg-emerald-400'}`}
                />
              )}
              {hs.title}
            </button>
          );
        })}
      </div>

      {/* Engineering & Sustainability Content */}
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        <p className="text-base leading-relaxed text-slate-100">{selected.summary}</p>

        {/* Key Stats Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {selected.stats.map((st) => (
            <div
              key={st.label}
              className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] p-4"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                {st.label}
              </div>
              <div className="mt-1 font-display text-lg font-bold text-white">{st.value}</div>
            </div>
          ))}
        </div>

        {selected.details && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Architectural & Engineering Deep Dive
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{selected.details}</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-white/10 bg-black/30 px-6 py-4">
        <span className="text-xs text-slate-400">
          Campus Zone: <span className="capitalize text-slate-200">{selected.area.replace('-', ' ')}</span>
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              world?.teleportToLocation(selected.area, false);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <Compass className="h-3.5 w-3.5" />
            Fly / Go to {selected.area.replace('-', ' ')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/15"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
