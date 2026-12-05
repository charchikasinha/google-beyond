/**
 * Grounded reference catalog data for the Google Visitor Experience at Gradient Canopy.
 * Sourced from docs/REFERENCE_SPEC.md.
 */

export interface ProductSwatch {
  name: string;
  hex: string;
  accentHex?: string;
}

export interface StoreProduct {
  id: 'pixel-9-pro' | 'pixel-9' | 'pixel-watch-3' | 'pixel-buds-pro-2' | 'nest-thermostat' | 'nest-hub';
  name: string;
  tagline: string;
  price: string;
  category: string;
  description: string;
  swatches: ProductSwatch[];
  specs: Array<{ label: string; value: string }>;
  demoType: 'pixel-camera' | 'watch-fitness' | 'buds-anc' | 'nest-dial' | 'nest-hub';
}

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'pixel-9-pro',
    name: 'Pixel 9 Pro',
    tagline: 'Pro camera. Pro performance. Gemini built in.',
    price: '$999 (128 GB)',
    category: 'Smartphones',
    description:
      'Engineered with Google Tensor G4 and a Triple Pro Camera system in a silky matte glass finish with a sculpted polished camera bar.',
    swatches: [
      { name: 'Porcelain', hex: '#F2EFE9', accentHex: '#D8D3C9' },
      { name: 'Rose Quartz', hex: '#E7C6C8', accentHex: '#CFA6A9' },
      { name: 'Hazel', hex: '#767C74', accentHex: '#5E645C' },
      { name: 'Obsidian', hex: '#202124', accentHex: '#3C4043' },
    ],
    specs: [
      { label: 'Display', value: '6.3" Super Actua LTPO OLED (3,000 nits)' },
      { label: 'Processor', value: 'Google Tensor G4 + Titan M2' },
      { label: 'Memory', value: '16 GB RAM' },
      { label: 'Rear Cameras', value: '50 MP main · 48 MP ultrawide macro · 48 MP 5× telephoto' },
      { label: 'Front Camera', value: '42 MP Dual PD with autofocus' },
      { label: 'Battery', value: '4,700 mAh · Fast & wireless charging' },
    ],
    demoType: 'pixel-camera',
  },
  {
    id: 'pixel-9',
    name: 'Pixel 9',
    tagline: 'A phone full of firsts, powered by Tensor G4.',
    price: '$799 (128 GB)',
    category: 'Smartphones',
    description:
      'Brilliant 6.3" Actua display, advanced dual rear camera with Macro Focus, and built-in Gemini AI assistance.',
    swatches: [
      { name: 'Peony', hex: '#E87EA1', accentHex: '#CE6286' },
      { name: 'Wintergreen', hex: '#B7D6C4', accentHex: '#92B8A3' },
      { name: 'Porcelain', hex: '#F2EFE9', accentHex: '#D8D3C9' },
      { name: 'Obsidian', hex: '#202124', accentHex: '#3C4043' },
    ],
    specs: [
      { label: 'Display', value: '6.3" Actua OLED (120 Hz)' },
      { label: 'Processor', value: 'Google Tensor G4' },
      { label: 'Memory', value: '12 GB RAM' },
      { label: 'Cameras', value: '50 MP Octa PD main · 48 MP ultrawide' },
      { label: 'Durability', value: 'IP68 water & dust resistance' },
    ],
    demoType: 'pixel-camera',
  },
  {
    id: 'pixel-watch-3',
    name: 'Pixel Watch 3',
    tagline: 'Designed for performance. Built with Fitbit.',
    price: '$349 (41 mm) / $399 (45 mm)',
    category: 'Wearables',
    description:
      'Domed Actua display with 2,000 nits peak brightness, 16% smaller bezels, advanced Fitbit Cardio Load tracking, and Loss of Pulse Detection.',
    swatches: [
      { name: 'Matte Black / Obsidian', hex: '#202124', accentHex: '#3C4043' },
      { name: 'Polished Silver / Porcelain', hex: '#E5E7EB', accentHex: '#F2EFE9' },
      { name: 'Polished Silver / Rose Quartz', hex: '#E7C6C8', accentHex: '#D5D8DC' },
      { name: 'Champagne Gold / Hazel', hex: '#C9B182', accentHex: '#767C74' },
    ],
    specs: [
      { label: 'Display', value: 'Actua AMOLED (2,000 nits, 1–60 Hz)' },
      { label: 'Sizes', value: '41 mm and 45 mm domed glass' },
      { label: 'Battery', value: '24h always-on · 36h Battery Saver' },
      { label: 'Health', value: 'Fitbit Cardio Load, Readiness & Loss of Pulse' },
      { label: 'Water Rating', value: '5 ATM / IP68' },
    ],
    demoType: 'watch-fitness',
  },
  {
    id: 'pixel-buds-pro-2',
    name: 'Pixel Buds Pro 2',
    tagline: 'Light ears ahead with Google Tensor A1.',
    price: '$229',
    category: 'Audio',
    description:
      '27% smaller and engineered with the custom Tensor A1 audio chip for Silent Seal 2.0 Active Noise Cancellation and twist-to-adjust stabilizers.',
    swatches: [
      { name: 'Porcelain', hex: '#F2EFE9', accentHex: '#E0DCD3' },
      { name: 'Hazel', hex: '#767C74', accentHex: '#5D635B' },
      { name: 'Wintergreen', hex: '#B7D6C4', accentHex: '#92B7A1' },
      { name: 'Peony', hex: '#E87EA1', accentHex: '#CE6286' },
    ],
    specs: [
      { label: 'Chip', value: 'Google Tensor A1' },
      { label: 'ANC', value: 'Silent Seal 2.0 (2× stronger cancellation)' },
      { label: 'Fit', value: '27% smaller · Twist-to-adjust stabilizer' },
      { label: 'Battery', value: '8h with ANC · 30h total with charging case' },
      { label: 'AI', value: 'Hands-free Gemini Live ready' },
    ],
    demoType: 'buds-anc',
  },
  {
    id: 'nest-thermostat',
    name: 'Nest Learning Thermostat (4th Gen)',
    tagline: 'A masterpiece of intelligence and energy savings.',
    price: '$279',
    category: 'Smart Home',
    description:
      'Sleek domed borderless crystal display with Soli presence radar, AI Smart Schedule, System Health Monitor, and Nest Temperature Sensor (2nd gen).',
    swatches: [
      { name: 'Polished Silver', hex: '#D6D8DC', accentHex: '#A6ACB5' },
      { name: 'Polished Obsidian', hex: '#2B2D30', accentHex: '#181A1C' },
      { name: 'Polished Gold', hex: '#C9B182', accentHex: '#A88E5B' },
    ],
    specs: [
      { label: 'Display', value: '2.7" domed borderless LCD with Dynamic Farsight' },
      { label: 'Sensors', value: 'Soli radar, temperature, humidity, ambient light' },
      { label: 'Intelligence', value: 'AI Smart Schedule & System Health Monitor' },
      { label: 'Included', value: 'Nest Temperature Sensor (2nd gen)' },
      { label: 'Connectivity', value: 'Matter certified · Wi-Fi' },
    ],
    demoType: 'nest-dial',
  },
  {
    id: 'nest-hub',
    name: 'Nest Hub (2nd Gen)',
    tagline: 'The center of your helpful home.',
    price: '$99',
    category: 'Smart Home',
    description:
      '7-inch smart display with Sleep Sensing powered by Soli radar, Matter and Thread smart home hub, and rich full-range audio.',
    swatches: [
      { name: 'Chalk', hex: '#EFECE6', accentHex: '#D8D3C9' },
      { name: 'Charcoal', hex: '#3C4043', accentHex: '#202124' },
      { name: 'Sand', hex: '#DFC7B9', accentHex: '#C4A899' },
      { name: 'Mist', hex: '#C5D4DB', accentHex: '#A2B8C2' },
    ],
    specs: [
      { label: 'Display', value: '7" touchscreen (1024 × 600)' },
      { label: 'Sensing', value: 'Soli radar Sleep Sensing & Quick Gestures' },
      { label: 'Smart Home', value: 'Built-in Matter & Thread border router' },
      { label: 'Audio', value: 'Full-range speaker with 50% more bass' },
    ],
    demoType: 'nest-hub',
  },
];

