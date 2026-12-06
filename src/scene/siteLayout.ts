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
 * Coordinate convention (aligned with docs/SITE_RESEARCH.md):
 * - Right-handed Y-up, 1 unit = 1 meter
 * - Ground plaza datum: y = 0.0
 * - Interior terrazzo / Café teak patio datum: y = 0.02 (zero-step seamless thresholds)
 * - North = -Z (Gradient Canopy sweeping catenary dragonscale solar pavilion)
 * - South = +Z (Outdoor Art Plaza, Café Patio, Charleston Rd Bike Path & Charleston Park)
 * - West  = -X (N. Shoreline Blvd Bike Path, Arrival Court, GBikes, Google Store, Curious, Rockspinner)
 * - East  = +X (The Huddle, Go, Halo, Native Coast Live Oak Gardens & Bioswales)
 *
 * Ground-Floor Public Strip (West -> East along South glass curtain wall, Z: [-20, +4]):
 *   [Google Store (-48..-20)] | [Pop-Up Shop (-20..-6)] | [Café (-6..+20)] | [The Huddle (+20..+42)]
 *   Linked along the north edge (Z: [-20, -14]) by the continuous indoor Gradient Canvas Concourse.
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
// CAMPUS & BUILDING ENVELOPES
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

/** Public ground-floor Visitor Experience enclosed glass pavilion */
export const BUILDING_BOUNDS: Rect2D = {
  minX: -48,
  maxX: 42,
  minZ: -20,
  maxZ: 4,
};

/** Multi-tier north Googler office pavilion behind the public Visitor Experience */
export const NORTH_OFFICE_WING: Rect2D & { height: number } = {
  minX: -52,
  maxX: 48,
  minZ: -54,
  maxZ: -20,
  height: 14.2,
};

export const INTERIOR_FLOOR_Y = 0.02;
export const STANDARD_CEILING_Y = 6.2;
export const CONCOURSE_CEILING_Y = 9.2;
export const CANOPY_EAVE_Y = 12.4;
export const CANOPY_PEAK_Y = 26.5;

/** Spatial origin for Café @ Mountain View ambient audio */
export const CAFE_AUDIO_ORIGIN: Vec3Tuple = [7, 1.5, -5];

// ============================================================================
// ROOM & ZONE FOOTPRINTS (MILLIMETER-ALIGNED WEST -> EAST)
// ============================================================================

export const ROOMS: Record<LocationId, RoomSpec> = {
  entrance: {
    id: 'entrance',
    name: 'Visitor Entrance & Gradient Canvas Concourse',
    minX: -48,
    maxX: 42,
    minZ: -20,
    maxZ: -14,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: CONCOURSE_CEILING_Y,
    indoor: true,
    surface: 'terrazzo',
  },
  'google-store': {
    id: 'google-store',
    name: 'Google Store Mountain View',
    minX: -48,
    maxX: -20,
    minZ: -14,
    maxZ: 4,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: STANDARD_CEILING_Y,
    indoor: true,
    surface: 'terrazzo',
  },
  'popup-shop': {
    id: 'popup-shop',
    name: 'Pop-Up Shop',
    minX: -20,
    maxX: -6,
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
    minX: -6,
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
    name: 'Café Outdoor Patio',
    minX: -6,
    maxX: 22,
    minZ: 4,
    maxZ: 16,
    floorY: INTERIOR_FLOOR_Y,
    ceilingY: 0,
    indoor: false,
    surface: 'wood',
  },
  plaza: {
    id: 'plaza',
    name: 'Main Outdoor Plaza',
    minX: -48,
    maxX: 48,
    minZ: 4,
    maxZ: 52,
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
    minZ: 18,
    maxZ: 52,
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
    minZ: 52,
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
    floorY: 0,
    ceilingY: CANOPY_PEAK_Y,
    indoor: false,
    surface: 'stone',
  },
};

// ============================================================================
// WALL & DOORWAY PORTAL DEFINITIONS (EXACT X/Z INTERVALS)
// ============================================================================

