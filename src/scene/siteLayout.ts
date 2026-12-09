import type {
  AABBCollider,
  CameraMode,
  GuidedTourStop,
  LocationId,
  SurfaceType,
  Vec3Tuple,
} from '../types/world';

/**
 * SINGLE SOURCE OF TRUTH for the 3D coordinate system of the
 * Google Visitor Experience at Gradient Canopy (2000 N. Shoreline Blvd, Mountain View, CA).
 *
 * v5 Photo-Accurate Spatial Layout:
 * - Right-handed Y-up, 1 unit = 1 meter
 * - Lower Street (Visitor Drive) & South Outdoor Art Plaza datum: y = 0.0
 * - Elevated Visitor Concrete Terrace datum: TERRACE_Y = 0.96m (X: [-52, 46], Z: [-22, 16.0])
 * - Interior terrazzo & Elevated Dark-Wood Café Deck datum: INTERIOR_FLOOR_Y = PATIO_DECK_Y = 0.98m
 * - Continuous east-west Visitor Drive street (Z: [17.0, 24.0], y = 0.0) separating the
 *   elevated Visitor Experience terrace from the South Outdoor Art Plaza (Z: [24.5, 56.5], y = 0.0)
 * - 4 wide concrete stairways + West ADA ramp bridging smoothly between y = 0 and y = 0.96m
 * - 3 Giant Google-colored Pinwheels anchored on the elevated terrace directly in front of Google Store
 * - Ground-floor 4-zone West -> East strip along Z: [-14, +4] (Pop-Up Shop removed):
 *     [Office Entrance (-48..-36) + Cedar Vestibule Z:[4.0,6.6]] | [Google Store (-36..-8)] | [Café (-8..+20)] <-> [The Huddle (+20..+42)]
 *   Office Entrance is badge-only (solid glass vestibule collider); Google Store stays 100% separate
 *   from Café at X = -8; Café @ Mountain View & The Huddle connect via `door-cafe-huddle` at X = +20.
 * - Rear Gradient Canvas Discovery Gallery (Z: [-20, -14]) entered cleanly via West (X=-48)
 *   and East (X=+42) elevated terrace exterior portals.
 */

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomSpec extends Rect2D {
  id: LocationId;
  name: string;
  floorY: number;
  ceilingY: number;
  indoor: boolean;
  surface: SurfaceType;
}

export interface DoorwayOpening {
  id: string;
  label: string;
  /** Interval along the wall's running axis (X for axis:'x', Z for axis:'z') */
  minSpan: number;
  maxSpan: number;
  /** Clear walkable vertical opening height in meters */
  height: number;
}

export interface WallSpec {
  id: string;
  /** 'x' = wall runs along X at fixed Z; 'z' = wall runs along Z at fixed X */
  axis: 'x' | 'z';
  fixedCoord: number;
  start: number;
  end: number;
  thickness: number;
  baseY: number;
  height: number;
  kind: 'exterior-glass' | 'exterior-solid' | 'interior-partition';
  openings: DoorwayOpening[];
}

export interface WallSegment1D {
  start: number;
  end: number;
}

export interface StairRampSpec extends Rect2D {
  id: string;
  label: string;
  kind: 'stairs' | 'ramp';
  /** Upper terrace elevation in meters (TERRACE_Y) */
  highY: number;
  /** Lower street/plaza elevation in meters (0.0) */
  lowY: number;
  /** North Z coordinate where surface meets highY */
  topZ: number;
  /** South Z coordinate where surface meets lowY */
  bottomZ: number;
  /** Number of concrete risers (0 for continuous ADA ramp) */
  steps: number;
  /** Stainless steel handrails framing the run */
  handrails: boolean;
}

export interface CrosswalkSpec extends Rect2D {
  id: string;
  label: string;
  linkedStairId: string;
}

export interface PinwheelAnchor {
  id: string;
  label: string;
  position: Vec3Tuple;
  poleRadius: number;
  poleHeight: number;
  bladeRadius: number;
  initialSpinOffset: number;
}

export interface LocationPreset {
  id: LocationId;
  name: string;
  shortName: string;
  description: string;
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
  preferredMode?: CameraMode;
  indoor: boolean;
  bounds: Rect2D;
}

export interface AnchorSpot {
  id: string;
  label: string;
  zone: LocationId;
  position: Vec3Tuple;
  rotationY?: number;
  radius?: number;
}

// ============================================================================
// CAMPUS, ELEVATED TERRACE, STREET & BUILDING ENVELOPES
// ============================================================================

export const CAMPUS_BOUNDS: Rect2D = {
  minX: -76,
  maxX: 76,
  minZ: -64,
  maxZ: 68,
};

/** Sweeping BIG + Heatherwick catenary silver dragonscale solar roof envelope */
export const CANOPY_ROOF_BOUNDS: Rect2D = {
  minX: -62,
  maxX: 60,
  minZ: -60,
  maxZ: 13,
};

/** Elevated architectural concrete Visitor Experience terrace (y = TERRACE_Y = 0.96m) */
export const TERRACE_BOUNDS: Rect2D = {
  minX: -52,
  maxX: 46,
  minZ: -22,
  maxZ: 16.0,
};

/** Continuous east-west Visitor Drive street separating the elevated terrace from South Art Plaza */
export const STREET_BOUNDS: Rect2D = {
  minX: -62,
  maxX: 56,
  minZ: 17.0,
  maxZ: 24.0,
};

/** Public ground-floor Visitor Experience enclosed glass pavilion (elevated on TERRACE_BOUNDS) */
export const BUILDING_BOUNDS: Rect2D = {
  minX: -48,
  maxX: 42,
  minZ: -20,
  maxZ: 4,
};

/** Protruding vertical-cedar clad glass Office Entrance vestibule on the west side of Google Store (badge-only) */
export const OFFICE_VESTIBULE_BOUNDS: Rect2D = {
  minX: -48,
  maxX: -36,
  minZ: 4.0,
  maxZ: 6.6,
};

/** Multi-tier north Googler office pavilion behind the public Visitor Experience */
export const NORTH_OFFICE_WING: Rect2D & { height: number } = {
  minX: -52,
  maxX: 48,
  minZ: -54,
  maxZ: -20,
  height: 15.2,
};

// ============================================================================
// VERTICAL ELEVATION DATUMS (METERS)
// ============================================================================

