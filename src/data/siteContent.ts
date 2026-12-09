import type { Hotspot, LocationId, Vec3Tuple } from '../types/world';
import {
  GUIDED_TOUR_STOPS,
  INTERIOR_FLOOR_Y,
  PATIO_DECK_Y,
  SITE_ANCHORS,
  TERRACE_Y,
} from '../scene/siteLayout';

export { GUIDED_TOUR_STOPS };

/**
 * Canonical Site Content & Knowledge Catalog for the
 * Google Visitor Experience at Gradient Canopy (2000 N. Shoreline Blvd, Mountain View, CA).
 *
 * Sourced from verified documentation in docs/SITE_RESEARCH.md and coordinate-aligned with
 * src/scene/siteLayout.ts. All simulated sample Huddle workshops are explicitly flagged with
 * `isReal: false` / `isRealProgram: false`.
 */

export interface ProductColorway {
  name: string;
  hex: string;
}

export interface ProductDemoSlide {
  title: string;
  subtitle: string;
  accent: string;
  metric?: string;
}

export interface ProductItem {
  id: string;
  name: string;
  category: 'pixel' | 'watch' | 'buds' | 'nest' | 'merch';
  price: string;
  tagline: string;
  description: string;
  colorways: ProductColorway[];
  specs: Array<{ label: string; value: string }>;
  demoHighlight?: string;
  demoSlides?: ProductDemoSlide[];
}

export interface QuickFact {
  label: string;
  value: string;
}

export interface ArtworkItem {
  id: string;
  title: string;
  artist: string;
  year: string;
  zone: LocationId;
  indoor: boolean;
  position: Vec3Tuple;
  dimensions: string;
  materials: string;
  lightInteraction: string;
  description: string;
  story: string;
  interactiveHint?: string;
  /** Crisp 8–14 word visual hook for scannable gallery cards */
  tagline?: string;
  /** 3 short metadata chips (e.g. Height, Material, Fabrication) */
  quickFacts?: QuickFact[];
  /** 3 concise 1-line bullets replacing dense paragraphs */
  highlights?: string[];
  /** Verified Wikimedia Commons CC/public-domain direct image URL (only populated when verified) */
  referencePhotoUrl?: string;
  /** Attribution & license string corresponding to referencePhotoUrl */
  referencePhotoCredit?: string;
}

export interface ArchitectureHotspotItem extends Hotspot {
  /** Crisp 8–14 word visual hook for scannable architecture cards */
  tagline?: string;
  /** 3 short metadata chips for quick visual scanning */
  quickFacts?: QuickFact[];
  /** 3 concise 1-line engineering & sustainability highlights */
  highlights?: string[];
  /** Verified Wikimedia Commons CC/public-domain direct image URL (only populated when verified) */
  referencePhotoUrl?: string;
  /** Attribution & license string corresponding to referencePhotoUrl */
  referencePhotoCredit?: string;
}

export type CompassDirection = 'N' | 'NW' | 'NE' | 'S' | 'SW' | 'SE' | 'E' | 'W';
export type CardinalAxis = 'north' | 'south' | 'east' | 'west';

export interface SurroundingLandmark {
  id: string;
  name: string;
  shortLabel: string;
  address: string;
  cardinal: CardinalAxis;
  compassDirection: CompassDirection;
  distanceText: string;
  walkTime?: string;
  bikeTime?: string;
  access: 'public' | 'googlers-only' | 'mixed';
  category: 'campus' | 'park' | 'trail' | 'museum' | 'venue' | 'aerospace' | 'bikeway';
  tagline: string;
  description: string;
  placementHint: string;
  /** Normalized [dx, dz] compass bearing vector in 3D world space (North = [0, -1], East = [1, 0]) */
  worldBearingUnit: [number, number];
  /** Suggested horizon/perimeter visual anchor coordinate for 3D surroundings builder */
  horizonHintPosition: Vec3Tuple;
  accentColor: string;
  /** Verified Wikimedia Commons CC/public-domain direct image URL (only populated when verified) */
  referencePhotoUrl?: string;
  /** Attribution & license string corresponding to referencePhotoUrl */
  referencePhotoCredit?: string;
}

export interface WayfindingEntry {
  label: string;
  arrow: 'left' | 'right' | 'straight' | 'back';
  compass: CompassDirection;
  travelTime: string;
  accessBadge?: 'Public' | 'Googlers Only';
  landmarkId?: string;
}

export interface CampusWayfindingSign {
  id: string;
  title: string;
  subtitle: string;
  zone: LocationId;
  position: Vec3Tuple;
  /** Y-axis rotation in radians facing approaching pedestrians */
  facingYaw: number;
  placementHint: string;
  entries: WayfindingEntry[];
}

export interface CafeMenuItem {
  id: string;
  name: string;
  category: 'espresso' | 'seasonal' | 'pastry' | 'bowl';
  price: number;
  description: string;
  tags: string[];
}

export interface HuddleEventSlide {
  title: string;
  bullets: string[];
  footer?: string;
}

export interface HuddleEventItem {
  id: string;
  title: string;
  schedule: string;
  host: string;
  category: string;
  description: string;
  /** True for publicly documented real Google Visitor Experience programs; false for clearly labeled simulated sample workshops */
  isRealProgram: boolean;
  /** Alias of isRealProgram for cross-module compatibility */
  isReal: boolean;
  slides: HuddleEventSlide[];
}

export interface PopupMakerItem {
  id: string;
  name: string;
  origin: string;
  craft: string;
  curator?: string;
  description: string;
  featuredGoods: string[];
  accentColor: string;
}

export interface HistoryMilestone {
  year: string;
  title: string;
  summary: string;
  accentColor: string;
}

export interface GoogleDoodleItem {
  id: string;
  title: string;
  date: string;
  year: string;
  theme: string;
  story: string;
  palette: [string, string, string];
}

export interface EasterEggItem {
  id: string;
  title: string;
  zone: LocationId;
  position: Vec3Tuple;
  hint: string;
  fact: string;
  accentColor?: string;
}

// ============================================================================
// 1. GOOGLE STORE MOUNTAIN VIEW — HARDWARE & EXCLUSIVE MERCH CATALOG
// ============================================================================

