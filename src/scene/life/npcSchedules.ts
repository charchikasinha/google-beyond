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
// v3 ELEVATION-AWARE, PORTAL-SAFE, STAIR & CROSSWALK STROLLING LOOPS
// Verified against src/scene/siteLayout.ts, googleStore.ts, hardscape.ts & landscape.ts:
// - ZERO crossings of solid dividing walls (X=-20, X=-6, X=20, Z=-14, Z=-20)
// - Enter/exit venues EXCLUSIVELY via standalone front/end openings
// - Ascend/descend elevated terrace (y=0.96) EXCLUSIVELY via STAIR_RAMPS
// - Cross Visitor Drive (Z:[17,24]) EXCLUSIVELY along STREET_CROSSWALKS
// ============================================================================

/**
 * Loop 1: Google Store (walking straight through BOTH matte-black steel doorway portals
 * of the Round Wooden Cubby Drum at center -31.8,-4.2, angles +1.72 & -0.22 rad!)
 * <-> Elevated Pinwheel Terrace <-> Central & Store West Stairs & Crosswalks <-> Curious Art Plaza
 */
const LOOP_STORE_TERRACE_CROSSWALK: Array<[number, number]> = [
  [-35.6, 5.1], // Elevated concrete terrace clear north of bronze planters (y = 0.96)
  [-35.6, 4.0], // door-store-south X:[-37.5,-31.5] (west entry lane)
  [-35.2, 2.0], // Clear inside front glass
  [-32.6, 1.3], // Outer approach to Drum Portal 1 (angle +1.72 rad)
  [-32.36, -0.44], // Straight through Portal 1 matte-black steel doorway (width 2.48m)
  [-31.9, -3.4], // Inside open center of Round Wooden Cubby Drum (y = 0.98)
  [-29.85, -4.64], // Inner approach to Drum Portal 2 (angle -0.22 rad)
  [-28.09, -5.03], // Straight through Portal 2 toward Giant Glowing G Back Lounge
  [-26.3, -5.42], // Outer aisle between Drum & Big G Platform Daybed (-23.95, -7.8)
  [-26.6, -2.8], // Curve south-west clear of Light-Grey Lounge Armchair (-25.25, -1.55)
  [-26.8, -0.6],
  [-28.5, 1.8], // South-east inside Google Store
  [-32.4, 2.2],
  [-32.4, 4.0], // door-store-south (east exit lane, 3.2m from entry lane)
  [-32.4, 5.1], // Elevated promenade clear of curved terrace benches & bronze planters
  [-22.8, 5.1], // Approach Central Promenade stairs clear west of mast-s2 (-21, 11)
  [-22.8, 13.8], // Top of stairs-store-center X:[-25.5,-18.5]
  [-22.8, 17.2], // Bottom of stairs-store-center (y: 0.96 -> 0.0)
  [-22.8, 25.0], // Across crosswalk-store-center onto South Art Plaza (y = 0)
  [-22.8, 25.6],
  [-43.5, 25.6], // North edge of South Art Plaza clear north of Curious (-30, 29.5)
  [-43.5, 24.8], // crosswalk-store-west X:[-46.5,-40.5]
  [-43.5, 17.2], // Foot of stairs-store-west
  [-43.5, 13.8], // Top of stairs-store-west (y: 0.0 -> 0.96)
  [-43.5, 7.6], // Clear east of planter (-44.5, 6.0)
  [-42.2, 5.1], // Elevated terrace back to Google Store
];

/**
 * Loop 2: Standalone Pop-Up Shop <-> Elevated Terrace <-> Central Stairs & Crosswalk
 * <-> Café Deck Stairs & Crosswalk <-> Elevated Dark-Wood Café Deck <-> Standalone Café @ Mountain View
 * (Respects the Café Deck's built-in west & east dark-wood perimeter benches and zero internal doors!)
 */