export const TERRACE_Y = 0.96;
export const INTERIOR_FLOOR_Y = 0.98;
export const PATIO_DECK_Y = 0.98;
export const STANDARD_CEILING_Y = 7.16; // TERRACE_Y (0.96) + 6.20m clear ground-floor height
export const CONCOURSE_CEILING_Y = 10.16; // TERRACE_Y (0.96) + 9.20m double-height gallery
export const CANOPY_EAVE_Y = 13.4;
export const CANOPY_PEAK_Y = 27.5;

/** Spatial origin for Café @ Mountain View ambient audio */
export const CAFE_AUDIO_ORIGIN: Vec3Tuple = [6, INTERIOR_FLOOR_Y + 1.5, -5];

// ============================================================================
// CONCRETE STAIRWAYS, ACCESSIBLE ADA RAMP, CROSSWALKS & 3 GIANT PINWHEELS
// ============================================================================

export const STAIR_RAMPS: StairRampSpec[] = [
  {
    id: 'stairs-office-west',
    label: 'Office Entrance West Concrete Stairs',
    kind: 'stairs',
    minX: -45.5,
    maxX: -39.5,
    minZ: 14.2,
    maxZ: 17.0,
    highY: TERRACE_Y,
    lowY: 0,
    topZ: 14.2,
    bottomZ: 17.0,
    steps: 6,
    handrails: true,
  },
  {
    id: 'stairs-store-center',
    label: 'Google Store & Pinwheel Concrete Stairs',
    kind: 'stairs',
    minX: -34.5,
    maxX: -28.5,
    minZ: 14.2,
    maxZ: 17.0,
    highY: TERRACE_Y,
    lowY: 0,
    topZ: 14.2,
    bottomZ: 17.0,
    steps: 6,
    handrails: true,
  },
  {
    id: 'stairs-cafe-deck',
    label: 'Café Deck Concrete Stairs',
    kind: 'stairs',
    minX: -2.0,
    maxX: 5.5,
    minZ: 14.2,
    maxZ: 17.0,
    highY: TERRACE_Y,
    lowY: 0,
    topZ: 14.2,
    bottomZ: 17.0,
    steps: 6,
    handrails: true,
  },
  {
    id: 'stairs-huddle-east',
    label: 'The Huddle East Concrete Stairs',
    kind: 'stairs',
    minX: 26.0,
    maxX: 33.0,
    minZ: 14.2,
    maxZ: 17.0,
    highY: TERRACE_Y,
    lowY: 0,
    topZ: 14.2,
    bottomZ: 17.0,
    steps: 6,
    handrails: true,
  },
  {
    id: 'ramp-ada-west',
    label: 'West Accessible ADA Terrace Ramp',
    kind: 'ramp',
    minX: -52.0,
    maxX: -48.0,
    minZ: 6.0,
    maxZ: 17.0,
    highY: TERRACE_Y,
    lowY: 0,
    topZ: 6.0,
    bottomZ: 17.0,
    steps: 0,
    handrails: true,
  },
];

/** Pedestrian zebra crosswalks aligning every stairway cleanly across Visitor Drive into Art Plaza */
export const STREET_CROSSWALKS: CrosswalkSpec[] = [
  {
    id: 'crosswalk-office-west',
    label: 'Office Entrance West Crosswalk',
    linkedStairId: 'stairs-office-west',
    minX: -45.5,
    maxX: -39.5,
    minZ: STREET_BOUNDS.minZ,
    maxZ: STREET_BOUNDS.maxZ,
  },
  {
    id: 'crosswalk-store-center',
    label: 'Google Store & Pinwheel Crosswalk',
    linkedStairId: 'stairs-store-center',
    minX: -34.5,
    maxX: -28.5,
    minZ: STREET_BOUNDS.minZ,
    maxZ: STREET_BOUNDS.maxZ,
  },
  {
    id: 'crosswalk-cafe-deck',
    label: 'Café Deck & Orb Crosswalk',
    linkedStairId: 'stairs-cafe-deck',
    minX: -2.0,
    maxX: 5.5,
    minZ: STREET_BOUNDS.minZ,
    maxZ: STREET_BOUNDS.maxZ,
  },
  {
    id: 'crosswalk-huddle-east',
    label: 'The Huddle & Go Crosswalk',
    linkedStairId: 'stairs-huddle-east',
    minX: 26.0,
    maxX: 33.0,
    minZ: STREET_BOUNDS.minZ,
    maxZ: STREET_BOUNDS.maxZ,
  },
];

/** Three iconic Google-colored kinetic pinwheels along the south terrace parapet in front of Google Store */
export const PINWHEEL_ANCHORS: PinwheelAnchor[] = [
  {
    id: 'pinwheel-west',
    label: 'Google Kinetic Pinwheel (West)',
    position: [-26.5, TERRACE_Y, 14.2],
    poleRadius: 0.24,
    poleHeight: 5.4,
    bladeRadius: 1.75,
    initialSpinOffset: 0.2,
  },
  {
    id: 'pinwheel-center',
    label: 'Google Kinetic Pinwheel (Center)',
    position: [-22.0, TERRACE_Y, 14.2],
    poleRadius: 0.24,
    poleHeight: 5.9,
    bladeRadius: 1.85,
    initialSpinOffset: 1.4,
  },
  {
    id: 'pinwheel-east',
    label: 'Google Kinetic Pinwheel (East)',
    position: [-17.5, TERRACE_Y, 14.2],
    poleRadius: 0.24,
    poleHeight: 5.1,
    bladeRadius: 1.65,
    initialSpinOffset: 2.7,
  },
];

// ============================================================================
// ROOM & ZONE FOOTPRINTS (MILLIMETER-ALIGNED WEST -> EAST — v5 4-ZONE STRIP)
// ============================================================================