export const STORE_PRODUCTS: ProductItem[] = [
  {
    id: 'pixel-9-pro',
    name: 'Pixel 9 Pro',
    category: 'pixel',
    price: '$999',
    tagline: 'Pro camera bar. Super Actua display. Built for Gemini.',
    description:
      'Flagship Pixel engineered with Google Tensor G4, a sculpted satin-matte back glass finish, and a pro triple rear camera system displayed untethered along Aidlin Darling Design’s warm oak tables.',
    colorways: [
      { name: 'Porcelain', hex: '#EFECE6' },
      { name: 'Obsidian', hex: '#1F2124' },
      { name: 'Hazel', hex: '#7B7F78' },
      { name: 'Rose Quartz', hex: '#E2C4C4' },
    ],
    specs: [
      { label: 'Chipset', value: 'Google Tensor G4 + Titan M2' },
      { label: 'Display', value: '6.3" Super Actua LTPO OLED (1–120 Hz)' },
      { label: 'Memory', value: '16 GB RAM' },
      { label: 'Rear Cameras', value: '50 MP Wide · 48 MP Ultrawide · 48 MP 5× Telephoto' },
      { label: 'Updates', value: '7 Years OS, Security & Feature Drops' },
    ],
    demoHighlight: 'Try Gemini Live, Magic Editor reimagine, and 5× optical telephoto framing.',
    demoSlides: [
      {
        title: 'Gemini Live Multimodal',
        subtitle: 'Point the camera at Gradient Canopy’s dragonscale roof to explore its BIPV tiles.',
        accent: '#4285F4',
        metric: 'Tensor G4 AI',
      },
      {
        title: 'Pro Triple Camera Bar',
        subtitle: '50 MP Octa PD wide + 48 MP Quad PD 5× telephoto with Super Res Zoom.',
        accent: '#34A853',
        metric: '5× Optical',
      },
      {
        title: 'Magic Editor & Add Me',
        subtitle: 'Recompose golden-hour portraits in front of The Orb so everyone stays in the frame.',
        accent: '#EA4335',
        metric: 'On-Device Edit',
      },
    ],
  },
  {
    id: 'pixel-9-pro-fold',
    name: 'Pixel 9 Pro Fold',
    category: 'pixel',
    price: '$1,799',
    tagline: 'Ultra-thin foldable with an expansive 8-inch Super Actua Flex display.',
    description:
      'Google’s sleekest foldable unfolds completely flat via a fluid-friction multi-alloy steel hinge, pairing a 6.3-inch outer cover screen with a bright 8.0-inch inner multitasking canvas.',
    colorways: [
      { name: 'Obsidian', hex: '#1F2124' },
      { name: 'Porcelain', hex: '#EFECE6' },
    ],
    specs: [
      { label: 'Inner Display', value: '8.0" Super Actua Flex LTPO OLED (1–120 Hz)' },
      { label: 'Cover Display', value: '6.3" Actua OLED (60–120 Hz, Victus 2)' },
      { label: 'Chipset & RAM', value: 'Google Tensor G4 · 16 GB RAM · 256/512 GB' },
      { label: 'Cameras', value: '48 MP Wide · 10.5 MP Ultrawide · 10.8 MP 5× Telephoto' },
      { label: 'Durability', value: 'IPX8 Water Resistance · Flat-Folding Steel Hinge' },
    ],
    demoHighlight: 'Experience Dual Screen Interpreter Mode and tabletop split-screen multitasking.',
    demoSlides: [
      {
        title: '8.0" Super Actua Flex',
        subtitle: 'Split-screen Google Maps and Gradient Canopy floor plan side by side.',
        accent: '#4285F4',
        metric: '2076 × 2152',
      },
      {
        title: 'Made You Look Dual Screen',
        subtitle: 'Playful animations on the outer screen keep subjects smiling during plaza portraits.',
        accent: '#FBBC05',
        metric: 'Dual Screen',
      },
      {
        title: 'Ultra-Thin Fluid Hinge',
        subtitle: 'Multi-alloy steel hinge unfolds completely flat with IPX8 water resistance.',
        accent: '#34A853',
        metric: '10.5 mm Folded',
      },
    ],
  },
  {
    id: 'pixel-10-pro',
    name: 'Pixel 10 Pro',
    category: 'pixel',
    price: '$999',
    tagline: 'Next-generation Tensor G5 intelligence with Qi2 Pixelsnap.',
    description:
      'Showcasing Google’s newest Tensor G5 architecture, magnetic Qi2 Pixelsnap alignment, and luminous mineral-inspired Moonstone and Jade finishes crafted with recycled aluminum.',
    colorways: [
      { name: 'Moonstone', hex: '#7C8693' },
      { name: 'Jade', hex: '#8DA58F' },
      { name: 'Porcelain', hex: '#EFECE6' },
      { name: 'Obsidian', hex: '#1F2124' },
    ],
    specs: [
      { label: 'Chipset', value: 'Google Tensor G5 (On-Device Gemini)' },
      { label: 'Display', value: '6.3" Super Actua LTPO OLED (1–120 Hz)' },
      { label: 'Cameras', value: '50 MP Wide · 48 MP Ultrawide · 48 MP 5× Periscope' },
      { label: 'Charging', value: 'Qi2 Pixelsnap Magnetic Wireless Alignment' },
      { label: 'Enclosure', value: '100% Recycled Aluminum Frame' },
    ],
    demoHighlight: 'Explore Tensor G5 on-device Gemini architecture narration and Pixelsnap accessories.',
    demoSlides: [
      {
        title: 'Google Tensor G5',
        subtitle: 'Purpose-built silicon accelerating multimodal Gemini inference right on device.',
        accent: '#7C8693',
        metric: 'Tensor G5',
      },
      {
        title: 'Qi2 Pixelsnap Alignment',
        subtitle: 'Snap magnetic chargers, stands, and wallets directly onto the silk-matte back.',
        accent: '#8DA58F',
        metric: 'Qi2 Magnetic',
      },
      {
        title: 'Super Actua Clarity',
        subtitle: 'Readable even in direct midday Mountain View plaza sunlight.',
        accent: '#4285F4',
        metric: '>2,200 Nits',
      },
    ],
  },
  {
    id: 'pixel-watch-3',
    name: 'Pixel Watch 3',
    category: 'watch',
    price: '$349',
    tagline: 'Domed Actua display in 41mm & 45mm with advanced Fitbit run insights.',
    description:
      'Sculpted circular 3D Corning Gorilla Glass 5 flows seamlessly into a 100% recycled aluminum housing, pairing Fitbit cardio-load coaching with Google Maps, Wallet, and Nest live camera views.',
    colorways: [
      { name: 'Matte Black / Obsidian', hex: '#1C1D20' },
      { name: 'Polished Silver / Porcelain', hex: '#E8E6E1' },
      { name: 'Champagne Gold / Hazel', hex: '#D5C39A' },
      { name: 'Polished Silver / Rose Quartz', hex: '#E2C4C4' },
      { name: 'Matte Hazel / Hazel', hex: '#7B7F78' },
    ],
    specs: [
      { label: 'Sizes', value: '41 mm & 45 mm (100% Recycled Aluminum)' },
      { label: 'Display', value: 'Actua AMOLED LTPO (1–60 Hz, up to 2,000 nits)' },
      { label: 'Processor', value: 'Qualcomm SW5100 · 2 GB RAM · 32 GB Storage' },
      { label: 'Battery', value: '307 mAh (41 mm) / 420 mAh (45 mm)' },
      { label: 'Health & Safety', value: 'Fitbit Readiness, Cardio Load & Loss of Pulse Detection' },
    ],
    demoHighlight: 'Test daily readiness rings, Stevens Creek Trail run pacing, and live Nest alerts.',
    demoSlides: [
      {
        title: 'Daily Readiness & Cardio Load',
        subtitle: 'Real-time heart rate, sleep recovery, and target strain rings powered by Fitbit.',
        accent: '#34A853',
        metric: '92 Readiness',
      },
      {
        title: 'Actua Domed Display',
        subtitle: 'Up to 2,000 nits brightness with 1 Hz always-on efficiency.',
        accent: '#4285F4',
        metric: '2,000 Nits',
      },
      {
        title: 'Campus Trail Companion',
        subtitle: 'Offline Google Maps turn-by-turn guidance along Shoreline & Stevens Creek Trail.',
        accent: '#FBBC05',
        metric: '41mm & 45mm',
      },
    ],
  },
  {
    id: 'pixel-buds-pro-2',
    name: 'Pixel Buds Pro 2',
    category: 'buds',
    price: '$229',
    tagline: 'Powered by Tensor A1 with Silent Seal™ 1.5 noise cancellation.',
    description:
      'Redesigned to be smaller and lighter with a twist-to-adjust stabilizer wing, delivering ultra-low-latency Active Noise Cancellation, Conversation Detection, and hands-free Gemini.',
    colorways: [
      { name: 'Porcelain', hex: '#EFECE6' },
      { name: 'Hazel', hex: '#7B7F78' },
      { name: 'Wintergreen', hex: '#A9CFC0' },
      { name: 'Peony', hex: '#DF7E9F' },
      { name: 'Olive', hex: '#6C7652' },
    ],
    specs: [
      { label: 'Audio Chip', value: 'Google Tensor A1' },
      { label: 'ANC', value: 'Silent Seal™ 1.5 Adaptive Noise Cancellation' },
      { label: 'Battery Life', value: 'Up to 8 hrs ANC (30 hrs case) · 48 hrs ANC off' },
      { label: 'Fit & Rating', value: 'Twist-to-Adjust Stabilizer · IP54 Buds / IPX4 Case' },
      { label: 'Smart Audio', value: 'Hands-Free Gemini Live & Conversation Detection' },
    ],
    demoHighlight: 'Toggle Silent Seal™ 1.5 ANC vs. Transparency Mode to hear the acoustic shift.',
    demoSlides: [
      {
        title: 'Silent Seal™ 1.5 ANC',
        subtitle: 'Tensor A1 adapts 3 million times per second to quiet bustling café chatter.',
        accent: '#4285F4',
        metric: 'Tensor A1',
      },
      {
        title: 'Conversation Detection',
        subtitle: 'Automatically pauses music and switches to Transparency when you order espresso.',
        accent: '#34A853',
        metric: 'Auto-Pause',
      },
      {
        title: 'All-Day Pebble Case',
        subtitle: 'Up to 30 hours with ANC on and a built-in Find My Device speaker.',
        accent: '#DF7E9F',
        metric: '30h Battery',
      },
    ],
  },
  {
    id: 'nest-thermostat-4th-gen',
    name: 'Nest Learning Thermostat (4th Gen)',
    category: 'nest',
    price: '$279.99',
    tagline: 'Borderless crystal-clear domed dial with Soli Motion Sense & Matter.',
    description:
      'Precision-machined metallic ring frames a floating 2.68-inch liquid crystal display that adapts via Dynamic Farsight as you approach, bundled with a 2nd-gen Nest Temperature Sensor.',
    colorways: [
      { name: 'Polished Silver', hex: '#C7CBD0' },
      { name: 'Polished Gold', hex: '#D4B982' },
      { name: 'Polished Obsidian', hex: '#23262A' },
    ],
    specs: [
      { label: 'Display', value: '2.68" (68 mm) Domed Circular LCD (600 × 600)' },
      { label: 'Sensors', value: 'Soli Radar Motion Sense · Temp · Humidity · Ambient Light' },
      { label: 'Included', value: 'Nest Temperature Sensor (2nd Gen)' },
      { label: 'Smart Home', value: 'Matter-Compatible · Adaptive Eco & Smart Ventilation' },
      { label: 'Compatibility', value: 'Most 24V HVAC Systems (Power Sharing, Often No C-Wire)' },
    ],
    demoHighlight: 'Rotate the dial to preview Eco Leaf energy savings and Dynamic Farsight views.',
    demoSlides: [
      {
        title: 'Dynamic Farsight Display',
        subtitle: 'Soli radar detects your approach and transitions cleanly from time to climate detail.',
        accent: '#34A853',
        metric: '70° Eco Leaf',
      },
      {
        title: 'Adaptive Eco Scheduling',
        subtitle: 'Learns home rhythms and pauses heating or cooling when outdoor air can help.',
        accent: '#4285F4',
        metric: 'Energy Saver',
      },
      {
        title: 'Matter & 2nd-Gen Sensor',
        subtitle: 'Balances comfort room by room across compatible smart home ecosystems.',
        accent: '#D4B982',
        metric: 'Matter Ready',
      },
    ],
  },
  {
    id: 'nest-hub-max',
    name: 'Nest Hub Max',
    category: 'nest',
    price: '$229.99',
    tagline: '10.1-inch smart home hub with stereo 2.1 audio and Thread border router.',
    description:
      'Designed as the family kitchen and living-room dashboard: Ambient EQ automatically tunes screen warmth to room light while dual tweeters and a 3-inch subwoofer fill spaces with rich sound.',
    colorways: [
      { name: 'Chalk', hex: '#E6E4DF' },
      { name: 'Charcoal', hex: '#3C4043' },
    ],
    specs: [
      { label: 'Display', value: '10.1" HD Touchscreen (1280 × 800) with Ambient EQ' },
      { label: 'Audio', value: '2.1 Stereo (2 × 18 mm Tweeters + 75 mm Subwoofer)' },
      { label: 'Camera', value: '6.5 MP Wide-Angle with Auto-Framing & Face Match' },
      { label: 'Connectivity', value: 'Wi-Fi · Bluetooth 5.0 · Built-in Thread / Matter Hub' },
      { label: 'Controls', value: 'Far-Field 2-Mic Array & Physical Mic/Camera Switch' },
    ],
    demoHighlight: 'Browse the Home Control panel, Google Photos Ambient frame, and recipe view.',
    demoSlides: [
      {
        title: 'Smart Home Dashboard',
        subtitle: 'Control lighting, Nest cameras, and Matter devices with a single swipe.',
        accent: '#4285F4',
        metric: 'Thread Router',
      },
      {
        title: 'Ambient EQ Photo Frame',
        subtitle: 'Automatically matches color temperature to warm California afternoon light.',
        accent: '#FBBC05',
        metric: '10.1" Display',
      },
      {
        title: 'Rich 2.1 Room Sound',
        subtitle: 'Dual tweeters and rear 75 mm woofer tuned for crisp vocals and podcasts.',
        accent: '#34A853',
        metric: '2.1 Stereo',
      },
    ],
  },
  {
    id: 'mv-campus-tote',
    name: 'Google Mountain View Campus Bike Tote',
    category: 'merch',
    price: '$28',
    tagline: 'Exclusive Google Store Mountain View heavyweight commuter tote.',
    description:
      'Crafted from durable recycled organic cotton canvas celebrating Mountain View’s iconic four-color GBikes and the 2000 N. Shoreline Blvd Visitor Experience—only stocked on campus.',
    colorways: [
      { name: 'Natural Canvas', hex: '#ECE5D5' },
      { name: 'Shoreline Slate', hex: '#4B5563' },
      { name: 'Google Blue Trim', hex: '#4285F4' },
    ],
    specs: [
      { label: 'Availability', value: 'Mountain View Google Store Exclusive' },
      { label: 'Material', value: 'Heavyweight 14 oz Recycled Cotton Canvas' },
      { label: 'Motif', value: 'Four-Color GBike & Gradient Canopy Line Art' },
      { label: 'Capacity', value: 'Fits 16" Laptop + Farmers Market Finds' },
    ],
    demoHighlight: 'Available exclusively along the perimeter grab-and-go shelves at Mountain View.',
    demoSlides: [
      {
        title: '2000 N. Shoreline Exclusive',
        subtitle: 'Designed specifically for visitors exploring Gradient Canopy and Charleston Park.',
        accent: '#4285F4',
        metric: 'MV Exclusive',
      },
      {
        title: 'Iconic GBike Motif',
        subtitle: 'Minimalist line illustration honoring Mountain View’s four-color campus cruisers.',
        accent: '#FBBC05',
        metric: '14 oz Canvas',
      },
    ],
  },
  {
    id: 'mv-chrome-dino-tee',
    name: 'Chrome Dino Glow-in-the-Dark Tee',
    category: 'merch',
    price: '$34',
    tagline: 'Playful tribute to the offline Chrome T-Rex and Googleplex’s Stan.',
    description:
      'Soft ring-spun organic cotton tee featuring the beloved 8-bit Chrome Dino printed in subtle phosphorescent ink that glows softly after sunset—paired with Android Pocket Tees on the merch wall.',
    colorways: [
      { name: 'Charcoal Night', hex: '#282B30' },
      { name: 'Cloud White', hex: '#F5F5F3' },
      { name: 'Bay Sage', hex: '#88A08E' },
    ],
    specs: [
      { label: 'Collection', value: 'Google Store Mountain View Apparel Wall' },
      { label: 'Fabric', value: '100% Organic Ring-Spun Cotton' },
      { label: 'Detail', value: 'Glow-in-the-Dark Pixelated T-Rex Print' },
      { label: 'Sizes', value: 'XS – XXL Unisex Fit' },
    ],
    demoHighlight: 'Inspired by both the Chrome offline runner game and Stan the bronze T-Rex nearby.',
    demoSlides: [
      {
        title: 'No Internet? No Problem.',
        subtitle: 'Celebrates the pixelated dinosaur played hundreds of millions of times monthly.',
        accent: '#34A853',
        metric: 'Glow Ink',
      },
      {
        title: 'Campus Heritage',
        subtitle: 'Nods to Stan, the full-scale T-Rex skeleton watching over nearby Googleplex.',
        accent: '#EA4335',
        metric: '100% Organic',
      },
    ],
  },
  {
    id: 'mv-stan-mural-mug',
    name: 'Google Mural Mug & Android Buoy Bottle',
    category: 'merch',
    price: '$24',
    tagline: 'Mountain View ceramic drinkware & insulated campus bottle.',
    description:
      'Minimalist stoneware mug accented with Google’s signature color-dipped interior and campus Stan the T-Rex artwork, stocked alongside the capsule-shaped Android Buoy stainless bottle.',
    colorways: [
      { name: 'Sunshine Yellow Dip', hex: '#FBBC05' },
      { name: 'Android Green', hex: '#3DDC84' },
      { name: 'Google Blue', hex: '#4285F4' },
      { name: 'Coral Red', hex: '#EA4335' },
    ],
    specs: [
      { label: 'Material', value: 'Glazed Ceramic Stoneware (12 oz) / Stainless Steel' },
      { label: 'Design', value: 'Matte Chalk Exterior · Vibrant Contrast Interior' },
      { label: 'Artwork', value: 'Campus T-Rex Mural & Android Mascot Series' },
      { label: 'Care', value: 'Dishwasher & Microwave Safe (Ceramic)' },
    ],
    demoHighlight: 'A favorite souvenir paired with a Sightglass espresso from Café @ Mountain View.',
    demoSlides: [
      {
        title: 'Color-Dipped Minimalism',
        subtitle: 'Clean architectural exterior revealing a cheerful Google-primary glaze inside.',
        accent: '#FBBC05',
        metric: '12 oz Ceramic',
      },
      {
        title: 'Campus Collector Series',
        subtitle: 'Collect Mountain View lapel pins, embossed notebooks, and Android figurines.',
        accent: '#3DDC84',
        metric: 'Campus Series',
      },
    ],
  },
];

// ============================================================================
// 2. REAL PUBLIC ART INSTALLATIONS (6 OUTDOOR + 3 INDOOR WORKS)
// ============================================================================

