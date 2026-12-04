import * as THREE from 'three';
import { InteractiveTarget } from '../../types/world';

/**
 * Interactive targets for all interior zones, Google Store products, Café menu,
 * The Huddle, Pop-Up Shop, 4 indoor Artist-in-Residence murals, 5 Google Discovery
 * kiosks, and 3 hidden indoor Easter eggs.
 */

export const STORE_PRODUCTS: Record<string, InteractiveTarget> = {
  'pixel-9-pro': {
    id: 'pixel-9-pro',
    category: 'product',
    title: 'Pixel 9 Pro',
    subtitle: 'Pro camera. Pro AI. Built for Gemini.',
    description:
      'Featuring the signature sculpted horizontal camera visor, 6.3-inch Super Actua LTPO OLED display reaching 3,000 nits, Google Tensor G4, and a triple Pro camera system with 5x optical telephoto.',
    zone: 'store',
    position: [-20, 1.3, 4],
    price: '$999 (128 GB)',
    accentColor: '#4285F4',
    specs: {
      Display: '6.3" Super Actua OLED (1–120 Hz, 3,000 nits)',
      Chip: 'Google Tensor G4 + Titan M2',
      Memory: '16 GB RAM',
      Camera: '50 MP Wide · 48 MP Ultrawide · 48 MP 5x Telephoto',
      Colors: 'Porcelain, Rose Quartz, Hazel, Obsidian',
    },
    facts: [
      'Includes Gemini Advanced & Magic Editor built directly into the camera pipeline.',
      'Recycled aluminum frame with satin-finish Corning Gorilla Glass Victus 2.',
    ],
  },
  'pixel-watch-3': {
    id: 'pixel-watch-3',
    category: 'product',
    title: 'Pixel Watch 3',
    subtitle: 'Designed for performance, powered by Fitbit.',
    description:
      'Domed 3D Actua circular glass display with 2,000 nits peak brightness, 16% smaller bezels, advanced running readiness, Cardio Load tracking, and Loss of Pulse detection.',
    zone: 'store',
    position: [-20, 1.3, -2],
    price: '$349 (41 mm) / $399 (45 mm)',
    accentColor: '#34A853',
    specs: {
      Sizes: '41 mm and 45 mm',
      Display: 'Actua AMOLED (2,000 nits, 1–60 Hz)',
      Battery: '24h Always-On / 36h Battery Saver',
      Health: 'Fitbit Cardio Load, Readiness & Loss of Pulse',
      Finishes: 'Matte Black, Polished Silver, Champagne Gold',
    },
    facts: [
      'Seamless Nest Cam live feed, Google TV remote, and Pixel Camera shutter control right on your wrist.',
    ],
  },
  'pixel-buds-pro-2': {
    id: 'pixel-buds-pro-2',
    category: 'product',
    title: 'Pixel Buds Pro 2',
    subtitle: 'Engineered for Gemini with Tensor A1.',
    description:
      '27% smaller and lighter with a twist-to-adjust stabilizer wing, custom Google Tensor A1 audio chip, and Silent Seal 2.0 Active Noise Cancellation.',
    zone: 'store',
    position: [-20, 1.3, -8],
    price: '$229',
    accentColor: '#FBBC04',
    specs: {
      Chip: 'Google Tensor A1',
      ANC: 'Silent Seal 2.0 (2x stronger cancellation)',
      Battery: '8h ANC / 30h with pebble charging case',
      Colors: 'Porcelain, Hazel, Wintergreen, Peony',
    },
    facts: [
      'Supports hands-free Gemini Live conversations while walking around campus.',
    ],
  },
  'nest-thermostat': {
    id: 'nest-thermostat',
    category: 'product',
    title: 'Nest Learning Thermostat (4th Gen)',
    subtitle: 'Borderless domed glass. AI-powered comfort.',
    description:
      'A sleek, floating crystal-domed smart thermostat featuring Soli presence radar, Adaptive Eco scheduling, System Health Monitor, and a bundled Nest Temperature Sensor (2nd gen).',
    zone: 'store',
    position: [-26.5, 1.3, -6.5],
    price: '$279',
    accentColor: '#EA4335',
    specs: {
      Display: 'Borderless 2.7" domed liquid crystal glass',
      Sensors: 'Soli Radar + 2nd Gen Remote Temperature Sensor',
      Intelligence: 'AI Smart Schedule & Natural Heating/Cooling',
      Finishes: 'Polished Silver, Polished Obsidian, Polished Gold',
    },
    facts: [
      'Dynamic Farsight display adapts what you see from across the room as you walk closer.',
    ],
  },
  'nest-hub': {
    id: 'nest-hub',
    category: 'product',
    title: 'Nest Hub (2nd Gen)',
    subtitle: 'The centerpiece of your helpful home.',
    description:
      '7-inch floating touchscreen smart display mounted on a soft recycled-fabric speaker base, offering Matter/Thread smart home control and contactless Sleep Sensing via Soli.',
    zone: 'store',
    position: [-26.5, 1.3, 0.5],
    price: '$99',
    accentColor: '#4285F4',
    specs: {
      Display: '7" Touchscreen with Ambient EQ',
      Audio: 'Full-range speaker with 50% more bass',
      Connectivity: 'Matter & Thread border router built in',
      Colors: 'Chalk, Charcoal, Sand, Mist',
    },
    facts: [
      'Enclosure crafted with 54% recycled plastic and acoustic fabric.',
    ],
  },
  'google-merch': {
    id: 'google-merch',
    category: 'product',
    title: 'Exclusive Mountain View Google Merch',
    subtitle: 'Gradient Canopy & Bayshore limited collection.',
    description:
      'Curated apparel and keepsakes exclusive to the Google Visitor Experience in Mountain View, including Gradient Canopy graphic tees, primary-color totes, Noogler caps, and ceramic campus mugs.',
    zone: 'store',
    position: [-26.5, 1.4, 7],
    price: '$16 – $58',
    accentColor: '#34A853',
    specs: {
      Apparel: 'Mountain View Graphic Tee ($32), Campus Hoodie ($58)',
      Accessories: 'Google Primary Tote ($24), Noogler Cap ($20)',
      Collectibles: 'Android Figurine ($18), Ceramic Mug ($22)',
      Stationery: 'Recycled Field Notebook ($16)',
    },
    facts: [
      'First-ever West Coast brick-and-mortar Google Store, with custom curved blond oak fixtures by Aidlin Darling Design.',
    ],
  },
};