export const ROOMS: Record<LocationId, RoomSpec> = {
  entrance: {
    id: 'entrance',
    name: 'Visitor Arrival & Gradient Canvas Gallery',
    minX: -48,
    maxX: 42,
    minZ: -20,
    maxZ: -14,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: CONCOURSE_CEILING_Y,
    indoor: true,
    surface: 'terrazzo',
  },
  'office-entrance': {
    id: 'office-entrance',
    name: 'Gradient Canopy Office Entrance',
    minX: -48,
    maxX: -36,
    minZ: -14,
    maxZ: 4,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: STANDARD_CEILING_Y,
    indoor: true,
    surface: 'wood',
  },
  'google-store': {
    id: 'google-store',
    name: 'Google Store Mountain View',
    minX: -36,
    maxX: -8,
    minZ: -14,
    maxZ: 4,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: STANDARD_CEILING_Y,
    indoor: true,
    surface: 'wood',
  },
  /** @deprecated Legacy v4 shim mapped to private office lobby footprint until Wave 2 cleans interiors/shared.ts */
  'popup-shop': {
    id: 'popup-shop',
    name: 'Gradient Canopy Office Entrance',
    minX: -48,
    maxX: -36,
    minZ: -14,
    maxZ: 4,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: STANDARD_CEILING_Y,
    indoor: true,
    surface: 'wood',
  },
  cafe: {
    id: 'cafe',
    name: 'Café @ Mountain View',
    minX: -8,
    maxX: 20,
    minZ: -14,
    maxZ: 4,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: STANDARD_CEILING_Y,
    indoor: true,
    surface: 'terrazzo',
  },
  huddle: {
    id: 'huddle',
    name: 'The Huddle',
    minX: 20,
    maxX: 42,
    minZ: -14,
    maxZ: 4,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: STANDARD_CEILING_Y,
    indoor: true,
    surface: 'wood',
  },
  'cafe-patio': {
    id: 'cafe-patio',
    name: 'Café Outdoor Deck',
    minX: -8,
    maxX: 22,
    minZ: 4.0,
    maxZ: 15.6,
    floorY: PATIO_DECK_Y,
    ceilingY: 0,
    indoor: false,
    surface: 'wood',
  },
  plaza: {
    id: 'plaza',
    name: 'South Outdoor Art Plaza',
    minX: -48,
    maxX: 48,
    minZ: 24.5,
    maxZ: 56.5,
    floorY: 0,
    ceilingY: 0,
    indoor: false,
    surface: 'stone',
  },
  'art-walk': {
    id: 'art-walk',
    name: 'Outdoor Art Plaza & Walk',
    minX: -46,
    maxX: 48,
    minZ: 25.0,
    maxZ: 56.0,
    floorY: 0,
    ceilingY: 0,
    indoor: false,
    surface: 'stone',
  },
  gardens: {
    id: 'gardens',
    name: 'Native California Gardens & Bike Paths',
    minX: -76,
    maxX: 76,
    minZ: 56.5,
    maxZ: 68,
    floorY: 0,
    ceilingY: 0,
    indoor: false,
    surface: 'grass',
  },
  'canopy-overlook': {
    id: 'canopy-overlook',
    name: 'Gradient Canopy Overlook',
    minX: -62,
    maxX: 60,
    minZ: -60,
    maxZ: 13,
    floorY: TERRACE_Y,
    ceilingY: CANOPY_PEAK_Y,
    indoor: false,
    surface: 'stone',
  },
};

// ============================================================================
// WALL & DOORWAY PORTAL DEFINITIONS (EXACT X/Z INTERVALS — v5 4-ZONE STRIP)
// Office Entrance is badge-only (solid glass lobby + protruding cedar vestibule);
// Google Store stays 100% separate from Café at X = -8; Café & The Huddle connect
// via `door-cafe-huddle` at X = +20.
// ============================================================================

const GROUND_WALL_HEIGHT = STANDARD_CEILING_Y - TERRACE_Y; // 6.20m
const CONCOURSE_WALL_HEIGHT = CONCOURSE_CEILING_Y - TERRACE_Y; // 9.20m

export const WALL_SPECS: WallSpec[] = [
  // South bird-safe glass curtain wall facing Elevated Promenade & Dark-Wood Café Deck (Z = +4)
  {
    id: 'wall-south-curtain',
    axis: 'x',
    fixedCoord: 4,
    start: -48,
    end: 42,
    thickness: 0.34,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'exterior-glass',
    openings: [
      { id: 'door-store-south', label: 'Google Store South Entrance', minSpan: -25.5, maxSpan: -19.5, height: 4.0 },
      { id: 'door-cafe-patio-west', label: 'Café @ Mountain View Main Entrance', minSpan: -1.5, maxSpan: 3.5, height: 4.0 },
      { id: 'door-cafe-patio-east', label: 'Café Deck East Entrance', minSpan: 11.0, maxSpan: 15.5, height: 4.0 },
      { id: 'door-huddle-south', label: 'The Huddle Entrance', minSpan: 28.0, maxSpan: 34.0, height: 4.0 },
    ],
  },
  // West glass curtain wall facing Elevated West Terrace & ADA Ramp Landing (X = -48)
  // Office Entrance X:[-48,-36] is badge-only, so only the rear Discovery Gallery portal opens here.
  {
    id: 'wall-west-curtain',
    axis: 'z',
    fixedCoord: -48,
    start: -20,
    end: 4,
    thickness: 0.34,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'exterior-glass',
    openings: [
      { id: 'door-concourse-west', label: 'West Discovery Gallery Entrance', minSpan: -19.0, maxSpan: -15.0, height: 4.2 },
    ],
  },
  // East glass curtain wall facing Elevated East Terrace & Oak Gardens (X = +42)
  {
    id: 'wall-east-curtain',
    axis: 'z',
    fixedCoord: 42,
    start: -20,
    end: 4,
    thickness: 0.34,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'exterior-glass',
    openings: [
      { id: 'door-concourse-east', label: 'East Discovery Gallery Entrance', minSpan: -19.0, maxSpan: -15.0, height: 4.2 },
      { id: 'door-huddle-east', label: 'The Huddle East Terrace Entrance', minSpan: -8.0, maxSpan: -2.0, height: 4.0 },
    ],
  },
  // North architectural separation wall along Gradient Canvas Discovery Gallery (Z = -20)
  {
    id: 'wall-north-backdrop',
    axis: 'x',
    fixedCoord: -20,
    start: -48,
    end: 42,
    thickness: 0.45,
    baseY: TERRACE_Y,
    height: CONCOURSE_WALL_HEIGHT,
    kind: 'exterior-solid',
    openings: [],
  },
  // Solid rear spine wall (Z = -14) keeping Office Entrance, Store, Café & Huddle disconnected from rear gallery
  // (Discovery Gallery is accessed cleanly via its own West X=-48 and East X=+42 exterior terrace portals!)
  {
    id: 'wall-concourse-spine',
    axis: 'x',
    fixedCoord: -14,
    start: -48,
    end: 42,
    thickness: 0.3,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'interior-partition',
    openings: [],
  },
  // Solid full dividing wall between Office Entrance & Google Store (X = -36, Z: [-14, +4])
  {
    id: 'wall-office-store',
    axis: 'z',
    fixedCoord: -36,
    start: -14,
    end: 4,
    thickness: 0.3,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'interior-partition',
    openings: [],
  },
  // Solid full dividing wall between Google Store & Café @ Mountain View (X = -8, Z: [-14, +4])
  {
    id: 'wall-store-cafe',
    axis: 'z',
    fixedCoord: -8,
    start: -14,
    end: 4,
    thickness: 0.3,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'interior-partition',
    openings: [],
  },
  // Interior dividing wall between Café @ Mountain View & The Huddle (X = +20, Z: [-14, +4])
  // with a wide double-door architectural portal linking Café dining directly into The Huddle
  {
    id: 'wall-cafe-huddle',
    axis: 'z',
    fixedCoord: 20,
    start: -14,
    end: 4,
    thickness: 0.3,
    baseY: TERRACE_Y,
    height: GROUND_WALL_HEIGHT,
    kind: 'interior-partition',
    openings: [
      {
        id: 'door-cafe-huddle',
        label: 'Café ↔ The Huddle Double-Door Portal',
        minSpan: -1.8,
        maxSpan: 1.6,
        height: 3.1,
      },
    ],
  },
];