export const WALL_SPECS: WallSpec[] = [
  // South bird-safe glass curtain wall facing Plaza & Café Patio (Z = +4)
  {
    id: 'wall-south-curtain',
    axis: 'x',
    fixedCoord: 4,
    start: -48,
    end: 42,
    thickness: 0.34,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'exterior-glass',
    openings: [
      { id: 'door-store-south', label: 'Google Store South Portal', minSpan: -37.0, maxSpan: -31.0, height: 4.0 },
      { id: 'door-popup-south', label: 'Pop-Up Promenade Portal', minSpan: -16.0, maxSpan: -10.0, height: 4.2 },
      { id: 'door-cafe-patio-west', label: 'Café Patio West Portal', minSpan: -1.0, maxSpan: 5.0, height: 4.0 },
      { id: 'door-cafe-patio-east', label: 'Café Patio East Portal', minSpan: 10.0, maxSpan: 16.0, height: 4.0 },
      { id: 'door-huddle-south', label: 'The Huddle South Portal', minSpan: 28.0, maxSpan: 34.0, height: 4.0 },
    ],
  },
  // West glass curtain wall facing N. Shoreline Blvd Arrival Forecourt & GBikes (X = -48)
  {
    id: 'wall-west-curtain',
    axis: 'z',
    fixedCoord: -48,
    start: -20,
    end: 4,
    thickness: 0.34,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'exterior-glass',
    openings: [
      { id: 'door-concourse-west', label: 'West Concourse Arrival Portal', minSpan: -19.0, maxSpan: -15.0, height: 4.2 },
      { id: 'door-store-west', label: 'Google Store West Arrival Portal', minSpan: -8.0, maxSpan: -2.0, height: 4.0 },
    ],
  },
  // East glass curtain wall facing Native Oak Garden Terrace (X = +42)
  {
    id: 'wall-east-curtain',
    axis: 'z',
    fixedCoord: 42,
    start: -20,
    end: 4,
    thickness: 0.34,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'exterior-glass',
    openings: [
      { id: 'door-concourse-east', label: 'East Concourse Garden Portal', minSpan: -19.0, maxSpan: -15.0, height: 4.2 },
      { id: 'door-huddle-east', label: 'The Huddle Garden Portal', minSpan: -8.0, maxSpan: -2.0, height: 4.0 },
    ],
  },
  // North architectural separation wall along Gradient Canvas Concourse (Z = -20)
  {
    id: 'wall-north-backdrop',
    axis: 'x',
    fixedCoord: -20,
    start: -48,
    end: 42,
    thickness: 0.45,
    baseY: 0,
    height: CONCOURSE_CEILING_Y,
    kind: 'exterior-solid',
    openings: [],
  },
  // Concourse interior spine wall (Z = -14) linking all 4 public spaces indoors
  {
    id: 'wall-concourse-spine',
    axis: 'x',
    fixedCoord: -14,
    start: -48,
    end: 42,
    thickness: 0.3,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'interior-partition',
    openings: [
      { id: 'door-spine-store', label: 'Google Store Concourse Archway', minSpan: -37.0, maxSpan: -31.0, height: 4.2 },
      { id: 'door-spine-popup', label: 'Pop-Up Shop Concourse Archway', minSpan: -16.0, maxSpan: -10.0, height: 4.2 },
      { id: 'door-spine-cafe', label: 'Café Concourse Archway', minSpan: 4.0, maxSpan: 10.0, height: 4.2 },
      { id: 'door-spine-huddle', label: 'The Huddle Concourse Archway', minSpan: 28.0, maxSpan: 34.0, height: 4.2 },
    ],
  },
  // Partition between Google Store & Pop-Up Shop (X = -20, Z: [-14, +4])
  {
    id: 'wall-store-popup',
    axis: 'z',
    fixedCoord: -20,
    start: -14,
    end: 4,
    thickness: 0.3,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'interior-partition',
    openings: [
      { id: 'door-store-popup', label: 'Store to Pop-Up Archway', minSpan: -8.5, maxSpan: -2.5, height: 4.2 },
    ],
  },
  // Partition between Pop-Up Shop & Café @ Mountain View (X = -6, Z: [-14, +4])
  {
    id: 'wall-popup-cafe',
    axis: 'z',
    fixedCoord: -6,
    start: -14,
    end: 4,
    thickness: 0.3,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'interior-partition',
    openings: [
      { id: 'door-popup-cafe', label: 'Pop-Up to Café Archway', minSpan: -8.5, maxSpan: -2.5, height: 4.2 },
    ],
  },
  // Partition between Café @ Mountain View & The Huddle (X = +20, Z: [-14, +4])
  {
    id: 'wall-cafe-huddle',
    axis: 'z',
    fixedCoord: 20,
    start: -14,
    end: 4,
    thickness: 0.3,
    baseY: 0,
    height: STANDARD_CEILING_Y,
    kind: 'interior-partition',
    openings: [
      { id: 'door-cafe-huddle', label: 'Café to Huddle Acoustic Archway', minSpan: -8.5, maxSpan: -2.5, height: 4.2 },
    ],
  },
];

