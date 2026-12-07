import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Droplets,
  Eye,
  Flame,
  Hand,
  Layers,
  Leaf,
  MapPin,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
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
import {
  ArtSculpturePreview3D,
  type SculptureActionSignal,
  type SculptureActionType,
} from './ArtSculpturePreview3D';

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

interface QuickFact {
  label: string;
  value: string;
}

/**
 * Forward-compatible optional metadata fields (seamlessly consumes additive fields
 * authored in src/data/siteContent.ts while compiling cleanly with rich fallbacks).
 */
type ExtendedArtworkItem = ArtworkItem & {
  tagline?: string;
  quickFacts?: QuickFact[];
  highlights?: string[];
  referencePhotoUrl?: string;
  referencePhotoCredit?: string;
};

type ExtendedHotspot = Hotspot & {
  tagline?: string;
  quickFacts?: QuickFact[];
  highlights?: string[];
  referencePhotoUrl?: string;
  referencePhotoCredit?: string;
};

interface CuratedArtCardMeta {
  tagline: string;
  quickFacts: QuickFact[];
  highlights: [string, string, string];
  dragHint: string;
}

const ART_CARD_FALLBACKS: Record<string, CuratedArtCardMeta> = {
  'art-the-orb': {
    tagline: 'A 33-foot self-supporting coral-like pavilion woven from 6,441 perforated aluminum shells.',
    quickFacts: [
      { label: 'Height', value: '10 m (33 ft)' },
      { label: 'Material', value: 'Perforated Aluminum' },
      { label: 'Location', value: 'Central Plaza' },
    ],
    highlights: [
      'Paper-thin 3 mm shells cast dappled lace daylight patterns and glow like a warm lantern after dusk.',
      'Co-created with the Burning Man Project and local Mountain View community workshops.',
      'Walk right beneath its four arched portals and look straight up through the open sky oculus.',
    ],
    dragHint: 'Click to toggle twilight glow · Drag to orbit 360°',
  },
  'art-halo': {
    tagline: 'A serene aluminum cylinder concealing a jewel-like kaleidoscope of 200+ dichroic acrylic facets.',
    quickFacts: [
      { label: 'Dimensions', value: '6 m × 6.5 m' },
      { label: 'Material', value: 'Aluminum & Dichroic' },
      { label: 'Location', value: 'East Oak Grove' },
    ],
    highlights: [
      'Thin-film soap-bubble optics shift from sunlit golds & emeralds to electric twilight blues & violets.',
      'Inspired by Romantic English garden follies with no front or back amid Coast live oaks.',
      'Step inside the cutaway pavilion and orbit your gaze to watch the prismatic colors shift.',
    ],
    dragHint: 'Click for Night LED mode · Drag to orbit 360°',
  },
  'art-curious': {
    tagline: 'A life-size California grizzly bear hand-coated in over 160,000 real copper pennies prying up its plinth.',
    quickFacts: [
      { label: 'Size', value: '2.4 m × 3.2 m' },
      { label: 'Surface', value: '160,000+ Pennies' },
      { label: 'Location', value: 'West Art Walk' },
    ],
    highlights: [
      'Edge-set U.S. copper pennies shimmer like sculpted bronze fur that warms dramatically at golden hour.',
      'Honors California’s state mammal—the native grizzly—sparking curiosity and ecological reflection.',
      'Zoom in on the lifted corner slab and look for the playful brass “Curious?” plaque below.',
    ],
    dragHint: 'Drag to inspect copper fur · Scroll to zoom',
  },
  'art-rockspinner': {
    tagline: 'A multi-ton Sierra granite boulder poised on precision ball bearings so a fingertip sets it spinning.',
    quickFacts: [
      { label: 'Height', value: '~3.5 m Total' },
      { label: 'Material', value: 'Granite & Steel' },
      { label: 'Location', value: 'Southwest Art Walk' },
    ],
    highlights: [
      'Uncut California Sierra granite glides silently over 18 gleaming chrome ball bearings.',
      'Pays homage to the 1869 bicycle ball bearing—pairing raw geological mass with effortless physics.',
      'Click the granite boulder right here or press “Spin Rockspinner” to impart real angular momentum.',
    ],
    dragHint: 'Click boulder to spin · Drag to rotate 360°',
  },
  'art-quantum-meditation': {
    tagline: 'A seated meditating figure sliced into parallel mirror-steel slabs that optically vanish head-on.',
    quickFacts: [
      { label: 'Dimensions', value: '2.8 m × 2.2 m' },
      { label: 'Material', value: 'Mirror Stainless Steel' },
      { label: 'Location', value: 'South Art Walk' },
    ],
    highlights: [
      'Waterjet-cut mirror slabs reflect sky and oaks from the side, yet dissolve into thin air straight-on.',
      'Sculpted by former quantum physicist Julian Voss-Andreae to visualize wave–particle duality.',
      'Drag slowly toward the front axis—or press “View Vanishing Angle”—to watch the figure disappear.',
    ],
    dragHint: 'Drag straight-on to vanish · Scroll to zoom',
  },
  'art-go': {
    tagline:
      'A walk-in white-steel geodesic lattice dome packed with flippable black-and-white Go discs.',
    quickFacts: [
      { label: 'Scale', value: '5.3 m × 2.35 m Dome' },
      { label: 'Structure', value: 'White Steel Diagrid' },
      { label: 'Location', value: 'East Art Walk' },
    ],
    highlights: [
      'Step right inside the wide arched white tubular steel dome resting on its curved concrete curb.',
      'Inspired by the 4,000-year-old board game Go, DeepMind’s AlphaGo, and everyday human curiosity.',
      'Click the dome—or press “Flip Go Discs”—to send a tactile ripple cascading across the curved lattice.',
    ],
    dragHint: 'Click dome to flip discs · Drag to rotate 360°',
  },
  'art-farm-to-table': {
    tagline: 'A radiant three-panel indoor mural tracing California’s living food cycle from orchard soil to table.',
    quickFacts: [
      { label: 'Scale', value: '9 m × 2.8 m' },
      { label: 'Medium', value: 'Low-VOC Mural' },
      { label: 'Location', value: 'Café @ Mountain View' },
    ],
    highlights: [
      'Low-VOC Red List Free archival pigments glow softly beneath clerestory café daylight.',
      'Commissioned via Google’s Artist-in-Residence (AiR) program for its first public dining room.',
      'Find the three-panel story stretching above the banquette along the Café’s north dining wall.',
    ],
    dragHint: 'Drag to view all 3 panels · Scroll to zoom',
  },
  'art-maka-oniye': {
    tagline: 'Hand-pulled earth-pigment monotypes uniting Indigenous ecological stewardship with future technology.',
    quickFacts: [
      { label: 'Gallery Span', value: '~4.5 m Suite' },
      { label: 'Medium', value: 'Archival Monotype' },
      { label: 'Location', value: 'Google Store' },
    ],
    highlights: [
      'Layered ochre, sienna, and deep indigo inks on cotton rag framed in sustainable FSC light oak.',
      'Created by Oglála Lakȟóta Sioux artist-in-residence Angelica Trimble-Yanu (“Breathing Earth”).',
      'Spot the framed monotype suite illuminated by warm 3000K track lights on the Store’s west wall.',
    ],
    dragHint: 'Drag to inspect framed prints · Scroll to zoom',
  },
  'art-gradient-canvas': {
    tagline: 'A luminous concourse-spanning digital art gallery exploring creative dialogue between artists and AI.',
    quickFacts: [
      { label: 'Format', value: 'Fine-Pitch LED Suite' },
      { label: 'Curators', value: 'Gray Area & HLW' },
      { label: 'Location', value: 'Main Concourse' },
    ],
    highlights: [
      'Flowing generative pigment streams cast gentle color reflections onto the honed terrazzo floor.',
      'Features landmark AI & generative works by Refik Anadol, Casey Reas, Trevor Paglen & collaborators.',
      'Stroll the full Gradient Canvas Concourse linking the Store, Pop-Up, Café, and Huddle.',
    ],
    dragHint: 'Drag to inspect slim LED monolith · Scroll to zoom',
  },
};