export const PUBLIC_ARTWORKS: ArtworkItem[] = [
  {
    id: SITE_ANCHORS.artOrb.id,
    title: 'The Orb',
    artist: 'MARC FORNES / THEVERYMANY',
    year: '2023',
    zone: 'plaza',
    indoor: false,
    position: [...SITE_ANCHORS.artOrb.position],
    dimensions: '10 m (33 ft) tall · ~10.5 m diameter walk-in pavilion',
    materials:
      '3 mm ultra-thin CNC-cut white/silver powder-coated aluminum (6,441 unique flat parts, 217,847 hand-installed rivets, 26,820 m of linear cuts); Red List Free.',
    lightInteraction:
      'Daylight pours through thousands of computational cellular perforations to cast intricate dappled lace shadows across the plaza; at twilight and night, integrated warm internal illumination turns it into a glowing organic lantern.',
    description:
      'Towering 33-foot biomorphic, self-supporting perforated aluminum pavilion anchoring the central public plaza.',
    story:
      'Curated with the Burning Man Project and local Mountain View community workshops, The Orb blurs architecture and sculpture. Using custom structural-pleating computation, paper-thin aluminum shells branch upward, split into arched portals, and rejoin overhead with zero internal beams—inviting visitors to step inside a dreamy acoustic sanctuary.',
    interactiveHint: 'Walk directly underneath the arched portals and look up at the perforated dome.',
    tagline: 'A 33-foot self-supporting perforated aluminum shell casting lace shadows across the plaza.',
    quickFacts: [
      { label: 'Height', value: '10 m (33 ft)' },
      { label: 'Material', value: '3 mm Aluminum' },
      { label: 'Assembly', value: '6,441 Parts · 217,847 Rivets' },
    ],
    highlights: [
      'Zero internal beams — ultra-thin pleated aluminum holds itself up through computational geometry.',
      'Walk right through its arched portals into a breezy, dappled-light acoustic sanctuary.',
      'Transforms into a warm glowing sculptural lantern after sunset.',
    ],
  },
  {
    id: SITE_ANCHORS.artHalo.id,
    title: 'Halo',
    artist: 'SOFTlab (Michael Szivos, engineered with Arup)',
    year: '2023',
    zone: 'art-walk',
    indoor: false,
    position: [...SITE_ANCHORS.artHalo.position],
    dimensions: '~6.0 m tall × ~6.5 m diameter cylindrical pavilion-in-the-round',
    materials:
      'Over 1,400 vertical matte anodized aluminum exterior tubes; 200+ stainless steel interior crystalline modules clad in faceted dichroic acrylic with programmable internal LEDs; Red List Free.',
    lightInteraction:
      'Thin-film optical interference mirrors light reflecting off soap bubbles: sunlit dichroic facets shimmer in oranges, golds, yellows, and emerald greens by day, transforming into luminous electric blues, violets, and magentas via internal LEDs at dusk and night.',
    description:
      'Walk-in cylindrical garden pavilion concealing a jewel-like dichroic crystalline geode.',
    story:
      'Inspired by follies in Romantic English gardens, SOFTlab positioned Halo amid native Coast live oaks with no front or back so its crown peeks just above the tree line. Stepping through its serene arched exterior plunges visitors into a meditative kaleidoscope of shifting prismatic light.',
    interactiveHint: 'Step right inside Halo and orbit your gaze to watch the dichroic colors shift.',
    tagline: 'A quiet silver garden drum hiding a dazzling dichroic rainbow crystal geode inside.',
    quickFacts: [
      { label: 'Scale', value: '6.0 m × 6.5 m' },
      { label: 'Exterior', value: '1,400+ Aluminum Tubes' },
      { label: 'Interior', value: '200+ Dichroic Modules' },
    ],
    highlights: [
      'Uses soap-bubble thin-film optics so colors shift with every step you take.',
      'Glows gold, amber, and emerald in daylight; flips to electric blue and violet at night.',
      'Inspired by Romantic English garden follies rising above native Coast live oaks.',
    ],
  },
  {
    id: SITE_ANCHORS.artCurious.id,
    title: 'Curious',
    artist: 'Mr. & Mrs. Ferguson Art (Robert & Lisa Ferguson)',
    year: '2023',
    zone: 'art-walk',
    indoor: false,
    position: [...SITE_ANCHORS.artCurious.position],
    dimensions: '~2.4 m tall × ~3.2 m long life-size monumental grizzly sculpture',
    materials:
      'Steel armature, hand-carved polystyrene, structural stucco, and over 160,000 real U.S. copper pennies turned edge-on by hand to form textured shaggy fur; Red List Free.',
    lightInteraction:
      'Thousands of vertically edge-set copper pennies catch directional California sunlight like shimmering bronze-and-copper fur that warms dramatically during golden hour.',
    description:
      'Playful California grizzly bear crafted from over 160,000 copper pennies prying up the corner of its own plinth.',
    story:
      'Selected from over 200 entries, Curious honors California’s official state mammal—the California grizzly bear, which went extinct less than 75 years after the Gold Rush. Posed peeking under its pedestal beside a small plaque reading “Curious?”, the sculpture bridges local natural history, ecological reflection, and tactile wonder.',
    interactiveHint: 'Inspect the edge-set copper penny coat up close and look for the “Curious?” plaque.',
    tagline: 'A playful California grizzly clad in 160,000 edge-set copper pennies peeking under its plinth.',
    quickFacts: [
      { label: 'Size', value: '2.4 m × 3.2 m' },
      { label: 'Surface', value: '160,000+ Copper Pennies' },
      { label: 'Artists', value: 'Robert & Lisa Ferguson' },
    ],
    highlights: [
      'Every copper penny is hand-placed edge-on to mimic shaggy, shimmering bear fur.',
      'Honors California’s official state mammal alongside a whimsical “Curious?” ground plaque.',
      'Selected from over 200 global entries curated with the Burning Man Project.',
    ],
  },
  {
    id: SITE_ANCHORS.artRockspinner.id,
    title: 'Rockspinner',
    artist: 'Zachary Coffin',
    year: '2023',
    zone: 'art-walk',
    indoor: false,
    position: [...SITE_ANCHORS.artRockspinner.position],
    dimensions: '~2.4 m multi-ton natural granite boulder atop a ~1.1 m steel pedestal',
    materials:
      'Uncut natural California Sierra granite boulder balanced on a precision-engineered brushed industrial steel base housing heavy-duty ball bearings.',
    lightInteraction:
      'Crisp Mountain View sunlight highlights rugged crystalline granite planes rotating smoothly above satin-finished machined steel.',
    description:
      'Multi-ton solid granite boulder balanced on precision ball bearings so visitors can spin it effortlessly with their fingertips.',
    story:
      'Rockspinner celebrates the joyful collision between geological permanence and human ingenuity. Paying homage to the industrial ball bearing first patented in 1869 by Parisian bicycle mechanic Jules Suriray, it turns tons of raw stone into an effortless kinetic delight for visitors of all ages.',
    interactiveHint: 'Click Rockspinner or press E to impart momentum and watch the granite boulder spin!',
    tagline: 'A multi-ton raw Sierra granite boulder you can spin effortlessly with one fingertip.',
    quickFacts: [
      { label: 'Stone', value: '~2.4 m Natural Granite' },
      { label: 'Mechanism', value: 'Precision Ball Bearings' },
      { label: 'Artist', value: 'Zachary Coffin' },
    ],
    highlights: [
      'Heavy-duty bearings inside the steel pedestal turn multi-ton stone into silky kinetic motion.',
      'Pays homage to bicycle mechanic Jules Suriray’s 1869 industrial ball-bearing patent.',
      'Click or press E in the plaza to give the granite boulder a smooth spin.',
    ],
  },
  {
    id: SITE_ANCHORS.artQuantum.id,
    title: 'Quantum Meditation II',
    artist: 'Julian Voss-Andreae',
    year: '2018 / Installed 2023',
    zone: 'art-walk',
    indoor: false,
    position: [...SITE_ANCHORS.artQuantum.position],
    dimensions: '~2.8 m tall × ~2.2 m wide seated human figure on low architectural plinth',
    materials:
      'Precision waterjet-cut parallel vertical slabs of mirror-polished stainless steel separated by calibrated air gaps.',
    lightInteraction:
      'Viewed from oblique angles, the mirror-steel slices reflect the sky, oaks, and silver canopy as a solid glowing figure; viewed straight-on along the wave-front axis, the solid form optically turns transparent and vanishes.',
    description:
      'Monumental cross-legged meditative figure sliced into parallel stainless-steel wave fronts that vanish head-on.',
    story:
      'Sculpted by a former quantum physicist who studied under Nobel laureate Anton Zeilinger, Quantum Meditation II embodies wave–particle duality—serving as a contemplative visual metaphor for the shift from isolated physical objects to interconnected information systems.',
    interactiveHint: 'Walk smoothly around its front and side axes to witness the optical vanishing effect.',
    tagline: 'A mirrored stainless-steel meditating figure that optically vanishes when viewed straight-on.',
    quickFacts: [
      { label: 'Height', value: '~2.8 m Seated Figure' },
      { label: 'Material', value: 'Sliced Mirror Steel' },
      { label: 'Artist', value: 'Julian Voss-Andreae' },
    ],
    highlights: [
      'Waterjet-cut parallel steel slices align head-on to make the solid figure turn transparent.',
      'Created by a former quantum physicist who studied under Nobel laureate Anton Zeilinger.',
      'Turns wave–particle duality into an unforgettable walk-around optical illusion.',
    ],
  },
  {
    id: SITE_ANCHORS.artGo.id,
    title: 'Go',
    artist: 'Hou de Sousa (Nancy Hou & Josh de Sousa)',
    year: '2023',
    zone: 'art-walk',
    indoor: false,
    position: [...SITE_ANCHORS.artGo.position],
    dimensions: '~5.3 m diameter × ~2.35 m tall walk-in curved hemispherical lattice dome',
    materials:
      'White powder-coated tubular steel diagonal grid-shell lattice anchored onto a curved segmented concrete curb, packed with hundreds of double-sided manually flippable matte-black and matte-white Go discs; Red List Free.',
    lightInteraction:
      'Direct California sunlight streams through the curved white-steel geodesic lattice and monochrome discs to cast a dramatic circular polka-dot shadow mosaic across the hexagonal plaza pavers inside.',
    description:
      'Tactile “no-tech” walk-in white-steel geodesic dome pavilion packed with hundreds of flippable black-and-white Go discs.',
    story:
      'Inspired by Go—the 4,000-year-old board game linked to DeepMind’s historic AlphaGo breakthrough—Hou de Sousa shaped an open-arched white tubular steel lattice dome where visitors can walk inside, flip tactile black-and-white discs to compose evolving patterns, and spark face-to-face conversation.',
    interactiveHint:
      'Walk right through the wide entrance arch and click Go or press E to send a cascading wave of flipping discs across the curved dome!',
    tagline:
      'A walk-in white-steel geodesic dome packed with flippable black-and-white Go discs and polka-dot shadows.',
    quickFacts: [
      { label: 'Scale', value: '5.3 m × 2.35 m Dome' },
      { label: 'Structure', value: 'White Steel Diagrid' },
      { label: 'Artists', value: 'Hou de Sousa' },
    ],
    highlights: [
      'Walk right inside the wide arched opening beneath a curved white powder-coated steel lattice dome.',
      'Flip hundreds of matte-black and matte-white Go discs honoring both the ancient game and AlphaGo.',
      'Casts a dramatic circular polka-dot geodesic shadow pattern across the hexagonal plaza pavers.',
    ],
  },
  {
    id: 'art-farm-to-table',
    title: 'Farm to Table Roundtrip',
    artist: 'John Patrick Thomas',
    year: '2023',
    zone: 'cafe',
    indoor: true,
    position: [7, INTERIOR_FLOOR_Y + 2.4, -13.6],
    dimensions: 'Large-scale three-part narrative wall mural (~9 m × 2.8 m)',
    materials: 'Low-VOC Red List Free archival pigments on acoustic gallery wall panels.',
    lightInteraction:
      'Illuminated by diffused clerestory daylight pouring down the café atrium and warm evening architectural linear washes.',
    description:
      'Vibrant three-panel narrative wall mural inside Café @ Mountain View tracing California food from soil to table.',
    story:
      'Commissioned through Google’s Artist-in-Residence (AiR) program for the company’s first public dining room, John Patrick Thomas illustrates the living ecological cycle connecting Santa Clara Valley farms, harvests, kitchens, and communal neighborhood tables.',
    interactiveHint: 'View along the north dining wall inside Café @ Mountain View.',
    tagline: 'A vivid three-part café mural tracing California harvests from Santa Clara soil to table.',
    quickFacts: [
      { label: 'Span', value: '9 m × 2.8 m Triptych' },
      { label: 'Location', value: 'Café @ Mountain View' },
      { label: 'Program', value: 'Google AiR Mural' },
    ],
    highlights: [
      'Anchored directly above Café @ Mountain View’s cushioned perimeter dining banquette.',
      'Celebrates local California farmers, orchards, and seasonal neighborhood dining.',
      'Painted with Red List Free, zero-VOC archival pigments on acoustic gallery panels.',
    ],
  },
  {
    id: 'art-maka-oniye',
    title: 'Maka Oniye (Breathing Earth)',
    artist: 'Angelica Trimble-Yanu (Oglála Lakȟóta Sioux)',
    year: '2023',
    zone: 'google-store',
    indoor: true,
    position: [-35.4, INTERIOR_FLOOR_Y + 2.2, -5.0],
    dimensions: 'Curated suite of framed fine-art monotype prints (~4.5 m gallery span)',
    materials: 'Hand-pulled archival monotype inks on sustainably milled cotton rag paper in FSC oak frames.',
    lightInteraction:
      'Soft warm museum track lighting (3000K) accentuates layered earthy pigments and delicate printmaking textures.',
    description:
      'Monotype print series inside the Google Store exploring harmony between Indigenous ecological wisdom and emerging AI.',
    story:
      'Created by Oakland-based Oglála Lakȟóta Sioux artist-in-residence Angelica Trimble-Yanu, Maka Oniye (“Breathing Earth”) reflects on how cutting-edge technological innovation can remain grounded in Indigenous stewardship, reciprocity, and reverence for the living planet.',
    interactiveHint: 'Displayed along the west gallery feature wall inside the Google Store.',
    tagline: 'Hand-pulled Lakȟóta monotype prints uniting Indigenous earth stewardship with future AI inside the Store.',
    quickFacts: [
      { label: 'Medium', value: 'Archival Monotypes' },
      { label: 'Location', value: 'Google Store West Wall' },
      { label: 'Artist', value: 'Angelica Trimble-Yanu' },
    ],
    highlights: [
      '“Maka Oniye” translates to “Breathing Earth” in the Oglála Lakȟóta tradition.',
      'Framed in FSC-certified pale oak along the warm plaster arrival wall of Google Store.',
      'Explores reciprocity between emerging artificial intelligence and living ecosystems.',
    ],
  },
  {
    id: 'art-gradient-canvas',
    title: 'Gradient Canvas',
    artist: 'Refik Anadol, Casey Reas, Trevor Paglen, Sasha Stiles & Alexandra Daisy Ginsberg',
    year: '2023',
    zone: 'entrance',
    indoor: true,
    position: [...SITE_ANCHORS.historyTimelineWall.position],
    dimensions: 'Architectural corridor-spanning high-resolution digital art wall suite',
    materials: 'Custom recessed ultra-fine-pitch architectural LED panels integrated with Gray Area & HLW.',
    lightInteraction:
      'Softly luminous generative visual streams cast gentle ambient color reflections across the concourse’s honed terrazzo floor.',
    description:
      'Permanent curated AI and generative digital art exhibition lining Gradient Canopy’s primary public concourse.',
    story:
      'Conceived as a living dialogue between contemporary artists and machine intelligence, Gradient Canvas pairs landmark generative and AI-assisted works with the calm timber-and-stone architecture of Gradient Canopy.',
    interactiveHint: 'Stroll the Gradient Canvas Gallery lining the rear of the ground-floor Visitor Experience.',
    tagline: 'A luminous permanent concourse showcase of pioneering generative and AI-assisted digital art.',
    quickFacts: [
      { label: 'Curators', value: 'Gray Area + HLW' },
      { label: 'Location', value: 'Main Public Concourse' },
      { label: 'Artists', value: '5 Generative Pioneers' },
    ],
    highlights: [
      'Features digital works by Refik Anadol, Casey Reas, Trevor Paglen, Sasha Stiles & A.D. Ginsberg.',
      'Recessed ultra-fine-pitch LED walls reflect softly across the honed terrazzo promenade.',
      'Runs along the north spine behind Google Store, Café @ Mountain View, and The Huddle.',
    ],
  },
];

// ============================================================================
// 3. CAFÉ @ MOUNTAIN VIEW — VERIFIED SUSTAINABLE CALIFORNIA MENU
// ============================================================================