export interface MerchItem {
  id: string;
  name: string;
  price: number;
  tag: string;
  color: string;
  description: string;
}

export const GOOGLE_MERCH_ITEMS: MerchItem[] = [
  {
    id: 'merch-tee',
    name: 'Mountain View / Gradient Canopy Graphic Tee',
    price: 32,
    tag: 'Campus Exclusive',
    color: '#4285F4',
    description: '100% organic cotton tee celebrating the iconic dragonscale solar roof.',
  },
  {
    id: 'merch-tote',
    name: 'Google Primary-Color Canvas Tote Bag',
    price: 24,
    tag: 'Bestseller',
    color: '#34A853',
    description: 'Heavyweight recycled canvas tote with four-color architectural accents.',
  },
  {
    id: 'merch-android',
    name: 'Android Bugdroid Collectible Figurine',
    price: 18,
    tag: 'Collectible',
    color: '#3DDC84',
    description: 'Mountain View Visitor Experience edition vinyl collectible.',
  },
  {
    id: 'merch-mug',
    name: 'Ceramic Campus Mug',
    price: 22,
    tag: 'Café Inspired',
    color: '#EA4335',
    description: 'Speckled stoneware mug inspired by Café @ Mountain View.',
  },
  {
    id: 'merch-notebook',
    name: 'Recycled Field Notebook',
    price: 16,
    tag: 'Eco-Friendly',
    color: '#FBBC04',
    description: 'FSC-certified dot-grid notebook featuring Bay Area biome illustrations.',
  },
];