/**
 * Splits a 1D wall interval [start, end] around all doorway/stair openings,
 * returning exact non-overlapping solid segments. Used identically by
 * 3D architectural wall/parapet builders AND collision AABB generation.
 */
export function splitWallSegments(
  start: number,
  end: number,
  openings: DoorwayOpening[],
): WallSegment1D[] {
  const sorted = [...openings].sort((a, b) => a.minSpan - b.minSpan);
  const segments: WallSegment1D[] = [];
  let cursor = start;

  for (const op of sorted) {
    const oStart = Math.max(start, op.minSpan);
    const oEnd = Math.min(end, op.maxSpan);
    if (oStart > cursor + 0.01) {
      segments.push({ start: cursor, end: oStart });
    }
    cursor = Math.max(cursor, oEnd);
  }

  if (end > cursor + 0.01) {
    segments.push({ start: cursor, end });
  }

  return segments;
}

/**
 * Generates exact retaining-wall, parapet, and stair/ramp cheek colliders along the
 * elevated terrace perimeter (`Z = 15.6..16.2` plus west/east edges), cleanly cut out
 * around every entry in `STAIR_RAMPS` so visitors walk smoothly up & down all stairs
 * and the West ADA ramp while never clipping through the 0.96m vertical retaining wall.
 */
export function buildTerraceRetainingColliders(): AABBCollider[] {
  const colliders: AABBCollider[] = [];
  const parapetTopY = TERRACE_Y + 0.48; // 1.44m (low concrete parapet / Café Deck bench edge)

  // 1. South concrete retaining wall along Z = 15.6..16.2, cut out at every stair & ADA ramp
  const southCutouts: DoorwayOpening[] = STAIR_RAMPS.map((sr) => ({
    id: `cutout-${sr.id}`,
    label: sr.label,
    minSpan: sr.minX,
    maxSpan: sr.maxX,
    height: parapetTopY,
  }));

  const southSegments = splitWallSegments(
    TERRACE_BOUNDS.minX,
    TERRACE_BOUNDS.maxX,
    southCutouts,
  );

  southSegments.forEach((seg, idx) => {
    colliders.push({
      type: 'aabb',
      id: `terrace-south-retaining-${idx}`,
      minX: seg.start,
      maxX: seg.end,
      minY: 0,
      maxY: parapetTopY,
      minZ: 15.6,
      maxZ: 16.2,
      tag: 'terrace-retaining-wall',
    });
  });

  // 2. Slim side cheek / handrail colliders framing each concrete stair recess (strictly outside [minX, maxX])
  for (const sr of STAIR_RAMPS) {
    if (sr.kind === 'stairs') {
      colliders.push(
        {
          type: 'aabb',
          id: `${sr.id}-cheek-west`,
          minX: sr.minX - 0.16,
          maxX: sr.minX,
          minY: 0,
          maxY: TERRACE_Y + 0.52,
          minZ: 14.5,
          maxZ: 16.4,
          tag: 'stair-cheek',
        },
        {
          type: 'aabb',
          id: `${sr.id}-cheek-east`,
          minX: sr.maxX,
          maxX: sr.maxX + 0.16,
          minY: 0,
          maxY: TERRACE_Y + 0.52,
          minZ: 14.5,
          maxZ: 16.4,
          tag: 'stair-cheek',
        },
      );
    }
  }

  // 3. ADA ramp inner cheek divider along X = -48.0 (separating sloping ramp from elevated terrace;
  //    leaves Z: [4.0, 7.0] completely open so visitors turn smoothly off the top of the ramp!)
  colliders.push({
    type: 'aabb',
    id: 'ramp-ada-west-inner-cheek',
    minX: -48.14,
    maxX: -47.88,
    minY: 0,
    maxY: TERRACE_Y + 0.52,
    minZ: 7.0,
    maxZ: 15.8,
    tag: 'terrace-retaining-wall',
  });

  // 4. Outer West & East elevated terrace edge curbs (leave bottom of West ADA ramp Z:[14.5, 17] accessible)
  colliders.push(
    {
      type: 'aabb',
      id: 'terrace-west-retaining',
      minX: TERRACE_BOUNDS.minX - 0.3,
      maxX: TERRACE_BOUNDS.minX,
      minY: 0,
      maxY: parapetTopY,
      minZ: -20.2,
      maxZ: 14.5,
      tag: 'terrace-retaining-wall',
    },
    {
      type: 'aabb',
      id: 'terrace-east-retaining',
      minX: TERRACE_BOUNDS.maxX,
      maxX: TERRACE_BOUNDS.maxX + 0.3,
      minY: 0,
      maxY: parapetTopY,
      minZ: -20.2,
      maxZ: 16.2,
      tag: 'terrace-retaining-wall',
    },
  );

  return colliders;
}

/**
 * Generates exact AABB colliders for all architectural walls, the elevated terrace
 * retaining edges (cut out for every stairway & ADA ramp), and the north office wing.
 */