export const CAFE_MENU: CafeMenuItem[] = [
  // Espresso & Coffee (Sightglass Coffee, San Francisco)
  {
    id: 'cafe-drip-espresso',
    name: 'Sightglass Espresso / Americano',
    category: 'espresso',
    price: 2.5,
    description:
      'Ethically sourced San Francisco Sightglass single-origin double espresso or crisp drip coffee brewed in our all-electric bar.',
    tags: ['Sightglass Coffee', 'Local Roaster', 'Vegan'],
  },
  {
    id: 'cafe-cappuccino',
    name: 'Cappuccino / Flat White',
    category: 'espresso',
    price: 3.5,
    description:
      'Double shot of Sightglass espresso topped with velvety organic California dairy or barista oat microfoam.',
    tags: ['Sightglass Coffee', 'Organic Dairy / Oat'],
  },
  {
    id: 'cafe-cold-brew',
    name: '18-Hour Sightglass Cold Brew',
    category: 'espresso',
    price: 4.0,
    description:
      'Slow-steeped small-batch cold brew served over clear ice with notes of toasted hazelnut and cocoa.',
    tags: ['Iced', 'Small Batch', 'Vegan'],
  },
  {
    id: 'cafe-vanilla-latte',
    name: 'House Vanilla Latte / Mocha',
    category: 'espresso',
    price: 4.75,
    description:
      'Sightglass espresso blended with house-steeped Madagascar vanilla bean syrup or 70% dark chocolate and steamed milk.',
    tags: ['Signature Classic', 'Hot or Iced'],
  },

  // Seasonal & Signature Mountain View Specials
  {
    id: 'cafe-the-engineer',
    name: 'The Engineer',
    category: 'seasonal',
    price: 4.5,
    description:
      'Café @ Mountain View house favorite: 18-hour Sightglass cold brew whisked with local California wildflower honey syrup and creamy oat milk.',
    tags: ['Campus Favorite', 'Oat Milk', 'Iced'],
  },
  {
    id: 'cafe-the-noogler',
    name: 'The Noogler',
    category: 'seasonal',
    price: 2.5,
    description:
      'Cozy caffeine-free campus classic: gently steamed organic oat milk finished with fragrant Ceylon cinnamon.',
    tags: ['Caffeine-Free', 'Kid-Friendly', 'Vegan'],
  },
  {
    id: 'cafe-matcha-chai',
    name: 'Ceremonial Matcha / Brown Sugar Chai',
    category: 'seasonal',
    price: 5.0,
    description:
      'Stone-ground Uji ceremonial matcha or house-spiced brown sugar cinnamon chai latte, served hot or over ice.',
    tags: ['Seasonal Special', 'Antioxidant'],
  },
  {
    id: 'cafe-lavender-lemonade',
    name: 'Bay Area Lavender Lemonade',
    category: 'seasonal',
    price: 4.0,
    description:
      'Fresh-pressed California Meyer lemon juice infused with fragrant local culinary lavender blossoms.',
    tags: ['Refreshing', 'Local Citrus', 'Vegan'],
  },
  {
    id: 'cafe-hoat-chocolate',
    name: 'H-Oat Chocolate',
    category: 'seasonal',
    price: 3.5,
    description:
      'Rich 70% single-origin dark chocolate melted into silky steamed oat milk.',
    tags: ['70% Cacao', 'Dairy-Free'],
  },

  // Fresh House-Baked Pastries
  {
    id: 'cafe-croissant',
    name: 'Butter / Almond / Everything Croissant',
    category: 'pastry',
    price: 4.5,
    description:
      'Flaky, hand-laminated croissants baked fresh each morning in-house with cultured California butter.',
    tags: ['Baked In-House', 'Morning Favorite'],
  },
  {
    id: 'cafe-salted-cookie',
    name: 'Salted Brown-Butter Chocolate Chip Cookie',
    category: 'pastry',
    price: 3.0,
    description:
      'Golden brown-butter cookie loaded with dark chocolate chunks and finished with flaky Pacific sea salt.',
    tags: ['Baked In-House', 'Vegetarian'],
  },
  {
    id: 'cafe-signature-cupcake',
    name: 'Signature Cupcake or Classic Eclair',
    category: 'pastry',
    price: 4.0,
    description:
      'Rotating daily pastry case highlights including Berries & Cream Cupcakes, Red Velvet, Seasonal Eclairs, and Tiramisu Cake slices.',
    tags: ['Pastry Case', 'House Specialty'],
  },

  // California Bowls, Salads & All-Day Fare
  {
    id: 'cafe-kabocha-bowl',
    name: 'Red Grape & Kabocha Harvest Bowl',
    category: 'bowl',
    price: 10.0,
    description:
      'Roasted California kabocha squash, red seedless grapes, frisée, baby arugula, Cowgirl Creamery Toma cheese, Acme croutons, maple mustard vinaigrette.',
    tags: ['California Seasonal', 'Cowgirl Creamery', 'Vegetarian'],
  },
  {
    id: 'cafe-little-gem-caesar',
    name: 'Little Gem Caesar Salad',
    category: 'bowl',
    price: 8.0,
    description:
      'Crisp local little gem lettuce and romaine tossed in classic Caesar dressing with toasted Acme sourdough croutons and aged parmesan.',
    tags: ['Acme Bread', 'Local Greens'],
  },
  {
    id: 'cafe-chicken-apple-salad',
    name: 'Chicken & Granny Smith Harvest Salad',
    category: 'bowl',
    price: 9.0,
    description:
      'Herb rotisserie chicken, crisp Granny Smith apples, candied California walnuts, gorgonzola, pickled cranberries, apple cider vinaigrette.',
    tags: ['High Protein', 'Local Produce'],
  },
  {
    id: 'cafe-all-day-egg',
    name: 'All-Day Sourdough Egg Sandwich',
    category: 'bowl',
    price: 10.0,
    description:
      'Berkeley Acme sourdough English muffin layered with cage-free eggs, Cream Co. spiced bacon, white cheddar, avocado aioli, and seasonal fruit.',
    tags: ['Acme Bread', 'Cream Co. Meats', 'All-Day'],
  },
  {
    id: 'cafe-crispy-mushroom',
    name: 'Crispy Oyster Mushroom Sandwich',
    category: 'bowl',
    price: 10.0,
    description:
      'Golden fried local oyster mushrooms on toasted brioche with peppery frisée, house pickles, and sweet-and-smoky aioli.',
    tags: ['Plant-Forward', 'Vegetarian'],
  },
];

// ============================================================================
// 4. THE HUDDLE — REAL PUBLIC PROGRAMS VS. CLEARLY LABELED SIMULATED EXAMPLES
// ============================================================================

export const HUDDLE_EVENTS: HuddleEventItem[] = [
  // --- (A) REAL PUBLICLY DOCUMENTED GOOGLE VISITOR EXPERIENCE PROGRAMS ---
  {
    id: 'huddle-real-stem-ai',
    title: 'Community STEM & AI Productivity Workshops',
    schedule: 'Recurring Public Series · Free Admission',
    host: 'Google Visitor Experience & Community Educators',
    category: 'Tech & Learning',
    description:
      'Documented public workshops hosted inside The Huddle introducing neighbors, students, and local small-business owners to practical AI productivity and digital literacy tools.',
    isRealProgram: true,
    isReal: true,
    slides: [
      {
        title: 'Community STEM & AI Literacy',
        bullets: [
          'Free hands-on public workshops inside The Huddle (up to 80 guests)',
          'Practical digital skills for Mountain View neighbors & small businesses',
          'Open Q&A with Googlers and Bay Area community educators',
        ],
        footer: 'Real Public Program · visit.withgoogle.com',
      },
      {
        title: 'Everyday AI Workflows',
        bullets: [
          'Brainstorming, translation, and accessibility features',
          'Responsible AI tips and verifying sources critically',
          'Interactive table exercises in acoustic timber lounge pods',
        ],
        footer: 'The Huddle · 2000 N. Shoreline Blvd',
      },
      {
        title: 'Stay Connected in Mountain View',
        bullets: [
          'Check visit.withgoogle.com for live monthly workshop dates',
          'Local nonprofits can reserve The Huddle at zero cost',
        ],
        footer: 'Free Public Programming · Google Visitor Experience',
      },
    ],
  },
  {
    id: 'huddle-real-wellness',
    title: 'Family Yoga & Sound Immersion Sessions',
    schedule: 'Weekend Community Wellness · Huddle & Plaza',
    host: 'Bay Area Wellness Instructors',
    category: 'Wellness',
    description:
      'Documented free community wellness programming pairing accessible family yoga flows and restorative acoustic sound immersion inside The Huddle and on the sunlit Plaza lawn.',
    isRealProgram: true,
    isReal: true,
    slides: [
      {
        title: 'Community Wellness @ The Huddle',
        bullets: [
          'All-levels Family Yoga welcoming neighbors of every age',
          'Restorative Sound Immersion utilizing The Huddle’s Douglas fir acoustics',
          'Spills seamlessly onto the sunlit Charleston Park Plaza in fair weather',
        ],
        footer: 'Real Public Program · Google Visitor Experience',
      },
      {
        title: 'Biophilic Calm by Design',
        bullets: [
          '100% Red List Free, toxin-free interior finishes',
          'Glare-free clerestory daylighting and views of Coast live oaks',
        ],
        footer: 'ILFI Living Building Challenge Materials Petal',
      },
    ],
  },
  {
    id: 'huddle-real-creative-arts',
    title: 'Contour Drawing & Computational Poetry Labs',
    schedule: 'Seasonal Creative Series · Free Drop-In',
    host: 'Bay Area Artists & Google AiR Partners',
    category: 'Arts & Culture',
    description:
      'Documented public arts and crafts workshops hosted at The Huddle—including contour drawing, printmaking, and computational poetry exploring the bridge between art and code.',
    isRealProgram: true,
    isReal: true,
    slides: [
      {
        title: 'Art, Craft & Computational Poetry',
        bullets: [
          'Hands-on contour drawing inspired by the 6 outdoor plaza sculptures',
          'Playful computational poetry sessions blending language and algorithms',
          'Showcasing Bay Area creative voices alongside Google’s AiR murals',
        ],
        footer: 'Real Public Program · Mountain View Arts',
      },
      {
        title: 'Explore the Full Art Trail',
        bullets: [
          'Step outside to sketch The Orb, Halo, Curious, and Quantum Meditation II',
          'Step right through the connecting doors into Café @ Mountain View or visit the Google Store',
        ],
        footer: 'Google Visitor Experience Art Program',
      },
    ],
  },
  {
    id: 'huddle-real-endless-summer',
    title: 'Endless Summer Festival & Nonprofit Gatherings',
    schedule: 'Annual Signature Celebration & Civic Bookings',
    host: 'Google Community Affairs & Local Nonprofits',
    category: 'Community Festival',
    description:
      'Documented flagship community gatherings including the annual Endless Summer Festival, local artisan mini-markets, and free-of-charge nonprofit meetings across The Huddle and Plaza.',
    isRealProgram: true,
    isReal: true,
    slides: [
      {
        title: 'Endless Summer & Neighborhood Connections',
        bullets: [
          'Annual multi-venue community festival across Plaza, Café Deck & The Huddle',
          'Live music, local artisan mini-markets, and family STEM booths',
          'Zero-cost room access for Mountain View & Santa Clara County nonprofits',
        ],
        footer: 'Real Public Program · Mountain View Community Hub',
      },
      {
        title: 'Reserve The Huddle for Your Nonprofit',
        bullets: [
          'Flexible modular seating for up to 80 attendees',
          'Integrated LED presentation wall and step-free ADA access',
        ],
        footer: 'Community Access · visit.withgoogle.com',
      },
    ],
  },

  // --- (B) CLEARLY LABELED SIMULATED SAMPLE WORKSHOPS & TALKS ---
  {
    id: 'huddle-sim-architecture',
    title: 'Inside Gradient Canopy: Net-Zero Architecture Walkthrough',
    schedule: 'Sample Schedule · Daily 11:00 AM (45 min)',
    host: 'Virtual Architecture Docent (Simulated)',
    category: 'Architecture',
    description:
      'Simulated sample talk unpacking how BIG and Heatherwick Studio engineered the silver dragonscale BIPV roof, 64 smile clerestory windows, and 721,000-gallon rainwater cistern.',
    isRealProgram: false,
    isReal: false,
    slides: [
      {
        title: 'Inside Gradient Canopy (Sample Talk)',
        bullets: [
          'Designed by BIG + Heatherwick Studio on an 18-acre North Bayshore site',
          '~4 MW dragonscale silver BIPV skin supplies ~40% of annual electricity',
          '64 smile-shaped clerestory skylights flood interior timber floors with daylight',
        ],
        footer: 'Simulated Sample Event · Architectural Overview',
      },
      {
        title: 'Water & All-Electric Performance',
        bullets: [
          '721,000-gallon underground rainwater cistern exceeds an Olympic pool',
          '100% all-electric HVAC & kitchens linked to 2,500 regional geoexchange piles',
          'LEED-NC v4 Platinum + ILFI Living Building Challenge Materials Petal',
        ],
        footer: 'Toggle Discovery Mode (HUD) to inspect all 8 3D beacons!',
      },
    ],
  },
  {
    id: 'huddle-sim-small-biz',
    title: 'Gemini & Digital Storytelling for Bay Area Makers',
    schedule: 'Sample Schedule · Thu 1:00 PM (60 min)',
    host: 'Virtual Small Business Mentor (Simulated)',
    category: 'Small Business',
    description:
      'Simulated sample workshop demonstrating how independent Silicon Valley artisans and local Bay Area makers can craft product descriptions, photography plans, and local listings.',
    isRealProgram: false,
    isReal: false,
    slides: [
      {
        title: 'Digital Tools for Local Makers (Sample)',
        bullets: [
          'Spotlighting Mountain View, San José & Peninsula small businesses',
          'Crafting authentic maker stories and seasonal market lookbooks',
          'Managing local storefront profiles on Google Maps & Search',
        ],
        footer: 'Simulated Sample Event · Digital Twin Demo',
      },
      {
        title: 'Try the Offline Gemini Demo Pod',
        bullets: [
          'Walk into the Gradient Canvas Gallery to test the interactive Gemini pod',
          'Grab Sightglass coffee right through the connecting doors into Café @ Mountain View',
        ],
        footer: 'Simulated Sample Event · The Huddle',
      },
    ],
  },
  {
    id: 'huddle-sim-ecology',
    title: 'Re-Oaking Silicon Valley: Pollinators & Bioswales',
    schedule: 'Sample Schedule · Fri 2:30 PM (45 min)',
    host: 'Virtual Native Ecology Guide (Simulated)',
    category: 'Sustainability',
    description:
      'Simulated sample nature talk exploring Hargreaves Jones’s 4 vegetated acres of Coast live oaks, California sycamores, narrowleaf milkweed, and stormwater bioswales.',
    isRealProgram: false,
    isReal: false,
    slides: [
      {
        title: 'Re-Oaking Silicon Valley (Sample Talk)',
        bullets: [
          '4 vegetated acres restore historic Santa Clara Valley oak woodlands',
          'Coast live oaks, Valley oaks, California sycamores & arroyo willows',
          'Narrowleaf milkweed, yarrow & coyote mint support Monarch butterflies',
        ],
        footer: 'Simulated Sample Event · Hargreaves Jones Landscape',
      },
      {
        title: 'Living Stormwater Infrastructure',
        bullets: [
          'Native sedge & rush bioswales naturally bio-filter plaza runoff',
          'Seamless ecological corridor into neighboring Charleston Park',
        ],
        footer: 'Simulated Sample Event · Native Gardens',
      },
    ],
  },
  {
    id: 'huddle-sim-art-physics',
    title: 'Art Meets Physics: Sculpture Optics & Fabrication',
    schedule: 'Sample Schedule · Sat 4:00 PM (50 min)',
    host: 'Virtual Sculpture Curator (Simulated)',
    category: 'Public Art',
    description:
      'Simulated sample roundtable dissecting thin-film interference inside Halo, 217,847-rivet shell computation in The Orb, and wave-front geometry in Quantum Meditation II.',
    isRealProgram: false,
    isReal: false,
    slides: [
      {
        title: 'Art Meets Physics on the Plaza (Sample)',
        bullets: [
          'The Orb: 6,441 CNC aluminum pieces self-supporting without beams',
          'Halo: Dichroic thin-film optics mimicking iridescent soap bubbles',
          'Quantum Meditation II: Parallel steel slabs creating optical transparency',
        ],
        footer: 'Simulated Sample Event · Burning Man Project Curation',
      },
      {
        title: 'Tactile Play & Mechanics',
        bullets: [
          'Rockspinner: 1869 ball-bearing engineering spinning multi-ton granite',
          'Go: 600 question-inscribed discs fostering face-to-face dialogue',
        ],
        footer: 'Simulated Sample Event · Step Outside to Interact!',
      },
    ],
  },
  {
    id: 'huddle-sim-doodle-jam',
    title: 'Family Coding & Google Doodle Illustration Jam',
    schedule: 'Sample Schedule · Sun 10:30 AM (60 min)',
    host: 'Virtual Creative Coding Facilitator (Simulated)',
    category: 'Family & Youth',
    description:
      'Simulated sample weekend family session celebrating playful visual storytelling and beginner block coding inspired by iconic Google Doodles from 1998 to today.',
    isRealProgram: false,
    isReal: false,
    slides: [
      {
        title: 'Google Doodle Creative Jam (Sample)',
        bullets: [
          'From the 1998 Burning Man stick figure to AI Bach & Champion Island',
          'Sketching custom Mountain View & native oak letterforms',
          'Beginner-friendly coding puzzles for kids and families',
        ],
        footer: 'Simulated Sample Event · Visit the Doodle Gallery Kiosk!',
      },
    ],
  },
];