export interface CafeItem {
  id: string;
  name: string;
  category: 'Breakfast & All-Day' | 'Salads & Bowls' | 'Sandwiches & Bites' | 'Pastries' | 'Coffee & Drinks';
  price: number;
  description: string;
  tag?: string;
  customizable?: boolean;
}

export const CAFE_MENU_DATA: CafeItem[] = [
  {
    id: 'egg-sandwich',
    name: 'All-Day Egg Sandwich',
    category: 'Breakfast & All-Day',
    price: 12.0,
    description: 'Sourdough English muffin, spiced bacon, white cheddar, cage-free egg, avocado aioli.',
    tag: 'Signature',
  },
  {
    id: 'avocado-toast',
    name: 'Seasonal Avocado Toast',
    category: 'Breakfast & All-Day',
    price: 11.0,
    description: 'Acme levain bread, smashed California avocado, heirloom radish, microgreens, flaky sea salt.',
    tag: 'Plant-Forward',
  },
  {
    id: 'little-gem-caesar',
    name: 'Little Gem Caesar Salad',
    category: 'Salads & Bowls',
    price: 14.0,
    description: 'Crisp little gem lettuce, aged parmesan crisp, sourdough croutons, optional roasted chicken.',
    tag: 'Local Greens',
  },
  {
    id: 'bayshore-bowl',
    name: 'Bayshore Harvest Bowl',
    category: 'Salads & Bowls',
    price: 15.0,
    description: 'Local greens, roasted seasonal squash, toasted pepitas, orchard fruit, bright citrus vinaigrette.',
    tag: 'Zero-Waste Kitchen',
  },
  {
    id: 'turkey-club',
    name: 'California Turkey Club',
    category: 'Sandwiches & Bites',
    price: 15.0,
    description: 'Roasted turkey breast, applewood bacon, avocado, heirloom tomato on Acme bakery bread.',
  },
  {
    id: 'porchetta-melt',
    name: 'Grilled Steak / Porchetta Melt',
    category: 'Sandwiches & Bites',
    price: 16.0,
    description: 'Caramelized sweet onions, melted provolone, bright herb salsa verde on toasted sourdough.',
    tag: 'Chef Special',
  },
  {
    id: 'market-veg-hummus',
    name: 'Roasted Market Vegetables & Herbed Hummus',
    category: 'Sandwiches & Bites',
    price: 9.0,
    description: 'Seasonal Bay Area roasted vegetables paired with house-whipped herbed hummus.',
    tag: 'Shareable',
  },
  {
    id: 'choc-chip-cookie',
    name: 'House-Baked Chocolate Chip Cookie',
    category: 'Pastries',
    price: 4.5,
    description: 'Warm brown-butter cookie with dark chocolate chunks and sea salt.',
  },
  {
    id: 'berries-cupcake',
    name: 'Red Velvet / Berries & Cream Cupcake',
    category: 'Pastries',
    price: 5.5,
    description: 'Small-batch frosted bakery cupcake topped with seasonal California berries.',
  },
  {
    id: 'tiramisu-slice',
    name: 'Tiramisu Cake Slice',
    category: 'Pastries',
    price: 7.5,
    description: 'Espresso-soaked sponge layered with whipped mascarpone and cocoa.',
  },
  {
    id: 'morning-croissant',
    name: 'Morning Butter Croissant',
    category: 'Pastries',
    price: 5.0,
    description: 'Flaky, golden laminated pastry baked fresh each morning.',
  },
  {
    id: 'the-engineer',
    name: 'The Engineer',
    category: 'Coffee & Drinks',
    price: 6.25,
    description: 'House signature double espresso with brown sugar & warm spiced specialty latte.',
    tag: 'House Favorite',
    customizable: true,
  },
  {
    id: 'lavender-lemonade',
    name: 'Lavender Lemonade',
    category: 'Coffee & Drinks',
    price: 5.25,
    description: 'House-infused California botanical lavender & fresh Meyer lemon refresher.',
    tag: 'Botanical',
    customizable: true,
  },
  {
    id: 'oat-milk-latte',
    name: 'Artisan Oat Milk Latte',
    category: 'Coffee & Drinks',
    price: 5.75,
    description: 'Locally roasted single-origin espresso steamed with creamy barista oat milk.',
    customizable: true,
  },
  {
    id: 'ceremonial-matcha',
    name: 'Ceremonial Matcha Latte',
    category: 'Coffee & Drinks',
    price: 5.75,
    description: 'Stone-ground Uji ceremonial matcha whisked to order, iced or hot.',
    customizable: true,
  },
  {
    id: 'cold-brew',
    name: 'Bayshore Cold Brew',
    category: 'Coffee & Drinks',
    price: 4.75,
    description: '18-hour slow-steeped craft cold brew with cocoa and caramel notes.',
    customizable: true,
  },
  {
    id: 'organic-tea',
    name: 'Organic Loose-Leaf Tea / Hot Chocolate',
    category: 'Coffee & Drinks',
    price: 4.5,
    description: 'Curated organic botanical teas or rich single-origin hot chocolate.',
    customizable: true,
  },
];

