import type { NpcHairStyle, NpcSpec } from './crowdRig';
import { INTERIOR_FLOOR_Y, PATIO_DECK_Y } from '../siteLayout';

// Natural Bay Area diverse palette tables (skin tones, hair, casual Silicon Valley wardrobe)
const SKIN_TONES = [
  '#f4cfb4',
  '#e7b996',
  '#d7a178',
  '#bd835b',
  '#9c6544',
  '#754931',
  '#ecc2a1',
  '#c9916a',
];

const HAIR_COLORS = [
  '#1f1b18',
  '#33261d',
  '#4e3828',
  '#73543b',
  '#a67c52',
  '#262426',
  '#5a3b2c',
  '#7c7d82',
];

const OUTFIT_COLORS = [
  '#355c8a', // Slate denim blue
  '#4f6f58', // Bay Area sage green
  '#c86d4f', // California terracotta
  '#3b424c', // Charcoal hoodie
  '#d9cfc0', // Warm oatmeal knit
  '#5e738c', // Chambray blue
  '#8c5a4a', // Rust sweater
  '#2f4858', // Deep Pacific teal
  '#d6a94e', // Golden mustard
  '#7d6b7d', // Muted plum
  '#e6e3dc', // Crisp cream tee
  '#486e66', // Eucalyptus green
  '#a85258', // Muted berry
  '#4285F4', // Subtle Google blue tee
];

const PANTS_COLORS = [
  '#2c3440', // Dark indigo denim
  '#3a3f47', // Charcoal chino
  '#524a42', // Warm taupe chino
  '#252a33', // Black jeans
  '#465466', // Mid-wash denim
  '#6c6256', // Khaki
];

const SHOE_COLORS = ['#f0f1f3', '#2b2e34', '#8b6c52', '#3a4a5e', '#d9d4ca'];

const HAIR_STYLES: NpcHairStyle[] = ['short', 'wavy', 'bun', 'curly', 'cap'];

function styleProps(
  seed: number,
  override?: Partial<NpcSpec>,
): Pick<
  NpcSpec,
  | 'skinTone'
  | 'hairStyle'
  | 'hairColor'
  | 'outfitColor'
  | 'pantsColor'
  | 'shoeColor'
  | 'shortSleeve'
  | 'heightScale'
  | 'shoulderScale'
  | 'phaseOffset'
> {
  const hScale = 0.93 + ((seed * 37) % 15) * 0.01;
  const wScale = 0.94 + ((seed * 53) % 13) * 0.01;
  return {
    skinTone: override?.skinTone ?? SKIN_TONES[seed % SKIN_TONES.length],
    hairStyle: override?.hairStyle ?? HAIR_STYLES[(seed * 3) % HAIR_STYLES.length],
    hairColor: override?.hairColor ?? HAIR_COLORS[(seed * 5) % HAIR_COLORS.length],
    outfitColor: override?.outfitColor ?? OUTFIT_COLORS[(seed * 7) % OUTFIT_COLORS.length],
    pantsColor: override?.pantsColor ?? PANTS_COLORS[(seed * 11) % PANTS_COLORS.length],
    shoeColor: override?.shoeColor ?? SHOE_COLORS[(seed * 13) % SHOE_COLORS.length],
    shortSleeve: override?.shortSleeve ?? seed % 3 === 0,
    heightScale: override?.heightScale ?? hScale,
    shoulderScale: override?.shoulderScale ?? wScale,
    phaseOffset: ((seed * 1.6180339) % 1) * Math.PI * 2,
  };
}

// ============================================================================
// v5 ELEVATION-AWARE, PORTAL-SAFE, STAIR & CROSSWALK STROLLING LOOPS
// Verified against src/scene/siteLayout.ts, googleStore.ts, cafeAndPatio.ts,
// huddle.ts, officeLobby.ts, hardscape.ts & landscape.ts:
// - ZERO crossings of solid dividing walls (X=-36, X=-8, Z=-14, Z=-20) or
//   protruding Office Entrance vestibule (OFFICE_VESTIBULE_BOUNDS X:[-48,-36], Z:[4.0,6.6])
// - Enter/exit venues EXCLUSIVELY via open portals (door-store-south, door-cafe-patio-west,
//   door-cafe-patio-east, door-cafe-huddle, door-huddle-south, door-huddle-east,
//   door-concourse-west, door-concourse-east)
// - Ascend/descend elevated terrace (y=0.96) EXCLUSIVELY via STAIR_RAMPS
// - Cross Visitor Drive (Z:[17,24]) EXCLUSIVELY along STREET_CROSSWALKS
// ============================================================================

/**
 * Loop 1: Shifted Google Store (+12m X: [-36, -8], walking straight through BOTH matte-black
 * steel doorway portals of the Round Wooden Cubby Drum at center -19.8,-4.2, angles +1.72 & -0.22 rad!)
 * <-> Elevated Pinwheel Terrace <-> Store Center Stairs & Crosswalk (X:[-34.5,-28.5])
 * <-> Office West Stairs & Crosswalk (X:[-45.5,-39.5]) <-> Hexagonal Paver Promenade
 */