export function buildArchitecturalWallColliders(): AABBCollider[] {
  const colliders: AABBCollider[] = [];

  for (const wall of WALL_SPECS) {
    const halfT = wall.thickness * 0.5;
    const segments = splitWallSegments(wall.start, wall.end, wall.openings);
    segments.forEach((seg, idx) => {
      if (wall.axis === 'x') {
        colliders.push({
          type: 'aabb',
          id: `${wall.id}-seg-${idx}`,
          minX: seg.start,
          maxX: seg.end,
          minY: wall.baseY,
          maxY: wall.baseY + wall.height,
          minZ: wall.fixedCoord - halfT,
          maxZ: wall.fixedCoord + halfT,
          tag: wall.kind,
        });
      } else {
        colliders.push({
          type: 'aabb',
          id: `${wall.id}-seg-${idx}`,
          minX: wall.fixedCoord - halfT,
          maxX: wall.fixedCoord + halfT,
          minY: wall.baseY,
          maxY: wall.baseY + wall.height,
          minZ: seg.start,
          maxZ: seg.end,
          tag: wall.kind,
        });
      }
    });
  }

  // Elevated terrace perimeter retaining walls (automatically clear of all STAIR_RAMPS)
  colliders.push(...buildTerraceRetainingColliders());

  // Protruding vertical-cedar glass Office Entrance vestibule (Googlers & Guests Only — solid glass front)
  colliders.push({
    type: 'aabb',
    id: 'office-entrance-vestibule',
    minX: OFFICE_VESTIBULE_BOUNDS.minX,
    maxX: OFFICE_VESTIBULE_BOUNDS.maxX,
    minY: TERRACE_Y,
    maxY: 6.2,
    minZ: OFFICE_VESTIBULE_BOUNDS.minZ,
    maxZ: OFFICE_VESTIBULE_BOUNDS.maxZ,
    tag: 'office-entrance',
  });

  // North private office wing solid massing collider
  colliders.push({
    type: 'aabb',
    id: 'north-office-wing',
    minX: NORTH_OFFICE_WING.minX,
    maxX: NORTH_OFFICE_WING.maxX,
    minY: 0,
    maxY: NORTH_OFFICE_WING.height,
    minZ: NORTH_OFFICE_WING.minZ,
    maxZ: NORTH_OFFICE_WING.maxZ,
    tag: 'office-wing',
  });

  return colliders;
}

// ============================================================================
// STRUCTURAL STEEL MAST & CRUCIFORM COLUMN GRID (CLEAR OF ALL DOORWAYS & RAMPS)
// ============================================================================

export const STRUCTURAL_COLUMNS: Array<{ id: string; x: number; z: number; radius: number }> = [
  // South overhanging canopy steel masts (mast-s1 west of ADA ramp; mast-s2 between Store & Café Deck; mast-s3 east edge of Deck; mast-s4 east)
  { id: 'mast-s1', x: -53.4, z: 11, radius: 0.52 },
  { id: 'mast-s2', x: -9.8, z: 11, radius: 0.52 },
  { id: 'mast-s3', x: 22, z: 11, radius: 0.52 },
  { id: 'mast-s4', x: 48, z: 11, radius: 0.52 },
  // West & East perimeter canopy masts
  { id: 'mast-w1', x: -55, z: -12, radius: 0.52 },
  { id: 'mast-w2', x: -55, z: -38, radius: 0.52 },
  { id: 'mast-e1', x: 52, z: -12, radius: 0.52 },
  { id: 'mast-e2', x: 52, z: -38, radius: 0.52 },
  // Interior concourse sculptural columns framing v5 room dividing walls cleanly (X = -36, -8, +20)
  { id: 'col-i1', x: -36, z: -14, radius: 0.36 },
  { id: 'col-i2', x: -8, z: -14, radius: 0.36 },
  { id: 'col-i3', x: 20, z: -14, radius: 0.36 },
];

// ============================================================================
// LANDMARK & 6 REAL PUBLIC ART ANCHOR PADS (SOUTH OF VISITOR DRIVE STREET)
// ============================================================================