export interface ArtworkRecord {
  id: string;
  title: string;
  artist: string;
  year: string;
  location: string;
  placementType: 'Outdoor Sculpture · Burning Man Project' | 'Indoor Mural · Artist in Residence';
  material: string;
  dimensions: string;
  accentColor: string;
  story: string;
  highlights: string[];
}

export const ARTWORK_CATALOG: ArtworkRecord[] = [
  {
    id: 'the-orb',
    title: 'The Orb',
    artist: 'Marc Fornes / THEVERYMANY',
    year: '2023',
    location: 'Central-West Outdoor Art Plaza (across Joaquin Rd from Google Store)',
    placementType: 'Outdoor Sculpture · Burning Man Project',
    material: '3 mm matte-white self-supporting aluminum (6,441 panels, 217,847 rivets)',
    dimensions: '10 m (33 ft) tall × ~26 m span',
    accentColor: '#4285F4',
    story:
      'The largest artwork on the plaza, demonstrating computational structural morphology—achieving monumental strength through ultra-thin, doubly curved geometry rather than heavy beams. Visitors can walk directly underneath its perforated coral-like vaults and look up through circular sky roundels.',
    highlights: [
      '6,441 unique flat aluminum panels hand-joined with 217,847 rivets',
      'ILFI Living Building Challenge Red List Free (non-toxic materials)',
      'Casts intricate dappled geometric shadows by day and glows softly at night',
    ],
  },
  {
    id: 'halo',
    title: 'Halo',
    artist: 'SOFTlab',
    year: '2023',
    location: 'Southeast Landscaped Grassy Knoll (across Joaquin Rd from Café Patio)',
    placementType: 'Outdoor Sculpture · Burning Man Project',
    material: 'Anodized aluminum vertical slats, stainless steel frame, dichroic acrylic dome & LEDs',
    dimensions: '~9 m tall × ~7 m diameter',
    accentColor: '#EA4335',
    story:
      'A meditative civic pavilion designed to frame views of the California sky and celebrate shifting light. Thin-film optical interference in its faceted dichroic interior shifts across warm oranges, yellows, and greens in sunlight, and transitions to luminous blues and purples at night.',
    highlights: [
      'Dichroic acrylic uses thin-film optical interference like soap bubbles',
      'Curated with the Burning Man Project after Mountain View workshops',
      'Elevated on a native-planted knoll near the Café Patio',
    ],
  },
  {
    id: 'go',
    title: 'Go',
    artist: 'Hou de Sousa',
    year: '2023',
    location: 'North-West Plaza Social Zone',
    placementType: 'Outdoor Sculpture · Burning Man Project',
    material: 'Ribbed steel arches & 600 rotatable double-sided charred wood / white marble discs',
    dimensions: '2.6 m (8.5 ft) tall × 5.5 m diameter',
    accentColor: '#34A853',
    story:
      'Inspired by Go, the world’s oldest board game (4,000+ years old). Visitors physically flip 600 double-sided black-and-white discs to co-create living mosaic patterns and uncover inscribed questions—playful to profound—echoing the spirit of curiosity behind Google Search.',
    highlights: [
      '600 tactile flip-discs with contrasting dark charred wood and white stone faces',
      'Inscribed with community questions inspired by curiosity and discovery',
      'Meets zero-waste & LBC Red List Free sustainability criteria',
    ],
  },
  {
    id: 'curious',
    title: 'Curious',
    artist: 'Mr & Mrs Ferguson Art (Lisa & Kevin Ferguson)',
    year: '2023',
    location: 'North Plaza Garden Edge (near Google Store)',
    placementType: 'Outdoor Sculpture · Burning Man Project',
    material: '160,000+ individual copper pennies over steel & hand-carved concrete, blown-glass eyes',
    dimensions: '2.7 m (9 ft) tall life-sized California grizzly',
    accentColor: '#B87333',
    story:
      'Celebrating the California state animal and the joy of curiosity, this towering grizzly bear is clad in over 160,000 individual copper pennies that shimmer like textured fur in the Mountain View sun.',
    highlights: [
      'Over 160,000 copper pennies hand-applied to create organic fur texture',
      'Features custom blown-glass eyes and a hammered dark steel nose',
      'Beloved photo landmark along the Google Store approach',
    ],
  },
  {
    id: 'rockspinner',
    title: 'Rockspinner',
    artist: 'Zachary Coffin',
    year: '2023',
    location: 'Central-South Plaza Walkway',
    placementType: 'Outdoor Sculpture · Burning Man Project',
    material: 'Multi-ton Sierra granite boulder on precision stainless-steel ball-bearing pivot',
    dimensions: '2.4 m tall × 2.2 m wide',
    accentColor: '#8A857C',
    story:
      'A multi-ton Sierra granite boulder poised effortlessly on a low-friction industrial ball-bearing pivot. Despite its immense geological mass, a single fingertip can set the boulder spinning smoothly.',
    highlights: [
      'Celebrates 19th-century precision ball-bearing engineering',
      'Interactive kinetic sculpture—spin it gently in 3D!',
      'Raw speckled California Sierra granite',
    ],
  },
  {
    id: 'quantum-meditation-ii',
    title: 'Quantum Meditation II',
    artist: 'Julian Voss-Andreae',
    year: '2023',
    location: 'Western Art Walk & Garden Approach',
    placementType: 'Outdoor Sculpture · Burning Man Project',
    material: '~40 parallel vertical slices of mirror-polished stainless steel',
    dimensions: '2.5 m tall seated figure',
    accentColor: '#607D8B',
    story:
      'Informed by the artist’s background in quantum physics, this serene meditating figure is sliced into thin parallel mirror-steel planes. From oblique angles it appears solid; walk directly in front of it and the sculpture dramatically dissolves into the surrounding oak landscape.',
    highlights: [
      'Explores wave-particle duality and how observation shapes perception',
      'Mirror-polished stainless steel reflects shifting sky and foliage',
      'Optical disappearance effect as you walk around the sculpture',
    ],
  },
  {
    id: 'farm-to-table',
    title: 'Farm to Table Roadtrip',
    artist: 'John Patrick Thomas',
    year: '2023',
    location: 'Café @ Mountain View (Main Dining Feature Wall)',
    placementType: 'Indoor Mural · Artist in Residence',
    material: 'Large-scale architectural wall mural',
    dimensions: 'Full dining wall expanse',
    accentColor: '#34A853',
    story:
      'A vibrant illustrative California landscape celebrating local Bay Area agriculture, coastal flora, wildlife, and the sustainable farm-to-table purveyors behind Café @ Mountain View.',
    highlights: [
      'Commissioned via Google Artist in Residence Program',
      'Echoes the four Bay Area biomes: Ocean, Bay, Redwood, Foothills',
    ],
  },
  {
    id: 'the-optimist',
    title: 'The Optimist',
    artist: 'Kelly Ording',
    year: '2023',
    location: 'The Huddle (Community Wall)',
    placementType: 'Indoor Mural · Artist in Residence',
    material: 'Architectural geometric linework over organic botanical washes',
    dimensions: 'Community feature wall',
    accentColor: '#FBBC04',
    story:
      'Crisp architectural geometry layered over flowing watercolor-like botanical forms in warm terracotta, indigo, and sage—capturing the optimistic interplay between human design and nature.',
    highlights: [
      'Bay Area artist Kelly Ording',
      'Anchors the warm, civic living-room atmosphere of The Huddle',
    ],
  },
  {
    id: 'woven-abstractions',
    title: 'Bay Area Woven Abstractions',
    artist: 'Miguel Arzabe',
    year: '2023',
    location: 'Pop-Up Shop / Interior Passageway',
    placementType: 'Indoor Mural · Artist in Residence',
    material: 'Colorful woven & geometric abstract composition',
    dimensions: 'Gallery corridor installation',
    accentColor: '#EA4335',
    story:
      'Energetic woven geometric compositions inspired by Andean textile traditions and Bay Area cultural vibrancy, connecting visitors moving between the Google Store, Pop-Up Shop, and The Huddle.',
    highlights: [
      'Celebrates craft, pattern, and community interconnection',
      'Part of Google’s Bay Area Artist in Residence collection',
    ],
  },
  {
    id: 'regional-stories',
    title: 'Regional Stories',
    artist: 'Angelica Trimble-Yanu',
    year: '2023',
    location: 'Visitor Lobby / The Huddle',
    placementType: 'Indoor Mural · Artist in Residence',
    material: 'Contemporary textile-inspired regional narrative artwork',
    dimensions: 'Lobby & Huddle transition wall',
    accentColor: '#4285F4',
    story:
      'A contemporary textile-inspired narrative work grounded in local Santa Clara Valley ecology, stewardship, and community storytelling.',
    highlights: [
      'Highlights indigenous and regional Bay Area ecological heritage',
      'Welcomes visitors entering from the Outdoor Plaza',
    ],
  },
];