const LOOP_STORE_TERRACE_CROSSWALK: Array<[number, number]> = [
  [-23.6, 5.4], // Elevated concrete terrace outside Google Store (y = 0.96)
  [-23.6, 4.0], // door-store-south X:[-25.5,-19.5] (west entry lane)
  [-23.2, 2.0], // Clear inside front glass
  [-20.6, 1.3], // Outer approach to Drum Portal 1 (angle +1.72 rad)
  [-20.36, -0.44], // Straight through Portal 1 matte-black steel doorway (width 2.48m)
  [-19.9, -3.4], // Inside open center of Round Wooden Cubby Drum (center -19.8,-4.2, y = 0.98)
  [-17.85, -4.64], // Inner approach to Drum Portal 2 (angle -0.22 rad)
  [-16.09, -5.03], // Straight through Portal 2 toward Giant Glowing G Back Lounge
  [-14.3, -5.42], // Outer aisle between Drum & Big G Platform Daybed (-11.95, -7.8)
  [-14.6, -2.8], // Curve south-west clear of Light-Grey Lounge Armchair (-13.25, -1.55)
  [-14.8, -0.6],
  [-16.5, 1.8], // South-east inside Google Store
  [-20.8, 2.2],
  [-20.8, 4.0], // door-store-south X:[-25.5,-19.5] (east exit lane, 2.8m from entry lane)
  [-20.8, 9.8], // Clear south of bronze planters (Z<=6.2) & seat-arrival-court (-30.4, 8.0, maxZ=8.69)
  [-30.2, 9.8], // Approach stairs-store-center strictly south of seat-arrival-court & east of Office vestibule
  [-30.2, 13.8], // Top of stairs-store-center X:[-34.5,-28.5] (east lane)
  [-30.2, 17.2], // Bottom of stairs-store-center (y: 0.96 -> 0.0)
  [-30.2, 25.0], // Across crosswalk-store-center onto South Art Plaza (y = 0)
  [-30.2, 25.6], // North edge of South Art Plaza clear north of Curious (-30, 29.5)
  [-42.5, 25.6],
  [-42.5, 24.8], // crosswalk-office-west X:[-45.5,-39.5]
  [-42.5, 17.2], // Foot of stairs-office-west
  [-42.5, 13.8], // Top of stairs-office-west (y: 0.0 -> 0.96)
  [-42.5, 11.0], // Curved hexagonal paver walkway clear south of Office guards/Googlers & north of planters
  [-23.6, 11.0], // Clear south of seat-arrival-court (-30.4, 8.0) & north of pinwheels (Z=14.2)
  [-23.6, 5.8], // Approach door-store-south west lane clear east of bronze planter (-27.2, 5.8)
];

/**
 * Loop 2A: Live Café @ Mountain View <-> The Huddle Walkthrough Loop via `door-cafe-huddle` (X=20, Z=-0.1)!
 * Ascends `stairs-cafe-deck` (X:[-2.0,5.5]), enters `door-cafe-patio-west` (X:[-1.5,3.5]), strolls past
 * Café counter & terracotta mirror banquette, walks straight through open `door-cafe-huddle` double doors
 * into The Huddle, exits `door-huddle-south`, descends `stairs-huddle-east` & returns across South Art Plaza.
 */
const LOOP_CAFE_HUDDLE_WALKTHROUGH: Array<[number, number]> = [
  [1.6, 13.8], // Top of stairs-cafe-deck X:[-2.0,5.5] (center-west lane, y = 0.98)
  [1.6, 5.4], // Open central Dark-Wood Café Deck aisle (clear of patio-w1 maxX=-3.82 & patio-c1 minX=4.82)
  [1.8, 4.0], // door-cafe-patio-west X:[-1.5,3.5]
  [1.8, -6.5], // Stroll past draped-rope stanchion queue & glass food displays
  [6.9, -6.5], // Walk past mirror partition corner toward sweeping marble counter & ochre alcove
  [6.9, 0.05], // Open central Café dining aisle clear of Table C2 & Table R1
  [18.6, 0.05], // Sunlit Café east aisle clear between Row A banquette tables & Row B window tables
  [20.0, -0.1], // Straight through open door-cafe-huddle double doorway (X=20, Z:[-1.8,1.6])!
  [21.6, -0.1], // Open Huddle foyer clear west of low table (23.9, 0.65) & ottomans (23.85, -0.6)
  [22.0, -3.8], // Open acoustic-timber hall north of modular lounge & south of bleachers
  [29.5, -4.4], // Open center of The Huddle (y = 0.98)
  [29.5, 4.0], // door-huddle-south X:[28.0,34.0]
  [29.5, 13.8], // Top of stairs-huddle-east X:[26.0,33.0]
  [29.5, 17.2], // Bottom of stairs-huddle-east (y: 0.96 -> 0.0)
  [29.5, 25.2], // Across crosswalk-huddle-east onto South Art Plaza (y = 0)
  [1.6, 25.2], // Stroll west along sunlit South Art Plaza facing Café Deck & The Orb
  [1.6, 24.8], // crosswalk-cafe-deck X:[-2.0,5.5]
  [1.6, 17.2], // Foot of stairs-cafe-deck (y: 0.0 -> 0.96 -> 0.98)
];

/**
 * Loop 2B: Expanded Café @ Mountain View & Dark-Wood Café Deck Promenade
 * Loops through BOTH Café south entrances (`door-cafe-patio-east` X:[11.0,15.5] &
 * `door-cafe-patio-west` X:[-1.5,3.5]), `stairs-cafe-deck` (X:[-2.0,5.5]), and `crosswalk-cafe-deck`.
 */