export const CAFE_MENU_TARGET: InteractiveTarget = {
  id: 'cafe-menu',
  category: 'cafe-menu',
  title: 'Café @ Mountain View',
  subtitle: 'Seasonal California fare & zero-waste espresso bar',
  description:
    "Google's first public dining venue—serving locally sourced Bay Area produce, Acme Bread levain, craft espresso specials, and house-baked pastries with reusable dishware and zero-waste stewardship.",
  zone: 'cafe',
  position: [26.8, 2.3, -5],
  accentColor: '#FBBC04',
  menuItems: [
    {
      name: 'All-Day Egg Sandwich',
      price: '$12.00',
      description: 'Sourdough English muffin, spiced bacon, white cheddar, cage-free egg, avocado aioli.',
      tag: 'Breakfast',
    },
    {
      name: 'Seasonal Avocado Toast',
      price: '$11.00',
      description: 'Acme levain, heirloom radish, microgreens, flaky sea salt.',
      tag: 'Vegetarian',
    },
    {
      name: 'Little Gem Caesar Salad',
      price: '$14.00',
      description: 'Crisp little gem, parmesan crisp, sourdough croutons, optional roasted chicken.',
      tag: 'Salad',
    },
    {
      name: 'Bayshore Harvest Bowl',
      price: '$15.00',
      description: 'Local greens, roasted squash, toasted pepitas, seasonal fruit, citrus vinaigrette.',
      tag: 'Local',
    },
    {
      name: 'California Turkey Club',
      price: '$15.00',
      description: 'Roasted turkey, applewood bacon, avocado, heirloom tomato on Acme bread.',
      tag: 'Sandwich',
    },
    {
      name: 'The Engineer (House Signature)',
      price: '$6.25',
      description: 'Double-shot artisan espresso with house-made brown sugar & warm spice syrup.',
      tag: 'Signature',
    },
    {
      name: 'Lavender Lemonade',
      price: '$5.25',
      description: 'House-infused botanical lavender refresher with fresh California lemons.',
      tag: 'Refresher',
    },
    {
      name: 'House-Baked Chocolate Chip Cookie',
      price: '$4.50',
      description: 'Warm sea-salt dark chocolate chip cookie baked fresh every morning.',
      tag: 'Pastry',
    },
  ],
  facts: [
    'All dine-in orders use reusable dishware to support Gradient Canopy zero-waste goals.',
    'Features John Patrick Thomas’s vibrant "Farm to Table Roadtrip" mural along the dining wall.',
  ],
};