export interface ArchitectureFact {
  id: string;
  title: string;
  metric: string;
  category: 'Architecture' | 'Sustainability' | 'Ecology' | 'Local Makers';
  accentColor: string;
  summary: string;
  details: string[];
}

export const ARCHITECTURE_FACTS: ArchitectureFact[] = [
  {
    id: 'dragonscale-roof',
    title: 'Dragonscale Solar Canopy',
    metric: '~50,000 BIPV Solar Tiles · ~40% Energy',
    category: 'Architecture',
    accentColor: '#4285F4',
    summary:
      'Co-developed with SunStyle by Bjarke Ingels Group (BIG) & Heatherwick Studio, the undulating silver-gray prismatic solar shingles capture low-angle sunlight without glare.',
    details: [
      '~50,000 interlocking 34.25" × 34.25" textured prismatic glass shingles on Gradient Canopy (~90,000 across Gradient Canopy + Bay View generating ~7 MW)',
      '64 "smile-shaped" clerestory skylights flood the interior with soft, indirect northern daylight',
      'Warm FSC-certified white oak acoustic soffits span 120-foot clear structural bays',
    ],
  },
  {
    id: 'geothermal-electric',
    title: 'All-Electric & Geothermal Piles',
    metric: '100% Electric · Zero On-Site Gas',
    category: 'Sustainability',
    accentColor: '#EA4335',
    summary:
      'Gradient Canopy runs entirely on electricity—powered in part by North America’s largest geothermal pile system beneath the campus.',
    details: [
      'Geothermal piles exchange thermal energy with the earth for ultra-efficient heating & cooling',
      'Eliminates natural gas combustion across kitchens, HVAC, and public spaces',
      'Supports Google’s goal of 24/7 carbon-free energy on every grid where it operates',
    ],
  },
  {
    id: 'net-zero-water',
    title: 'Net-Zero Water Stewardship',
    metric: '100% Non-Potable Water Recycled',
    category: 'Sustainability',
    accentColor: '#4285F4',
    summary:
      'Comprehensive rainwater harvesting and on-site wastewater treatment capture millions of gallons annually.',
    details: [
      'Recycled water serves cooling towers, landscape irrigation, and non-potable plumbing',
      'Permeable plaza paving and bioswales recharge local groundwater naturally',
    ],
  },
  {
    id: 'leed-lbc',
    title: 'LEED Platinum & Red List Free',
    metric: 'LEED-NC v4 Platinum · LBC Materials Petal',
    category: 'Architecture',
    accentColor: '#34A853',
    summary:
      'One of the largest LEED Platinum buildings in the world, certified under the ILFI Living Building Challenge Materials Petal.',
    details: [
      'Thousands of building materials—and all 6 outdoor sculptures—vetted as Red List Free (zero toxic chemicals)',
      'FSC-certified timber used across soffits, Google Store’s 120-ft curved display spine, and seating',
    ],
  },
  {
    id: 'native-ecology',
    title: 'California Oak Woodlands & Pollinators',
    metric: '4+ Acres Restored · >90% Pollinator Flora',
    category: 'Ecology',
    accentColor: '#34A853',
    summary:
      'Over four acres of restored native Silicon Valley habitat surround the plaza and connect to the North Bayshore Green Loop.',
    details: [
      'Hundreds of native Coast Live Oaks, Valley Oaks, California Buckeyes, and Western Sycamores',
      'Over 90% of understory species support native bees, monarch butterflies, and hummingbirds',
      'Features California Golden Poppies, narrowleaf milkweed, coyote mint, and coastal sagebrush',
    ],
  },
  {
    id: 'popup-makers',
    title: 'Pop-Up Shop · MOMENT by San José Made',
    metric: 'Rotating Local Bay Area Makers',
    category: 'Local Makers',
    accentColor: '#FBBC04',
    summary:
      'A zero-barrier brick-and-mortar storefront curated with MOMENT by San José Made, spotlighting Mountain View and Silicon Valley small businesses.',
    details: [
      'Hand-thrown Bay Area ceramics & stoneware',
      'Botanical soy candles & small-batch apothecary goods',
      'Local letterpress stationery, Mountain View prints & hand-sewn textiles',
      'Artisanal Bay Area jams, chocolates, and specialty pantry treats',
    ],
  },
];