const LOOP_POPUP_CAFE_TERRACE: Array<[number, number]> = [
  [-14.0, 5.2], // Elevated terrace outside Pop-Up Shop (y = 0.96)
  [-14.0, 4.0], // door-popup-south X:[-15.5,-10.5] (west entry lane)
  [-14.0, -7.8], // Pop-Up Shop central makers gallery (y = 0.98)
  [-11.8, -7.8],
  [-11.8, 4.0], // door-popup-south (east exit lane)
  [-11.8, 5.2], // Elevated concrete terrace west of Café Deck built-in bench (X=-5.42)
  [-18.8, 5.2],
  [-18.8, 11.4], // Clear east of canopy mast-s2 (-21, 11) & west of planter (-17.4, 13.4)
  [-20.2, 13.8], // Top of stairs-store-center X:[-25.5,-18.5] (east lane)
  [-20.2, 17.2], // Bottom of stairs-store-center (y: 0.96 -> 0.0)
  [-20.2, 25.0], // Across crosswalk-store-center onto South Art Plaza (y = 0)
  [-20.2, 25.4],
  [5.4, 25.4], // North edge of South Art Plaza clear north of sign-central-plaza (-14.5, 26.8)
  [5.4, 24.8], // crosswalk-cafe-deck X:[0.0,7.5] (east lane, 3m from west return lane)
  [5.4, 17.2], // Foot of stairs-cafe-deck
  [5.4, 13.8], // Top of stairs-cafe-deck (y: 0.0 -> 0.96 -> 0.98)
  [5.4, 5.4], // Open central Dark-Wood Café Deck aisle (clear of west X=-2.6 & east X=8.0 tables)
  [13.2, 5.4], // North Café Deck glass apron (clear north of chairs at Z>=6.78)
  [13.2, 4.0], // door-cafe-patio-east X:[11.0,15.5]
  [13.2, 0.25], // Sunlit Café east aisle clear south of terracotta mirror banquette
  [6.9, 0.25], // Cross open central Café dining aisle
  [6.9, -6.5], // Walk past partition corner toward sweeping marble counter & hidden ochre alcove
  [2.0, -6.5], // Stroll along draped-rope stanchion queue & glass food displays
  [2.0, 4.0], // door-cafe-patio-west X:[0.5,5.5]
  [2.4, 5.8], // Dark-Wood Café Deck open central promenade
  [2.4, 13.8], // Top of stairs-cafe-deck (west lane)
  [2.4, 17.2], // Bottom of stairs-cafe-deck (y: 0.98 -> 0.96 -> 0.0)
  [2.4, 25.4], // Across crosswalk-cafe-deck onto South Art Plaza (y = 0)
  [-22.0, 25.4], // Clear north of sign-central-plaza (-14.5, 26.8)
  [-22.0, 24.8], // crosswalk-store-center (center lane)
  [-22.0, 17.2], // Foot of stairs-store-center
  [-22.0, 13.8], // Top of stairs-store-center (y: 0.0 -> 0.96)
  [-23.2, 11.4], // Clear west of canopy mast-s2 (-21, 11)
  [-23.2, 5.2], // Elevated terrace back to Pop-Up Shop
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
 * <-> Huddle East Stairs & Crosswalk <-> South Art Plaza <-> Store West Stairs & Crosswalk <-> West Terrace
 * Enters & exits EXCLUSIVELY via exterior gallery end portals (X=-48 and X=42, Z:[-19,-15]),
 * with ZERO solid spine-wall (Z=-14) crossings and clear of all Café Deck benches & wayfinding signs!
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
  [29.5, 4.9], // Elevated Huddle front promenade (clear north of bronze planters & curved benches)
  [29.5, 13.8], // Top of stairs-huddle-east X:[26,33]
  [29.5, 17.2], // Bottom of stairs-huddle-east (y: 0.96 -> 0.0)
  [29.5, 25.4], // Across crosswalk-huddle-east onto South Art Plaza (y = 0)
  [3.8, 25.4], // Panoramic stroll across South Art Plaza facing Gradient Canopy & 3 Pinwheels
  [-22.0, 25.4],
  [-44.8, 25.4], // Clear north of Curious (-30, 29.5) to crosswalk-store-west X:[-46.5,-40.5]
  [-44.8, 24.8],
  [-44.8, 17.2], // Foot of stairs-store-west
  [-44.8, 13.8], // Top of stairs-store-west (y: 0.0 -> 0.96)
  [-45.4, 7.2], // Clear west of bronze planter (-44.5, 6.0)
  [-45.8, 4.9], // Clear north of planter (-44.5, 6.0) & ADA inner cheek (Z>=7.0)
  [-50.0, 5.1], // Open landing at top of ramp-ada-west (X:[-52,-48], Z:[4,7])
  [-50.0, -5.0], // Elevated West Terrace (y = 0.96)
  [-50.0, -17.6],
];