export const HUDDLE_STAGE_TARGET: InteractiveTarget = {
  id: 'huddle-stage',
  category: 'huddle-screen',
  title: 'The Huddle — Community & Event Space',
  subtitle: 'Open civic living room for talks, workshops & local nonprofits',
  description:
    'Designed by OFFICEUNTITLED as a warm, modular gathering hub featuring acoustic oak slats, flexible tiered seating, and a panoramic 4K LED display. Reservable free of charge by Mountain View community organizations.',
  zone: 'huddle',
  position: [-2, 2.6, -28.8],
  accentColor: '#4285F4',
  specs: {
    Capacity: '50–80 seated (spills into atrium for larger talks)',
    AV: '4.8 m × 2.7 m 4K LED presentation wall & acoustic oak slats',
    Access: 'Free public programming & local nonprofit reservations',
  },
  facts: [
    'Real recurring programming includes AI & Gemini Community Workshops, Local Nonprofit Gatherings, Creative Arts Classes, and Bay Area Maker Talks.',
    'Upcoming calendar dates shown on the screen are illustrative sample schedules based on real recurring event formats.',
  ],
};

export const POPUP_SHOP_TARGET: InteractiveTarget = {
  id: 'popup-shop',
  category: 'popup-item',
  title: 'Pop-Up Shop — MOMENT by San José Made',
  subtitle: 'Rotating Bay Area & Mountain View artisan showcase',
  description:
    'A dedicated zero-barrier retail gallery curated in partnership with MOMENT by San José Made, spotlighting independent Silicon Valley ceramicists, illustrators, textile makers, and small-batch food artisans.',
  zone: 'popup',
  position: [23.5, 1.5, 16],
  accentColor: '#EA4335',
  specs: {
    Curator: 'MOMENT by San José Made',
    Featured: 'Hand-thrown ceramics, letterpress prints, botanical candles, Bay Area textiles',
    Rotation: 'Seasonal showcase supporting 30+ local small businesses',
  },
  facts: [
    '100% of featured goods come from independent Bay Area and Mountain View makers.',
    'Look for Miguel Arzabe’s "Bay Area Woven Abstractions" mural on the east gallery wall.',
  ],
};