const ARCH_CARD_FALLBACKS: Record<string, { tagline: string; highlights: [string, string, string]; dragHint: string }> = {
  'arch-dragonscale': {
    tagline: 'Prismatic silver BIPV solar shingles drape the catenary roof to capture low-angle morning to dusk sun.',
    highlights: [
      'Faceted rhomboidal shingles generate ~4 MW (~40% of building power) while cutting sky glare.',
      'Co-designed by BIG (Bjarke Ingels Group) and Heatherwick Studio over warm acoustic mass timber.',
      'Rotate underneath the maquette to see the warm FSC timber soffit beneath the silver solar skin.',
    ],
    dragHint: 'Drag to inspect shingles & soffit · Scroll to zoom',
  },
  'arch-smiles': {
    tagline: 'Sixty-four sculpted arc clerestory windows peel open across the canopy to flood interiors with soft daylight.',
    highlights: [
      'Each curved hood is calibrated to Mountain View sun angles for glare-free indirect illumination.',
      'Spans sweeping roof waves rising from 14.6 m eaves up to the 33.8 m canopy summit.',
      'Orbit around the cutaway to inspect the mullioned crescent glass lens and daylight shafts.',
    ],
    dragHint: 'Drag around skylight cutaway · Scroll to zoom',
  },
  'arch-timber-masts': {
    tagline: 'Aircraft-hangar-inspired tapered steel masts suspend a flexible mass-timber roof above adaptable interiors.',
    highlights: [
      'Over 99% FSC-certified lumber spans CLT floor plates and acoustic slatted soffits.',
      'Decoupling the long-span shell from interior partitions lets workspaces evolve over decades.',
      'Orbit beneath the spider-strut steel capital to view the timber waffle grid overhead.',
    ],
    dragHint: 'Drag to inspect spider-strut capital · Scroll to zoom',
  },
  'arch-geothermal': {
    tagline: 'North America’s largest campus geoexchange pile network taps earth temperature to slash cooling water use.',
    highlights: [
      'Closed-loop pipes inside 2,500 structural foundation piles cut cooling water use by ~90%.',
      'Saves ~5 million gallons of water annually while stabilizing heating and cooling year-round.',
      'Rotate the translucent earth cutaway to trace cool and warm thermal loops pulsing underground.',
    ],
    dragHint: 'Drag to inspect earth-strata piles · Scroll to zoom',
  },
  'arch-cistern': {
    tagline: 'An Olympic-pool-sized underground cistern harvests canopy stormwater for 100% non-potable campus reuse.',
    highlights: [
      'Stores 721,000 gallons of harvested rainwater for native landscape irrigation and building flushing.',
      'Paired with surface river-cobble and sedge bioswales to advance Google’s 120% water replenishment goal.',
      'Orbit the cross-section maquette to see roof runoff channeling straight into the basement basin.',
    ],
    dragHint: 'Drag around cistern cutaway · Scroll to zoom',
  },
  'arch-all-electric': {
    tagline: 'Fossil-fuel-free all-electric kitchens and building systems power Café @ Mountain View with clean electricity.',
    highlights: [
      'Zero on-site natural gas combustion improves kitchen air quality for chefs and visitors alike.',
      'Commercial induction ranges, ovens, and espresso bars run directly on solar and clean grid power.',
      'Orbit the all-electric induction maquette to inspect the solar-to-kitchen clean energy loop.',
    ],
    dragHint: 'Drag to inspect induction island · Scroll to zoom',
  },
  'arch-reoaking': {
    tagline: 'Four restored native acres bring Santa Clara Valley Coast live oaks and Monarch pollinator meadows back to life.',
    highlights: [
      'Landscape architects Hargreaves Jones replaced corporate lawns with drought-resilient native flora.',
      'Coast live oaks, sycamores, and narrowleaf milkweed nurture Monarch butterflies and songbirds.',
      'Orbit the terraced oak-grove maquette to spot the river-cobble bioswale and milkweed blooms.',
    ],
    dragHint: 'Drag around native oak maquette · Scroll to zoom',
  },
  'arch-living-building': {
    tagline: 'LEED v4 Platinum and ILFI Living Building Materials Petal design welcomes the entire public straight inside.',
    highlights: [
      'Thousands of interior finishes vetted 100% ILFI Red List Free—including FSC oak and natural cork.',
      'Bird-safe low-iron glass curtain walls and zero-step thresholds connect plaza to indoor venues.',
      'Rotate the pavilion cutaway to see the bird-safe glass facade and warm oak ribbon wall.',
    ],
    dragHint: 'Drag around pavilion cutaway · Scroll to zoom',
  },
};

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