// ============================================================================
// 5. POP-UP SHOP — LOCAL MOUNTAIN VIEW & BAY AREA MAKERS
// ============================================================================

export const POPUP_MAKERS: PopupMakerItem[] = [
  {
    id: 'maker-moment-sjmade',
    name: 'MOMENT Marketplace (San José Made)',
    origin: 'San José & South Bay, CA',
    craft: 'Curated Multi-Maker Retail Collective',
    curator: 'San José Made (SJMADE)',
    description:
      'Inaugural curatorial partner (Oct 2023 – Aug 2024) transforming the Pop-Up Shop through rotating quarterly themes like “Clay & Craft” and “Tiny Object Marketplace” showcasing 75+ Bay Area independent artists.',
    featuredGoods: [
      'Quarterly Themed Gift Capsules',
      'Risograph Art Prints & Zines',
      'Small-Batch Ceramics & Pins',
    ],
    accentColor: '#4285F4',
  },
  {
    id: 'maker-village-market',
    name: 'The Village Market',
    origin: 'Bay Area & National Small Business Collective',
    craft: 'Diverse & Women-Owned Brand Incubator',
    curator: 'Founded by Dr. Key Hallmon',
    description:
      'Community-powered curatorial partner elevating minority- and women-owned independent makers, wellness founders, and home decor entrepreneurs inside Gradient Canopy’s high-visibility micro-retail promenade.',
    featuredGoods: [
      'Artisan Skincare & Wellness',
      'Small-Batch Apparel & Textiles',
      'Sustainable Home Goods',
    ],
    accentColor: '#EA4335',
  },
  {
    id: 'maker-light-and-flicker',
    name: 'Light & Flicker',
    origin: 'Redwood City, CA',
    craft: 'Botanical Soy Candles & Eco Soaps',
    curator: 'Featured MOMENT Marketplace Maker',
    description:
      'Peninsula craft studio featured in the Mountain View Pop-Up Shop, hand-pouring clean-burning soy wax candles and small-batch botanical soaps scented with California coastal and garden notes.',
    featuredGoods: [
      'Hand-Poured Botanical Soy Candles',
      'Small-Batch Cold-Process Soaps',
      'Refillable Ceramic Vessels',
    ],
    accentColor: '#FBBC05',
  },
  {
    id: 'maker-midnight-cottage',
    name: 'Midnight Cottage Co.',
    origin: 'San Francisco Bay Area, CA',
    craft: 'Nature & Folklore Lifestyle Goods',
    curator: 'Featured MOMENT Marketplace Maker',
    description:
      'Independent Bay Area illustrator and maker celebrated for whimsical woodland, mushroom, and celestial stationery, enamel pins, stickers, and cozy desk accents.',
    featuredGoods: [
      'Woodland & Celestial Enamel Pins',
      'Illustrated Vinyl Sticker Sheets',
      'Cozy Desk Prints & Stationery',
    ],
    accentColor: '#34A853',
  },
  {
    id: 'maker-little-shop-florals',
    name: 'Little Shop of Florals',
    origin: 'Silicon Valley / Bay Area, CA',
    craft: 'Botanical Prints & Floral Craft Goods',
    curator: 'Featured MOMENT Marketplace Maker',
    description:
      'Local creative studio drawing inspiration from Northern California wildflowers and native flora to craft fine botanical art prints, keepsake cards, and floral lifestyle pieces.',
    featuredGoods: [
      'California Wildflower Art Prints',
      'Pressed-Botanical Greeting Cards',
      'Dried Floral Keepsake Miniatures',
    ],
    accentColor: '#E07A5F',
  },
  {
    id: 'maker-south-bay-clay',
    name: 'Clay & Craft Bay Area Artisans',
    origin: 'Mountain View & Santa Clara County, CA',
    craft: 'Wheel-Thrown Stoneware & Polymer Jewelry',
    curator: 'Rotating 75+ Maker Cohort',
    description:
      'Representing the rotating regional ceramicists, jewelers, and printmakers showcased on the Pop-Up Shop’s modular FSC birch pegboards and warm wood display cubes.',
    featuredGoods: [
      'Speckled Stoneware Espresso Cups',
      'Hand-Sculpted Clay Earrings',
      'Mountain View Screen-Printed Posters',
    ],
    accentColor: '#7B7F78',
  },
];

// ============================================================================
// 6. VIRTUAL GOOGLE HISTORY TIMELINE (1998 – 2026)
// ============================================================================

export const GOOGLE_HISTORY: HistoryMilestone[] = [
  {
    year: '1998',
    title: 'Google Founded in a Menlo Park Garage',
    summary:
      'Larry Page and Sergey Brin incorporate Google on September 4, 1998, launching PageRank search—just days after posting the very first Burning Man Google Doodle (Aug 30).',
    accentColor: '#4285F4',
  },
  {
    year: '2000',
    title: 'Google AdWords Debuts',
    summary:
      'Self-service keyword advertising launches, building a sustainable economic model that funds free global access to information.',
    accentColor: '#EA4335',
  },
  {
    year: '2004',
    title: 'Gmail, IPO & Move to the Mountain View Googleplex',
    summary:
      'Google launches Gmail on April 1 with 1 GB of free storage, establishes its headquarters at the Mountain View Googleplex, and goes public in August.',
    accentColor: '#FBBC05',
  },
  {
    year: '2005',
    title: 'Google Maps & Android Acquisition',
    summary:
      'Google Maps reimagines digital cartography with draggable map tiles and satellite imagery; Google acquires Android Inc. to champion an open mobile ecosystem.',
    accentColor: '#34A853',
  },
  {
    year: '2006',
    title: 'YouTube Joins Google',
    summary:
      'Google acquires YouTube, helping transform online video into the world’s largest open stage for learning, music, journalism, and creators.',
    accentColor: '#EA4335',
  },
  {
    year: '2008',
    title: 'Google Chrome & Android 1.0 Launch',
    summary:
      'Chrome introduces a fast multi-process V8 browser architecture while the HTC Dream (T-Mobile G1) debuts Android 1.0.',
    accentColor: '#4285F4',
  },
  {
    year: '2012',
    title: 'The Knowledge Graph',
    summary:
      'Google Search shifts from matching strings to understanding real-world things, mapping billions of people, places, and concepts directly.',
    accentColor: '#FBBC05',
  },
  {
    year: '2014',
    title: 'DeepMind Joins Google',
    summary:
      'London AI research pioneer DeepMind joins Google, catalyzing breakthroughs across reinforcement learning, neuroscience-inspired AI, and science.',
    accentColor: '#4285F4',
  },
  {
    year: '2015',
    title: 'Alphabet Inc. & Open-Source TensorFlow',
    summary:
      'Google restructures under parent Alphabet Inc. with Sundar Pichai named Google CEO, and open-sources TensorFlow to accelerate global machine learning research.',
    accentColor: '#34A853',
  },
  {
    year: '2016',
    title: 'AlphaGo Victory & First Made-by-Google Pixel',
    summary:
      'DeepMind’s AlphaGo defeats 18-time world champion Lee Sedol 4–1 in Go, and Google introduces the original Pixel smartphone engineered from silicon to camera.',
    accentColor: '#EA4335',
  },
  {
    year: '2017',
    title: '“Attention Is All You Need” — The Transformer Paper',
    summary:
      'Google Research introduces the Transformer neural architecture, igniting the worldwide wave of modern large language and multimodal AI models.',
    accentColor: '#4285F4',
  },
  {
    year: '2019',
    title: 'Sycamore Quantum Milestone',
    summary:
      'Google Quantum AI’s 53-qubit Sycamore processor completes a landmark beyond-classical sampling computation in 200 seconds.',
    accentColor: '#FBBC05',
  },
  {
    year: '2021',
    title: 'AlphaFold 2 Cracks 3D Protein Folding',
    summary:
      'DeepMind’s AlphaFold 2 solves biology’s 50-year protein-folding grand challenge, sharing 200M+ predicted structures freely with global researchers.',
    accentColor: '#34A853',
  },
  {
    year: '2023',
    title: 'Gradient Canopy, Google Visitor Experience & Gemini 1.0',
    summary:
      'On October 12, 2023, Google opens Gradient Canopy and its first public Google Visitor Experience in Mountain View; in December, Gemini 1.0 launches natively multimodal AI.',
    accentColor: '#4285F4',
  },
  {
    year: '2024',
    title: 'AlphaFold Nobel Prize in Chemistry & Willow Quantum Chip',
    summary:
      'Gemini 1.5 introduces million-token long context; Demis Hassabis & John Jumper win the 2024 Nobel Prize in Chemistry for AlphaFold; Willow (105 qubits) demonstrates exponential quantum error suppression.',
    accentColor: '#EA4335',
  },
  {
    year: '2025',
    title: 'Verifiable Quantum Advantage & Pixel 10',
    summary:
      'Google Quantum AI’s Willow processor achieves the first verifiable quantum computational advantage via Quantum Echoes; Pixel 10 debuts with Tensor G5 and Qi2 Pixelsnap.',
    accentColor: '#FBBC05',
  },
  {
    year: '2026',
    title: 'Gemini 3.5 / Omni & Quantum “Magic State Cultivation”',
    summary:
      'Google I/O 2026 introduces Gemini 3.5 Flash, Gemini Omni, and agent-first developer workflows, while Willow’s magic state cultivation cuts key quantum error rates ~40-fold.',
    accentColor: '#34A853',
  },
];

// ============================================================================
// 7. EIGHT ICONIC REAL GOOGLE DOODLES
// ============================================================================