export const SITE_ANCHORS: Record<string, AnchorSpot> = {
  // 1. The Orb — Marc Fornes / THEVERYMANY (10m perforated aluminum shell centerpiece)
  artOrb: {
    id: 'art-the-orb',
    label: 'The Orb (Marc Fornes / THEVERYMANY)',
    zone: 'plaza',
    position: [2, 0, 36],
    radius: 5.6,
  },
  // 2. Halo — SOFTlab (walk-in 6m cylindrical aluminum tube & dichroic acrylic geode)
  artHalo: {
    id: 'art-halo',
    label: 'Halo (SOFTlab)',
    zone: 'art-walk',
    position: [38, 0, 47],
    radius: 3.6,
  },
  // 3. Curious — Mr. & Mrs. Ferguson (>160,000 copper penny California grizzly bear)
  artCurious: {
    id: 'art-curious',
    label: 'Curious (Mr. & Mrs. Ferguson)',
    zone: 'art-walk',
    position: [-30, 0, 29.5],
    radius: 2.2,
  },
  // 4. Rockspinner — Zachary Coffin (multi-ton fingertip-spinnable granite boulder)
  artRockspinner: {
    id: 'art-rockspinner',
    label: 'Rockspinner (Zachary Coffin)',
    zone: 'art-walk',
    position: [-36, 0, 43],
    radius: 2.2,
  },
  // 5. Quantum Meditation II — Julian Voss-Andreae (vanishing sliced mirror-steel figure)
  artQuantum: {
    id: 'art-quantum-meditation',
    label: 'Quantum Meditation II (Julian Voss-Andreae)',
    zone: 'art-walk',
    position: [16, 0, 48],
    radius: 1.9,
  },
  // 6. Go — Hou de Sousa (interactive 600 flippable black/white disc question wall)
  artGo: {
    id: 'art-go',
    label: 'Go (Hou de Sousa)',
    zone: 'art-walk',
    position: [34, 0, 29.5],
    radius: 2.8,
  },
  // 3 Giant Kinetic Google Pinwheels on the elevated terrace in front of Google Store
  pinwheelWest: {
    id: 'pinwheel-west',
    label: 'Google Kinetic Pinwheel (West)',
    zone: 'entrance',
    position: [-26.5, TERRACE_Y, 14.2],
    radius: 0.6,
  },
  pinwheelCenter: {
    id: 'pinwheel-center',
    label: 'Google Kinetic Pinwheel (Center)',
    zone: 'entrance',
    position: [-22.0, TERRACE_Y, 14.2],
    radius: 0.6,
  },
  pinwheelEast: {
    id: 'pinwheel-east',
    label: 'Google Kinetic Pinwheel (East)',
    zone: 'entrance',
    position: [-17.5, TERRACE_Y, 14.2],
    radius: 0.6,
  },
  // Protruding cedar Glass Office Entrance pavilion west of Google Store (Googlers & Guests Only)
  officeEntrancePavilion: {
    id: 'office-entrance-pavilion',
    label: 'Gradient Canopy Office Entrance (Googlers & Guests Only)',
    zone: 'office-entrance',
    position: [-42, TERRACE_Y, 6.6],
  },
  // Key interior experience anchors (elevated at INTERIOR_FLOOR_Y = 0.98m)
  concourseWelcomeDesk: {
    id: 'concourse-welcome',
    label: 'Visitor Information Desk',
    zone: 'entrance',
    position: [-13, INTERIOR_FLOOR_Y, -16.5],
  },
  historyTimelineWall: {
    id: 'history-wall',
    label: 'Google History Timeline & Gradient Canvas',
    zone: 'entrance',
    position: [-2, INTERIOR_FLOOR_Y, -19.5],
  },
  doodleGalleryWall: {
    id: 'doodle-wall',
    label: 'Iconic Google Doodles Gallery',
    zone: 'entrance',
    position: [22, INTERIOR_FLOOR_Y, -19.5],
  },
  storeCabinetSpine: {
    id: 'store-cabinet-spine',
    label: 'Google Store Cabinet of Curiosities Spine',
    zone: 'google-store',
    position: [-22, INTERIOR_FLOOR_Y, -5],
  },
  cafeEspressoBar: {
    id: 'cafe-bar',
    label: 'Café @ Mountain View Espresso & Culinary Bar',
    zone: 'cafe',
    position: [6, INTERIOR_FLOOR_Y, -10.5],
  },
  huddleStage: {
    id: 'huddle-stage',
    label: 'The Huddle Community Stage & Screen',
    zone: 'huddle',
    position: [31, INTERIOR_FLOOR_Y, -12.5],
  },
  // Outdoor mobility & bikeway anchors (y = 0.0, clear of terrace & street)
  gbikeDockWest: {
    id: 'gbike-dock-west',
    label: 'N. Shoreline Blvd GBike Corral',
    zone: 'gardens',
    position: [-55.5, 0, 12],
  },
  gbikeDockSouth: {
    id: 'gbike-dock-south',
    label: 'Charleston Park GBike Rack',
    zone: 'gardens',
    position: [-22, 0, 56.5],
  },
  shorelineBikePath: {
    id: 'shoreline-bike-path',
    label: 'N. Shoreline Blvd Bikeway',
    zone: 'gardens',
    position: [-62, 0, 14],
  },
  charlestonBikePath: {
    id: 'charleston-bike-path',
    label: 'Charleston Rd Bikeway & Park Edge',
    zone: 'gardens',
    position: [0, 0, 60],
  },
};

// ============================================================================
// NAMED LOCATION TELEPORTS & LOOKAT TARGETS (v5 10 ACTIVE LOCATIONS)
// ============================================================================

export const LOCATIONS: Record<LocationId, LocationPreset> = {
  entrance: {
    id: 'entrance',
    name: 'Visitor Entrance',
    shortName: 'Entrance',
    description:
      'Hero arrival view across Visitor Drive framing the 3 giant Google pinwheels, soaring Google Store, protruding cedar Office Entrance & guards on the left, and expanded Café @ Mountain View Dark-Wood Deck on the right.',
    position: [-19.5, 0, 28.8],
    lookAt: [-20.5, 6.0, 4.0],
    preferredMode: 'first-person',
    indoor: false,
    bounds: { minX: -52, maxX: 46, minZ: -20, maxZ: 29.8 },
  },
  'office-entrance': {
    id: 'office-entrance',
    name: 'Office Entrance',
    shortName: 'Office',
    description:
      'Protruding vertical-cedar clad glass Office Entrance (Googlers & Guests Only) immediately west of Google Store, framed by stainless double doors, hexagonal pavers, and campus security.',
    position: [-43.5, TERRACE_Y, 11.2],
    lookAt: [-39.5, TERRACE_Y + 2.2, 5.2],
    preferredMode: 'first-person',
    indoor: false,
    bounds: { minX: -48, maxX: -36, minZ: -14, maxZ: 12.0 },
  },
  plaza: {
    id: 'plaza',
    name: 'Main Outdoor Plaza',
    shortName: 'Plaza',
    description:
      'Expansive sunlit Mountain View Art Plaza south of Visitor Drive, anchored by Marc Fornes’s 10m The Orb and framed by native oaks.',
    position: [-12, 0, 46],
    lookAt: [2, 5.5, 34],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS.plaza,
  },
  'google-store': {
    id: 'google-store',
    name: 'Google Store',
    shortName: 'Google Store',
    description:
      '5,840 sq ft Mountain View flagship store centered behind the 3 giant pinwheels, featuring Aidlin Darling’s sinuous oak Cabinet of Curiosities, round cubby drum, and Pixel/Nest hardware.',
    position: [-12, INTERIOR_FLOOR_Y, -4.5],
    lookAt: [-24, INTERIOR_FLOOR_Y + 1.5, -5.5],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS['google-store'],
  },
  /** @deprecated Legacy v4 alias redirecting cleanly to Office Entrance until Wave 2 deletes popupShop.ts */
  'popup-shop': {
    id: 'popup-shop',
    name: 'Office Entrance',
    shortName: 'Office',
    description:
      'Protruding vertical-cedar clad glass Office Entrance (Googlers & Guests Only) immediately west of Google Store.',
    position: [-43.5, TERRACE_Y, 11.2],
    lookAt: [-39.5, TERRACE_Y + 2.2, 5.2],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS['office-entrance'],
  },
  cafe: {
    id: 'cafe',
    name: 'Café @ Mountain View',
    shortName: 'Café',
    description:
      'Expanded all-electric sustainable California café abutting Google Store, opening onto the wider dark-wood deck and connecting directly inside to The Huddle via its double-door portal.',
    position: [7, INTERIOR_FLOOR_Y, -1.5],
    lookAt: [7, INTERIOR_FLOOR_Y + 1.7, -11],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS.cafe,
  },
  'cafe-patio': {
    id: 'cafe-patio',
    name: 'Café Outdoor Deck',
    shortName: 'Café Patio',
    description:
      'Expanded elevated dark-wood outdoor dining deck with shade umbrellas, built-in wood benches, and wide concrete stairs descending toward Visitor Drive and The Orb.',
    position: [7, PATIO_DECK_Y, 12.2],
    lookAt: [3, 2.8, 34],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS['cafe-patio'],
  },
  huddle: {
    id: 'huddle',
    name: 'The Huddle',
    shortName: 'The Huddle',
    description:
      'Acoustic timber community venue connected directly to Café @ Mountain View on the elevated terrace, hosting free Mountain View workshops, Bay Area talks, and local gatherings.',
    position: [26, INTERIOR_FLOOR_Y, -2.5],
    lookAt: [32, INTERIOR_FLOOR_Y + 2.0, -12.5],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS.huddle,
  },
  'art-walk': {
    id: 'art-walk',
    name: 'Public Art Walk',
    shortName: 'Art Walk',
    description:
      'Burning Man Project-curated outdoor sculpture trail across the South Art Plaza: The Orb, Halo, Curious, Rockspinner, Quantum Meditation II, and Go.',
    position: [26, 0, 39],
    lookAt: [38, 3.0, 47],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS['art-walk'],
  },
  gardens: {
    id: 'gardens',
    name: 'Native Gardens & Bike Paths',
    shortName: 'Gardens',
    description:
      '4 vegetated acres of Coast live oaks, sycamores, milkweed pollinators, bioswales, and Shoreline/Charleston GBike paths.',
    position: [-46, 0, 58],
    lookAt: [-10, 6.0, 14],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS.gardens,
  },
  'canopy-overlook': {
    id: 'canopy-overlook',
    name: 'Canopy Overlook',
    shortName: 'Overlook',
    description:
      'Elevated architectural panorama of BIG + Heatherwick Studio’s sweeping dragonscale solar roof, elevated visitor terrace, Visitor Drive, and South Art Plaza.',
    position: [34, 29, 64],
    lookAt: [0, 9.0, -10],
    preferredMode: 'orbit',
    indoor: false,
    bounds: CANOPY_ROOF_BOUNDS,
  },
};