export interface HuddleSlide {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  stat: string;
  statLabel: string;
  accent: string;
}

export const HUDDLE_SLIDES: HuddleSlide[] = [
  {
    id: 'slide-1',
    eyebrow: 'Welcome to The Huddle',
    title: 'Mountain View’s Community Living Room',
    body: 'Designed by OFFICEUNTITLED as an open, modular civic gathering space—not a rigid auditorium. Free for public programming and reservable by local nonprofits and community groups.',
    stat: '50–80',
    statLabel: 'Modular Seated Capacity',
    accent: '#4285F4',
  },
  {
    id: 'slide-2',
    eyebrow: 'Architecture Spotlight',
    title: 'Designed by BIG & Heatherwick Studio',
    body: 'Gradient Canopy’s 64 smile-shaped clerestory skylights and ~50,000 dragonscale solar tiles bring soft natural daylight and clean energy directly to the Visitor Experience.',
    stat: '~40%',
    statLabel: 'Electricity from Solar Roof',
    accent: '#34A853',
  },
  {
    id: 'slide-3',
    eyebrow: 'Public Art & Ecology',
    title: 'Burning Man Project × Silicon Valley Nature',
    body: 'Six monumental Red-List-Free outdoor sculptures anchor 4+ acres of restored California oak woodlands, linking Charleston Park and the North Bayshore Green Loop.',
    stat: '6 + 4',
    statLabel: 'Outdoor Sculptures & Indoor Murals',
    accent: '#EA4335',
  },
  {
    id: 'slide-4',
    eyebrow: 'Local Impact',
    title: 'Supporting Bay Area Makers & Learners',
    body: 'From AI & Gemini community workshops to rotating small-business showcases with MOMENT by San José Made, the campus opens its doors to neighbors every day.',
    stat: 'Free',
    statLabel: 'Public Access & Nonprofit Bookings',
    accent: '#FBBC04',
  },
];

