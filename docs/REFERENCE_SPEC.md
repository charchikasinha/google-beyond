# Google Visitor Experience at Gradient Canopy — Digital Twin Reference Specification

**Site:** Google Visitor Experience at Gradient Canopy (formerly *Charleston East*)  
**Address:** 2000 N. Shoreline Blvd, Mountain View, CA 94043 (North Bayshore)  
**Opening:** October 2023 (Google's first-ever ground-up public destination & West Coast brick-and-mortar Google Store)  
**Design Credits:**
- **Architecture (Gradient Canopy):** Bjarke Ingels Group (BIG) & Heatherwick Studio (Executive Architect: Adamson Associates; Interior Architecture: HLW International)
- **Visitor Experience Strategy & Interior Concept:** OFFICEUNTITLED (OUx), HLW, Gehl Studio, Aidlin Darling Design (Google Store curved wood fixtures), SPM Design (environmental graphics)
- **Public Art Curation:** Burning Man Project (outdoor interactive sculptures) & Google Artist in Residence Program (indoor murals/artworks)
- **Pop-Up Shop Curation:** MOMENT by San José Made

---

## 1. Gradient Canopy Architecture & Proportions

### 1.1 Overall Scale & Footprint
- **Campus Site Area:** 18 acres (4+ acres restored native habitat & public greenways)
- **Building Gross Floor Area:** ~595,000 sq ft (~55,277 sq m)
- **Public Visitor Experience Footprint:** ~10,000+ sq ft interior ground-floor public zone + expansive western Outdoor Plaza & Café Patio
- **Height & Form:** Low-slung, sweeping hangar-like pavilion (2 main levels + sunken courtyard zones; peak canopy ridge ~18–22 m / 60–72 ft, eaves sweeping down to ~6–8 m / 20–26 ft along perimeter overhangs)
- **Structural Grid:** Cruciform steel columns supporting steel masts from which a lightweight catenary roof structure is draped (~36 m / 120 ft clear structural bay spans)

### 1.2 The Iconic "Dragonscale" Solar Canopy Roof
- **System:** Custom Building-Integrated Photovoltaics (BIPV) co-developed with **SunStyle**
- **Tile Count:** ~50,000 interlocking silver-gray prismatic glass solar tiles on Gradient Canopy (part of ~90,000 across Gradient Canopy + Bay View generating ~7 MW combined)
- **Tile Dimensions:** 34.25" × 34.25" (870 mm × 870 mm) square diamond-laid overlapping shingles; dual-layer 3.2 mm textured prismatic tempered solar glass
- **Visual Character:**
  - Undulating, overlapping tent-like catenary bays arranged in a grid of pillowed/scalloped canopies
  - Sparkling matte silver-pewter metallic shimmer (not flat black) — textured glass traps low-angle sunlight and eliminates blinding glare for nearby drivers and Moffett Field pilots
  - **64 "smile-shaped" clerestory skylights:** Curved crescent/lens openings carved between undulating canopy bays, flooding interiors with soft, diffused northern/indirect daylight without harsh screen glare
- **Canopy Underside (Soffit):** Warm FSC-certified slatted light timber/oak acoustic wood soffits contrasting against crisp white steel roof ribs and cruciform columns

### 1.3 Facades & Ground-Floor Enclosure
- **Curtain Wall:** Expansive floor-to-ceiling low-iron transparent glass curtain walls (~5.5–6.5 m tall at visitor ground level) with slender dark-bronze/charcoal anodized mullions
- **Overhangs:** Deep cantilevered canopy eaves providing passive solar shading over the western entrance promenade and Café patio
- **Wayfinding & Signage:** Clean, minimal Google-branded signage; environmental graphics inspired by four Bay Area biomes (*Ocean, Bay, Redwood, Foothills*)

---

## 2. Master Material & Color Palette

Use these physically grounded PBR values and hex codes across 3D assets and UI styling:

| Element | Material / Finish | Hex Code | Roughness | Metalness |
|---|---|---|---|---|
| **Dragonscale Solar Roof** | Prismatic silver-gray BIPV glass shingles | `#8E979F` (highlights `#C2CBD2`, shadow `#5D666E`) | `0.28` | `0.55` |
| **Clerestory / Curtain Glass** | Low-iron architectural glazing (subtle sky tint) | `#D8E8F0` | `0.06` | `0.05` |
| **Timber Soffits & Millwork** | Warm FSC blond white oak / natural Douglas fir | `#D4B48C` (accent `#C29B6B`) | `0.58` | `0.00` |
| **Structural Steel Columns** | Matte warm off-white / light putty powder-coat | `#EDEBE6` | `0.45` | `0.15` |
| **Curtain Wall Mullions** | Anodized architectural charcoal / bronze | `#34373B` | `0.38` | `0.75` |
| **Interior Terrazzo Floor** | Light warm sand/stone honed terrazzo | `#E6E1D8` | `0.32` | `0.00` |
| **Plaza Concrete Pavers** | Light architectural poured concrete / warm gray | `#D5D1C8` (path accent `#C5BFB3`) | `0.78` | `0.00` |
| **Café Marble Counter** | Honed white Carrara-style quartz/marble | `#F4F2EE` | `0.22` | `0.00` |
| **Café Subway Tile** | Glazed warm ceramic off-white / sage accent | `#F7F5F0` / `#8FA394` | `0.20` | `0.00` |
| **Native Soil / Mulch** | California oak woodland bark mulch | `#6E5540` | `0.92` | `0.00` |
| **Google Blue** | Brand accent / GBike / UI | `#4285F4` | `0.35` | `0.10` |
| **Google Red** | Brand accent / GBike / UI | `#EA4335` | `0.35` | `0.10` |
| **Google Yellow** | Brand accent / GBike / UI | `#FBBC04` | `0.35` | `0.10` |
| **Google Green** | Brand accent / GBike / UI | `#34A853` | `0.35` | `0.10` |
| **California Coastal Oak** | Deep olive-sage evergreen foliage | `#4B6342` (sunlit `#698254`) | `0.85` | `0.00` |
| **Native Grasses / Sage** | Golden-green bunchgrass & coastal sagebrush | `#9CA87C` / `#C4AE78` | `0.88` | `0.00` |
| **California Poppy Accent** | Vibrant golden-orange native wildflower | `#F28C18` | `0.75` | `0.00` |

---

## 3. Spatial Layout & 3D World Coordinate Plan

### 3.1 Real-World Orientation & Adjacency
The Google Visitor Experience occupies the **western / southwestern public ground-floor frontage** of Gradient Canopy along **N. Shoreline Blvd** and adjacent to **Charleston Park** and the **North Bayshore Green Loop** (south boundary).

For the 3D digital twin, we use a right-handed Y-up meter coordinate system centered on the **Main Entrance Threshold** `(0, 0, 0)`:
- **`+Z` = West / South-West (toward N. Shoreline Blvd & the Outdoor Public Plaza)**
- **`-Z` = East / North-East (into Gradient Canopy interior)**
- **`-X` = North / Left when facing the building from the Plaza**
- **`+X` = South / Right when facing the building from the Plaza (toward the Green Loop & Café Patio)**

### 3.2 Spatial Adjacency Map (Top-Down Plan, North = Left `-X`, West = Bottom `+Z`)

```
                         EAST (-Z) — GRADIENT CANOPY MAIN CAMPUS (Private Office Core)
       =======================================================================================
       |                                                                                     |
       |   [ GOOGLE STORE ]        [ POP-UP SHOP ]      [ THE HUDDLE ]    [ CAFE @ MV ]      |
       |   x: -34 to -10           x: -10 to +4         x: +4 to +22      x: +22 to +44      |
       |   z: -26 to -4            z: -26 to -4         z: -26 to -4      z: -26 to -4       |
       |   (120-ft curved wood     (Local makers        (Flexible events, (Counter, marble,  |
       |    spine, Pixel/Nest,      boutique,            AV screen,        indoor seating,   |
       |    exclusive merch)        San Jose Made)       lounge pods)      Farm-to-Table     |
       |                                                                   mural)            |
       +======[ Glass Curtain Wall & Sliding Visitor Entrances (z = -4) ]====================+
       |  Covered Canopy Promenade & Timber Soffit Overhang (z = -4 to +4)                   |
       |  (GBike Rack @ x: -38, z: +6)                     (Outdoor Cafe Patio: x: +22..+46, |
       |                                                    z: +4..+22, umbrellas & tables)  |
       +-------------------------------------------------------------------------------------+
       |                                                                                     |
       |                     THE OUTDOOR PLAZA & SCULPTURE GARDENS                           |
       |                               (z = +4 to +58)                                       |
       |                                                                                     |
       |     (Curious - Penny Bear)           (THE ORB - 10m White Aluminum Centerpiece)     |
       |       x: -26, z: +16                    x: -4, z: +24                               |
       |                                                                                     |
       |     (Go - 600 Flip Discs)            (Rockspinner - Spinning Boulder)               |
       |       x: -22, z: +36                    x: +18, z: +30                              |
       |                                                                                     |
       |     (Quantum Meditation II)          (HALO - Dichroic Iridescent Pavilion)          |
       |       x: -36, z: +32                    x: +32, z: +38 (on subtle landscaped knoll) |
       |                                                                                     |
       +~~~~~~~~~~~~~~~[ Native Oak Woodlands, Pollinator Gardens & Green Loop ]~~~~~~~~~~~~~+
                         WEST (+Z) — N. SHORELINE BLVD / VISITOR DROP-OFF
```

### 3.3 Zone Bounding Coordinates (Meters)
| Zone | Center `(x, z)` | Footprint `(W × D)` | Ceiling / Height | Key Connections |
|---|---|---|---|---|
| **Gradient Canopy Roof** | `(5, -15)` | `104 m × 48 m` (visitor wing section) | `6.5 m` eave → `18.5 m` ridge | Covers interior + 8 m promenade overhang |
| **Google Store** | `(-22, -15)` | `24 m × 22 m` | `6.5 m` clear | West entrance to Plaza; east passage to Pop-Up Shop |
| **Pop-Up Shop** | `(-3, -15)` | `14 m × 22 m` | `6.5 m` clear | Connects Google Store (`-X`) and The Huddle (`+X`); Plaza doors |
| **The Huddle** | `(+13, -15)` | `18 m × 22 m` | `6.5 m` clear | Connects Pop-Up Shop (`-X`) and Café (`+X`); Plaza doors |
| **Café @ Mountain View** | `(+33, -15)` | `22 m × 22 m` | `6.5 m` clear | Opens directly onto Outdoor Café Patio (`+Z`) & The Huddle (`-X`) |
| **Outdoor Café Patio** | `(+34, +13)` | `24 m × 18 m` | Open air + umbrellas | Directly south-west of Café glass wall; bordered by native planters |
| **Central Visitor Plaza** | `(0, +28)` | `90 m × 50 m` | Open sky | Hosts all 6 outdoor sculptures, seating benches, pathways, Green Loop |
| **GBike Docking Station** | `(-38, +6)` | `10 m × 3 m` | Open air | Adjacent to western walkway & Green Loop bike path |

---

## 4. Real Public Art Catalog

All 6 outdoor sculptures were curated in partnership with the **Burning Man Project** after Mountain View community workshops. Every outdoor piece meets **ILFI Living Building Challenge Red List Free** (non-toxic) and zero-waste sustainability criteria.

### 4.1 Outdoor Plaza Sculptures (6 Real Installations)

#### 1. *The Orb*
- **Artist:** Marc Fornes / THEVERYMANY
- **Placement:** Central Plaza anchor centerpiece — `(x: -4, y: 0, z: +24)`
- **Dimensions:** 10 m (33 ft) tall × ~26 m wide (scaled cleanly to ~10 m tall × 14–16 m footprint for plaza walkability while preserving monumental scale)
- **Materials & Finish:** Ultra-thin 3 mm crisp matte-white (`#F5F6F8`) self-supporting aluminum shell constructed from **6,441 unique flat aluminum panels** hand-joined with **217,847 rivets**
- **Visual Form:** Organic, biomorphic coral/vaulted pavilion with sweeping legs, sinuous perforated ribs, and circular sky-facing oculus roundels. Visitors can walk directly underneath and inside it.
- **Lighting & Interactivity:** Casts intricate dappled geometric shadows by day; glows softly with warm internal architectural uplighting at dusk/night.
- **Story:** The largest artwork on the plaza, demonstrating computational structural morphology—achieving immense strength through thin, doubly curved geometry rather than heavy beams.

#### 2. *Halo*
- **Artist:** SOFTlab
- **Placement:** Landscaped knoll at south-west plaza edge near the tree line — `(x: +32, y: 0.6, z: +38)`
- **Dimensions:** ~8–10 m tall cylindrical/domed crystalline pavilion (~7 m diameter)
- **Materials & Finish:** Matte anodized aluminum exterior vertical tubes (`#C8CDD0`), stainless steel frame, and a faceted interior dome clad in **dichroic acrylic** with integrated LEDs
- **Visual Form:** Drum-like slatted exterior pavilion enclosing a shimmering, faceted geodesic/crystalline inner dome.
- **Lighting & Interactivity:** Uses thin-film optical interference like soap bubbles—by day, sunlight shifts across oranges, yellows, and greens; at night, internal LEDs shift through greens, blues, and purples.
- **Story:** A meditative civic pavilion designed to frame sky views and celebrate shifting light, reflection, and community gathering.

#### 3. *Go*
- **Artist:** Hou de Sousa
- **Placement:** North-west plaza social zone — `(x: -22, y: 0, z: +36)`
- **Dimensions:** ~2.6 m (8.5 ft) tall × ~5.5 m diameter ribbed igloo-like open pavilion
- **Materials & Finish:** Ribbed structural steel/Red-List-Free composite arches holding **600 rotatable double-sided circular discs** (contrasting charred dark wood `#2A2623` on one side and white marble-textured `#F2EFE9` on the other)
- **Visual Form:** Open curved lattice dome studded with rows of flip-able black-and-white discs.
- **Interactivity:** Visitors can physically flip individual discs (click/tap to flip in 3D!) to alter the mosaic pattern and reveal inscribed questions ranging from playful to profound (a nod to the billions of queries on Google Search).
- **Story:** Inspired by *Go*, the world's oldest board game (4,000+ years old), merging ancient tactile play with curiosity and collective pattern-making.

#### 4. *Curious*
- **Artist:** Mr & Mrs Ferguson Art (Lisa & Kevin Ferguson)
- **Placement:** North plaza garden edge near Google Store approach — `(x: -26, y: 0, z: +16)`
- **Dimensions:** Life-sized standing/rearing California grizzly bear (~2.7 m / 9 ft tall)
- **Materials & Finish:** Over **160,000 individual copper pennies** (`#B87333` with warm patina variations `#9E5E2A` / `#D4955A`) embedded over steel & hand-carved concrete/resin, with blown-glass eyes and a hammered dark steel nose
- **Visual Form:** Expressive, textured grizzly bear glancing curiously across the plaza; shimmering copper coin "fur" catches sunlight.
- **Story:** Celebrates the California state animal and the spirit of curiosity and wonder, crafted from humble everyday coins transformed into rich sculptural texture.

#### 5. *Rockspinner*
- **Artist:** Zachary Coffin
- **Placement:** Central-south plaza walkway — `(x: +18, y: 0, z: +30)`
- **Dimensions:** Multi-ton natural Sierra granite boulder (~2.4 m tall × ~2.2 m wide) mounted on a precision stainless-steel pedestal base
- **Materials & Finish:** Raw speckled gray-tan granite boulder (`#8A857C`) on an industrial-grade low-friction stainless steel ball-bearing pivot (`#A8B0B5`)
- **Visual Form:** Massive seemingly immovable boulder poised effortlessly on a narrow mechanical pivot.
- **Interactivity:** Visitors can spin the multi-ton rock smoothly with a single fingertip (click/drag to spin with realistic rotational inertia in 3D!).
- **Story:** Highlights 19th-century industrial ball-bearing engineering, turning immense geological mass into a playful kinetic surprise.

#### 6. *Quantum Meditation II*
- **Artist:** Julian Voss-Andreae
- **Placement:** Western walkway / garden approach — `(x: -36, y: 0, z: +32)`
- **Dimensions:** ~2.5 m tall seated meditative human figure (~1.8 m wide × 1.5 m deep)
- **Materials & Finish:** Parallel vertical slices (thin slabs) of mirror-polished stainless steel (`#D6DCE0`, metalness `0.95`, roughness `0.12`) spaced with uniform air gaps
- **Visual Form:** A cross-legged meditating figure sliced into ~40 parallel vertical wave-front planes.
- **Optical Interactivity:** From oblique angles, the figure appears solid and reflective; as the viewer walks straight in front of the parallel planes, the sculpture dramatically dissolves and nearly disappears into the landscape behind it!
- **Story:** Informed by the artist's background in quantum physics, symbolizing wave-particle duality and how observation changes perception.

### 4.2 Indoor Murals & Artworks (Google Artist in Residence Program)
| Artist | Title / Series | Placement | Visual Style & Palette |
|---|---|---|---|
| **John Patrick Thomas** | *Farm to Table Roadtrip* | **Café @ Mountain View** (main dining feature wall) | Vibrant illustrative California landscape mural celebrating local flora, fauna, agriculture, and Bay Area natural identity (`#34A853`, `#F28C18`, `#4285F4`, `#E8C589`) |
| **Kelly Ording** | *The Optimist* | **The Huddle** (community wall) | Crisp architectural geometric linework layered over organic watercolor-like botanical forms in warm terracotta, indigo, and sage |
| **Miguel Arzabe** | *Bay Area Woven Abstractions* | **Pop-Up Shop / Passageway** | Energetic, colorful woven/geometric abstract compositions reflecting Bay Area cultural vibrancy |
| **Angelica Trimble-Yanu** | *Regional Stories* | **Visitor Lobby / The Huddle** | Contemporary textile-inspired and narrative regional artwork grounded in local ecology and community |

---

## 5. Interior Zone Specifications

### 5.1 Google Store Mountain View
- **Design Concept:** Google's first ground-up West Coast brick-and-mortar store (fixtures by Aidlin Darling Design).
- **Signature Architectural Feature:** A continuous, sinuous **120-foot-long blond oak wooden display spine** ("cabinet of curiosities") winding organically through the space, paired with rounded oak demo tables, light terrazzo floors (`#E6E1D8`), and warm architectural pendant lighting.
- **Interactive Zones:** Hardware hands-on tables, Pixel camera & Gemini AI demo bays, Smart Home Nest wall, Tech Support / Pixel Repair bar, and Exclusive Google Merch wall.

#### Featured Real Hardware Catalog
1. **Pixel 9 Pro** — *$999 (128 GB)*
   - **Colors:** Porcelain (`#F2EFE9`), Rose Quartz (`#E7C6C8`), Hazel (`#767C74`), Obsidian (`#202124`)
   - **Specs:** 6.3" Super Actua LTPO OLED (3,000 nits), Google Tensor G4, 16 GB RAM, Triple Pro Camera (50 MP main, 48 MP ultrawide macro, 48 MP 5× telephoto), 42 MP selfie, 4,700 mAh battery, Gemini AI built-in.
2. **Pixel 9** — *$799 (128 GB)*
   - **Colors:** Peony (`#E87EA1`), Wintergreen (`#B7D6C4`), Porcelain (`#F2EFE9`), Obsidian (`#202124`)
   - **Specs:** 6.3" Actua OLED, Google Tensor G4, 12 GB RAM, Dual camera (50 MP main + 48 MP ultrawide), IP68.
3. **Pixel Watch 3** — *$349 (41 mm) / $399 (45 mm)*
   - **Colors:** Matte Black / Obsidian, Polished Silver / Porcelain, Polished Silver / Rose Quartz, Champagne Gold / Hazel
   - **Specs:** Actua display (2,000 nits, 16% smaller bezels), 24h always-on / 36h Battery Saver, Fitbit Cardio Load & Loss of Pulse detection.
4. **Pixel Buds Pro 2** — *$229*
   - **Colors:** Porcelain, Hazel, Wintergreen, Peony
   - **Specs:** Google Tensor A1 chip, Silent Seal 2.0 ANC (2× stronger), 27% smaller, twist-to-adjust stabilizer, 8h ANC / 30h with case.
5. **Nest Learning Thermostat (4th Gen)** — *$279*
   - **Colors:** Polished Silver (`#D6D8DC`), Polished Obsidian (`#2B2D30`), Polished Gold (`#C9B182`)
   - **Specs:** Sleek domed borderless display, Soli presence radar, AI Smart Schedule, System Health Monitor, includes Nest Temperature Sensor (2nd gen).
6. **Nest Hub (2nd Gen)** — *$99*
   - **Colors:** Chalk (`#EFECE6`), Charcoal (`#3C4043`), Sand (`#DFC7B9`), Mist (`#C5D4DB`)
   - **Specs:** 7" touchscreen smart display, Sleep Sensing via Soli, Matter/Thread smart home hub.
7. **Exclusive Mountain View Google Merch**
   - Mountain View / Gradient Canopy Graphic Tee ($32), Google Primary-Color Tote Bag ($24), Android Figurine Collectible ($18), Ceramic Campus Mug ($22), Recycled Field Notebook ($16).

---

### 5.2 Café @ Mountain View
- **Design Concept:** Google's first public dining venue—warm, sunlit, counter-service California café modeling zero-waste & sustainable food practices (reusable dishware, compostables, local Bay Area purveyors like Acme Bread).
- **Interior Materials:** Honed white marble ordering counter (`#F4F2EE`), glazed ceramic subway tile backsplash (`#F7F5F0`), pale oak dining tables & bentwood chairs, hanging warm globe pendants, espresso bar, pastry display case, and John Patrick Thomas's *Farm to Table Roadtrip* wall mural.
- **Outdoor Patio:** Adjacent sunlit concrete & gravel terrace (`x: +22..+46, z: +4..+22`) with circular bistro tables, cream/sage canvas patio umbrellas, low native planter walls, and views of *Halo* and *Rockspinner*.

#### Real Café Menu Categories & Items
- **Breakfast & All-Day:**
  - *All-Day Egg Sandwich* — Sourdough English muffin, spiced bacon, white cheddar, cage-free egg, avocado aioli ($12)
  - *Seasonal Avocado Toast* — Acme levain, heirloom radish, microgreens, flaky sea salt ($11)
- **Salads & California Bowls:**
  - *Little Gem Caesar Salad* — Crisp little gem, parmesan crisp, sourdough croutons, optional roasted chicken ($14)
  - *Bayshore Harvest Bowl* — Local greens, roasted squash, toasted pepitas, seasonal fruit, citrus vinaigrette ($15)
- **Sandwiches & Small Bites:**
  - *California Turkey Club* — Roasted turkey, applewood bacon, avocado, heirloom tomato on Acme bread ($15)
  - *Grilled Steak / Porchetta Melt* — Caramelized onions, provolone, herb salsa verde ($16)
  - *Roasted Market Vegetables & Herbed Hummus* — Shareable small bite ($9)
- **Pastries & Signature Desserts:**
  - *House-Baked Chocolate Chip Cookie* ($4.50), *Red Velvet / Berries & Cream Cupcake* ($5.50), *Tiramisu Cake Slice* ($7.50), *Morning Croissant* ($5)
- **Coffee, Espresso & House Specials:**
  - *The Engineer* (signature espresso + brown sugar/spiced specialty latte, $6.25)
  - *Lavender Lemonade* (house-infused botanical refresher, $5.25)
  - *Artisan Espresso / Cortado / Oat Milk Latte / Cold Brew* ($4.00–$5.75)
  - *Organic Loose-Leaf Tea & Hot Chocolate* ($4.50)

---

### 5.3 The Huddle (Community & Event Space)
- **Design Concept:** Open, modular civic-style community living room designed by OFFICEUNTITLED—flexible rather than a rigid auditorium, available for free public programming and reservable by Mountain View nonprofits & community groups.
- **Interior Aesthetic:** Light terrazzo floor, warm oak acoustic slats, movable tiered/modular lounge seating and colorful Google-accented poufs/chairs (capacity ~50–80 seated for talks/workshops, spilling out to Plaza for larger events), large wall-mounted 4K LED presentation display (~4.5 m × 2.5 m) with low oak presentation podium/stage, and Kelly Ording's *The Optimist* mural.
- **Event Programming:**
  - *Real Recurring Formats:* AI & Gemini Community Workshops, Local Nonprofit Community Gatherings, Creative Arts & Crafts Classes, Wellness / Mindfulness Sessions, Bay Area Author & Maker Talks.
  - *Simulated Schedule Note:* Specific upcoming dates/times displayed in the 3D digital twin HUD/screen are clearly labeled as illustrative community calendar schedules based on real recurring event types.

---

### 5.4 Pop-Up Shop (Local Bay Area Makers)
- **Design Concept:** Dedicated rotating boutique curated with **MOMENT by San José Made**, giving Silicon Valley / Mountain View small businesses, illustrators, ceramicists, and makers a zero-barrier storefront inside Google's campus.
- **Interior Aesthetic:** Bright, gallery-like modular birch/oak pegboard & shelving displays, central island tables for handmade goods, hanging pennant/maker bio cards, and colorful local art prints.
- **Rotating Maker Categories:** Hand-thrown Bay Area ceramics, botanical soy candles, local letterpress stationery & Mountain View prints, small-batch artisanal jams/chocolates, hand-sewn textiles & tote bags.

---

## 6. Landscaping, Ecology & Campus Life

- **Native California Oak Woodlands:** 4+ acres of restored Silicon Valley ecology featuring hundreds of native trees—**Coast Live Oak (*Quercus agrifolia*)**, Valley Oak, California Buckeye, Western Sycamore, and native willows.
- **Pollinator Understory:** Over **90% of plant species** support native bees, butterflies, and hummingbirds—featuring California Golden Poppies, narrowleaf milkweed, common yarrow, coyote mint, coastal sagebrush, and native bunchgrasses.
- **North Bayshore Green Loop:** Continuous landscaped pedestrian & bicycle greenway along the southern/western site edge linking Charleston Park, riparian corridors, and Mountain View transit.
- **Google GBikes:** Iconic single-speed campus bicycles painted in Google's four primary colors (**Blue `#4285F4`, Red `#EA4335`, Yellow `#FBBC04`, Green `#34A853`**) with front wire baskets and step-through frames, parked neatly in a dedicated docking rack near the western promenade (`x: -38, z: +6`).

---

## 7. Sustainability & Building Performance Facts (For Interactive Info Cards)

- **All-Electric Campus:** Zero on-site natural gas; heating and cooling powered by **North America's largest geothermal pile system** (exchanging thermal energy with the earth beneath the campus).
- **Dragonscale Solar Generation:** ~50,000 custom SunStyle prismatic BIPV solar shingles generate **~40% of Gradient Canopy's annual electricity demand**.
- **Net-Zero Water Stewardship:** Comprehensive rainwater harvesting and on-site wastewater recycling system capturing millions of gallons annually for cooling towers, landscape irrigation, and non-potable plumbing.
- **LEED-NC v4 Platinum:** One of the largest LEED Platinum buildings in the world.
- **ILFI Living Building Challenge (LBC) Materials Petal Certified:** Thousands of building products—and all 6 outdoor Burning Man Project sculptures—rigorously vetted as **Red List Free** (zero toxic chemicals), using FSC-certified timber throughout.
- **Biodiversity:** 4+ acres of restored California oak woodland and >90% pollinator-supporting native flora.