export const LOCATION_ORDER: LocationId[] = [
  'entrance',
  'office-entrance',
  'plaza',
  'google-store',
  'cafe',
  'cafe-patio',
  'huddle',
  'art-walk',
  'gardens',
  'canopy-overlook',
];

// ============================================================================
// LAUNCH CINEMATIC FLYOVER & GUIDED TOUR STOPS
// ============================================================================

export const CINEMATIC_LAUNCH_KEYFRAMES: Array<{
  position: Vec3Tuple;
  lookAt: Vec3Tuple;
}> = [
  { position: [-54, 35, 76], lookAt: [0, 10, -12] },
  { position: [38, 27, 62], lookAt: [-4, 8, -4] },
  { position: [10, 11.5, 42], lookAt: [-12, 5.8, 6] },
  { position: [-19.5, 1.66, 28.8], lookAt: [-20.5, 6.0, 4.0] },
];

export const GUIDED_TOUR_STOPS: GuidedTourStop[] = [
  {
    id: 'canopy-overlook',
    title: 'Gradient Canopy Architecture',
    subtitle: 'BIG + Heatherwick Studio',
    narration:
      'Spanning 18 acres at 2000 N. Shoreline Blvd, Gradient Canopy shelters visitors beneath ~40,000 silver prismatic dragonscale solar panels generating ~4 MW and 64 daylight-scooping smile skylights.',
    cameraPosition: [36, 29, 64],
    lookAt: [0, 9.5, -14],
    durationSec: 8,
  },
  {
    id: 'plaza',
    title: 'The Orb & South Art Plaza',
    subtitle: 'Marc Fornes / THEVERYMANY',
    narration:
      'Across Visitor Drive from the elevated terrace rises The Orb—a 10-meter self-supporting perforated aluminum shell assembled from 6,441 parts and 217,847 rivets, curated with the Burning Man Project.',
    cameraPosition: [-14, 4.8, 48],
    lookAt: [2, 5.5, 36],
    durationSec: 7,
  },
  {
    id: 'art-walk',
    title: 'Halo & Dichroic Light Pavilion',
    subtitle: 'SOFTlab · Southeast Oak Grove',
    narration:
      'Nestled among native Coast live oaks, Halo wraps over 1,400 anodized aluminum tubes around a walk-in dome of 200+ faceted dichroic acrylic modules that shift from golden-green by day to electric violet at twilight.',
    cameraPosition: [26, 3.2, 39],
    lookAt: [38, 3.0, 47],
    durationSec: 7,
  },
  {
    id: 'office-entrance',
    title: 'Gradient Canopy Office Entrance',
    subtitle: 'Googlers & Guests Pavilion',
    narration:
      'Immediately left of Google Store, a protruding vertical-cedar clad glass vestibule welcomes Googlers and badged guests beneath the sweeping steel trusses along a curved hexagonal paver approach.',
    cameraPosition: [-43.5, TERRACE_Y + 2.0, 11.8],
    lookAt: [-38.5, TERRACE_Y + 2.4, 5.2],
    durationSec: 6,
  },
  {
    id: 'google-store',
    title: 'Google Store Mountain View',
    subtitle: 'Aidlin Darling Design',
    narration:
      'Entered from the elevated terrace right behind the three giant Google pinwheels, the flagship store centers on a sinuous 120-foot FSC-certified oak Cabinet of Curiosities and signature round display drum.',
    cameraPosition: [-12, INTERIOR_FLOOR_Y + 2.5, -2],
    lookAt: [-24, INTERIOR_FLOOR_Y + 1.5, -6],
    durationSec: 7,
  },
  {
    id: 'cafe',
    title: 'Café @ Mountain View & Deck',
    subtitle: '100% All-Electric Kitchen',
    narration:
      'Right beside Google Store off the expanded elevated dark-wood Café Deck, Google’s first public café serves Sightglass espresso, fresh pastries, and California bowls—connecting directly inside to The Huddle.',
    cameraPosition: [7, INTERIOR_FLOOR_Y + 2.6, 0],
    lookAt: [7, INTERIOR_FLOOR_Y + 1.8, -11],
    durationSec: 7,
  },
  {
    id: 'huddle',
    title: 'The Huddle',
    subtitle: 'Mountain View Community Hub',
    narration:
      'Wrapped in Red List Free acoustic timber slats and connected directly to Café @ Mountain View via wide interior double doors, The Huddle welcomes up to 80 neighbors for free workshops and community events.',
    cameraPosition: [25, INTERIOR_FLOOR_Y + 2.6, -1.5],
    lookAt: [32, INTERIOR_FLOOR_Y + 2.0, -12.5],
    durationSec: 7,
  },
  {
    id: 'entrance',
    title: 'Welcome to Gradient Canopy',
    subtitle: 'Free to Explore',
    narration:
      'Walk up the concrete stairs or west ADA ramp to visit the protruding cedar Office Entrance, three giant pinwheels, Google Store, expanded Café Deck, and The Huddle—or cross Visitor Drive to the Art Plaza!',
    cameraPosition: [-19.5, 2.2, 28.8],
    lookAt: [-20.5, 6.0, 4.0],
    durationSec: 6,
  },
];