export const INDOOR_MURALS: Record<string, InteractiveTarget> = {
  'mural-farm-to-table': {
    id: 'mural-farm-to-table',
    category: 'artwork',
    title: 'Farm to Table Roadtrip',
    subtitle: 'Google Artist in Residence · Café @ Mountain View',
    artist: 'John Patrick Thomas',
    year: '2023',
    description:
      'A vibrant, sweeping illustrative mural celebrating California agriculture, coastal orchards, native flora, and the Bay Area food ecosystems that supply Café @ Mountain View.',
    zone: 'cafe',
    position: [17, 2.4, -13.5],
    accentColor: '#34A853',
    facts: [
      'Commissioned through the Google Artist in Residence program for the opening of Gradient Canopy.',
      'Palette echoes California poppies, lush Santa Clara Valley orchards, and bayshore skies.',
    ],
  },
  'mural-the-optimist': {
    id: 'mural-the-optimist',
    category: 'artwork',
    title: 'The Optimist',
    subtitle: 'Google Artist in Residence · The Huddle',
    artist: 'Kelly Ording',
    year: '2023',
    description:
      'Crisp architectural geometric linework layered gently over organic watercolor-like botanical forms in warm terracotta, deep indigo, and coastal sage—symbolizing community optimism and collaboration.',
    zone: 'huddle',
    position: [-17.4, 2.4, -22],
    accentColor: '#EA4335',
    facts: [
      'San Francisco-based artist Kelly Ording blends hand-drawn geometry with organic natural pigments.',
      'Anchors the west acoustic wall of The Huddle community gathering space.',
    ],
  },
  'mural-woven-abstractions': {
    id: 'mural-woven-abstractions',
    category: 'artwork',
    title: 'Bay Area Woven Abstractions',
    subtitle: 'Google Artist in Residence · Pop-Up Shop',
    artist: 'Miguel Arzabe',
    year: '2023',
    description:
      'An energetic, colorful woven geometric composition translating traditional Andean weaving motifs and contemporary Bay Area cultural vibrancy into an interlocking architectural tapestry.',
    zone: 'popup',
    position: [29.4, 2.3, 16],
    accentColor: '#FBBC04',
    facts: [
      'Oakland-based artist Miguel Arzabe creates intricate hand-woven visual rhythms celebrating multicultural identity.',
    ],
  },
  'mural-regional-stories': {
    id: 'mural-regional-stories',
    category: 'artwork',
    title: 'Regional Stories',
    subtitle: 'Google Artist in Residence · Visitor Lobby',
    artist: 'Angelica Trimble-Yanu',
    year: '2023',
    description:
      'A contemporary textile-inspired narrative mural grounded in local Silicon Valley ecology, indigenous storytelling traditions, and enduring community kinship.',
    zone: 'entrance',
    position: [-11.5, 2.4, 11.4],
    accentColor: '#4285F4',
    facts: [
      'Welcomes visitors at the threshold between the sunlit Visitor Lobby, Google Store, and The Huddle.',
    ],
  },
};

export const DISCOVERY_KIOSKS: Record<string, InteractiveTarget> = {
  'history-timeline': {
    id: 'history-timeline',
    category: 'discovery',
    title: 'Google History Timeline',
    subtitle: 'Virtual Discovery Experience · 1998–Present',
    description:
      'Trace the journey from a Menlo Park garage and PageRank in 1998 to Android, Chrome, Maps, Tensor, Gemini AI, and the opening of Gradient Canopy in Mountain View.',
    zone: 'entrance',
    position: [-6.4, 1.5, 14.5],
    accentColor: '#4285F4',
    facts: [
      'Interactive virtual exhibit—distinct from the physical campus architecture.',
    ],
  },
  'doodles-archive': {
    id: 'doodles-archive',
    category: 'discovery',
    title: 'Google Doodles Gallery',
    subtitle: 'Virtual Discovery Experience · Interactive Archive',
    description:
      'Browse beloved Google Doodles celebrating inventors, artists, global holidays, and playful playable mini-experiences crafted by the Doodle team.',
    zone: 'entrance',
    position: [6.4, 1.5, 14.5],
    accentColor: '#EA4335',
    facts: [
      'Over 5,000 Doodles have appeared on the Google homepage since the first Burning Man stick figure in 1998.',
    ],
  },
  'chrome-dino': {
    id: 'chrome-dino',
    category: 'discovery',
    title: 'Chrome Dinosaur Arcade',
    subtitle: 'Virtual Discovery Experience · Playable Mini-Game',
    description:
      'Step up to the retro-modern arcade cabinet and play the iconic Chrome T-Rex Runner right inside the Visitor Experience!',
    zone: 'entrance',
    position: [-6.4, 1.4, 5.2],
    accentColor: '#34A853',
    facts: [
      'Created in 2014 by Chrome UX designers Sebastien Gabriel, Alan Bettes, and Edward Jung.',
    ],
  },
  'gemini-demo': {
    id: 'gemini-demo',
    category: 'discovery',
    title: 'Gemini AI Interactive Pedestal',
    subtitle: 'Virtual Discovery Experience · Multimodal AI Demo',
    description:
      'Explore simulated multimodal Gemini prompts—from planning a Mountain View art walk to explaining Gradient Canopy’s dragonscale solar engineering.',
    zone: 'entrance',
    position: [0, 1.5, 6.8],
    accentColor: '#4285F4',
    facts: [
      'Represented by a glowing floating four-point Gemini prism in the sunlit central atrium.',
    ],
  },
  'android-mascot': {
    id: 'android-mascot',
    category: 'discovery',
    title: 'Android Bugdroid Showcase',
    subtitle: 'Virtual Discovery Experience · Mascot & Dessert History',
    description:
      'Customize the iconic 3D Android Bugdroid mascot and revisit the sweet history of Android releases from Cupcake and KitKat to Upside Down Cake.',
    zone: 'entrance',
    position: [6.4, 1.4, 5.2],
    accentColor: '#34A853',
    facts: [
      'Designed by Irina Blok in 2007 and refreshed as a lively 3D Bot in 2023.',
    ],
  },
};