function getStageBackdropClass(itemId: string, nightMode: boolean): string {
  if (itemId === 'art-gradient-canvas' || nightMode) {
    return 'bg-gradient-to-b from-[#1a2030] via-[#131825] to-[#0d111a]';
  }
  if (itemId === 'art-the-orb' || itemId === 'art-quantum-meditation') {
    return 'bg-gradient-to-b from-[#eaedf2] via-[#e1e5ec] to-[#d7dce5]';
  }
  return 'bg-gradient-to-b from-[#f4f3ef] via-[#ecebe6] to-[#e4e3dc]';
}

function isDarkStage(itemId: string, nightMode: boolean): boolean {
  return itemId === 'art-gradient-canvas' || nightMode;
}

// ============================================================================
// 1. PUBLIC ART GALLERY MODAL (VISUAL-FIRST 2-COLUMN MUSEUM SHOWCASE)
// ============================================================================

export const ArtDetailModal: React.FC<ArtDetailModalProps> = ({
  payloadId,
  world,
  onClose,
}) => {
  const artworks = useMemo(() => getPublicArtworks() as ExtendedArtworkItem[], []);
  const inspectedArtIds = useWorldStore((s) => s.inspectedArtIds);
  const markArtInspected = useWorldStore((s) => s.markArtInspected);
  const triggerArtAction = useWorldStore((s) => s.triggerArtAction);
  const showToast = useWorldStore((s) => s.showToast);

  const [selected, setSelected] = useState<ExtendedArtworkItem>(
    () => resolveArtwork(artworks, payloadId) as ExtendedArtworkItem,
  );
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const [storyOpen, setStoryOpen] = useState(false);
  const [actionSignal, setActionSignal] = useState<SculptureActionSignal | null>(null);
  const [interactiveState, setInteractiveState] = useState({
    vanishingAligned: false,
    nightMode: false,
  });

  useEffect(() => {
    if (payloadId) {
      setSelected(resolveArtwork(artworks, payloadId) as ExtendedArtworkItem);
    }
  }, [payloadId, artworks]);

  // Reset per-artwork UI state cleanly whenever artwork changes
  useEffect(() => {
    setPhotoFailed(false);
    setPhotoLoaded(false);
    setStoryOpen(false);
    setInteractiveState({ vanishingAligned: false, nightMode: false });
    if (!selected?.referencePhotoUrl) {
      setViewMode('3d');
    }
  }, [selected?.id, selected?.referencePhotoUrl]);

  // Automatically record inspection in discovery progress
  useEffect(() => {
    if (selected?.id) {
      markArtInspected(selected.id);
    }
  }, [selected?.id, markArtInspected]);

  const currentIdx = useMemo(
    () => Math.max(0, artworks.findIndex((a) => a.id === selected.id)),
    [artworks, selected.id],
  );

  const goPrev = useCallback(() => {
    const prev = artworks[(currentIdx - 1 + artworks.length) % artworks.length];
    setSelected(prev);
    world?.playUiChime('click');
  }, [artworks, currentIdx, world]);

  const goNext = useCallback(() => {
    const next = artworks[(currentIdx + 1) % artworks.length];
    setSelected(next);
    world?.playUiChime('click');
  }, [artworks, currentIdx, world]);

  // Keyboard Left/Right gallery flipping inside modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        goPrev();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [goPrev, goNext]);

  const fireStudioAction = useCallback((type: SculptureActionType) => {
    setViewMode('3d');
    setActionSignal((prev) => ({ id: (prev?.id ?? 0) + 1, type }));
  }, []);

  const handleTeleportToWorld = () => {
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
      world?.teleportTo([16, 0, 49.5], [16, 1.6, 44], 'first-person', false);
      world?.playUiChime('discover');
      showToast('Quantum Meditation II', 'Sidestep left & right to watch the sliced steel figure materialize and vanish!');
      onClose();
      return;
    }

    const [ax, ay, az] = selected.position;
    const viewPos: [number, number, number] = selected.indoor
      ? [ax, ay, az + 3.2]
      : [ax - 4.5, 0, az + 4.5];
    world?.teleportTo(viewPos, [ax, ay + 1.6, az], 'first-person', false);
    world?.playUiChime('click');
    onClose();
  };

  // Stage-level direct interactive action pill (live in-modal interaction OR step-inside teleport)
  const getStageAction = (
    art: ExtendedArtworkItem,
  ): { label: string; icon: React.ReactNode; onClick: () => void; style: string } => {
    switch (art.id) {
      case 'art-rockspinner':
        return {
          label: 'Spin Rockspinner',
          icon: <RotateCw className="h-3.5 w-3.5" />,
          onClick: () => {
            fireStudioAction('spin');
            triggerArtAction('art-rockspinner');
            window.dispatchEvent(
              new CustomEvent('gve:art-action', { detail: { artId: 'art-rockspinner', action: 'spin' } }),
            );
            world?.playUiChime('discover');
          },
          style: 'bg-amber-500 text-stone-950 hover:bg-amber-400',
        };
      case 'art-go':
        return {
          label: 'Flip Go Discs',
          icon: <RefreshCw className="h-3.5 w-3.5" />,
          onClick: () => {
            fireStudioAction('flip');
            triggerArtAction('art-go');
            window.dispatchEvent(
              new CustomEvent('gve:art-action', { detail: { artId: 'art-go', action: 'flip' } }),
            );
            world?.playUiChime('discover');
          },
          style: 'bg-slate-900 text-white hover:bg-slate-800',
        };
      case 'art-quantum-meditation':
        return {
          label: interactiveState.vanishingAligned ? 'Show Solid Angle' : 'View Vanishing Angle',
          icon: <Eye className="h-3.5 w-3.5" />,
          onClick: () => {
            fireStudioAction('vanish-toggle');
            world?.playUiChime('discover');
          },
          style: 'bg-cyan-600 text-white hover:bg-cyan-500',
        };
      case 'art-halo':
        return {
          label: 'Step Inside Halo',
          icon: <Sparkles className="h-3.5 w-3.5" />,
          onClick: handleTeleportToWorld,
          style: 'bg-gradient-to-r from-amber-500 via-fuchsia-500 to-indigo-500 text-white hover:brightness-110',
        };
      case 'art-the-orb':
        return {
          label: 'Step Inside The Orb',
          icon: <Compass className="h-3.5 w-3.5" />,
          onClick: handleTeleportToWorld,
          style: 'bg-sky-600 text-white hover:bg-sky-500',
        };
      case 'art-curious':
        return {
          label: 'Inspect Lifted Plinth',
          icon: <Sparkles className="h-3.5 w-3.5" />,
          onClick: () => {
            fireStudioAction('inspect-detail');
            world?.playUiChime('click');
          },
          style: 'bg-amber-700 text-white hover:bg-amber-600',
        };
      default:
        return {
          label: `Visit ${art.title}`,
          icon: <MapPin className="h-3.5 w-3.5" />,
          onClick: handleTeleportToWorld,
          style: 'bg-[#4285F4] text-white hover:bg-blue-500',
        };
    }
  };

  if (!selected) return null;

  const fallback = ART_CARD_FALLBACKS[selected.id] ?? {
    tagline: selected.description,
    quickFacts: [
      { label: 'Year', value: selected.year },
      { label: 'Zone', value: selected.zone.replace('-', ' ') },
      { label: 'Type', value: selected.indoor ? 'Indoor Gallery' : 'Outdoor Plaza' },
    ],
    highlights: [
      selected.lightInteraction,
      selected.description,
      selected.interactiveHint ?? 'Explore up close in the 3D plaza.',
    ] as [string, string, string],
    dragHint: 'Drag to rotate 360° · Scroll to zoom',
  };

  const tagline = selected.tagline ?? fallback.tagline;
  const quickFacts = (selected.quickFacts && selected.quickFacts.length >= 3
    ? selected.quickFacts
    : fallback.quickFacts
  ).slice(0, 3);
  const highlights = (selected.highlights && selected.highlights.length >= 3
    ? selected.highlights
    : fallback.highlights
  ).slice(0, 3);

  const hasValidPhoto = Boolean(selected.referencePhotoUrl) && !photoFailed;
  const showingPhoto = viewMode === 'photo' && hasValidPhoto;
  const darkStage = isDarkStage(selected.id, interactiveState.nightMode) && !showingPhoto;
  const supportsNightToggle = selected.id === 'art-the-orb' || selected.id === 'art-halo';
  const stageAction = getStageAction(selected);

  const highlightIcons = [
    <Sparkles key="hl-0" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />,
    <Palette key="hl-1" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />,
    <Hand key="hl-2" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />,
  ];

  return (
    <div className="flex h-[min(90vh,750px)] w-[min(96vw,1060px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#10141c]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Compact Museum Top Rail */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0d1118]/90 px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 sm:inline-flex">
            <CheckCircle2 className="h-3 w-3" />
            {inspectedArtIds.length}/{artworks.length}
          </span>

          {/* Quick-Jump Artwork Strip */}
          <div className="flex items-center gap-1 overflow-x-auto py-0.5">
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
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-white/70 bg-white text-slate-950 shadow-sm'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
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
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Art Showcase"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main 2-Column Visual-First Showcase */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* LEFT COLUMN (~52%): Pure Empty-Backdrop Visual Stage */}
        <div
          className={`relative flex min-h-[280px] flex-1 flex-col overflow-hidden transition-colors duration-500 md:h-full md:w-[52%] md:flex-none ${
            showingPhoto
              ? 'bg-gradient-to-b from-[#f4f3ef] via-[#ecebe6] to-[#e4e3dc]'
              : getStageBackdropClass(selected.id, interactiveState.nightMode)
          }`}
        >
          {/* Isolated 3D Studio Sculpture Cutout */}
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              showingPhoto ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <ArtSculpturePreview3D
              itemId={selected.id}
              actionSignal={actionSignal}
              autoSpin={autoSpin}
              active={!showingPhoto}
              onSculptureClick={() => world?.playUiChime('discover')}
              onInteractiveStateChange={setInteractiveState}
            />
          </div>

          {/* Clean Framed Real Photo View (when referencePhotoUrl is available & toggled) */}
          {showingPhoto && selected.referencePhotoUrl && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 pt-16 pb-16 sm:p-8 sm:pt-16 sm:pb-16">
              <div className="relative flex max-h-full max-w-full items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-white p-2 shadow-xl">
                {!photoLoaded && (
                  <div className="flex h-56 w-72 animate-pulse items-center justify-center rounded-xl bg-stone-200 text-xs font-medium text-stone-500">
                    Loading gallery photograph…
                  </div>
                )}
                <img
                  key={selected.referencePhotoUrl}
                  src={selected.referencePhotoUrl}
                  alt={`${selected.title} by ${selected.artist}`}
                  referrerPolicy="no-referrer"
                  onLoad={() => setPhotoLoaded(true)}
                  onError={() => {
                    setPhotoFailed(true);
                    setViewMode('3d');
                  }}
                  className={`max-h-[420px] max-w-full rounded-xl object-contain transition-opacity duration-300 ${
                    photoLoaded ? 'opacity-100' : 'pointer-events-none absolute h-0 w-0 opacity-0'
                  }`}
                />
              </div>
              {selected.referencePhotoCredit && (
                <div className="mt-2.5 max-w-[90%] truncate rounded-full bg-black/10 px-3 py-1 text-[10px] font-medium text-slate-700">
                  Photo · {selected.referencePhotoCredit}
                </div>
              )}
            </div>
          )}

          {/* Top-Left Stage Controls: 3D Sculpture / Real Photo Toggle + Optical Vanishing Status */}
          <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {hasValidPhoto && (
                <div
                  className={`inline-flex items-center rounded-full border p-0.5 backdrop-blur-md ${
                    darkStage
                      ? 'border-white/15 bg-black/45'
                      : 'border-black/10 bg-white/80 shadow-sm'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('3d');
                      world?.playUiChime('click');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      !showingPhoto
                        ? darkStage
                          ? 'bg-white text-slate-950'
                          : 'bg-slate-900 text-white'
                        : darkStage
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Box className="h-3 w-3" />
                    3D Sculpture
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('photo');
                      world?.playUiChime('click');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      showingPhoto
                        ? 'bg-slate-900 text-white'
                        : darkStage
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Camera className="h-3 w-3" />
                    Real Photo
                  </button>
                </div>
              )}

              {!showingPhoto && selected.id === 'art-quantum-meditation' && interactiveState.vanishingAligned && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-950/85 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 shadow-sm backdrop-blur-md">
                  <Eye className="h-3 w-3" />
                  Vanishing Axis Aligned
                </span>
              )}
            </div>

            {/* Top-Right Minimal 3D Studio Controls */}
            {!showingPhoto && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                {supportsNightToggle && (
                  <button
                    type="button"
                    onClick={() => {
                      fireStudioAction('light-toggle');
                      world?.playUiChime('click');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
                      darkStage
                        ? 'border-amber-300/40 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                        : 'border-black/10 bg-white/80 text-slate-700 shadow-sm hover:bg-white'
                    }`}
                    title="Toggle Daylight / Twilight Glow"
                  >
                    {interactiveState.nightMode ? (
                      <>
                        <Sun className="h-3 w-3" />
                        Daylight
                      </>
                    ) : (
                      <>
                        <Moon className="h-3 w-3" />
                        Twilight Glow
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAutoSpin((v) => !v)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
                    darkStage
                      ? autoSpin
                        ? 'border-white/30 bg-white/20 text-white'
                        : 'border-white/15 bg-black/40 text-slate-300 hover:bg-white/15'
                      : autoSpin
                        ? 'border-slate-900/20 bg-slate-900 text-white shadow-sm'
                        : 'border-black/10 bg-white/80 text-slate-600 shadow-sm hover:bg-white'
                  }`}
                  title={autoSpin ? 'Pause turntable rotation' : 'Resume turntable rotation'}
                  aria-label="Toggle Auto-Rotate"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => fireStudioAction('reset')}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition ${
                    darkStage
                      ? 'border-white/15 bg-black/40 text-slate-200 hover:bg-white/15'
                      : 'border-black/10 bg-white/80 text-slate-700 shadow-sm hover:bg-white'
                  }`}
                  title="Reset studio angle"
                  aria-label="Reset View"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Stage Bar: Drag Hint + Direct Interactive Action Pill */}
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-medium backdrop-blur-md ${
                darkStage
                  ? 'border border-white/10 bg-black/45 text-slate-300'
                  : 'border border-black/10 bg-white/80 text-slate-600 shadow-sm'
              }`}
            >
              {showingPhoto ? 'Reference photograph on clean gallery mat' : fallback.dragHint}
            </span>

            <button
              type="button"
              onClick={stageAction.onClick}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-md transition ${stageAction.style}`}
            >
              {stageAction.icon}
              {stageAction.label}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (~48%): Crisp, Airy, Scannable Curatorial Card */}
        <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 bg-[#121721] md:w-[48%] md:flex-none md:border-l md:border-t-0">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
            {/* Artist & Year Pill + Title + Punchy Tagline */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  <Palette className="h-3 w-3 text-amber-300" />
                  {selected.artist} · {selected.year}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                  {selected.indoor ? 'Indoor Gallery' : 'Public Plaza'}
                </span>
              </div>

              <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-white sm:text-[26px]">
                {selected.title}
              </h2>

              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{tagline}</p>
            </div>

            {/* 3 Clean Visual Stat Chips */}
            <div className="grid grid-cols-3 gap-2">
              {quickFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {fact.label}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold leading-snug text-white">
                    {fact.value}
                  </div>
                </div>
              ))}
            </div>

            {/* 3 Short Crisp Bullet Highlights */}
            <ul className="space-y-2.5">
              {highlights.map((item, idx) => (
                <li
                  key={`${selected.id}-hl-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs leading-relaxed text-slate-200"
                >
                  {highlightIcons[idx] ?? highlightIcons[0]}
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Collapsible "More about the story" Disclosure (Collapsed by default!) */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
              <button
                type="button"
                onClick={() => setStoryOpen((v) => !v)}
                aria-expanded={storyOpen}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-200 transition hover:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-blue-300" />
                  More about the story
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                    storyOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {storyOpen && (
                <div className="space-y-3 border-t border-white/10 px-4 py-3.5 text-xs leading-relaxed text-slate-300">
                  <p>{selected.story}</p>
                  <div className="space-y-1.5 border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                    <p>
                      <span className="font-semibold text-slate-200">Materials: </span>
                      {selected.materials}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-200">Dimensions: </span>
                      {selected.dimensions}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-200">Light: </span>
                      {selected.lightInteraction}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Gallery Switcher + Visit CTA */}
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-black/30 px-5 py-3.5">
            {/* Previous / Next Artwork Switcher Arrows */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
                aria-label="Previous Artwork"
                title="Previous Artwork (Left Arrow)"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[44px] text-center text-xs font-semibold tabular-nums text-slate-300">
                {currentIdx + 1} / {artworks.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
                aria-label="Next Artwork"
                title="Next Artwork (Right Arrow)"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTeleportToWorld}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4285F4] px-3.5 py-2 text-xs font-bold text-white shadow-md transition hover:bg-blue-500"
              >
                <MapPin className="h-3.5 w-3.5" />
                Visit in {selected.indoor ? 'Gallery' : 'Plaza'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. ARCHITECTURE & SUSTAINABILITY MODAL (VISUAL-FIRST 2-COLUMN MAQUETTE SHOWCASE)
// ============================================================================

export const ArchitectureHotspotModal: React.FC<ArchitectureModalProps> = ({
  payloadId,
  world,
  onClose,
}) => {
  const hotspots = useMemo(() => getArchitectureHotspots() as ExtendedHotspot[], []);
  const discoveredHotspots = useWorldStore((s) => s.discoveredHotspots);
  const markHotspotDiscovered = useWorldStore((s) => s.markHotspotDiscovered);

  const [selected, setSelected] = useState<ExtendedHotspot>(
    () => resolveHotspot(hotspots, payloadId) as ExtendedHotspot,
  );
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);
  const [storyOpen, setStoryOpen] = useState(false);
  const [actionSignal, setActionSignal] = useState<SculptureActionSignal | null>(null);

  useEffect(() => {
    if (payloadId) {
      setSelected(resolveHotspot(hotspots, payloadId) as ExtendedHotspot);
    }
  }, [payloadId, hotspots]);

  useEffect(() => {
    setPhotoFailed(false);
    setPhotoLoaded(false);
    setStoryOpen(false);
    if (!selected?.referencePhotoUrl) {
      setViewMode('3d');
    }
  }, [selected?.id, selected?.referencePhotoUrl]);

  useEffect(() => {
    if (selected?.id) {
      markHotspotDiscovered(selected.id);
    }
  }, [selected?.id, markHotspotDiscovered]);

  const currentIdx = useMemo(
    () => Math.max(0, hotspots.findIndex((h) => h.id === selected.id)),
    [hotspots, selected.id],
  );

  const goPrev = useCallback(() => {
    const prev = hotspots[(currentIdx - 1 + hotspots.length) % hotspots.length];
    setSelected(prev);
    world?.playUiChime('click');
  }, [hotspots, currentIdx, world]);

  const goNext = useCallback(() => {
    const next = hotspots[(currentIdx + 1) % hotspots.length];
    setSelected(next);
    world?.playUiChime('click');
  }, [hotspots, currentIdx, world]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        goPrev();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [goPrev, goNext]);

  const fireStudioAction = useCallback((type: SculptureActionType) => {
    setViewMode('3d');
    setActionSignal((prev) => ({ id: (prev?.id ?? 0) + 1, type }));
  }, []);

  const categoryIcon = (cat: Hotspot['category']) => {
    switch (cat) {
      case 'solar':
        return <Sun className="h-3.5 w-3.5 text-amber-300" />;
      case 'water':
        return <Droplets className="h-3.5 w-3.5 text-sky-300" />;
      case 'energy':
        return <Zap className="h-3.5 w-3.5 text-yellow-300" />;
      case 'ecology':
        return <Leaf className="h-3.5 w-3.5 text-emerald-300" />;
      case 'structure':
        return <Building2 className="h-3.5 w-3.5 text-slate-200" />;
      default:
        return <Flame className="h-3.5 w-3.5 text-blue-300" />;
    }
  };

  if (!selected) return null;

  const fallback = ARCH_CARD_FALLBACKS[selected.id] ?? {
    tagline: selected.summary,
    highlights: [
      selected.summary,
      selected.details ?? 'Designed by BIG (Bjarke Ingels Group) + Heatherwick Studio.',
      `Explore in the ${selected.area.replace('-', ' ')} zone.`,
    ] as [string, string, string],
    dragHint: 'Drag to orbit architectural maquette · Scroll to zoom',
  };

  const tagline = selected.tagline ?? fallback.tagline;
  const quickFacts = (selected.quickFacts && selected.quickFacts.length >= 3
    ? selected.quickFacts
    : selected.stats
  ).slice(0, 3);
  const highlights = (selected.highlights && selected.highlights.length >= 3
    ? selected.highlights
    : fallback.highlights
  ).slice(0, 3);

  const hasValidPhoto = Boolean(selected.referencePhotoUrl) && !photoFailed;
  const showingPhoto = viewMode === 'photo' && hasValidPhoto;

  const archHighlightIcons = [
    <Sparkles key="ahl-0" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />,
    <Building2 key="ahl-1" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />,
    <Eye key="ahl-2" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />,
  ];

  return (
    <div className="flex h-[min(90vh,750px)] w-[min(96vw,1060px)] flex-col overflow-hidden rounded-3xl border border-emerald-300/20 bg-[#0e151a]/95 text-slate-100 shadow-2xl backdrop-blur-2xl">
      {/* Compact Architecture Top Rail */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0a1014]/90 px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 sm:inline-flex">
            <CheckCircle2 className="h-3 w-3" />
            {discoveredHotspots.length}/{hotspots.length}
          </span>

          <div className="flex items-center gap-1 overflow-x-auto py-0.5">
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
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-sm'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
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
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20"
          aria-label="Close Architecture Showcase"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main 2-Column Visual-First Showcase */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* LEFT COLUMN (~52%): Pure Empty-Backdrop 3D Architectural Maquette Stage */}
        <div className="relative flex min-h-[280px] flex-1 flex-col overflow-hidden bg-gradient-to-b from-[#f4f3ef] via-[#ecebe6] to-[#e4e3dc] md:h-full md:w-[52%] md:flex-none">
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              showingPhoto ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <ArtSculpturePreview3D
              itemId={selected.id}
              actionSignal={actionSignal}
              autoSpin={autoSpin}
              active={!showingPhoto}
            />
          </div>

          {showingPhoto && selected.referencePhotoUrl && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 pt-16 pb-16 sm:p-8 sm:pt-16 sm:pb-16">
              <div className="relative flex max-h-full max-w-full items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-white p-2 shadow-xl">
                {!photoLoaded && (
                  <div className="flex h-56 w-72 animate-pulse items-center justify-center rounded-xl bg-stone-200 text-xs font-medium text-stone-500">
                    Loading architectural photograph…
                  </div>
                )}
                <img
                  key={selected.referencePhotoUrl}
                  src={selected.referencePhotoUrl}
                  alt={selected.title}
                  referrerPolicy="no-referrer"
                  onLoad={() => setPhotoLoaded(true)}
                  onError={() => {
                    setPhotoFailed(true);
                    setViewMode('3d');
                  }}
                  className={`max-h-[420px] max-w-full rounded-xl object-contain transition-opacity duration-300 ${
                    photoLoaded ? 'opacity-100' : 'pointer-events-none absolute h-0 w-0 opacity-0'
                  }`}
                />
              </div>
              {selected.referencePhotoCredit && (
                <div className="mt-2.5 max-w-[90%] truncate rounded-full bg-black/10 px-3 py-1 text-[10px] font-medium text-slate-700">
                  Photo · {selected.referencePhotoCredit}
                </div>
              )}
            </div>
          )}

          {/* Top Controls */}
          <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-2">
              {hasValidPhoto && (
                <div className="inline-flex items-center rounded-full border border-black/10 bg-white/80 p-0.5 shadow-sm backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('3d');
                      world?.playUiChime('click');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      !showingPhoto ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Box className="h-3 w-3" />
                    3D Model
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('photo');
                      world?.playUiChime('click');
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      showingPhoto ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    <Camera className="h-3 w-3" />
                    Real Photo
                  </button>
                </div>
              )}
            </div>

            {!showingPhoto && (
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAutoSpin((v) => !v)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition ${
                    autoSpin
                      ? 'border-slate-900/20 bg-slate-900 text-white'
                      : 'border-black/10 bg-white/80 text-slate-600 hover:bg-white'
                  }`}
                  title={autoSpin ? 'Pause rotation' : 'Resume rotation'}
                  aria-label="Toggle Auto-Rotate"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => fireStudioAction('reset')}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-white/80 text-slate-700 shadow-sm backdrop-blur-md transition hover:bg-white"
                  title="Reset view"
                  aria-label="Reset View"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Stage Bar */}
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-black/10 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur-md">
              {showingPhoto ? 'Reference photograph on clean gallery mat' : fallback.dragHint}
            </span>

            <button
              type="button"
              onClick={() => {
                fireStudioAction('inspect-detail');
                world?.playUiChime('click');
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md transition hover:bg-emerald-500"
            >
              <Eye className="h-3.5 w-3.5" />
              Inspect Cutaway
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (~48%): Concise Engineering & Sustainability Card */}
        <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 bg-[#101920] md:w-[48%] md:flex-none md:border-l md:border-t-0">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  {categoryIcon(selected.category)}
                  BIG + Heatherwick Studio
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium capitalize text-slate-400">
                  {selected.area.replace('-', ' ')}
                </span>
              </div>

              <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-white sm:text-[26px]">
                {selected.title}
              </h2>

              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{tagline}</p>
            </div>

            {/* 3 Clean Visual Stat Chips */}
            <div className="grid grid-cols-3 gap-2">
              {quickFacts.map((st) => (
                <div
                  key={st.label}
                  className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] px-3 py-2.5"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    {st.label}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold leading-snug text-white">
                    {st.value}
                  </div>
                </div>
              ))}
            </div>

            {/* 3 Short Crisp Bullet Highlights */}
            <ul className="space-y-2.5">
              {highlights.map((item, idx) => (
                <li
                  key={`${selected.id}-hl-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-xs leading-relaxed text-slate-200"
                >
                  {archHighlightIcons[idx] ?? archHighlightIcons[0]}
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Collapsible "More about the story" Engineering Deep Dive */}
            {selected.details && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => setStoryOpen((v) => !v)}
                  aria-expanded={storyOpen}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-200 transition hover:text-white"
                >
                  <span className="inline-flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-emerald-300" />
                    More about the engineering
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                      storyOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {storyOpen && (
                  <div className="space-y-2.5 border-t border-white/10 px-4 py-3.5 text-xs leading-relaxed text-slate-300">
                    <p>{selected.summary}</p>
                    <p className="text-slate-400">{selected.details}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Switcher + Fly/Go CTA */}
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-black/30 px-5 py-3.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
                aria-label="Previous Architecture Feature"
                title="Previous Feature (Left Arrow)"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[44px] text-center text-xs font-semibold tabular-nums text-slate-300">
                {currentIdx + 1} / {hotspots.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
                aria-label="Next Architecture Feature"
                title="Next Feature (Right Arrow)"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                world?.teleportToLocation(selected.area, false);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md transition hover:bg-emerald-400"
            >
              <Compass className="h-3.5 w-3.5" />
              Go to {selected.area.replace('-', ' ')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