// ============================================================================
// SPATIAL QUERY HELPERS
// ============================================================================

export function isPointInRect(x: number, z: number, rect: Rect2D): boolean {
  return x >= rect.minX && x <= rect.maxX && z >= rect.minZ && z <= rect.maxZ;
}

export function isPointIndoor(x: number, z: number): boolean {
  return isPointInRect(x, z, BUILDING_BOUNDS);
}

/**
 * Smooth continuous ground height query across the entire campus:
 * - Linearly interpolates smoothly along every concrete stairway & ADA ramp in `STAIR_RAMPS` (0.0 -> 0.96m)
 * - Returns `INTERIOR_FLOOR_Y` (0.98m) inside all ground-floor venues & Gradient Canvas Gallery
 * - Returns `PATIO_DECK_Y` (0.98m) on the elevated dark-wood Café Deck
 * - Returns `TERRACE_Y` (0.96m) on the elevated Visitor Concrete Terrace
 * - Returns `0.0` on Visitor Drive street (Z >= 17.0), South Art Plaza, bikeways, and native gardens
 */
export function getGroundHeight(x: number, z: number): number {
  // 1. Concrete stairways & West ADA ramp take precedence where they cut into terrace/deck edges
  for (let i = 0; i < STAIR_RAMPS.length; i++) {
    const sr = STAIR_RAMPS[i];
    if (x >= sr.minX && x <= sr.maxX && z >= sr.minZ && z <= sr.maxZ) {
      const span = sr.bottomZ - sr.topZ;
      const t = span > 1e-4 ? Math.max(0, Math.min(1, (z - sr.topZ) / span)) : 0;
      return sr.highY * (1 - t) + sr.lowY * t;
    }
  }

  // 2. Elevated ground-floor buildings (Office Entrance, Google Store, Café, Huddle, Discovery Gallery)
  if (isPointInRect(x, z, BUILDING_BOUNDS)) {
    return INTERIOR_FLOOR_Y;
  }

  // 3. Elevated Dark-Wood Café Deck
  if (isPointInRect(x, z, ROOMS['cafe-patio'])) {
    return PATIO_DECK_Y;
  }

  // 4. Elevated Visitor Concrete Terrace (promenade, pinwheel forecourt, west/east walkways)
  if (isPointInRect(x, z, TERRACE_BOUNDS)) {
    return TERRACE_Y;
  }

  // 5. Lower Visitor Drive street (Z >= 17.0), South Art Plaza, bikeways, and native gardens
  return 0;
}

/**
 * Backward-compatible alias for `getGroundHeight(x, z)`.
 */
export function getGroundElevation(x: number, z: number): number {
  return getGroundHeight(x, z);
}

/**
 * Resolves the visitor's current named LocationId from world (x, y, z).
 */
export function getZoneAtPosition(x: number, y: number, z: number): LocationId {
  if (y > 15) return 'canopy-overlook';

  // Protruding cedar Glass Office Entrance pavilion + exterior forecourt (Googlers & Guests Only)
  if (x >= -48 && x <= -36 && z >= -14 && z <= 12.0) {
    return 'office-entrance';
  }

  const indoorOrder: LocationId[] = [
    'google-store',
    'cafe',
    'huddle',
    'entrance',
  ];
  for (const id of indoorOrder) {
    if (isPointInRect(x, z, ROOMS[id])) return id;
  }

  if (isPointInRect(x, z, ROOMS['cafe-patio'])) return 'cafe-patio';

  // Elevated arrival terrace, pinwheel promenade, stairs, ADA ramp & Visitor Drive arrival zone
  if (
    (x >= -52 && x <= 46 && z >= -22 && z <= 24.4) ||
    (x >= -26 && x <= -15 && z >= 24.0 && z <= 29.8)
  ) {
    return 'entrance';
  }

  // Art-walk zones around the 6 Burning Man Project sculptures on the South Art Plaza
  if (
    (x <= -20 && z >= 25.0 && z <= 54.0) ||
    (x >= 24 && z >= 25.0 && z <= 55.0) ||
    (x >= 8 && x <= 24 && z >= 42.0 && z <= 55.0)
  ) {
    return 'art-walk';
  }

  if (isPointInRect(x, z, ROOMS.plaza)) return 'plaza';
  return 'gardens';
}

/**
 * Returns the ground surface material for surface-aware footstep synthesis.
 */
export function getSurfaceTypeAt(x: number, z: number): SurfaceType {
  // Concrete stairways & West ADA ramp
  for (let i = 0; i < STAIR_RAMPS.length; i++) {
    if (isPointInRect(x, z, STAIR_RAMPS[i])) return 'stone';
  }
  // Visitor Drive street, N. Shoreline Blvd (West) & Charleston Rd (South) bikeways
  if (
    isPointInRect(x, z, STREET_BOUNDS) ||
    (x >= -65 && x <= -58) ||
    (z >= 58 && z <= 63)
  ) {
    return 'asphalt';
  }
  if (
    isPointInRect(x, z, ROOMS.huddle) ||
    isPointInRect(x, z, ROOMS['google-store']) ||
    isPointInRect(x, z, ROOMS['office-entrance'])
  ) {
    return 'wood';
  }
  if (isPointInRect(x, z, BUILDING_BOUNDS)) {
    return 'terrazzo';
  }
  if (isPointInRect(x, z, ROOMS['cafe-patio'])) {
    return 'wood';
  }
  if (isPointInRect(x, z, TERRACE_BOUNDS) || isPointInRect(x, z, ROOMS.plaza)) {
    return 'stone';
  }
  return 'grass';
}