export const INDOOR_EASTER_EGGS: InteractiveTarget[] = [
  {
    id: 'egg-store-pixel',
    category: 'easter-egg',
    title: 'Golden Pixel Easter Egg',
    subtitle: 'Hidden Collectible (1 of 3 Indoors)',
    description:
      'You spotted a Google-colored Easter egg tucked along the curved oak spine of the Google Store!',
    zone: 'store',
    position: [-30.2, 0.55, -11.6],
    accentColor: '#4285F4',
  },
  {
    id: 'egg-cafe-espresso',
    category: 'easter-egg',
    title: 'Barista’s Secret Egg',
    subtitle: 'Hidden Collectible (2 of 3 Indoors)',
    description:
      'Hidden beside a sunlit planter on the Café @ Mountain View outdoor patio—good eye!',
    zone: 'cafe',
    position: [42.2, 0.65, 11.4],
    accentColor: '#FBBC04',
  },
  {
    id: 'egg-huddle-terrazzo',
    category: 'easter-egg',
    title: 'Huddle Acoustic Egg',
    subtitle: 'Hidden Collectible (3 of 3 Indoors)',
    description:
      'Tucked neatly near the oak acoustic slats in the northeast corner of The Huddle!',
    zone: 'huddle',
    position: [11.8, 0.55, -28.2],
    accentColor: '#34A853',
  },
];

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (cached for crisp interiors with zero external assets)
// ---------------------------------------------------------------------------

const interiorTextureCache = new Map<string, THREE.CanvasTexture>();

function makeCachedTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const existing = interiorTextureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  interiorTextureCache.set(key, tex);
  return tex;
}