export interface HuddleEvent {
  id: string;
  title: string;
  format: string;
  schedule: string;
  host: string;
  type: 'real-recurring' | 'simulated-sample';
  description: string;
  spotsLeft: number;
}

export const HUDDLE_EVENTS: HuddleEvent[] = [
  {
    id: 'ev-gemini-workshop',
    title: 'AI & Gemini Community Workshop',
    format: 'Hands-On Learning',
    schedule: 'Recurring Weekly Series · Saturdays 11:00 AM',
    host: 'Google Community Educators',
    type: 'real-recurring',
    description:
      'Real recurring programming format at The Huddle: practical, beginner-friendly sessions on creative writing, study tips, and everyday productivity with Gemini.',
    spotsLeft: 18,
  },
  {
    id: 'ev-nonprofit-gathering',
    title: 'Mountain View Nonprofit & Civic Meetup',
    format: 'Community Partnership',
    schedule: 'Recurring Monthly Format · 1st Thursdays',
    host: 'Local Bay Area Nonprofits',
    type: 'real-recurring',
    description:
      'The Huddle is reservable free of charge by local Mountain View nonprofits and neighborhood organizations for town halls and collaborative meetups.',
    spotsLeft: 32,
  },
  {
    id: 'ev-arts-crafts',
    title: 'Creative Arts & Botanical Printmaking',
    format: 'Arts & Crafts Class',
    schedule: 'Recurring Weekend Format · Sundays 2:00 PM',
    host: 'San José Made & Local Artists',
    type: 'real-recurring',
    description:
      'Family-friendly hands-on art workshops inspired by native Bay Area flora and the Visitor Experience murals.',
    spotsLeft: 12,
  },
  {
    id: 'ev-sim-architecture-talk',
    title: 'Designing the Dragonscale Canopy: Sustainability Deep Dive',
    format: 'Simulated Sample Event',
    schedule: 'Sample Calendar · Tomorrow 4:30 PM',
    host: 'Campus Sustainability Team (Illustrative)',
    type: 'simulated-sample',
    description:
      'Illustrative sample event demonstrating how talks on geothermal piles, net-zero water, and BIPV solar roofs are hosted in The Huddle.',
    spotsLeft: 24,
  },
  {
    id: 'ev-sim-wellness',
    title: 'Golden Hour Mindfulness & Oak Grove Walk',
    format: 'Simulated Sample Event',
    schedule: 'Sample Calendar · Friday 5:15 PM',
    host: 'North Bayshore Wellness Collective (Illustrative)',
    type: 'simulated-sample',
    description:
      'Illustrative wellness session beginning in The Huddle and concluding with a guided stroll along the pollinator gardens.',
    spotsLeft: 15,
  },
];