export const GOOGLE_DOODLES: GoogleDoodleItem[] = [
  {
    id: 'doodle-burning-man-1998',
    title: 'Burning Man Festival',
    date: 'August 30, 1998',
    year: '1998',
    theme: 'Minimalist stick-figure Burning Man effigy perched behind the second “o” of Google’s original serif logo',
    story:
      'The very first Google Doodle ever created—designed by Larry Page and Sergey Brin as a whimsical “out-of-office” sign while visiting Burning Man, serendipitously echoed 25 years later by the Burning Man Project art plaza outside Gradient Canopy.',
    palette: ['#4285F4', '#EA4335', '#FBBC05'],
  },
  {
    id: 'doodle-pacman-2010',
    title: '30th Anniversary of PAC-MAN',
    date: 'May 21, 2010',
    year: '2010',
    theme: 'Neon-blue retro arcade maze shaped into the GOOGLE wordmark with Blinky, Pinky, Inky & Clyde',
    story:
      'Google’s first playable interactive Doodle recreated classic arcade gameplay, original ghost AI personalities, and sound effects—plus a secret Ms. Pac-Man 2-player mode unlocked by pressing “Insert Coin” twice.',
    palette: ['#1E3A8A', '#FBBC05', '#EF4444'],
  },
  {
    id: 'doodle-les-paul-2011',
    title: 'Les Paul’s 96th Birthday',
    date: 'June 9, 2011',
    year: '2011',
    theme: 'Sleek electric guitar strings and stylized pickup bars woven into the Google emblem',
    story:
      'Honoring electric guitar and multitrack-recording inventor Les Paul, visitors could strum 10 responsive strings with mouse or keyboard and even record and share 30-second guitar riffs.',
    palette: ['#D97706', '#4285F4', '#1F2937'],
  },
  {
    id: 'doodle-freddie-mercury-2011',
    title: 'Freddie Mercury’s 65th Birthday',
    date: 'September 5, 2011',
    year: '2011',
    theme: 'Vibrant pop-art and 8-bit side-scrolling animated music video celebrating Queen’s iconic frontman',
    story:
      'A joyful 90-second animated tribute set to “Don’t Stop Me Now,” capturing Freddie Mercury’s iconic yellow Wembley jacket, tiger-riding fantasy worlds, and cosmic theatrical energy.',
    palette: ['#FBBC05', '#EA4335', '#7C3AED'],
  },
  {
    id: 'doodle-robert-moog-2012',
    title: 'Robert Moog’s 78th Birthday',
    date: 'May 23, 2012',
    year: '2012',
    theme: 'Wood-paneled retro analog Minimoog synthesizer with rotary knobs, filter dials & reel-to-reel tape deck',
    story:
      'Paid tribute to electronic music pioneer Bob Moog with a genuine Web Audio polyphonic browser synthesizer complete with oscillators, low-pass filters, pitch glide, and a 4-track tape recorder.',
    palette: ['#92400E', '#1F2937', '#34A853'],
  },
  {
    id: 'doodle-hip-hop-2017',
    title: '44th Anniversary of the Birth of Hip Hop',
    date: 'August 11, 2017',
    year: '2017',
    theme: 'Street-art graffiti Google banner framing dual vinyl turntables, crossfader, and breakbeat crate',
    story:
      'Celebrated DJ Kool Herc’s August 11, 1973 Bronx block party with a playable dual-turntable DJ mixer, selectable classic breakbeat records, tempo sliders, and narrated history by Fab 5 Freddy.',
    palette: ['#EA4335', '#FBBC05', '#2563EB'],
  },
  {
    id: 'doodle-bach-ai-2019',
    title: 'Celebrating Johann Sebastian Bach',
    date: 'March 21, 2019',
    year: '2019',
    theme: 'Baroque parchment music staff with an animated harpsichordist Bach',
    story:
      'Google’s first AI-powered Doodle, built with the Magenta team’s Coconet machine-learning model trained on 306 Bach chorales to instantly harmonize any user-drawn melody in four-part baroque counterpoint.',
    palette: ['#B45309', '#4285F4', '#FDE68A'],
  },
  {
    id: 'doodle-champion-island-2021',
    title: 'Doodle Champion Island Games',
    date: 'July 23, 2021',
    year: '2021',
    theme: '16-bit Studio 4°C Japanese anime pixel-art island starring Lucky the Calico Cat',
    story:
      'Created for the Tokyo 2020 Olympic Games as Google’s largest interactive RPG Doodle ever—packing 7 playable sports mini-games, Japanese folklore champions, side quests, and four global color teams.',
    palette: ['#EA4335', '#34A853', '#4285F4'],
  },
];

// ============================================================================
// 8. TEN HIDDEN CAMPUS EASTER EGGS & COLLECTIBLES (COLLISION-FREE 3D COORDS)
// ============================================================================

export const EASTER_EGGS: EasterEggItem[] = [
  {
    id: 'egg-noogler-beanie',
    title: 'Noogler Propeller Beanie',
    zone: 'entrance',
    position: [-10.2, TERRACE_Y + 0.55, 7.6],
    hint: 'Look under the timber overhang near the transition between the Google Store and Café @ Mountain View.',
    fact: 'Every new Google employee (“Noogler”) traditionally receives a four-color propeller cap during orientation week!',
    accentColor: '#4285F4',
  },
  {
    id: 'egg-mini-dino',
    title: 'Mini Chrome Dino Figurine',
    zone: 'entrance',
    position: [-35.2, TERRACE_Y + 0.55, 8.2],
    hint: 'Check the sunlit terrace just between the protruding cedar Office Entrance and the Google Store.',
    fact: 'The 8-bit Chrome offline T-Rex nods directly to “Stan,” the famous bronze Tyrannosaurus rex skeleton standing at nearby Googleplex.',
    accentColor: '#34A853',
  },
  {
    id: 'egg-copper-penny',
    title: 'The 160,001st Copper Penny',
    zone: 'art-walk',
    position: [-26.2, 0.55, 31.8],
    hint: 'Search the sunlit pavers just beside the copper grizzly bear sculpture, Curious.',
    fact: 'Robert and Lisa Ferguson hand-set more than 160,000 real copper pennies edge-on to create Curious’s shimmering bear fur.',
    accentColor: '#C87533',
  },
  {
    id: 'egg-dichroic-prism',
    title: 'Dichroic Soap-Bubble Prism',
    zone: 'art-walk',
    position: [33.2, 0.55, 44.2],
    hint: 'Follow the native oak path approaching SOFTlab’s cylindrical Halo pavilion.',
    fact: 'Halo’s 200+ dichroic acrylic modules use thin-film optical interference—the exact same physics that makes soap bubbles glow iridescent.',
    accentColor: '#A855F7',
  },
  {
    id: 'egg-go-stone',
    title: 'The 601st Go Stone',
    zone: 'art-walk',
    position: [37.8, 0.55, 32.5],
    hint: 'Inspect the eastern corner beside Hou de Sousa’s 600-disc interactive Go wall.',
    fact: 'Hou de Sousa’s Go wall holds 600 flippable question discs inspired by the 4,000-year-old board game and Google Search’s daily curiosity.',
    accentColor: '#1F2937',
  },
  {
    id: 'egg-gbike-bell',
    title: 'Vintage Four-Color GBike Bell',
    zone: 'gardens',
    position: [-54.5, 0.65, 14.5],
    hint: 'Stroll west toward the N. Shoreline Blvd GBike corral.',
    fact: 'Mountain View’s iconic unlocked four-color GBikes let Googlers cruise effortlessly between Gradient Canopy, Googleplex, and Bay View.',
    accentColor: '#FBBC05',
  },
  {
    id: 'egg-dragonscale-tile',
    title: 'Dragonscale BIPV Tile Sample',
    zone: 'plaza',
    position: [10.5, 0.55, 33.5],
    hint: 'Pause on the open central plaza east of The Orb with a clear view of the sweeping silver roof.',
    fact: 'Gradient Canopy’s textured silver prismatic solar tiles capture low-angle morning and late-afternoon sun while preventing sky glare.',
    accentColor: '#94A3B8',
  },
  {
    id: 'egg-monarch-pin',
    title: 'Monarch Butterfly Field Pin',
    zone: 'gardens',
    position: [46.5, 0.55, 36.0],
    hint: 'Explore the eastern Coast live oak grove and narrowleaf milkweed pollinator bioswale.',
    fact: 'Four vegetated acres at Gradient Canopy restore native Santa Clara Valley habitats for Monarch butterflies, native bees, and songbirds.',
    accentColor: '#F97316',
  },
  {
    id: 'egg-espresso-card',
    title: 'Sightglass Espresso Stamp Card',
    zone: 'cafe-patio',
    position: [17.5, PATIO_DECK_Y + 0.65, 13.5],
    hint: 'Look along the sunny southeast corner of the Café @ Mountain View teak patio.',
    fact: 'Café @ Mountain View is Google’s very first public dining room, running 100% all-electric kitchens partnered with local California producers.',
    accentColor: '#92400E',
  },
  {
    id: 'egg-bugdroid-mini',
    title: 'Classic Green Bugdroid Figurine',
    zone: 'gardens',
    position: [-18.0, 0.55, 55.0],
    hint: 'Wander south toward the Charleston Park border near the south bike rack and native grasses.',
    fact: 'Android’s friendly green mascot (#3DDC84) has inspired beloved lawn statues across Mountain View campuses since 2008.',
    accentColor: '#3DDC84',
  },
];

// ============================================================================
// 9. EIGHT GRADIENT CANOPY ARCHITECTURAL & SUSTAINABILITY DISCOVERY HOTSPOTS
// ============================================================================