const LOOP_CAFE_DECK_PLAZA: Array<[number, number]> = [
  [3.2, 13.8], // Top of stairs-cafe-deck X:[-2.0,5.5] (east-center lane, 1.6m clear west of patio-c1 at X=5.6!)
  [3.2, 5.4], // Open central Dark-Wood Café Deck aisle
  [13.2, 5.4], // North Café Deck glass apron (clear north of Row 1 chairs at Z>=6.78)
  [13.2, 4.0], // door-cafe-patio-east X:[11.0,15.5]
  [13.2, 0.15], // Sunlit Café east aisle clear south of terracotta mirror banquette
  [6.9, 0.15], // Cross open central Café dining aisle
  [6.9, -6.5], // Walk past partition corner toward sweeping marble counter & hidden ochre alcove
  [1.8, -6.5], // Stroll along draped-rope stanchion queue & glass food displays
  [1.8, 4.0], // door-cafe-patio-west X:[-1.5,3.5]
  [0.0, 5.4], // Dark-Wood Café Deck west-center promenade
  [0.0, 13.8], // Top of stairs-cafe-deck X:[-2.0,5.5] (west-center lane)
  [0.0, 17.2], // Bottom of stairs-cafe-deck (y: 0.98 -> 0.96 -> 0.0)
  [0.0, 25.4], // Across crosswalk-cafe-deck onto South Art Plaza (y = 0)
  [-6.8, 25.4], // Clear east of planter (-11.5, 28.5) & sign-central-plaza (-14.5, 26.8)
  [-6.8, 27.2], // Sunlit north plaza apron clear north of The Orb medallion (Z>=28.85)
  [9.6, 27.2], // Clear west of east planter (18.5, 28.8) & north-west of photo-orb-2 (10.4, 29.4)
  [9.6, 25.4],
  [3.2, 25.4],
  [3.2, 24.8], // crosswalk-cafe-deck X:[-2.0,5.5] (east-center return lane)
  [3.2, 17.2], // Foot of stairs-cafe-deck (y: 0.0 -> 0.96 -> 0.98)
];

/**
 * Loop 3: Grand South Outdoor Art Walk Promenade circling all 6 Burning Man Project sculptures
 * (Stays cleanly on the lower South Art Plaza y = 0, clear of all benches, planters, signs & artworks)
 */
const LOOP_GRAND_ART_WALK: Array<[number, number]> = [
  [-17.4, 25.4], // Clear east of seat-plaza-curious (-21.8, 31.2) & west of sign (-14.5, 26.8)
  [-17.6, 36.5],
  [-17.2, 44.5], // Clear east of oak planter (-21.5, 48.2) & north of amphitheater (-10, 50.8)
  [-17.4, 53.8], // Clear south of amphitheater steps (Z:[49.0, 52.6]) & north of sign (-6, 55.2)
  [2.0, 53.9],
  [24.5, 55.2], // Clear south of oak planter (23.6, 52.0)
  [44.6, 53.6], // Clear south-east of Halo (38, 47)
  [46.2, 36.0],
  [42.8, 25.4], // Clear north of Go (34, 29.5, r=2.8 -> 4.1m clear!)
  [22.0, 25.4],
  [3.8, 25.4],
  [-12.0, 25.4],
];

/**
 * Loop 4: Central Sunlit Art Plaza loop orbiting The Orb ([2, 0, 36], medallion r=7.15m)
 * Cleanly clears all 3 Orb benches, bench-quantum (16, 40), sign-central-plaza & north planters
 */
const LOOP_ORB_INNER: Array<[number, number]> = [
  [-15.8, 25.4], // Clear north of planter (-11.5, 28.5) & sign-central-plaza (-14.5, 26.8)
  [-15.8, 31.5],
  [-15.6, 38.5],
  [-12.6, 45.2], // Clear north of amphitheater (Z>=49.0)
  [2.0, 50.6], // Clear south of seat-plaza-orb-south (2.0, 46.8)
  [11.5, 45.2], // Clear west of Quantum Meditation II (16, 48)
  [19.8, 44.6], // Clear south-east of bench-quantum (16, 40) & north-east of Quantum (16, 48)
  [19.8, 36.0], // Clear east of seat-plaza-orb-east (13.8, 35.8)
  [19.8, 32.6], // Clear south of planter (18.5, 28.8) & north-east of bench-orb-e
  [14.2, 31.2], // Clear west of planter (18.5, 28.8)
  [14.2, 25.4],
  [2.0, 25.4],
];

/**
 * Loop 5: Rear Gradient Canvas Discovery Gallery <-> East Elevated Terrace
 * <-> Huddle East Stairs & Crosswalk <-> South Art Plaza <-> Office West Crosswalk
 * <-> West Accessible ADA Ramp (`ramp-ada-west`) <-> Elevated West Terrace
 * Enters & exits EXCLUSIVELY via exterior gallery end portals (X=-48 and X=42, Z:[-19,-15]),
 * ascending `ramp-ada-west` cleanly west of OFFICE_VESTIBULE_BOUNDS & campus security guards!
 */