/**
 * Splits a 1D wall interval [start, end] around all doorway openings,
 * returning exact non-overlapping solid segments. Used identically by
 * 3D architectural wall builders AND collision AABB generation.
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
 * Generates exact AABB colliders for all architectural walls and the
 * north corporate office wing — automatically leaving every doorway clear.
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
// STRUCTURAL STEEL MAST & CRUCIFORM COLUMN GRID (CLEAR OF ALL DOORWAYS)
// ============================================================================

export const STRUCTURAL_COLUMNS: Array<{ id: string; x: number; z: number; radius: number }> = [
  // South overhanging canopy steel masts (Z = +11, clear of all doorways & patio paths)
  { id: 'mast-s1', x: -50, z: 11, radius: 0.52 },
  { id: 'mast-s2', x: -21, z: 11, radius: 0.52 },
  { id: 'mast-s3', x: 22, z: 11, radius: 0.52 },
  { id: 'mast-s4', x: 48, z: 11, radius: 0.52 },
  // West & East perimeter canopy masts
  { id: 'mast-w1', x: -55, z: -12, radius: 0.52 },
  { id: 'mast-w2', x: -55, z: -38, radius: 0.52 },
  { id: 'mast-e1', x: 52, z: -12, radius: 0.52 },
  { id: 'mast-e2', x: 52, z: -38, radius: 0.52 },
  // Interior concourse sculptural columns framing room boundaries cleanly
  { id: 'col-i1', x: -20, z: -14, radius: 0.36 },
  { id: 'col-i2', x: -6, z: -14, radius: 0.36 },
  { id: 'col-i3', x: 20, z: -14, radius: 0.36 },
];

// ============================================================================
// LANDMARK & 6 REAL PUBLIC ART ANCHOR PADS (BURNING MAN PROJECT CURATION)
// ============================================================================

export const SITE_ANCHORS: Record<string, AnchorSpot> = {
  // 1. The Orb — Marc Fornes / THEVERYMANY (10m perforated aluminum shell centerpiece)
  artOrb: {
    id: 'art-the-orb',
    label: 'The Orb (Marc Fornes / THEVERYMANY)',
    zone: 'plaza',
    position: [2, 0, 30],
    radius: 5.6,
  },
  // 2. Halo — SOFTlab (walk-in 6m cylindrical aluminum tube & dichroic acrylic geode)
  artHalo: {
    id: 'art-halo',
    label: 'Halo (SOFTlab)',
    zone: 'art-walk',
    position: [38, 0, 44],
    radius: 3.6,
  },
  // 3. Curious — Mr. & Mrs. Ferguson (>160,000 copper penny California grizzly bear)
  artCurious: {
    id: 'art-curious',
    label: 'Curious (Mr. & Mrs. Ferguson)',
    zone: 'art-walk',
    position: [-30, 0, 22],
    radius: 2.2,
  },
  // 4. Rockspinner — Zachary Coffin (multi-ton fingertip-spinnable granite boulder)
  artRockspinner: {
    id: 'art-rockspinner',
    label: 'Rockspinner (Zachary Coffin)',
    zone: 'art-walk',
    position: [-36, 0, 38],
    radius: 2.2,
  },
  // 5. Quantum Meditation II — Julian Voss-Andreae (vanishing sliced mirror-steel figure)
  artQuantum: {
    id: 'art-quantum-meditation',
    label: 'Quantum Meditation II (Julian Voss-Andreae)',
    zone: 'art-walk',
    position: [16, 0, 44],
    radius: 1.9,
  },
  // 6. Go — Hou de Sousa (interactive 600 flippable black/white disc question wall)
  artGo: {
    id: 'art-go',
    label: 'Go (Hou de Sousa)',
    zone: 'art-walk',
    position: [34, 0, 22],
    radius: 2.8,
  },
  // Key interior experience anchors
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
    position: [-34, INTERIOR_FLOOR_Y, -5],
  },
  cafeEspressoBar: {
    id: 'cafe-bar',
    label: 'Café @ Mountain View Espresso & Culinary Bar',
    zone: 'cafe',
    position: [7, INTERIOR_FLOOR_Y, -10.5],
  },
  huddleStage: {
    id: 'huddle-stage',
    label: 'The Huddle Community Stage & Screen',
    zone: 'huddle',
    position: [31, INTERIOR_FLOOR_Y, -12.5],
  },
  // Outdoor mobility & bikeway anchors
  gbikeDockWest: {
    id: 'gbike-dock-west',
    label: 'N. Shoreline Blvd GBike Corral',
    zone: 'gardens',
    position: [-53, 0, 12],
  },
  gbikeDockSouth: {
    id: 'gbike-dock-south',
    label: 'Charleston Park GBike Rack',
    zone: 'gardens',
    position: [-22, 0, 52],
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
    position: [0, 0, 58],
  },
};

// ============================================================================
// NAMED LOCATION TELEPORTS & LOOKAT TARGETS (ALL 10 REQUIRED LOCATION IDS)
// ============================================================================

export const LOCATIONS: Record<LocationId, LocationPreset> = {
  entrance: {
    id: 'entrance',
    name: 'Visitor Entrance',
    shortName: 'Entrance',
    description:
      'Southwest arrival forecourt facing Gradient Canopy’s sweeping dragonscale solar overhang and porous glass facade.',
    position: [-14, 0, 18],
    lookAt: [-4, 5.5, -8],
    preferredMode: 'first-person',
    indoor: false,
    bounds: { minX: -48, maxX: 42, minZ: -20, maxZ: 18 },
  },
  plaza: {
    id: 'plaza',
    name: 'Main Outdoor Plaza',
    shortName: 'Plaza',
    description:
      'Expansive sunlit Mountain View public plaza anchored by Marc Fornes’s 10m The Orb and framed by native oaks.',
    position: [-12, 0, 42],
    lookAt: [2, 6.5, 16],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS.plaza,
  },
  'google-store': {
    id: 'google-store',
    name: 'Google Store',
    shortName: 'Google Store',
    description:
      '5,840 sq ft Mountain View flagship store featuring Aidlin Darling’s sinuous oak Cabinet of Curiosities and Pixel/Nest hardware.',
    position: [-24, INTERIOR_FLOOR_Y, -4.5],
    lookAt: [-36, 1.5, -5.5],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS['google-store'],
  },
  'popup-shop': {
    id: 'popup-shop',
    name: 'Pop-Up Shop',
    shortName: 'Pop-Up Shop',
    description:
      'Rotating retail showcase celebrating independent Mountain View and Silicon Valley small businesses and artisans.',
    position: [-13, INTERIOR_FLOOR_Y, 0.5],
    lookAt: [-13, 1.5, -9],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS['popup-shop'],
  },
  cafe: {
    id: 'cafe',
    name: 'Café @ Mountain View',
    shortName: 'Café',
    description:
      'All-electric sustainable California café featuring local roasts, fresh bowls, and John Patrick Thomas’s Farm to Table Roundtrip mural.',
    position: [7, INTERIOR_FLOOR_Y, -1.5],
    lookAt: [7, 1.7, -11],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS.cafe,
  },
  'cafe-patio': {
    id: 'cafe-patio',
    name: 'Café Outdoor Patio',
    shortName: 'Café Patio',
    description:
      'Teak-decked outdoor dining terrace under the canopy overhang with direct views onto The Orb and public art plaza.',
    position: [7, INTERIOR_FLOOR_Y, 12.5],
    lookAt: [3, 3.2, 28],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS['cafe-patio'],
  },
  huddle: {
    id: 'huddle',
    name: 'The Huddle',
    shortName: 'The Huddle',
    description:
      'Acoustic timber community venue hosting free Mountain View workshops, Bay Area talks, and local gatherings.',
    position: [26, INTERIOR_FLOOR_Y, -2.5],
    lookAt: [32, 2.0, -12.5],
    preferredMode: 'first-person',
    indoor: true,
    bounds: ROOMS.huddle,
  },
  'art-walk': {
    id: 'art-walk',
    name: 'Public Art Walk',
    shortName: 'Art Walk',
    description:
      'Burning Man Project-curated outdoor sculpture trail: The Orb, Halo, Curious, Rockspinner, Quantum Meditation II, and Go.',
    position: [26, 0, 34],
    lookAt: [38, 3.0, 44],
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
    position: [-46, 0, 48],
    lookAt: [-10, 6.0, 12],
    preferredMode: 'first-person',
    indoor: false,
    bounds: ROOMS.gardens,
  },
  'canopy-overlook': {
    id: 'canopy-overlook',
    name: 'Canopy Overlook',
    shortName: 'Overlook',
    description:
      'Elevated architectural panorama of BIG + Heatherwick Studio’s sweeping dragonscale solar roof and 64 smile skylights.',
    position: [34, 28, 60],
    lookAt: [0, 8.5, -14],
    preferredMode: 'orbit',
    indoor: false,
    bounds: CANOPY_ROOF_BOUNDS,
  },
};

export const LOCATION_ORDER: LocationId[] = [
  'entrance',
  'plaza',
  'google-store',
  'popup-shop',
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
  { position: [-52, 34, 72], lookAt: [0, 10, -14] },
  { position: [36, 26, 58], lookAt: [0, 8, -8] },
  { position: [14, 11, 36], lookAt: [-2, 5.5, 4] },
  { position: [-14, 1.72, 18], lookAt: [-4, 4.2, -8] },
];

export const GUIDED_TOUR_STOPS: GuidedTourStop[] = [
  {
    id: 'canopy-overlook',
    title: 'Gradient Canopy Architecture',
    subtitle: 'BIG + Heatherwick Studio',
    narration:
      'Spanning 18 acres at 2000 N. Shoreline Blvd, Gradient Canopy shelters visitors beneath ~40,000 silver prismatic dragonscale solar panels generating ~4 MW and 64 daylight-scooping smile skylights.',
    cameraPosition: [36, 28, 60],
    lookAt: [0, 9, -16],
    durationSec: 8,
  },
  {
    id: 'plaza',
    title: 'The Orb & Main Art Plaza',
    subtitle: 'Marc Fornes / THEVERYMANY',
    narration:
      'At the heart of the sunlit plaza rises The Orb—a 10-meter self-supporting perforated aluminum shell assembled from 6,441 parts and 217,847 rivets, curated with the Burning Man Project.',
    cameraPosition: [-14, 4.8, 42],
    lookAt: [2, 5.5, 30],
    durationSec: 7,
  },
  {
    id: 'art-walk',
    title: 'Halo & Dichroic Light Pavilion',
    subtitle: 'SOFTlab · Southeast Oak Grove',
    narration:
      'Nestled among native Coast live oaks, Halo wraps over 1,400 anodized aluminum tubes around a walk-in dome of 200+ faceted dichroic acrylic modules that shift from golden-green by day to electric violet at twilight.',
    cameraPosition: [26, 3.2, 36],
    lookAt: [38, 3.0, 44],
    durationSec: 7,
  },
  {
    id: 'google-store',
    title: 'Google Store Mountain View',
    subtitle: 'Aidlin Darling Design',
    narration:
      'Anchored by a sinuous 120-foot FSC-certified oak Cabinet of Curiosities, the Mountain View flagship store offers hands-on Pixel, Watch, Buds, and Nest experiences alongside campus exclusives.',
    cameraPosition: [-24, 2.5, -2],
    lookAt: [-36, 1.5, -6],
    durationSec: 7,
  },
  {
    id: 'popup-shop',
    title: 'Pop-Up Shop',
    subtitle: 'Local Bay Area Makers',
    narration:
      'Along the central promenade, the rotating Pop-Up Shop partners with Silicon Valley makers and small business collectives to spotlight local art, apparel, and ceramics.',
    cameraPosition: [-13, 2.5, 1],
    lookAt: [-13, 1.6, -9],
    durationSec: 6,
  },
  {
    id: 'cafe',
    title: 'Café @ Mountain View & Patio',
    subtitle: '100% All-Electric Kitchen',
    narration:
      'Sustainably sourced espresso, seasonal pastries, and California-fresh bowls flow seamlessly out wide glass portals onto the shaded teak patio overlooking The Orb.',
    cameraPosition: [7, 2.6, 0],
    lookAt: [7, 1.8, -11],
    durationSec: 7,
  },
  {
    id: 'huddle',
    title: 'The Huddle',
    subtitle: 'Mountain View Community Hub',
    narration:
      'Wrapped in Red List Free acoustic timber slats, The Huddle welcomes up to 80 neighbors for free workshops, sustainability talks, and local nonprofit events.',
    cameraPosition: [25, 2.6, -1.5],
    lookAt: [32, 2.0, -12.5],
    durationSec: 7,
  },
  {
    id: 'entrance',
    title: 'Welcome to Gradient Canopy',
    subtitle: 'Free to Explore',
    narration:
      'Explore freely with WASD, try 3rd-person or drone camera modes, toggle Architectural Discovery pins, spin Rockspinner, or place a coffee order at the Café!',
    cameraPosition: [-14, 2.0, 18],
    lookAt: [-4, 4.5, -8],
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
 * Resolves the visitor's current named LocationId from world (x, y, z).
 */