export const ARCHITECTURE_HOTSPOTS: ArchitectureHotspotItem[] = [
  {
    id: 'arch-dragonscale',
    title: 'Dragonscale Solar Canopy Roof',
    area: 'canopy-overlook',
    category: 'solar',
    position: [0, 16.8, -6],
    summary:
      'Overlapping silver prismatic Building-Integrated Photovoltaic (BIPV) shingles drape the sweeping catenary roof, trapping morning-to-evening sunlight while minimizing glare.',
    stats: [
      { label: 'Canopy Output', value: '~4 MW (Gradient Canopy)' },
      { label: 'Annual Power Share', value: '~40% of Building Demand' },
      { label: 'Twin-Campus BIPV Skin', value: '~90,000 Silver Tiles' },
    ],
    details:
      'Co-designed by BIG (Bjarke Ingels Group) and Heatherwick Studio, the faceted rhomboidal “dragonscale” skin departs from flat dark solar panels so curved pavilion surfaces generate clean energy across extended daylight hours.',
    tagline: 'Silver prismatic solar shingles wrapping a sweeping catenary roof to power 40% of demand.',
    quickFacts: [
      { label: 'Output', value: '~4 MW Solar' },
      { label: 'Power Share', value: '~40% Annual' },
      { label: 'Twin Skin', value: '~90,000 Tiles' },
    ],
    highlights: [
      'Textured silver BIPV tiles trap low morning and late-afternoon sun without sky glare.',
      'Co-designed by BIG and Heatherwick Studio across both Gradient Canopy and Bay View.',
      'Replaces rigid flat dark panels with a sculpted, energy-generating architectural skin.',
    ],
    referencePhotoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7b/Google_Bay_View_complex.jpg',
    referencePhotoCredit:
      'Twin BIG + Heatherwick dragonscale BIPV canopy (Google Bay View) · Photo: Dicklyon, CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'arch-smiles',
    title: '64 “Smile” Clerestory Skylights',
    area: 'canopy-overlook',
    category: 'structure',
    position: [-18, 15.4, -10],
    summary:
      'Sculpted arc-shaped clerestory windows peel open between sweeping canopy waves, flooding deep interior timber workspaces with soft, glare-free natural daylight.',
    stats: [
      { label: 'Clerestory Windows', value: '64 Sculpted “Smiles”' },
      { label: 'Peak Canopy Height', value: '33.8 m (111 ft)' },
      { label: 'Eave Overhang Height', value: '14.6 m (48 ft)' },
    ],
    details:
      'By calibrating each curved clerestory hood against Mountain View’s solar angles, the roof envelope harvests generous indirect sky light while shielding desks and public galleries from harsh solar heat gain.',
    tagline: 'Sixty-four curved clerestory arcs peel open the roof to flood timber floors with soft daylight.',
    quickFacts: [
      { label: 'Skylights', value: '64 “Smiles”' },
      { label: 'Roof Peak', value: '33.8 m (111 ft)' },
      { label: 'Eave Height', value: '14.6 m (48 ft)' },
    ],
    highlights: [
      'Tuned to Mountain View solar angles to welcome indirect daylight while cutting glare.',
      'Slashes daytime artificial lighting demand across 595,000 sq ft of interior space.',
      'Creates Gradient Canopy’s unmistakable wavy silhouette along North Bayshore.',
    ],
  },
  {
    id: 'arch-timber-masts',
    title: 'Mass Timber & Steel Hangar Frame',
    area: 'entrance',
    category: 'structure',
    position: [-9.8, TERRACE_Y + 5.4, 11],
    summary:
      'Inspired by ultra-adaptable aircraft hangars, tapered steel masts and cruciform columns suspend an acoustic mass-timber soffit over Cross-Laminated Timber (CLT) floor plates.',
    stats: [
      { label: 'FSC-Certified Lumber', value: '>99% of Project Wood' },
      { label: 'Total Workspace Area', value: '595,000 sq ft (55,277 m²)' },
      { label: 'Design Team', value: 'BIG + Heatherwick + Adamson' },
    ],
    details:
      'Decoupling the long-span protective canopy from rigid interior walls allows Google’s stepped interior platforms to reconfigure flexibly over decades without demolishing the primary building envelope.',
    tagline: 'Hangar-inspired steel masts suspending an acoustic mass-timber roof over adaptable CLT decks.',
    quickFacts: [
      { label: 'Timber', value: '>99% FSC Wood' },
      { label: 'Floor Area', value: '595,000 sq ft' },
      { label: 'Architects', value: 'BIG + Heatherwick' },
    ],
    highlights: [
      'Long-span steel masts free interior platforms to reconfigure without structural demolition.',
      'Warm slatted timber soffits soften acoustics across both concourse and outdoor eaves.',
      'Over 99% of permanent and temporary construction lumber is FSC-certified.',
    ],
  },
  {
    id: 'arch-geothermal',
    title: 'Integrated Geoexchange Pile System',
    area: 'gardens',
    category: 'energy',
    position: [-54.5, 2.2, 16.5],
    summary:
      'Tapping stable underground temperatures via North America’s largest campus geothermal pile network slashes baseline HVAC energy and cooling-tower water evaporation.',
    stats: [
      { label: 'Geoexchange Energy Piles', value: '2,500 (Campus Expansion)' },
      { label: 'Cooling Water Saved', value: '~5 Million Gallons / Year' },
      { label: 'Cooling Water Cut', value: '~90% Reduction' },
    ],
    details:
      'Closed-loop heat-exchange piping embedded directly inside structural foundation piles exchanges thermal energy with the earth year-round—heating in crisp Bay Area mornings and cooling on warm summer afternoons.',
    tagline: 'North America’s largest campus geothermal pile network slashing cooling water use by 90%.',
    quickFacts: [
      { label: 'Energy Piles', value: '2,500 Integrated' },
      { label: 'Water Cut', value: '~90% Less Cooling' },
      { label: 'Annual Saving', value: '~5M Gallons' },
    ],
    highlights: [
      'Closed-loop piping runs inside structural foundation piles to exchange heat with earth.',
      'Naturally warms interiors on cool bay mornings and cools them on summer afternoons.',
      'Saves roughly 5 million gallons of evaporative cooling-tower water every year.',
    ],
  },
  {
    id: 'arch-cistern',
    title: '721,000-Gallon Rainwater Cistern',
    area: 'plaza',
    category: 'water',
    position: [14, 1.9, 27.5],
    summary:
      'Stormwater collected across the vast undulating canopy drains into an underground basement cistern larger than an Olympic swimming pool for 100% non-potable campus reuse.',
    stats: [
      { label: 'Cistern Capacity', value: '721,000 Gallons' },
      { label: 'Non-Potable Reuse', value: '100% Irrigation & Flushing' },
      { label: '2030 Replenishment Goal', value: '120% Net-Positive Water' },
    ],
    details:
      'Paired with surface native sedge and river-cobble bioswales around the outdoor plaza, the closed-loop water platform minimizes municipal potable water draw even through California dry seasons.',
    tagline: 'An underground Olympic-sized rainwater cistern powering 100% of non-potable campus water.',
    quickFacts: [
      { label: 'Capacity', value: '721,000 Gallons' },
      { label: 'Reuse Rate', value: '100% Non-Potable' },
      { label: '2030 Target', value: '120% Water Positive' },
    ],
    highlights: [
      'Captures roof stormwater in a basement vault exceeding an Olympic swimming pool.',
      'Supplies 100% of native garden irrigation, toilet flushing, and cooling makeup.',
      'Works hand-in-hand with plaza sedge and river-cobble stormwater bioswales.',
    ],
  },
  {
    id: 'arch-all-electric',
    title: '100% All-Electric Operations & Kitchens',
    area: 'cafe',
    category: 'energy',
    position: [7, INTERIOR_FLOOR_Y + 3.8, -8],
    summary:
      'Gradient Canopy runs completely fossil-fuel-free—including the all-electric commercial induction kitchens, ovens, and espresso equipment powering Café @ Mountain View.',
    stats: [
      { label: 'On-Site Fossil Fuels', value: 'Zero (100% All-Electric)' },
      { label: 'Carbon-Free Goal', value: '24/7 CFE Regional Target' },
      { label: 'Public Dining First', value: 'Opened Oct 12, 2023' },
    ],
    details:
      'Eliminating natural gas combustion improves indoor air quality for culinary teams and visitors alike while allowing all campus heat and power loads to run directly on solar and carbon-free grid electricity.',
    tagline: 'Zero natural gas on site — even Café @ Mountain View’s culinary kitchen runs 100% electric.',
    quickFacts: [
      { label: 'Fossil Fuels', value: 'Zero On-Site' },
      { label: 'Energy Goal', value: '24/7 Carbon-Free' },
      { label: 'Opened', value: 'Oct 12, 2023' },
    ],
    highlights: [
      'Commercial induction ranges, ovens, and espresso bars eliminate indoor gas combustion.',
      'Directly powered by the overhead dragonscale solar roof and regional clean electricity.',
      'Delivers cleaner air quality for culinary staff and public dining guests alike.',
    ],
  },
  {
    id: 'arch-reoaking',
    title: 'Re-Oaking Silicon Valley Native Ecology',
    area: 'gardens',
    category: 'ecology',
    position: [46, 2.4, 34],
    summary:
      'Landscape architects Hargreaves Jones dedicated 4 vegetated acres of the 18-acre site to restoring historic Santa Clara Valley Coast live oak woodlands and pollinator meadows.',
    stats: [
      { label: 'Restored Habitat', value: '4 Vegetated Acres (~16,187 m²)' },
      { label: 'Total Campus Site', value: '18 Acres at North Bayshore' },
      { label: 'Key Native Flora', value: 'Coast Live Oak, Sycamore & Milkweed' },
    ],
    details:
      'Replacing thirsty corporate lawns with drought-resilient California oaks, willows, coyote mint, yarrow, and narrowleaf milkweed creates a thriving wildlife corridor merging directly into neighboring Charleston Park.',
    tagline: 'Four restored native acres re-oaking Silicon Valley for Monarchs, songbirds, and neighbors.',
    quickFacts: [
      { label: 'Habitat', value: '4 Vegetated Acres' },
      { label: 'Site Size', value: '18 Acres Total' },
      { label: 'Landscape', value: 'Hargreaves Jones' },
    ],
    highlights: [
      'Replaces thirsty turf with native Coast live oaks, Valley oaks, and California sycamores.',
      'Narrowleaf milkweed, yarrow, and coyote mint sustain migrating Monarch butterflies.',
      'Blends seamlessly with zero fences into neighboring public Charleston Park.',
    ],
  },
  {
    id: 'arch-living-building',
    title: 'Living Building Challenge & Porous Design',
    area: 'google-store',
    category: 'community',
    position: [-22, INTERIOR_FLOOR_Y + 3.6, -2],
    summary:
      'Certified LEED-NC v4 Platinum and ILFI Living Building Challenge Materials Petal, Gradient Canopy vets thousands of Red List Free finishes and invites the public straight inside.',
    stats: [
      { label: 'Green Certifications', value: 'LEED v4 Platinum · ILFI LBC Petal' },
      { label: 'Healthy Materials', value: '100% Red List Free Vetted' },
      { label: 'Public Visitor Footprint', value: '~10,000 sq ft + 5,840 sq ft Store' },
    ],
    details:
      'Bird-safe low-iron glass curtain walls, zero-step plaza thresholds, Aidlin Darling Design’s FSC oak and cork store spine, and free nonprofit Huddle rooms transform a tech headquarters into an open civic landmark.',
    tagline: 'Toxin-free Living Building Challenge interiors opening a tech headquarters straight to the public.',
    quickFacts: [
      { label: 'Rating', value: 'LEED v4 Platinum' },
      { label: 'Materials', value: 'ILFI LBC Red List Free' },
      { label: 'Public Hub', value: '~15,840 sq ft Indoor' },
    ],
    highlights: [
      'Every interior finish and outdoor artwork is vetted Red List Free against toxic chemicals.',
      'Zero-step bird-safe glass thresholds welcome neighbors with no badges or gates.',
      'Includes free community reservations inside The Huddle for local Mountain View nonprofits.',
    ],
  },
];

// ============================================================================
// 10. REAL SURROUNDING MOUNTAIN VIEW & GOOGLE CAMPUS LANDMARKS (4 COMPASS AXES)
// ============================================================================

export const SURROUNDING_LANDMARKS: SurroundingLandmark[] = [
  // --- WEST (-X, across N. Shoreline Blvd) ---
  {
    id: 'landmark-googleplex',
    name: 'Googleplex',
    shortLabel: 'Googleplex HQ',
    address: '1600 Amphitheatre Pkwy, Mountain View, CA 94043',
    cardinal: 'west',
    compassDirection: 'W',
    distanceText: '~0.33 mi west across N. Shoreline Blvd',
    walkTime: '~4–6 min walk',
    bikeTime: '~2 min bike',
    access: 'mixed',
    category: 'campus',
    tagline: 'Google’s iconic original headquarters campus just across N. Shoreline Blvd.',
    description:
      'Established in 2004 on the former Silicon Graphics site, Googleplex’s sunlit courtyards, colorful umbrellas, sand volleyball court, and Stan the T-Rex statue sit directly west of Gradient Canopy.',
    placementHint:
      'West horizon (-X) across N. Shoreline Blvd; stepped low-rise ochre/terracotta & slate glass headquarters silhouette framed by mature pines and sycamores.',
    worldBearingUnit: [-0.99, -0.1],
    horizonHintPosition: [-135, 0, -6],
    accentColor: '#4285F4',
    referencePhotoUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Googleplex_%284104387867%29.jpg',
    referencePhotoCredit: 'Googleplex in Mountain View · Photo: Håkan Dahlström, CC BY 2.0 (Wikimedia Commons)',
  },
  {
    id: 'landmark-bldg-40-43',
    name: 'Google Buildings 40–43 & Main Quad',
    shortLabel: 'Bldgs 40–43 / Quad',
    address: '1600 Amphitheatre Pkwy (Core Quad), Mountain View, CA',
    cardinal: 'west',
    compassDirection: 'W',
    distanceText: '~0.25 mi west across N. Shoreline Blvd',
    walkTime: '~4 min walk',
    bikeTime: '~2 min bike',
    access: 'mixed',
    category: 'campus',
    tagline: 'The famous four-building central courtyard home to Stan the bronze T-Rex.',
    description:
      'Designed in 1994 by STUDIOS Architecture, Buildings 40, 41, 42, and 43 ring the central Googleplex Quad—connected straight to Gradient Canopy via shaded pedestrian crosswalks and GBike lanes.',
    placementHint:
      'Immediate west-southwest midground (-X, slight +Z) across Shoreline Blvd; four angular two-story postmodern glass-and-stucco wings enclosing a green courtyard.',
    worldBearingUnit: [-0.98, 0.18],
    horizonHintPosition: [-110, 0, 12],
    accentColor: '#EA4335',
  },
  {
    id: 'landmark-shoreline-bikeway',
    name: 'N. Shoreline Blvd Bikeway',
    shortLabel: 'Shoreline Bikeway',
    address: 'N. Shoreline Blvd Corridor, Mountain View, CA',
    cardinal: 'west',
    compassDirection: 'W',
    distanceText: 'Adjacent along West edge',
    walkTime: 'Adjacent',
    bikeTime: 'Direct access',
    access: 'public',
    category: 'bikeway',
    tagline: 'Protected north–south cycling corridor linking Shoreline Park, Googleplex, and Downtown.',
    description:
      'Running directly along Gradient Canopy’s western arrival edge beside the GBike corral, the N. Shoreline Blvd bikeway connects cyclists seamlessly north to Shoreline Lake and south to the Computer History Museum.',
    placementHint:
      'Directly bordering the West (-X) site edge (X ≈ -62..-74); green-striped bikeway, tree-lined median, crosswalk beacons, and GBike racks.',
    worldBearingUnit: [-1, 0],
    horizonHintPosition: [-66, 0, 14],
    accentColor: '#34A853',
  },

  // --- NORTH / NORTHWEST (-Z) ---
  {
    id: 'landmark-gradient-offices',
    name: 'Gradient Canopy Offices',
    shortLabel: 'Gradient Canopy Offices',
    address: '2000 N. Shoreline Blvd (North Tiers), Mountain View, CA',
    cardinal: 'north',
    compassDirection: 'N',
    distanceText: 'Directly north beneath the same roof',
    walkTime: 'Same building',
    access: 'googlers-only',
    category: 'campus',
    tagline: 'Multi-tier mass-timber Googler workspaces beneath the dragonscale solar canopy.',
    description:
      'Behind the public Gradient Canvas Concourse, stepped Cross-Laminated Timber office decks house ~3,000 Googlers beneath 64 smile clerestory windows (employee badge access only).',
    placementHint:
      'Immediately north (-Z, z: [-54, -20]) integrated directly behind the public Visitor Experience concourse under the main silver dragonscale roof.',
    worldBearingUnit: [0, -1],
    horizonHintPosition: [0, 0, -40],
    accentColor: '#5F6368',
  },
  {
    id: 'landmark-bay-view',
    name: 'Google Bay View Campus',
    shortLabel: 'Bay View Campus',
    address: '100 Bay View Dr, Mountain View, CA 94043',
    cardinal: 'north',
    compassDirection: 'NE',
    distanceText: '~0.75 mi north-northeast toward San Francisco Bay',
    walkTime: '~15 min walk',
    bikeTime: '~5 min bike',
    access: 'googlers-only',
    category: 'campus',
    tagline: 'Twin BIG + Heatherwick dragonscale solar campus beside the San Francisco Bay wetlands.',
    description:
      'Opened in May 2022 across 1.1 million sq ft, Bay View shares Gradient Canopy’s silver prismatic BIPV dragonscale roof (~50,000 panels) and North America’s largest integrated geothermal pile system.',
    placementHint:
      'North-northeast distant horizon (-Z, +X); twin undulating silver tent-canopy pavilions rising cleanly beyond the North Bayshore tree line.',
    worldBearingUnit: [0.3, -0.95],
    horizonHintPosition: [55, 0, -175],
    accentColor: '#4285F4',
    referencePhotoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7b/Google_Bay_View_complex.jpg',
    referencePhotoCredit: 'Google Bay View complex · Photo: Dicklyon, CC BY-SA 4.0 (Wikimedia Commons)',
  },
  {
    id: 'landmark-shoreline-amphitheatre',
    name: 'Shoreline Amphitheatre & Shoreline Lake',
    shortLabel: 'Shoreline Amphitheatre',
    address: '1 Amphitheatre Pkwy / 3160 N. Shoreline Blvd, Mountain View, CA',
    cardinal: 'north',
    compassDirection: 'NW',
    distanceText: '~0.45 mi NNW (Amphitheatre) · ~1.0 mi N (Lake)',
    walkTime: '~9 min walk (Amphitheatre)',
    bikeTime: '~3–6 min bike',
    access: 'public',
    category: 'venue',
    tagline: 'Twin-peak white concert pavilion (home of Google I/O) and 750-acre bayside park.',
    description:
      'Just north along N. Shoreline Blvd rises the unmistakable 22,500-seat white tensile tent canopy of Shoreline Amphitheatre—host of annual Google I/O keynotes—leading further north to Shoreline Lake and San Francisco Bay trails.',
    placementHint:
      'North-northwest skyline (-Z, -X); iconic bright-white twin-mast parabolic tensile fabric tent roofs rising above coastal park hills.',
    worldBearingUnit: [-0.42, -0.91],
    horizonHintPosition: [-75, 0, -165],
    accentColor: '#FBBC05',
  },

  // --- EAST (+X) ---
  {
    id: 'landmark-alta-huff',
    name: 'Google Alta & Huff Ave Offices (Alta Garage)',
    shortLabel: 'Alta & Huff Offices',
    address: '1098 Alta Ave & Huff Ave, Mountain View, CA 94043',
    cardinal: 'east',
    compassDirection: 'E',
    distanceText: '~0.25 mi east via Charleston Rd & Huff Ave',
    walkTime: '~4 min walk',
    bikeTime: '~1–2 min bike',
    access: 'mixed',
    category: 'campus',
    tagline: 'Neighboring North Bayshore office cluster and free public Alta Visitor Garage.',
    description:
      'Located just across the eastern native oak grove and Huff Ave corridor, Google’s Alta and Huff Ave campus cluster includes the visitor-accessible Alta Garage providing free public parking for Gradient Canopy guests.',
    placementHint:
      'East midground (+X, slight +Z) beyond the eastern oak gardens; sleek low-rise glass-and-timber offices paired with a louvered concrete parking structure.',
    worldBearingUnit: [0.99, 0.12],
    horizonHintPosition: [112, 0, 14],
    accentColor: '#4285F4',
  },
  {
    id: 'landmark-stevens-creek-trail',
    name: 'Stevens Creek Trail',
    shortLabel: 'Stevens Creek Trail',
    address: 'North Bayshore / Shoreline Connector, Mountain View, CA',
    cardinal: 'east',
    compassDirection: 'E',
    distanceText: '~0.45 mi east via Bayshore paths',
    walkTime: '~9 min walk',
    bikeTime: '~3 min bike',
    access: 'public',
    category: 'trail',
    tagline: 'Scenic 5-mile paved riparian bikeway connecting San Francisco Bay to Sunnyvale.',
    description:
      'Running north–south just east of Google’s North Bayshore buildings, the Class I Stevens Creek Trail carries cyclists, joggers, and commuters from the Bay Trail and Shoreline Park southward past Moffett Field.',
    placementHint:
      'East perimeter belt (+X); lush riparian willow & cottonwood corridor framing a smooth paved Class I greenway path.',
    worldBearingUnit: [0.99, -0.07],
    horizonHintPosition: [145, 0, -10],
    accentColor: '#34A853',
  },
  {
    id: 'landmark-nasa-ames',
    name: 'NASA Ames Research Center & Hangar One',
    shortLabel: 'NASA Ames / Hangar One',
    address: 'Moffett Federal Airfield, Mountain View, CA 94035',
    cardinal: 'east',
    compassDirection: 'SE',
    distanceText: '~1.7 mi east-southeast across Stevens Creek',
    walkTime: '~35 min walk',
    bikeTime: '~10–12 min bike',
    access: 'mixed',
    category: 'aerospace',
    tagline: 'Historic 1933 Naval airship Hangar One and NASA’s Silicon Valley aerospace research hub.',
    description:
      'Dominating the eastern Silicon Valley horizon, the 1,133-foot-long, 198-foot-tall parabolic steel lattice shell of Hangar One anchors Moffett Federal Airfield beside NASA Ames’s wind tunnels and planetary science labs.',
    placementHint:
      'Far east-southeast horizon silhouette (+X, +Z); unmistakable monumental curved parabolic barrel-vault lattice frame of Hangar One.',
    worldBearingUnit: [0.94, 0.34],
    horizonHintPosition: [240, 0, 85],
    accentColor: '#0EA5E9',
  },

  // --- SOUTH (+Z) ---
  {
    id: 'landmark-charleston-park',
    name: 'Charleston Park',
    shortLabel: 'Charleston Park',
    address: '1500–1650 Charleston Rd, Mountain View, CA 94043',
    cardinal: 'south',
    compassDirection: 'S',
    distanceText: 'Immediately adjacent along South edge',
    walkTime: '~1 min walk',
    bikeTime: 'Direct access',
    access: 'public',
    category: 'park',
    tagline: 'Five-acre public Mountain View oak meadow blending seamlessly with Gradient Canopy’s plaza.',
    description:
      'Zero fences divide Gradient Canopy’s 4-acre native oak gardens from neighboring Charleston Park—extending open lawns, shaded picnic groves, and Permanente Creek walking loops right into the Visitor Experience.',
    placementHint:
      'Immediately south (+Z, Z > +58) past Charleston Rd bike path; broad rolling sunlit meadow, mature Valley & Coast live oaks, curved paths, and wooden picnic benches.',
    worldBearingUnit: [-0.2, 0.98],
    horizonHintPosition: [-18, 0, 92],
    accentColor: '#34A853',
  },
  {
    id: 'landmark-charleston-campus',
    name: 'Google Charleston Campus',
    shortLabel: 'Charleston Campus',
    address: 'Charleston Rd Corridor, Mountain View, CA 94043',
    cardinal: 'south',
    compassDirection: 'SW',
    distanceText: '~0.2 mi south/southwest across Charleston Rd',
    walkTime: '~2–4 min walk',
    bikeTime: '~1 min bike',
    access: 'mixed',
    category: 'campus',
    tagline: 'Adjacent Google engineering offices and transit hubs lining Charleston Road.',
    description:
      'Just south across Charleston Road, Google’s multi-building Charleston campus bridges Gradient Canopy with Googleplex via shaded tree-lined walkways, GBike paths, and VTA transit stops.',
    placementHint:
      'South-southwest midground (+Z, -X) across Charleston Rd; clean contemporary glass-and-warm-stucco campus buildings behind landscaped shade trees.',
    worldBearingUnit: [-0.56, 0.83],
    horizonHintPosition: [-72, 0, 105],
    accentColor: '#FBBC05',
  },
  {
    id: 'landmark-chm',
    name: 'Computer History Museum',
    shortLabel: 'Computer History Museum',
    address: '1401 N. Shoreline Blvd, Mountain View, CA 94043',
    cardinal: 'south',
    compassDirection: 'S',
    distanceText: '~0.58 mi south along N. Shoreline Blvd',
    walkTime: '~12 min walk',
    bikeTime: '~4 min bike',
    access: 'public',
    category: 'museum',
    tagline: 'World-famous Silicon Valley museum chronicling 2,000 years of computing breakthroughs.',
    description:
      'A straight 12-minute stroll south down N. Shoreline Blvd leads to the Computer History Museum—home to a working Babbage Difference Engine, ENIAC, Cray-1, Xerox Alto, and Google’s very first corkboard server rack.',
    placementHint:
      'South distant landmark (+Z, slight -X) along the N. Shoreline Blvd corridor; crisp white curved-fascia museum pavilion and glass entry atrium.',
    worldBearingUnit: [-0.11, 0.99],
    horizonHintPosition: [-22, 0, 190],
    accentColor: '#EA4335',
  },
];