const LOOP_CONCOURSE_DISCOVERY: Array<[number, number]> = [
  [-48.0, -17.6], // door-concourse-west X=-48, Z:[-19,-15] (north of sign-north-concourse -45.5,-16.2)
  [-45.0, -17.5], // Clear north of sign-north-concourse (-45.5, -16.2) & west of Chrome Dino pod (-41)
  [-43.0, -15.6], // Discovery Gallery main walkway south of Virtual Discovery pods (y = 0.98)
  [-34.0, -15.6],
  [-13.0, -15.6],
  [7.0, -15.6],
  [31.0, -15.6],
  [42.0, -16.0], // door-concourse-east X=42, Z:[-19,-15]
  [44.0, -16.0], // Elevated East Terrace (y = 0.96, clear west of X=46 retaining curb)
  [44.0, -5.0],
  [44.0, 4.9],
  [27.4, 4.9], // Elevated Huddle front promenade (clear north of bronze planters & curved benches)
  [27.4, 13.8], // Top of stairs-huddle-east X:[26,33] (west-center lane)
  [27.4, 17.2], // Bottom of stairs-huddle-east (y: 0.96 -> 0.0)
  [27.4, 25.4], // Across crosswalk-huddle-east onto South Art Plaza (y = 0)
  [3.8, 25.4], // Panoramic stroll across South Art Plaza facing Gradient Canopy & 3 Pinwheels
  [-22.0, 25.4],
  [-44.2, 25.4], // Clear north of Curious (-30, 29.5) to crosswalk-office-west X:[-45.5,-39.5]
  [-44.2, 24.8],
  [-44.2, 17.6], // North apron of Visitor Drive clear south of curb bollards (Z=16.92) & north of GBike (Z=19.0)
  [-50.0, 17.6], // Approach bottom of ramp-ada-west X:[-52.0,-48.0]
  [-50.0, 17.0], // Foot of ramp-ada-west (y = 0.0)
  [-50.0, 6.0], // Top of ramp-ada-west (smooth climb y: 0.0 -> 0.96, strictly west of OFFICE_VESTIBULE_BOUNDS!)
  [-50.0, -5.0], // Elevated West Terrace (y = 0.96)
  [-50.0, -17.6],
];

/**
 * Loop 6: Elevated Office Entrance / Google Store Forecourt <-> Office West & Store Center Stairs & Crosswalks
 * <-> Curious (-30, 29.5) & Rockspinner (-36, 43) Southwest Art Plaza
 */
const LOOP_WEST_ART_STAIRS: Array<[number, number]> = [
  [-41.0, 11.8], // Elevated terrace hexagonal paver band clear south of Office guards/Googlers & north of planters
  [-41.0, 13.8], // Top of stairs-office-west X:[-45.5,-39.5] (east lane)
  [-41.0, 17.2], // Bottom of stairs-office-west (y: 0.96 -> 0.0)
  [-41.0, 25.0], // Across crosswalk-office-west onto South Art Plaza (y = 0)
  [-40.6, 31.5], // Clear east of west oak planter (-45.2, 35.5) & west of Curious (-30, 29.5)
  [-41.0, 40.5],
  [-42.2, 47.2], // South-west of Rockspinner (-36, 43)
  [-35.5, 51.0], // South of Rockspinner
  [-25.8, 47.6], // Clear west of oak planter (-21.5, 48.2) & south of Rockspinner bench (-28.5, 43.2)
  [-24.4, 35.5], // Clear west of seat-plaza-curious (-21.8, 31.2)
  [-24.4, 25.4], // Clear north-east of Curious (-30, 29.5)
  [-32.8, 25.4], // Clear north of Curious to crosswalk-store-center X:[-34.5,-28.5] (west lane)
  [-32.8, 24.8],
  [-32.8, 17.2], // Foot of stairs-store-center
  [-32.8, 13.8], // Top of stairs-store-center (y: 0.0 -> 0.96)
  [-32.8, 11.8], // Elevated terrace west of pinwheel-west (-26.5, 14.2) & south of seat-arrival-court (-30.4, 8.0)
];

/**
 * Loop 7: Standalone The Huddle (via door-huddle-east & door-huddle-south)
 * <-> Huddle East Stairs & Crosswalk <-> Go (34, 29.5) & Halo (38, 47) Southeast Art Plaza
 */
const LOOP_HUDDLE_EAST_ART: Array<[number, number]> = [
  [44.0, -5.0], // Elevated East Terrace outside Huddle (y = 0.96)
  [42.0, -5.0], // door-huddle-east X=42, Z:[-8,-2]
  [31.0, -5.0], // The Huddle open center (y = 0.98)
  [31.0, 4.0], // door-huddle-south X:[28,34]
  [31.0, 13.8], // Top of stairs-huddle-east X:[26,33] (east lane)
  [31.0, 17.2], // Bottom of stairs-huddle-east (y: 0.96 -> 0.0)
  [31.0, 25.0], // Across crosswalk-huddle-east onto South Art Plaza (y = 0)
  [22.8, 26.8], // Clear west of seat-plaza-go (25.8, 30.8) & east of planter (18.5, 28.8)
  [22.8, 39.5],
  [24.2, 47.0], // Clear north of oak planter (23.6, 52.0) & west of bench-halo (29.8, 49.5)
  [27.8, 54.4], // Clear south-west of bench-halo (29.8, 49.5) & east of oak planter (23.6, 52.0)
  [44.8, 53.2], // South-east of Halo (38, 47)
  [45.8, 34.5], // East of Go
  [42.8, 25.4], // Clear north of Go (34, 29.5, r=2.8 -> 4.1m clear!)
  [28.0, 25.4],
  [28.0, 24.8], // crosswalk-huddle-east (west return lane, 3m from east lane)
  [28.0, 17.2], // Foot of stairs-huddle-east
  [28.0, 13.8], // Top of stairs-huddle-east (y: 0.0 -> 0.96)
  [28.0, 5.0], // Clear north of curved terrace benches (24.8, 7.2) & (38.5, 9.4)
  [44.0, 5.0], // Clear north of bronze planter (41.2, 6.2) onto East Terrace
];