export function getZoneAtPosition(x: number, y: number, z: number): LocationId {
  if (y > 14) return 'canopy-overlook';

  const indoorOrder: LocationId[] = [
    'google-store',
    'popup-shop',
    'cafe',
    'huddle',
    'entrance',
  ];
  for (const id of indoorOrder) {
    if (isPointInRect(x, z, ROOMS[id])) return id;
  }

  if (isPointInRect(x, z, ROOMS['cafe-patio'])) return 'cafe-patio';

  // Southwest arrival court immediately south of Store & Pop-Up
  if (x >= -46 && x <= -8 && z >= 4 && z <= 19) return 'entrance';

  // Art-walk zones around the 6 Burning Man Project sculptures
  if (
    (x <= -22 && z >= 18 && z <= 48) ||
    (x >= 24 && z >= 16 && z <= 50) ||
    (x >= 8 && x <= 24 && z >= 38 && z <= 50)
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
  // N. Shoreline Blvd (West) & Charleston Rd (South) bike paths
  if ((x >= -65 && x <= -58) || (z >= 55 && z <= 61)) return 'asphalt';
  if (isPointInRect(x, z, ROOMS.huddle) || isPointInRect(x, z, ROOMS['popup-shop'])) {
    return 'wood';
  }
  if (isPointInRect(x, z, BUILDING_BOUNDS)) {
    return 'terrazzo';
  }
  if (isPointInRect(x, z, ROOMS['cafe-patio'])) {
    return 'wood';
  }
  if (isPointInRect(x, z, ROOMS.plaza)) {
    return 'stone';
  }
  return 'grass';
}

/**
 * Smooth ground elevation query (y = 0.0 outdoors, y = 0.02 indoors & teak patio).
 */
export function getGroundElevation(x: number, z: number): number {
  if (isPointInRect(x, z, BUILDING_BOUNDS) || isPointInRect(x, z, ROOMS['cafe-patio'])) {
    return INTERIOR_FLOOR_Y;
  }
  return 0;
}