export const GOOGLE_HISTORY_MILESTONES = [
  { year: '1998', title: 'Google Founded in Menlo Park', desc: 'Larry Page and Sergey Brin incorporate Google in a Menlo Park garage, launching PageRank search.', color: '#4285F4' },
  { year: '2000', title: 'First Google Doodle Series & AdWords', desc: 'Dennis Hwang creates international Doodles; Google moves toward Mountain View.', color: '#EA4335' },
  { year: '2004', title: 'Googleplex & Gmail Launch', desc: 'Google moves into the Mountain View Googleplex and launches Gmail with 1 GB of free storage.', color: '#FBBC04' },
  { year: '2005', title: 'Google Maps & Google Earth', desc: 'Interactive global mapping and satellite imagery transform how people navigate the world.', color: '#34A853' },
  { year: '2008', title: 'Chrome Browser & First Android Phone', desc: 'Google launches Chrome (with its iconic offline Dino later in 2014) and Android 1.0.', color: '#4285F4' },
  { year: '2016', title: 'Made by Google & First Pixel', desc: 'Google introduces the original Pixel smartphone, Google Home, and Google Assistant.', color: '#EA4335' },
  { year: '2017', title: 'Transformer Architecture Paper', desc: 'Google researchers publish "Attention Is All You Need", sparking the modern generative AI era.', color: '#FBBC04' },
  { year: '2022', title: 'Bay View Opens · All-Electric Milestone', desc: 'Google opens Bay View, its first dragonscale-roofed campus designed with BIG & Heatherwick Studio.', color: '#34A853' },
  { year: '2023', title: 'Google Visitor Experience Opens at Gradient Canopy', desc: 'October 2023: Google opens its first-ever public Visitor Experience, West Coast Google Store, Café @ Mountain View, and Burning Man Project art plaza.', color: '#4285F4' },
  { year: '2024–2026', title: 'Gemini Era & Pixel 9 Pro', desc: 'Multimodal Gemini AI, Tensor G4 hardware, and 24/7 carbon-free energy innovation continue in Mountain View.', color: '#34A853' },
];

export const DOODLES_ARCHIVE = [
  {
    id: 'burning-man-1998',
    year: '1998',
    title: 'Burning Man Stick Figure (The Very First Doodle)',
    story: 'Larry and Sergey placed a stick figure behind the second "o" in Google to let users know they were "out of office" at the Burning Man festival—fittingly, Burning Man Project later curated the sculptures at Gradient Canopy!',
    bg: '#FFF8E1',
    accent: '#FBBC04',
    motif: 'burning-man' as const,
  },
  {
    id: 'pacman-2010',
    year: '2010',
    title: '30th Anniversary of PAC-MAN',
    story: 'Google’s first-ever playable interactive Doodle, faithfully recreating the classic arcade maze right inside the Google logo.',
    bg: '#111827',
    accent: '#FACC15',
    motif: 'pacman' as const,
  },
  {
    id: 'earth-day-2023',
    year: '2023',
    title: 'Earth Day Pollinators & Climate Action',
    story: 'Celebrating biodiversity, native oak habitats, and renewable energy—themes woven directly into Gradient Canopy’s 4+ acres of pollinator gardens.',
    bg: '#E6F4EA',
    accent: '#34A853',
    motif: 'earth' as const,
  },
  {
    id: 'les-paul-2011',
    year: '2011',
    title: 'Les Paul’s 96th Birthday Playable Guitar',
    story: 'A strummable, recordable electric guitar built into the homepage letters that inspired millions of mini-compositions worldwide.',
    bg: '#EEF2FF',
    accent: '#4285F4',
    motif: 'guitar' as const,
  },
  {
    id: 'california-poppy',
    year: '2024',
    title: 'California Native Flora & Solar Canopy',
    story: 'An illustrative tribute to Mountain View’s golden poppies, coastal oaks, and shimmering dragonscale solar roof.',
    bg: '#FFF3E0',
    accent: '#F28C18',
    motif: 'poppy' as const,
  },
];

export const ANDROID_DESSERTS = [
  { version: '1.5', name: 'Cupcake', year: '2009', color: '#F48FB1' },
  { version: '1.6', name: 'Donut', year: '2009', color: '#FFCC80' },
  { version: '2.0', name: 'Eclair', year: '2009', color: '#BCAAA4' },
  { version: '4.4', name: 'KitKat', year: '2013', color: '#EF5350' },
  { version: '5.0', name: 'Lollipop', year: '2014', color: '#42A5F5' },
  { version: '8.0', name: 'Oreo', year: '2017', color: '#546E7A' },
  { version: '9.0', name: 'Pie', year: '2018', color: '#FFA726' },
  { version: '14', name: 'Upside Down Cake', year: '2023', color: '#66BB6A' },
  { version: '15', name: 'Vanilla Ice Cream', year: '2024', color: '#FFE082' },
  { version: '16', name: 'Baklava', year: '2025', color: '#3DDC84' },
];