/**
 * Loop 8: Native California Gardens, Charleston Rd Bikeway Crosswalk (Z=60.5) & Charleston Park Stroll
 */
const LOOP_CHARLESTON_GARDENS: Array<[number, number]> = [
  [2.0, 53.8],
  [2.0, 60.5], // Central Charleston Rd pedestrian crosswalk (aligned to charlestonZ = 60.5)
  [2.0, 65.0], // Charleston Park decomposed-granite stroll path
  [20.0, 65.2],
  [36.5, 65.0],
  [36.5, 56.5], // SE Oak Garden entry path
  [33.8, 53.8],
  [22.0, 55.0], // Clear south of oak planter (23.6, 52.0)
];

/**
 * Complete 61-visitor roster for the Google Visitor Experience at Gradient Canopy (v5).
 * Dynamically scales across ActivityMode:
 *  - 'quiet'  (Quiet Morning):   21 active visitors (incl. Office security guards, Googlers & receptionist)
 *  - 'lively' (Busy Afternoon):  42 active visitors
 *  - 'event'  (Special Event):   61 active visitors (packed Huddle, Store Big G Lounge & Art Plaza)
 */
export const CAMPUS_NPC_SPECS: NpcSpec[] = [
  // =========================================================================
  // QUIET MORNING BASELINE (21 NPCs)
  // =========================================================================
  {
    id: 'stroll-store-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_STORE_TERRACE_CROSSWALK,
    walkSpeed: 1.18,
    hasBackpack: true,
    ...styleProps(1),
  },
  {
    id: 'stroll-cafe-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_CAFE_HUDDLE_WALKTHROUGH,
    walkSpeed: 1.12,
    hasCoffeeCup: true,
    ...styleProps(2),
  },
  {
    id: 'stroll-art-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_GRAND_ART_WALK,
    walkSpeed: 1.24,
    hasBackpack: true,
    ...styleProps(3, { hairStyle: 'cap' }),
  },
  {
    id: 'stroll-orb-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_ORB_INNER,
    walkSpeed: 1.1,
    hasTote: true,
    ...styleProps(4),
  },
  {
    id: 'stroll-concourse-1',
    role: 'stroll',
    minActivity: 'quiet',
    waypoints: LOOP_CONCOURSE_DISCOVERY,
    walkSpeed: 1.16,
    hasCoffeeCup: true,
    ...styleProps(5),
  },
  // South Art Plaza Photographers (y = 0, cleanly south of Visitor Drive Z:[17,24])
  {
    id: 'photo-orb-1',
    role: 'photographer',
    minActivity: 'quiet',
    position: [-6.8, 42.8],
    lookAt: [2.0, 36.0],
    hasPhone: true,
    hasBackpack: true,
    ...styleProps(6),
  },
  {
    id: 'photo-curious-1',
    role: 'photographer',
    minActivity: 'quiet',
    position: [-25.4, 33.4],
    lookAt: [-30.0, 29.5],
    hasPhone: true,
    ...styleProps(7),
  },
  // Protruding Cedar Office Entrance: 2 Uniformed Google Campus Security Guards + 2 Badged Googlers
  // + 1 Glass Office Lobby Receptionist behind pale-oak reception desk (y = 0.96 exterior / 0.98 interior)
  {
    id: 'office-security-1',
    role: 'security',
    minActivity: 'quiet',
    position: [-46.6, 8.2],
    lookAt: [-44.8, 8.8],
    hasLanyard: true,
    lanyardColor: '#e2e6ec',
    ...styleProps(60, {
      outfitColor: '#1d2d44',
      pantsColor: '#b8a990',
      shoeColor: '#22262c',
      shortSleeve: false,
      hairStyle: 'short',
      heightScale: 1.03,
      shoulderScale: 1.04,
    }),
  },
  {
    id: 'office-security-2',
    role: 'security',
    minActivity: 'quiet',
    position: [-45.2, 8.0],
    lookAt: [-46.6, 8.8],
    hasLanyard: true,
    lanyardColor: '#e2e6ec',
    ...styleProps(61, {
      outfitColor: '#1d2d44',
      pantsColor: '#b8a990',
      shoeColor: '#22262c',
      shortSleeve: true,
      hairStyle: 'short',
      heightScale: 1.01,
      shoulderScale: 1.02,
    }),
  },
  {
    id: 'office-googler-1',
    role: 'conversing',
    minActivity: 'quiet',
    position: [-41.0, 7.4],
    lookAt: [-39.8, 7.6],
    hasLanyard: true,
    hasBackpack: true,
    ...styleProps(62, { outfitColor: '#2f3842', shortSleeve: false }),
  },
  {
    id: 'office-googler-2',
    role: 'conversing',
    minActivity: 'quiet',
    position: [-39.8, 7.6],
    lookAt: [-41.0, 7.4],
    hasLanyard: true,
    hasCoffeeCup: true,
    ...styleProps(63, { outfitColor: '#4a647c', shortSleeve: false }),
  },
  {
    id: 'office-receptionist-1',
    role: 'staff',
    minActivity: 'quiet',
    position: [-42.0, -2.8], // Cleanly behind oak reception desk inside Glass Office Lobby (y = 0.98)
    lookAt: [-42.0, 6.6],
    hasLanyard: true,
    lanyardColor: '#4285F4',
    ...styleProps(64, { outfitColor: '#2b3a4d', shortSleeve: false }),
  },
  // Shifted Google Store (+12m X: [-36, -8], y = 0.98m): Left checkout island staff + outer round cubby drum shopper
  {
    id: 'store-staff-1',
    role: 'staff',
    minActivity: 'quiet',
    position: [-30.75, -11.55],
    lookAt: [-30.75, -8.5],
    hasLanyard: true,
    ...styleProps(8, { outfitColor: '#4285F4', shortSleeve: true }),
  },
  {
    id: 'store-shopper-1',
    role: 'shopper',
    minActivity: 'quiet',
    position: [-25.1, -2.5],
    lookAt: [-19.8, -4.2],
    hasTote: true,
    ...styleProps(9),
  },
  // Standalone Café @ Mountain View & Elevated Dark-Wood Café Deck (y = 0.98m)
  {
    id: 'cafe-barista-1',
    role: 'staff',
    minActivity: 'quiet',
    position: [12.1, -11.35], // Behind rightmost Coffee & Specialty Beverage Bar (counter back Z=-10.55)
    lookAt: [12.1, -8.5],
    hasLanyard: true,
    ...styleProps(10, { outfitColor: '#2d3748', shortSleeve: false }),
  },
  {
    id: 'cafe-laptop-indoor-1',
    role: 'cafe-laptop',
    minActivity: 'quiet',
    position: [-2.6, -2.46], // Exact north chair of v5 sunlit white café table C3 (-2.6, -1.75)
    lookAt: [-2.6, 2.0],
    seatHeight: 0.46,
    hasLaptop: true,
    laptopPos: [-2.6, INTERIOR_FLOOR_Y + 0.76, -1.98],
    ...styleProps(11),
  },
  {
    id: 'patio-laptop-1',
    role: 'cafe-laptop',
    minActivity: 'quiet',
    position: [-4.84, 6.84], // Exact chairNorth of v5 patio-w1 (-4.6, 7.6) on expanded Dark-Wood Café Deck
    lookAt: [-4.84, 12.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [-4.84, PATIO_DECK_Y + 0.77, 7.34],
    ...styleProps(12),
  },
  {
    id: 'patio-sipper-1',
    role: 'cafe-sipper',
    minActivity: 'quiet',
    position: [5.36, 6.84], // Exact chairNorth of v5 patio-c1 (5.6, 7.6) overlooking The Orb
    lookAt: [5.36, 14.0],
    seatHeight: 0.47,
    hasCoffeeCup: true,
    ...styleProps(13),
  },
  // The Huddle (elevated floor y = 0.98m + bleacher tier offsets)
  {
    id: 'huddle-presenter-1',
    role: 'huddle-presenter',
    minActivity: 'quiet',
    position: [34.45, -10.15],
    lookAt: [25.5, -2.5],
    hasLanyard: true,
    ...styleProps(14, { outfitColor: '#2f4858', shortSleeve: false }),
  },
  {
    id: 'huddle-aud-1',
    role: 'huddle-audience',
    minActivity: 'quiet',
    position: [22.3, -9.55],
    lookAt: [36.2, -10.8],
    seatHeight: 0.48,
    ...styleProps(15),
  },
  {
    id: 'huddle-aud-2',
    role: 'huddle-audience',
    minActivity: 'quiet',
    position: [22.8, 2.22],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(16),
  },

  // =========================================================================
  // BUSY AFTERNOON (+21 NPCs -> 42 TOTAL)
  // =========================================================================
  {
    id: 'stroll-store-2',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_STORE_TERRACE_CROSSWALK,
    walkSpeed: 1.26,
    hasTote: true,
    ...styleProps(17),
    phaseOffset: Math.PI,
  },
  {
    id: 'stroll-cafe-2',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_CAFE_DECK_PLAZA,
    walkSpeed: 1.2,
    hasBackpack: true,
    ...styleProps(18),
    phaseOffset: Math.PI * 0.9,
  },
  {
    id: 'stroll-art-2',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_GRAND_ART_WALK,
    walkSpeed: 1.32,
    hasCoffeeCup: true,
    ...styleProps(19),
    phaseOffset: Math.PI * 1.05,
  },
  {
    id: 'stroll-west-1',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_WEST_ART_STAIRS,
    walkSpeed: 1.24,
    hasBackpack: true,
    ...styleProps(20),
  },
  {
    id: 'stroll-east-1',
    role: 'stroll',
    minActivity: 'lively',
    waypoints: LOOP_HUDDLE_EAST_ART,
    walkSpeed: 1.18,
    ...styleProps(21),
  },
  {
    id: 'photo-halo-1',
    role: 'photographer',
    minActivity: 'lively',
    position: [31.2, 42.5],
    lookAt: [38.0, 47.0],
    hasPhone: true,
    hasBackpack: true,
    ...styleProps(22),
  },
  {
    id: 'photo-quantum-1',
    role: 'photographer',
    minActivity: 'lively',
    position: [16.0, 42.6],
    lookAt: [16.0, 48.0],
    hasPhone: true,
    ...styleProps(23),
  },
  // Shifted Google Store (+12m X: [-36, -8], y = 0.98m): Inside round wooden cubby drum + Big G Lounge platform daybed
  {
    id: 'store-staff-2',
    role: 'staff',
    minActivity: 'lively',
    position: [-20.9, -5.6],
    lookAt: [-21.6, -4.3],
    hasLanyard: true,
    ...styleProps(25, { outfitColor: '#34A853', shortSleeve: true }),
  },
  {
    id: 'store-shopper-3',
    role: 'conversing',
    minActivity: 'lively',
    position: [-21.6, -4.3],
    lookAt: [-20.9, -5.6],
    hasBackpack: true,
    ...styleProps(26),
  },
  {
    id: 'store-lounge-1',
    role: 'lounge',
    minActivity: 'lively',
    position: [-12.94, -7.8], // Front West edge of shifted Big G platform daybed (edge X=-13.075, zero mattress clip)
    lookAt: [-19.8, -7.8],
    seatHeight: 0.44,
    hasPhone: true,
    ...styleProps(24),
  },
  // Café & Elevated Dark-Wood Café Deck (y = 0.98m)
  {
    id: 'cafe-barista-2',
    role: 'staff',
    minActivity: 'lively',
    position: [4.2, -11.35], // Behind left-center pastry & culinary marble counter
    lookAt: [4.2, -8.5],
    hasLanyard: true,
    ...styleProps(57, { outfitColor: '#1b4737', shortSleeve: false }),
  },
  {
    id: 'cafe-queue-1',
    role: 'shopper',
    minActivity: 'lively',
    position: [3.9, -8.58], // Standing inside draped-rope stanchion queue browsing Photo 4 pastry case
    lookAt: [3.9, -10.4],
    hasBackpack: true,
    ...styleProps(58),
  },
  {
    id: 'cafe-banq-laptop-1',
    role: 'cafe-laptop',
    minActivity: 'lively',
    position: [11.3, -2.42], // Seated on ribbed terracotta banquette under 3 circular mirrors (Table B1)
    lookAt: [11.3, 1.0],
    seatHeight: 0.46,
    hasLaptop: true,
    laptopPos: [11.3, INTERIOR_FLOOR_Y + 0.76, -1.76],
    ...styleProps(28),
  },
  {
    id: 'cafe-pair-1',
    role: 'cafe-sipper',
    minActivity: 'lively',
    position: [3.26, -4.65], // Exact West chair of white square café table C2 (4.1, -4.65)
    lookAt: [4.94, -4.65],
    seatHeight: 0.46,
    hasCoffeeCup: true,
    ...styleProps(29),
  },
  {
    id: 'cafe-pair-2',
    role: 'cafe-sipper',
    minActivity: 'lively',
    position: [4.94, -4.65], // Exact East chair of white square café table C2 (4.1, -4.65)
    lookAt: [3.26, -4.65],
    seatHeight: 0.46,
    hasCoffeeCup: true,
    ...styleProps(30),
  },
  {
    id: 'patio-laptop-2',
    role: 'cafe-laptop',
    minActivity: 'lively',
    position: [18.16, 6.78], // Exact chairNorth of v3 patio-e2 (18.4, 7.6) on Dark-Wood Café Deck
    lookAt: [18.16, 12.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [18.16, PATIO_DECK_Y + 0.77, 7.32],
    ...styleProps(31),
  },
  // Elevated Terrace social pair overlooking the 3 shifted giant Google pinwheels (-26.5, -22.0, -17.5; y = 0.96m)
  {
    id: 'terrace-conv-1',
    role: 'conversing',
    minActivity: 'lively',
    position: [-19.2, 10.6],
    lookAt: [-18.0, 11.1],
    hasCoffeeCup: true,
    ...styleProps(32),
  },
  {
    id: 'terrace-conv-2',
    role: 'conversing',
    minActivity: 'lively',
    position: [-18.0, 11.1],
    lookAt: [-19.2, 10.6],
    hasBackpack: true,
    ...styleProps(55),
  },
  // The Huddle Afternoon Attendees (y = 0.98m + bleacher tier offsets)
  {
    id: 'huddle-aud-3',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [24.2, -9.55],
    lookAt: [36.2, -10.8],
    seatHeight: 0.48,
    ...styleProps(33),
  },
  {
    id: 'huddle-aud-4',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [23.3, -10.48],
    lookAt: [36.2, -10.8],
    seatHeight: 0.9,
    ...styleProps(34),
  },
  {
    id: 'huddle-aud-5',
    role: 'huddle-audience',
    minActivity: 'lively',
    position: [24.7, 2.22],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(35),
  },

  // =========================================================================
  // SPECIAL EVENT CROWD (+19 NPCs -> 61 TOTAL!)
  // =========================================================================
  // Packed Huddle Workshop Audience (+9 attendees -> 15 total in Huddle!)
  {
    id: 'huddle-aud-6',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [25.6, 0.35],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(36),
  },
  {
    id: 'huddle-aud-7',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [21.7, -10.48],
    lookAt: [36.2, -10.8],
    seatHeight: 0.9,
    ...styleProps(37),
  },
  {
    id: 'huddle-aud-8',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [24.8, -10.48],
    lookAt: [36.2, -10.8],
    seatHeight: 0.9,
    ...styleProps(38),
  },
  {
    id: 'huddle-aud-9',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [22.1, -11.4],
    lookAt: [36.2, -10.8],
    seatHeight: 1.32,
    ...styleProps(39),
  },
  {
    id: 'huddle-aud-10',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [23.6, -11.4],
    lookAt: [36.2, -10.8],
    seatHeight: 1.32,
    ...styleProps(40),
  },
  {
    id: 'huddle-aud-11',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [24.9, -11.4],
    lookAt: [36.2, -10.8],
    seatHeight: 1.32,
    ...styleProps(41),
  },
  {
    id: 'huddle-aud-12',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [23.85, -0.6],
    lookAt: [36.2, -10.8],
    seatHeight: 0.44,
    ...styleProps(42),
  },
  {
    id: 'huddle-aud-13',
    role: 'cafe-laptop',
    minActivity: 'event',
    position: [37.3, 2.02],
    lookAt: [36.5, -10.8],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [37.3, INTERIOR_FLOOR_Y + 0.78, 1.48],
    ...styleProps(43),
  },
  {
    id: 'huddle-aud-14',
    role: 'huddle-audience',
    minActivity: 'event',
    position: [38.7, 2.02],
    lookAt: [36.5, -10.8],
    seatHeight: 0.47,
    ...styleProps(44),
  },

  // Extra South Art Plaza Photographers (y = 0, cleanly south of street)
  {
    id: 'photo-orb-2',
    role: 'photographer',
    minActivity: 'event',
    position: [10.4, 29.4],
    lookAt: [2.0, 36.0],
    hasPhone: true,
    ...styleProps(45),
  },
  {
    id: 'photo-go-1',
    role: 'photographer',
    minActivity: 'event',
    position: [29.2, 33.2],
    lookAt: [34.0, 29.5],
    hasPhone: true,
    hasTote: true,
    ...styleProps(46),
  },

  // Extra Strollers across South Art Plaza & Charleston Gardens
  {
    id: 'stroll-art-3',
    role: 'stroll',
    minActivity: 'event',
    waypoints: LOOP_GRAND_ART_WALK,
    walkSpeed: 1.34,
    hasBackpack: true,
    ...styleProps(47),
    phaseOffset: Math.PI * 1.6,
  },
  {
    id: 'stroll-gardens-1',
    role: 'stroll',
    minActivity: 'event',
    waypoints: LOOP_CHARLESTON_GARDENS,
    walkSpeed: 1.26,
    hasCoffeeCup: true,
    ...styleProps(48),
  },
  {
    id: 'stroll-orb-2',
    role: 'stroll',
    minActivity: 'event',
    waypoints: LOOP_ORB_INNER,
    walkSpeed: 1.2,
    ...styleProps(49),
    phaseOffset: Math.PI * 1.1,
  },

  // Extra Shifted Google Store Big G Lounge Wall Couch Lounger & Left Swag Shopper (+12m X)
  {
    id: 'store-lounge-2',
    role: 'lounge',
    minActivity: 'event',
    position: [-9.4, -6.45], // Front West edge of shifted Big G wall bench (edge X=-9.49, zero cushion clip)
    lookAt: [-19.8, -6.45],
    seatHeight: 0.44,
    ...styleProps(50),
  },
  {
    id: 'store-shopper-2',
    role: 'shopper',
    minActivity: 'event',
    position: [-30.4, -0.35], // Browsing shifted SW Google Swag & Pixel Accessories island (-30.9, 0.85)
    lookAt: [-30.9, 0.85],
    hasTote: true,
    ...styleProps(56),
  },

  // Extra Café Hidden Golden-Ochre Alcove Banquette Laptop Worker & Dark-Wood Deck Sipper (y = 0.98m)
  {
    id: 'cafe-banq-laptop-2',
    role: 'cafe-laptop',
    minActivity: 'event',
    position: [13.7, -4.02], // Seated on hidden dark forest-green alcove banquette at communal oak table
    lookAt: [13.7, -8.0],
    seatHeight: 0.46,
    hasLaptop: true,
    laptopPos: [13.7, INTERIOR_FLOOR_Y + 0.76, -5.06],
    ...styleProps(52),
  },
  {
    id: 'patio-sipper-2',
    role: 'cafe-sipper',
    minActivity: 'event',
    position: [9.56, 11.18], // Exact chairNorth of v5 patio-se1 (9.8, 12.0) overlooking The Orb
    lookAt: [9.56, 18.0],
    seatHeight: 0.47,
    hasCoffeeCup: true,
    ...styleProps(53),
  },

  // South Art Plaza Amphitheater Listener (y = 0, exact seat-amphitheater-lower from hardscape.ts)
  {
    id: 'plaza-amphi-1',
    role: 'cafe-sipper',
    minActivity: 'event',
    position: [-11.8, 49.6],
    lookAt: [2.0, 36.0],
    seatHeight: 0.42,
    hasCoffeeCup: true,
    ...styleProps(54),
  },
];