export function getMuralTexture(
  muralId:
    | 'mural-farm-to-table'
    | 'mural-the-optimist'
    | 'mural-woven-abstractions'
    | 'mural-regional-stories'
): THREE.CanvasTexture {
  return makeCachedTexture(muralId, 1024, 512, (ctx, w, h) => {
    if (muralId === 'mural-farm-to-table') {
      // Vibrant California landscape & agriculture illustration
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
      sky.addColorStop(0, '#4285F4');
      sky.addColorStop(0.55, '#89C4F4');
      sky.addColorStop(1, '#FCE3B4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Golden California sun
      ctx.fillStyle = '#FBBC04';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.24, 64, 0, Math.PI * 2);
      ctx.fill();

      // Rolling Santa Clara Valley hills
      const hills = [
        { y: 0.48, amp: 45, color: '#6FA86B' },
        { y: 0.62, amp: 36, color: '#34A853' },
        { y: 0.76, amp: 28, color: '#E8B85C' },
      ];
      hills.forEach((hill, idx) => {
        ctx.fillStyle = hill.color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 24) {
          const y =
            h * hill.y +
            Math.sin((x / w) * Math.PI * (2 + idx * 0.7) + idx * 1.3) * hill.amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      });

      // Winding farm road & California poppies
      ctx.strokeStyle = '#F7F1E1';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h);
      ctx.bezierCurveTo(w * 0.35, h * 0.75, w * 0.55, h * 0.68, w * 0.72, h * 0.55);
      ctx.stroke();

      // Citrus trees & poppies
      for (let i = 0; i < 16; i++) {
        const tx = 60 + i * 60;
        const ty = h * 0.58 + (i % 3) * 32;
        ctx.fillStyle = '#2A6B3F';
        ctx.beginPath();
        ctx.arc(tx, ty, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F28C18';
        ctx.beginPath();
        ctx.arc(tx - 6, ty - 4, 5, 0, Math.PI * 2);
        ctx.arc(tx + 7, ty + 3, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (muralId === 'mural-the-optimist') {
      // Kelly Ording inspired: architectural geometric linework over watercolor botanicals
      ctx.fillStyle = '#F4EFE6';
      ctx.fillRect(0, 0, w, h);

      // Soft watercolor blobs in terracotta, indigo, sage
      const washes = [
        { x: 220, y: 240, r: 190, c: 'rgba(214, 108, 76, 0.34)' },
        { x: 520, y: 260, r: 220, c: 'rgba(66, 98, 152, 0.28)' },
        { x: 810, y: 230, r: 185, c: 'rgba(116, 156, 126, 0.36)' },
        { x: 370, y: 360, r: 150, c: 'rgba(235, 178, 92, 0.32)' },
      ];
      washes.forEach((b) => {
        const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r);
        g.addColorStop(0, b.c);
        g.addColorStop(1, 'rgba(244,239,230,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Crisp concentric arcs & geometric architectural lines
      ctx.strokeStyle = '#2B3A55';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 7; i++) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, i * 48, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#C75B39';
      ctx.lineWidth = 2.5;
      for (let x = 80; x < w; x += 96) {
        ctx.beginPath();
        ctx.moveTo(x, 40);
        ctx.lineTo(x + 120, h - 40);
        ctx.stroke();
      }
    } else if (muralId === 'mural-woven-abstractions') {
      // Miguel Arzabe inspired: energetic colorful woven geometric tapestry
      ctx.fillStyle = '#1E2430';
      ctx.fillRect(0, 0, w, h);

      const palette = ['#4285F4', '#EA4335', '#FBBC04', '#34A853', '#F28C18', '#F4EFE6', '#9C4DFF'];
      const cell = 32;
      for (let row = 0; row < h / cell; row++) {
        for (let col = 0; col < w / cell; col++) {
          const idx = (row * 3 + col * 5) % palette.length;
          ctx.fillStyle = palette[idx];
          if ((row + col) % 2 === 0) {
            ctx.fillRect(col * cell + 2, row * cell + 5, cell - 4, cell - 10);
          } else {
            ctx.fillRect(col * cell + 5, row * cell + 2, cell - 10, cell - 4);
          }
          // Subtle diagonal weave accent
          if ((row + col) % 4 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath();
            ctx.moveTo(col * cell, row * cell);
            ctx.lineTo((col + 1) * cell, row * cell);
            ctx.lineTo(col * cell, (row + 1) * cell);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    } else {
      // Angelica Trimble-Yanu inspired: Regional Stories textile & ecological narrative
      ctx.fillStyle = '#EFE6D5';
      ctx.fillRect(0, 0, w, h);

      // Horizontal narrative bands
      const bands = ['#3D5A80', '#D97B48', '#4F7759', '#E0B15C'];
      bands.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(0, 32 + i * 116, w, 86);
      });

      // Diamond textile motifs & stylized oak leaves
      for (let i = 0; i < 12; i++) {
        const cx = 48 + i * 86;
        ctx.fillStyle = '#F7F2E8';
        ctx.beginPath();
        ctx.moveTo(cx, 140);
        ctx.lineTo(cx + 34, 256);
        ctx.lineTo(cx, 372);
        ctx.lineTo(cx - 34, 256);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = i % 2 === 0 ? '#EA4335' : '#4285F4';
        ctx.beginPath();
        ctx.moveTo(cx, 196);
        ctx.lineTo(cx + 16, 256);
        ctx.lineTo(cx, 316);
        ctx.lineTo(cx - 16, 256);
        ctx.closePath();
        ctx.fill();
      }
    }
  });
}

export function getCafeMenuBoardTexture(): THREE.CanvasTexture {
  return makeCachedTexture('cafe-menu-board', 1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1E2328';
    ctx.fillRect(0, 0, w, h);

    // Warm brass border
    ctx.strokeStyle = '#D4B48C';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // Header
    ctx.fillStyle = '#FBBC04';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText('CAFÉ @ MOUNTAIN VIEW', 48, 76);

    ctx.fillStyle = '#9AA0A6';
    ctx.font = '22px sans-serif';
    ctx.fillText('SEASONAL CALIFORNIA FARE · ZERO-WASTE ESPRESSO BAR', 48, 112);

    // Left column: Coffee & Specials
    ctx.fillStyle = '#4285F4';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('COFFEE & HOUSE SPECIALS', 48, 174);

    const leftItems = [
      ['The Engineer (Signature)', '$6.25'],
      ['Lavender Lemonade', '$5.25'],
      ['Oat Milk Cortado / Latte', '$5.50'],
      ['Artisan Cold Brew', '$4.75'],
      ['Organic Loose-Leaf Tea', '$4.50'],
    ];
    ctx.font = '22px sans-serif';
    leftItems.forEach(([name, price], i) => {
      const y = 218 + i * 48;
      ctx.fillStyle = '#F1F3F4';
      ctx.fillText(name, 48, y);
      ctx.fillStyle = '#FBBC04';
      ctx.fillText(price, 390, y);
    });

    // Right column: Kitchen & Pastries
    ctx.fillStyle = '#34A853';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('ALL-DAY KITCHEN & PASTRIES', 520, 174);

    const rightItems = [
      ['All-Day Egg Sandwich', '$12.00'],
      ['Seasonal Avocado Toast', '$11.00'],
      ['Little Gem Caesar Salad', '$14.00'],
      ['Bayshore Harvest Bowl', '$15.00'],
      ['House Chocolate Chip Cookie', '$4.50'],
    ];
    ctx.font = '22px sans-serif';
    rightItems.forEach(([name, price], i) => {
      const y = 218 + i * 48;
      ctx.fillStyle = '#F1F3F4';
      ctx.fillText(name, 520, y);
      ctx.fillStyle = '#FBBC04';
      ctx.fillText(price, 890, y);
    });

    // Footer click hint
    ctx.fillStyle = '#D4B48C';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('CLICK MENU BOARD TO CUSTOMIZE & PLACE A SIMULATED ORDER', 48, 474);
  });
}

export function getHuddleScreenTexture(): THREE.CanvasTexture {
  return makeCachedTexture('huddle-screen', 1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#131A2A');
    grad.addColorStop(0.55, '#1D2B44');
    grad.addColorStop(1, '#1A2D28');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Google 4-color accent bar
    const cols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(48 + i * 74, 42, 62, 10);
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText('THE HUDDLE', 48, 122);

    ctx.fillStyle = '#AECBFA';
    ctx.font = '26px sans-serif';
    ctx.fillText('Mountain View Community & Event Space · Gradient Canopy', 48, 164);

    // Event cards
    const events = [
      { title: 'AI & Gemini Community Workshop', meta: 'Recurring · Open to Public', color: '#4285F4' },
      { title: 'Bay Area Makers & Design Talk', meta: 'Recurring · With San José Made', color: '#EA4335' },
      { title: 'Sustainability & Native Ecology', meta: 'Recurring · Dragonscale Tour', color: '#34A853' },
    ];
    events.forEach((ev, i) => {
      const y = 212 + i * 78;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(48, y, w - 96, 62);
      ctx.fillStyle = ev.color;
      ctx.fillRect(48, y, 10, 62);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(ev.title, 76, y + 30);
      ctx.fillStyle = '#BDC1C6';
      ctx.font = '18px sans-serif';
      ctx.fillText(ev.meta, 76, y + 52);
    });

    ctx.fillStyle = '#FBBC04';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('CLICK SCREEN FOR SLIDES & COMMUNITY SCHEDULE', 48, 476);
  });
}

export function getSignTexture(
  key: string,
  title: string,
  subtitle: string,
  accent: string,
  darkBg = false
): THREE.CanvasTexture {
  return makeCachedTexture(`sign-${key}`, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = darkBg ? '#1B2028' : '#F8F6F1';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 18);

    ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.16)' : 'rgba(30,30,30,0.12)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.fillStyle = darkBg ? '#FFFFFF' : '#202124';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 118);

    ctx.fillStyle = darkBg ? '#BDC1C6' : '#5F6368';
    ctx.font = '22px sans-serif';
    ctx.fillText(subtitle, w / 2, 166);

    // 4-color dots
    const dots = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w / 2 - 36 + i * 24, 214, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}