/**
 * Loop 6: Elevated Google Store Forecourt <-> Store West & Central Stairs & Crosswalks
 * <-> Curious (-30, 29.5) & Rockspinner (-36, 43) Southwest Art Plaza
 */
const LOOP_WEST_ART_STAIRS: Array<[number, number]> = [
  [-42.2, 12.1], // Elevated terrace clear between planter (-39.8, 10.6) & 3 pinwheels (Z=14.2)
  [-42.2, 13.8], // Top of stairs-store-west X:[-46.5,-40.5]
  [-42.2, 17.2], // Bottom of stairs-store-west (y: 0.96 -> 0.0)
  [-42.2, 25.0], // Across crosswalk-store-west onto South Art Plaza (y = 0)
  [-40.6, 31.5], // Clear east of west oak planter (-45.2, 35.5) & west of Curious (-30, 29.5)
  [-41.0, 40.5],
  [-42.2, 47.2], // South-west of Rockspinner (-36, 43)
  [-35.5, 51.0], // South of Rockspinner
  [-25.8, 47.6], // Clear west of oak planter (-21.5, 48.2) & south of Rockspinner bench (-28.5, 43.2)
  [-24.4, 35.5], // Clear west of seat-plaza-curious (-21.8, 31.2)
  [-24.2, 25.0], // crosswalk-store-center X:[-25.5,-18.5]
  [-24.2, 17.2], // Foot of stairs-store-center
  [-24.2, 13.8], // Top of stairs-store-center (y: 0.0 -> 0.96)
  [-24.2, 12.1], // Clear west of mast-s2 (-21, 11) & east of planter (-26.5, 13.4)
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
 * Complete 56-visitor roster for the Google Visitor Experience at Gradient Canopy (v3).
 * Dynamically scales across ActivityMode:
 *  - 'quiet'  (Quiet Morning):   16 active visitors
 *  - 'lively' (Busy Afternoon):  36 active visitors
 *  - 'event'  (Special Event):   56 active visitors (packed Huddle, Store Big G Lounge & Art Plaza)
 */
export const CAMPUS_NPC_SPECS: NpcSpec[] = [
  // =========================================================================
  // QUIET MORNING BASELINE (16 NPCs)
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
    waypoints: LOOP_POPUP_CAFE_TERRACE,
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
  // Google Store (y = 0.98m): Left checkout island staff + outer round cubby drum shopper
  {
    id: 'store-staff-1',
    role: 'staff',
    minActivity: 'quiet',
    position: [-42.75, -11.55],
    lookAt: [-42.75, -8.5],
    hasLanyard: true,
    ...styleProps(8, { outfitColor: '#4285F4', shortSleeve: true }),
  },
  {
    id: 'store-shopper-1',
    role: 'shopper',
    minActivity: 'quiet',
    position: [-37.1, -2.5],
    lookAt: [-31.8, -4.2],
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
    position: [-0.4, -1.06], // Exact north chair of sunlit white café table C3 (-0.4, -0.35)
    lookAt: [-0.4, 2.0],
    seatHeight: 0.46,
    hasLaptop: true,
    laptopPos: [-0.4, INTERIOR_FLOOR_Y + 0.76, -0.58],
    ...styleProps(11),
  },
  {
    id: 'patio-laptop-1',
    role: 'cafe-laptop',
    minActivity: 'quiet',
    position: [-2.84, 6.84], // Exact chairNorth of v3 patio-w1 (-2.6, 7.6) on Dark-Wood Café Deck
    lookAt: [-2.84, 12.0],
    seatHeight: 0.47,
    hasLaptop: true,
    laptopPos: [-2.84, PATIO_DECK_Y + 0.77, 7.34],
    ...styleProps(12),
  },
  {
    id: 'patio-sipper-1',
    role: 'cafe-sipper',
    minActivity: 'quiet',
    position: [7.76, 6.84], // Exact chairNorth of v3 patio-c1 (8.0, 7.6) overlooking The Orb
    lookAt: [7.76, 14.0],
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
  // BUSY AFTERNOON (+20 NPCs -> 36 TOTAL)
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
    waypoints: LOOP_POPUP_CAFE_TERRACE,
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
  // Google Store (y = 0.98m): Inside NW walk-in wooden cubby drum + Big G Lounge platform daybed
  {
    id: 'store-staff-2',
    role: 'staff',
    minActivity: 'lively',
    position: [-32.9, -5.6],
    lookAt: [-33.6, -4.3],
    hasLanyard: true,
    ...styleProps(25, { outfitColor: '#34A853', shortSleeve: true }),
  },
  {
    id: 'store-shopper-3',
    role: 'conversing',
    minActivity: 'lively',
    position: [-33.6, -4.3],
    lookAt: [-32.9, -5.6],
    hasBackpack: true,
    ...styleProps(26),
  },
  {
    id: 'store-lounge-1',
    role: 'lounge',
    minActivity: 'lively',
    position: [-24.94, -7.8], // Front West edge of Big G platform daybed (edge X=-25.075, zero mattress clip)
    lookAt: [-31.8, -7.8],
    seatHeight: 0.44,
    hasPhone: true,
    ...styleProps(24),
  },
  // Pop-Up Shop (y = 0.98m)
  {
    id: 'popup-shopper-1',
    role: 'shopper',
    minActivity: 'lively',
    position: [-16.1, -10.8],
    lookAt: [-17.85, -10.8],
    hasTote: true,
    ...styleProps(27),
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
  // Elevated Terrace social pair overlooking the 3 giant Google pinwheels (y = 0.96m)
  {
    id: 'terrace-conv-1',
    role: 'conversing',
    minActivity: 'lively',
    position: [-31.2, 10.6],
    lookAt: [-30.0, 11.1],
    hasCoffeeCup: true,
    ...styleProps(32),
  },
  {
    id: 'terrace-conv-2',
    role: 'conversing',
    minActivity: 'lively',
    position: [-30.0, 11.1],
    lookAt: [-31.2, 10.6],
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
  // SPECIAL EVENT CROWD (+20 NPCs -> 56 TOTAL!)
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

  // Extra Google Store Big G Lounge Wall Couch Lounger, Left Swag Shopper & Pop-Up Maker Host
  {
    id: 'store-lounge-2',
    role: 'lounge',
    minActivity: 'event',
    position: [-21.4, -6.45], // Front West edge of Big G wall bench (edge X=-21.49, zero cushion clip)
    lookAt: [-31.8, -6.45],
    seatHeight: 0.44,
    ...styleProps(50),
  },
  {
    id: 'store-shopper-2',
    role: 'shopper',
    minActivity: 'event',
    position: [-42.8, -0.35], // Browsing SW Google Swag & Pixel Accessories island (-42.9, 0.85)
    lookAt: [-42.9, 0.85],
    hasTote: true,
    ...styleProps(56),
  },
  {
    id: 'popup-host-1',
    role: 'staff',
    minActivity: 'event',
    position: [-9.8, 0.8],
    lookAt: [-12.8, 0.4],
    hasLanyard: true,
    ...styleProps(51, { outfitColor: '#c86d4f', shortSleeve: false }),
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
    position: [10.16, 11.28], // Exact chairNorth of v3 patio-se1 (10.4, 12.1) overlooking The Orb
    lookAt: [10.16, 18.0],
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