// ============================================================================
// 11. CAMPUS WAYFINDING SIGNAGE TOTEMS (COLLISION-FREE 3D PLACEMENT SPECS)
// ============================================================================

export const CAMPUS_WAYFINDING_SIGNS: CampusWayfindingSign[] = [
  {
    id: 'sign-west-shoreline',
    title: 'West Arrival · N. Shoreline Blvd',
    subtitle: '2000 N. Shoreline Blvd · Mountain View',
    zone: 'entrance',
    position: [-54.5, 0, 6.0],
    facingYaw: Math.PI * 0.5,
    placementHint:
      'West arrival forecourt between N. Shoreline Blvd Bikeway and Google Store west curtain wall; faces cyclists and Googleplex pedestrians arriving from -X.',
    entries: [
      {
        label: 'Google Store & Visitor Experience',
        arrow: 'straight',
        compass: 'E',
        travelTime: '1 min walk',
        accessBadge: 'Public',
      },
      {
        label: 'Shoreline Amphitheatre & Bay View',
        arrow: 'left',
        compass: 'N',
        travelTime: '9–15 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-shoreline-amphitheatre',
      },
      {
        label: 'Charleston Park & Computer History Museum',
        arrow: 'right',
        compass: 'S',
        travelTime: '1–12 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-chm',
      },
      {
        label: 'Googleplex & Bldgs 40–43',
        arrow: 'back',
        compass: 'W',
        travelTime: '4 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-googleplex',
      },
    ],
  },
  {
    id: 'sign-central-plaza',
    title: 'Google Visitor Experience Plaza',
    subtitle: 'Venues, Public Art & Campus Trailhead',
    zone: 'plaza',
    position: [-14.5, 0, 26.8],
    facingYaw: 0,
    placementHint:
      'Sunlit central arrival crossroads between the main Visitor Entrance, Curious, and The Orb; faces south (+Z) to greet plaza guests.',
    entries: [
      {
        label: 'Office Entrance · Google Store · Café · Huddle',
        arrow: 'back',
        compass: 'N',
        travelTime: '1 min walk',
        accessBadge: 'Public',
      },
      {
        label: 'The Orb · Go · Halo Art Trail',
        arrow: 'right',
        compass: 'E',
        travelTime: '1–2 min walk',
        accessBadge: 'Public',
      },
      {
        label: 'Curious · Rockspinner · Googleplex',
        arrow: 'left',
        compass: 'W',
        travelTime: '1–4 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-googleplex',
      },
      {
        label: 'Charleston Park & Bike Path',
        arrow: 'straight',
        compass: 'S',
        travelTime: '1 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-charleston-park',
      },
    ],
  },
  {
    id: 'sign-south-charleston',
    title: 'Charleston Park Gateway',
    subtitle: 'South Pedestrian & Bikeway Threshold',
    zone: 'plaza',
    position: [-6.0, 0, 55.2],
    facingYaw: Math.PI,
    placementHint:
      'South plaza threshold where Gradient Canopy meets Charleston Rd bike path & Charleston Park; faces north (-Z) toward exiting plaza guests.',
    entries: [
      {
        label: 'Charleston Park & Google Charleston Campus',
        arrow: 'back',
        compass: 'S',
        travelTime: '1–3 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-charleston-park',
      },
      {
        label: 'Computer History Museum (1401 Shoreline)',
        arrow: 'left',
        compass: 'S',
        travelTime: '12 min walk · 4 min bike',
        accessBadge: 'Public',
        landmarkId: 'landmark-chm',
      },
      {
        label: 'The Orb · Café @ Mountain View · Store',
        arrow: 'straight',
        compass: 'N',
        travelTime: '1–2 min walk',
        accessBadge: 'Public',
      },
      {
        label: 'Halo · Stevens Creek Trail · Hangar One',
        arrow: 'right',
        compass: 'E',
        travelTime: '2–9 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-stevens-creek-trail',
      },
    ],
  },
  {
    id: 'sign-east-gardens',
    title: 'East Oak Gardens & Trail Crossing',
    subtitle: 'Native Habitat, Alta Garage & Bayshore Trails',
    zone: 'gardens',
    position: [48.0, 0, 26.5],
    facingYaw: -Math.PI * 0.5,
    placementHint:
      'Eastern native oak walkway beside The Huddle terrace and Go wall; faces west (-X) toward guests walking east from the plaza.',
    entries: [
      {
        label: 'Google Alta & Huff Offices / Alta Visitor Garage',
        arrow: 'straight',
        compass: 'E',
        travelTime: '4 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-alta-huff',
      },
      {
        label: 'Stevens Creek Trail & NASA Ames Hangar One',
        arrow: 'straight',
        compass: 'SE',
        travelTime: '3–12 min bike',
        accessBadge: 'Public',
        landmarkId: 'landmark-nasa-ames',
      },
      {
        label: 'Google Bay View Campus (North Path)',
        arrow: 'left',
        compass: 'NE',
        travelTime: '15 min walk · 5 min bike',
        accessBadge: 'Googlers Only',
        landmarkId: 'landmark-bay-view',
      },
      {
        label: 'Halo Pavilion & Charleston Park',
        arrow: 'right',
        compass: 'S',
        travelTime: '2 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-charleston-park',
      },
    ],
  },
  {
    id: 'sign-north-concourse',
    title: 'Gradient Canopy Concourse',
    subtitle: 'Public Visitor Experience · North Campus Access',
    zone: 'entrance',
    position: [-45.5, INTERIOR_FLOOR_Y, -16.2],
    facingYaw: Math.PI * 0.5,
    placementHint:
      'Inside the West Concourse arrival portal clarifying the public ground-floor promenade vs. employee-only north office tiers.',
    entries: [
      {
        label: 'Gradient Canopy Offices (Upper Timber Tiers)',
        arrow: 'left',
        compass: 'N',
        travelTime: 'Badge Access',
        accessBadge: 'Googlers Only',
        landmarkId: 'landmark-gradient-offices',
      },
      {
        label: 'Google Store · Café @ Mountain View · The Huddle',
        arrow: 'straight',
        compass: 'E',
        travelTime: '1–2 min walk',
        accessBadge: 'Public',
      },
      {
        label: 'Gradient Canopy Office Entrance (Cedar Vestibule)',
        arrow: 'right',
        compass: 'S',
        travelTime: 'Badge Access',
        accessBadge: 'Googlers Only',
      },
      {
        label: 'Bay View Campus & Shoreline Amphitheatre',
        arrow: 'back',
        compass: 'NW',
        travelTime: '5 min bike',
        accessBadge: 'Public',
        landmarkId: 'landmark-bay-view',
      },
    ],
  },
  {
    id: 'sign-sw-bikeway',
    title: 'N. Shoreline Blvd Bikeway Marker',
    subtitle: 'Regional Cycling & GBike Connections',
    zone: 'gardens',
    position: [-54.5, 0, 34.0],
    facingYaw: Math.PI * 0.25,
    placementHint:
      'Southwest perimeter along N. Shoreline Blvd Bikeway near Rockspinner and Charleston corner; angled northeast/southwest for passing cyclists.',
    entries: [
      {
        label: 'Googleplex & Buildings 40–43',
        arrow: 'left',
        compass: 'W',
        travelTime: '2 min bike · 4 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-googleplex',
      },
      {
        label: 'Shoreline Amphitheatre · Bay View · Bay Trail',
        arrow: 'straight',
        compass: 'N',
        travelTime: '3–6 min bike',
        accessBadge: 'Public',
        landmarkId: 'landmark-shoreline-amphitheatre',
      },
      {
        label: 'Computer History Museum (South on Shoreline)',
        arrow: 'back',
        compass: 'S',
        travelTime: '4 min bike · 12 min walk',
        accessBadge: 'Public',
        landmarkId: 'landmark-chm',
      },
      {
        label: 'Stevens Creek Trail (via Charleston Rd)',
        arrow: 'right',
        compass: 'E',
        travelTime: '3 min bike',
        accessBadge: 'Public',
        landmarkId: 'landmark-stevens-creek-trail',
      },
    ],
  },
];
