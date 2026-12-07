# Architectural Interiors, Open-License Photography & Surrounding Campus Research

> **Site:** Google Visitor Experience at Gradient Canopy — **2000 N. Shoreline Blvd, Mountain View, CA 94043** (`37.4215° N, 122.0782° W`)  
> **Scope:** Deep real-world architectural interior blueprints for all 4 public venues (for `interiors-v2`), verified Wikimedia Commons open-license photography audit & non-texty art/architecture card schema, and full 4-compass surrounding Mountain View & Google campus context (for `surroundings`).  
> **3D Coordinate Alignment (`src/scene/siteLayout.ts`):** Right-handed Y-up (`1 unit = 1 meter`), plaza `y = 0`, interior terrazzo/patio `y = 0.02`, **North = `-Z`**, **South = `+Z`**, **West = `-X`**, **East = `+X`**.

---

## 1. Real Architectural Interiors of All 4 Google Visitor Experience Venues

All 4 ground-floor public venues sit beneath BIG + Heatherwick Studio's sweeping dragonscale solar canopy and share strict **ILFI Living Building Challenge (LBC) Materials Petal** compliance (100% Red List Free finishes, >99% FSC-certified timber, glare-free daylighting supplemented by **Oculus Light Studio** `3000K–3500K` architectural lighting).

### 1.1 Google Store Mountain View (`5,840 sq ft` / `~542 m²`)
- **Design Credits:** **Aidlin Darling Design** (San Francisco; Project Architect Kent Chiang) + **Google Hardware Design Studio** + **Oculus Light Studio** (Lighting).
- **3D Room Envelope (`ROOMS['google-store']`):** `X: [-48, -20]` (`28 m`), `Z: [-14, +4]` (`18 m`), `Y: [0.02, 6.2]`.
  - **Doorways to keep 100% clear:** South Plaza Portal (`Z = +4, X: [-37, -31]`), West Arrival Portal (`X = -48, Z: [-8, -2]`), North Concourse Archway (`Z = -14, X: [-37, -31]`), East Archway to Pop-Up Shop (`X = -20, Z: [-8.5, -2.5]`).

#### Real Architectural Surfaces & Color Palette
| Surface | Real Material & Look | Recommended Hex / PBR Target |
| :--- | :--- | :--- |
| **Walls** | Warm pale Venetian plaster / travertine-cream matte walls paired with tactile renewable **cork** acoustic feature bays and crisp chalk-white perimeter merchandising bays | Plaster `#EFECE5` (roughness `0.82`), Travertine `#E6DFD2` (`0.72`), Cork `#C19B70` (`0.90`), Chalk White `#F5F3EE` (`0.78`) |
| **Ceiling** | Continuous slatted FSC pale light oak ceiling soffit concealing HVAC/sprinklers, punctuated by recessed architectural linear LED cove strips (`3200K`) and clean round recessed downlights + gallery spotlight tracks | Light Oak Slats `#D7BA92` (`0.62`), Recessed Dark Plenum `#2A2C30`, Linear Cove Glow `#FFF1DB` |
| **Flooring** | Pale poured honed terrazzo across primary retail circulation transitioning cleanly into warm blonde/pale-oak plank inlays beneath the Lounge and Nest Smart Home alcoves | Pale Terrazzo `#E7E2D9` (`0.38`, subtle warm quartz/stone chips), Blonde Oak Zone `#D9BD95` (`0.56`) |
| **Metal Accents** | Brushed champagne anodized aluminum & restrained matte dark stainless steel trim (zero sterile chrome glare) | Champagne `#C9C0B1` (metalness `0.65`), Dark Steel `#35383E` (`0.70`) |

#### Signature Real Furniture & Spatial Zones (Key Upgrades for `interiors-v2`)
> **Critical Visual Fix vs. v1 (`src/scene/interiors/shared.ts`):** `buildOakDisplayTable` currently renders sharp rectangular boxes on 4 thin cylindrical legs (which reads like school/office desks). Real Google Store Mountain View display tables are **sculpted monolithic rounded-capsule pale-oak tables on solid architectural pedestal plinth bases**!

1. **Sculpted Monolithic Rounded-Capsule Pale-Oak Display Tables (Hardware Sandbox):**
   - **Geometry:** Stadium/capsule plan profile (`width ~2.4–2.8 m`, `depth ~1.05 m`, `height ~0.88 m`, thick `0.11 m` softly bullnosed/rounded slab top) supported by **two solid rounded-oval or one elongated fluted/smooth solid oak monolithic pedestal plinth** (`height ~0.77 m`, recessed `~0.25 m` under tabletop, concealing all power and device cables).
   - **Finish:** Smooth pale quarter-sawn oak (`#D9BE96`, roughness `0.52`), subtle dark-bronze grommet/charging puck recesses, untethered flagship **Pixel 9 Pro / 10 Pro / Fold**, **Pixel Watch 3/4**, and **Pixel Buds Pro 2** arranged on angled satin display cradles with mini spec placards.
2. **Sweeping S-Curved Wooden "Cabinet of Curiosities" Display Ribbon (`120 ft` / `36.6 m` signature spine):**
   - **Real Architecture (Aidlin Darling Design / *Architectural Record*):** Winds in a fluid S-curve through the store heart (evoking San Francisco Bay estuaries) built from hundreds of oak-clad modular compartments stacked in askew vertical layers:
     - *Bottom tier (`Y: 0.02–0.75 m`):* Flush pale-oak concealed inventory drawers & plinth toe-kick.
     - *Middle tier (`Y: 0.75–2.20 m`):* Deeply carved illuminated hands-on alcoves, backlit interactive product niches, tactile hardware disassembly/engineering "curiosity" vitrines (concealing all wiring), and embedded screens.
     - *Upper tier (`Y: 2.20–3.25 m`):* Warm storytelling lightboxes, Google hardware engineering vignettes, and a subtle cantilevered slatted oak cornice casting warm linear uplight/downlight.
   - **Dual-Sided Programming:** Hardware showcases on the primary visitor side; brand storytelling, sustainability craft notes, and warm display bays on the reverse face.
3. **Built-In Nest Smart Home Living-Room & Kitchen Vignette Alcoves (North/Northeast Retail Wall, `X: [-30..-21], Z ≈ -12.5`):**
   - Recessed domestic home mock-up alcoves framed in pale oak and warm Venetian plaster so visitors test Nest in lifelike rooms:
     - **Kitchen Vignette:** Honed cream quartz countertop + pale glazed tile backsplash + floating oak shelves holding **Nest Hub Max** (recipe/home dashboard), **Nest Audio** speakers, ceramic bowls, and soft under-cabinet warm LED strip.
     - **Living-Room Vignette:** Warm plaster accent wall with wall-mounted **Nest Learning Thermostat (4th Gen)** (glowing circular domed Farsight dial), **Nest Doorbell / Nest Cam** demo mount, low oak credenza with **Google TV Streamer**, cozy bouclé accent chair, and potted indoor ficus.
4. **"Here to Help" Support & Repair Bar (Northwest Alcove, `X: [-46..-39], Z ≈ -12.4`):**
   - Dedicated Genius-bar-style walk-up tech support & Pixel repair consultation counter: rounded monolithic pale-oak & travertine counter (`height 0.92 m`), 3–4 curved oak/upholstered consultation stools, crisp matte-charcoal backlit wall signage reading **`Here to Help`**, warm cork acoustic wall backdrop, and device diagnostics pads.
5. **Google Merch Wall Layout (East/Southeast Perimeter, `X ≈ -20.5` & South-East flank):**
   - Crisp matte chalk-white architectural perimeter bays (`#F5F3EE`) framed in light oak trim with recessed linear shelf lighting:
     - Hanging rail & folded apparel stacks (**Chrome Dino Glow-in-the-Dark Tee**, **Android Pocket Tee**, Mountain View `"2000 N. Shoreline"` hoodies & caps).
     - Pegged tote display (**Google Mountain View Campus Bike Tote**, **Land & Sea Tote**).
     - Stepped wood-and-white shelves displaying **Google Mural Mugs** (Stan the T-Rex), capsule **Android Buoy Bottles**, green vinyl **Bugdroid figurines**, and embossed campus notebooks.
6. **Colorful Circular "G" Lounge, Felt Pouf Seating & Kids Corner (Southwest/South-Center Pocket, `X: [-45..-39], Z: [-1..+2.8]`):**
   - Warm pale-oak inlaid floor zone anchored by a large sculptural architectural Google **`G`** emblem and soft curved modular sofa + **clustered circular felted-wool pouf ottomans** (varied `Ø 0.50–0.75 m`, heights `0.38–0.44 m`) in tactile muted Google-inspired tones (cobalt blue `#4A7BD0`, warm coral `#D96857`, golden ochre `#E4B34C`, sage green `#5C9A6E`, oatmeal `#DFD8CC`), plus a low rounded oak kids' interactive music table running Pixel Tablets.
7. **Indoor Artist-in-Residence Placement — *Maka Oniye (Breathing Earth)* (`X ≈ -47.4, Z ≈ -5.0`):**
   - Angelica Trimble-Yanu's curated suite of 3–5 framed archival monotype prints mounted on the warm pale plaster gallery wall near the west arrival zone in custom FSC light-oak frames, individually washed by aimed `3000K` gallery track spotlights with a subtle museum label plaque.

---

### 1.2 Café @ Mountain View (Indoor Dining Hall + Outdoor Teak Patio)
- **Design Credits:** **Office Untitled (OUx)** + **HLW** + **Oculus Light Studio** (Google's first-ever public dining room).
- **3D Room Envelopes:**
  - **Indoor (`ROOMS.cafe`):** `X: [-6, +20]` (`26 m`), `Z: [-14, +4]` (`18 m`), `Y: [0.02, 6.2]`.
  - **Outdoor Patio (`ROOMS['cafe-patio']`):** `X: [-6, +22]` (`28 m`), `Z: [+4, +16]` (`12 m`), `Y: 0.02`.
  - **Doorways to keep 100% clear:** South Patio West (`Z = +4, X: [-1, 5]`), South Patio East (`Z = +4, X: [10, 16]`), North Concourse (`Z = -14, X: [4, 10]`), West to Pop-Up (`X = -6, Z: [-8.5, -2.5]`), East to Huddle (`X = +20, Z: [-8.5, -2.5]`).

#### Real Architectural Surfaces & Interior Elements
1. **Airy Light-Filled Pavilion Atmosphere:**
   - High acoustic oak-slatted ceiling (`Y = 6.2 m`) with recessed warm globe/bell ceramic & brass pendant clusters (`2800K–3000K`) dropping down over the counter and communal tables; unobstructed floor-to-ceiling bird-safe glazing framing *The Orb* and Coast live oaks; clean curved/framed portal archway welcoming diners from the concourse.
2. **Fluted/Slatted Pale-Oak & Honed Marble/Stone Curved Service Counter (`X: [0..14], Z ≈ -10.5`):**
   - Sweeping radiused-corner main counter clad in **vertical fluted/slatted pale oak** (`#D5B78E`) beneath a thick **honed veined white marble / quartz-stone slab countertop** (`#F2EFEA`, thickness `0.06 m`), backed by clean **white glazed horizontal subway tile** (`#F7F5F0`) and floating pale-oak dish/cup shelving.
   - **Integrated Counter Equipment:**
     - *West Counter End:* All-electric commercial **Sightglass Coffee** espresso bar (multi-group brushed-steel machine, twin bean hoppers, knock-box, porcelain stack, condiment station).
     - *Center Counter:* Frameless clear-glass **curved/angled pastry vitrines** showcasing laminated butter/almond croissants, salted brown-butter cookies, eclairs, and cupcakes on ceramic platters.
     - *East Counter / Side Wall:* Recessed stainless-and-oak open-front **grab-and-go refrigerated coolers** stocked with Harvest Bowls, Little Gem salads, Bay Area Lavender Lemonade, and glass cold-brew bottles.
3. **Suspended Minimal Menu Signage:**
   - 3–4 crisp ultra-thin matte-cream/warm-charcoal architectural menu panels suspended cleanly from the oak ceiling on slender black steel rods (`Y ≈ 3.1–3.8 m`) directly above the counter line—clean geometric typography listing **Espresso & Coffee (Sightglass)**, **Mountain View Signatures (*The Engineer*, *The Noogler*)**, **California Bowls & Sandwiches**, and **Local Partners (Acme Bread · Cowgirl Creamery · Cream Co.)**.
4. **Blonde-Oak Round & Communal Tables + Mid-Century Curved Dining Chairs:**
   - **Tables:** Mix of round blonde-oak bistro tables (`Ø 0.95 m`, matte dark-steel spider/pedestal base) and 2 long communal oak dining tables (`2.8 m × 1.0 m`, solid chamfered timber trestles) keeping generous accessible aisles between doorways.
   - **Mid-Century Curved Chairs:** Sculpted bentwood/molded-shell curved-back dining chairs (slim tapered blonde-oak or matte-charcoal legs with wrap-around curved backrest & upholstered seat pad) alternating across a serene California palette:
     - **Muted Sage:** `#7A9480`
     - **Warm Terracotta:** `#C9785D`
     - **Soft Cream:** `#EAE3D5`
     - **Matte Charcoal:** `#3B4046`
5. **Cushioned Perimeter Banquette Under *Farm to Table Roundtrip* (`Z ≈ -13.5` / North-East or West Dining Perimeter):**
   - Built-in continuous pale-oak bench plinth with vertical-channel stitched upholstered linen cushions (warm oatmeal `#E1DACD` & muted sage `#7E9683`) tucked neatly against the north/west dining wall directly beneath **John Patrick Thomas's vivid 3-part wall mural *Farm to Table Roundtrip*** (`~9 m × 2.8 m`), accented with small round bistro tables pulled up in front and soft wall-wash linear lighting illuminating the mural.
6. **Lush Potted Indoor Olive & Ficus Trees in Ceramic Planters:**
   - 5–6 architectural glazed/matte ceramic planters (`Ø 0.55–0.70 m`, heights `0.55–0.75 m` in warm stoneware cream `#E7E0D3`, soft terracotta `#C27E60`, and deep slate `#3D4248`) holding multi-stem **indoor olive trees** (silvery-sage foliage `#6E8268`) and **fiddle-leaf / weeping ficus** (`#4B6B46`) anchored at room corners, beside glass portals, and flanking the banquette.
7. **Google's Signature 3-Stream Zero-Waste Sorting Station (Near South-East / West Patio Exit, e.g. `X ≈ -4.6, Z ≈ +1.2` or `X ≈ 18.6, Z ≈ +1.2`):**
   - Custom blonde-oak cabinet (`~2.1 m wide × 0.65 m deep × 1.05 m high`) with recessed stainless tray shelf, overhead iconographic backboard, and three unmistakable color-coded waste chutes + drop bins:
     - **COMPOST** — Green `#34A853` (food scraps, napkins, compostable cups)
     - **RECYCLE** — Blue `#4285F4` (bottles, cans, clean paper)
     - **LANDFILL** — Dark Charcoal `#5F6368` (wrappers, non-recyclables)
     - Paired with an adjacent stainless **filtered water bottle refill station**.
8. **Matching Outdoor Teak & Umbrella Patio (`X: [-6, +22], Z: [+4, +16]`):**
   - Flush sustainable teak decking (`y = 0.02`, warm weathered teak `#B88D63`) furnished with slatted teak outdoor dining tables & *Lilium*-style natural timber/matte-charcoal chairs, topped by generous square/octagonal architectural canvas shade umbrellas in warm neutral sand/chalk (`#EFEBE0`, powder-coated dark-bronze poles), framed by low native rosemary/lavender planter boxes opening straight toward *The Orb*.

---

### 1.3 The Huddle (Community Event & Workshop Venue — Up to 80 Guests)
- **Design Credits:** **Office Untitled (OUx)** + **HLW** + **Oculus Light Studio**.
- **3D Room Envelope (`ROOMS.huddle`):** `X: [+20, +42]` (`22 m`), `Z: [-14, +4]` (`18 m`), `Y: [0.02, 6.2]`.
  - **Doorways to keep 100% clear:** South Plaza Portal (`Z = +4, X: [28, 34]`), East Garden Portal (`X = +42, Z: [-8, -2]`), North Concourse Archway (`Z = -14, X: [28, 34]`), West to Café (`X = +20, Z: [-8.5, -2.5]`).

#### Real Architectural Surfaces & Interior Elements
1. **Vertical Acoustic Douglas Fir Wood Slat Walls:**
   - Warm FSC-certified **vertical Douglas fir timber slats** (`#C59A6B`, `40 mm` wide slats with `25 mm` shadow reveals) mounted over sound-absorbing dark charcoal recycled-PET acoustic felt backing (`#282C32`) spanning the west partition (`X = +20`) and flanking north presentation walls—delivering calm reverberation control for talks, sound immersion, and family workshops.
2. **Suspended Acoustic Ceiling Baffles:**
   - Parallel suspended linear acoustic baffles (`Y ≈ 5.4–5.9 m`) crafted from matching Douglas fir timber veneer & warm oatmeal acoustic felt (`#DDD5C7`), spaced rhythmically east–west across the ceiling plane with integrated linear uplight/downlight luminaires (`3200K`) tucked neatly between rows.
3. **Oak-Framed Multi-Panel LED Presentation Wall (`X ≈ 31, Z ≈ -13.4`):**
   - Wide seamless 16:9 / ultra-wide multi-panel fine-pitch architectural LED display (`~5.8 m × 2.9 m`, subtle micro-bezel grid) recessed into a clean bevel-edged pale-oak architectural frame (`#D6B88F`) above a floating oak AV credenza (`height 0.55 m`) with concealed speakers and lectern/mic dock.
4. **Modular Tiered Stadium Seating with Muted Earth-Tone Cushions (North-East / West-Side Risers):**
   - Built-in 3-tier broad blonde-oak architectural bleacher/stadium steps (`riser 0.45 m`, generous tread `0.85 m`, integrated subtle warm step-edge LED strips) topped with plush tailored Red List Free woven-linen seat pads & throw pillows in muted California earth tones:
     - Warm Oatmeal `#DED6C8`
     - Muted Terracotta `#C4765A`
     - Dusty Sage `#7A917D`
     - Soft Slate `#5E6B78`
     - Ochre Accent `#D9AA52`
5. **Movable Lounge Chairs, Sofas & Collaborative Workshop Tables:**
   - Center floor zone (`Y = 0.02`, warm acoustic oak plank flooring `#C9A77D`) arranged with low curved modular community sofas, sculptural lounge armchairs, wheeled felt pouf ottomans, lightweight movable oak-top collaborative workshop tables, and a rolling whiteboard/easel—preserving wide sightlines to the LED screen and clear aisles to every portal.
6. **Full-Height Sliding Glass Connection to Plaza & Native Oak Terrace:**
   - South (`Z = +4`) and East (`X = +42`) perimeter facades feature oversized matte-dark-anodized architectural aluminum frames (`#363B42`) with operable floor-to-ceiling low-iron glass panels stacked open at the portals so indoor workshops spill directly onto the sunlit Coast live oak garden terrace.

---

### 1.4 Pop-Up Shop (Local Bay Area Makers Gallery Boutique)
- **Design Credits:** **Office Untitled (OUx)** + **HLW** + Rotating Curatorial Partners (**MOMENT Marketplace by San José Made / SJMADE**, **The Village Market**).
- **3D Room Envelope (`ROOMS['popup-shop']`):** `X: [-20, -6]` (`14 m`), `Z: [-14, +4]` (`18 m`), `Y: [0.02, 6.2]`.
  - **Doorways to keep 100% clear:** South Promenade Portal (`Z = +4, X: [-16, -10]`), North Concourse Archway (`Z = -14, X: [-16, -10]`), West to Google Store (`X = -20, Z: [-8.5, -2.5]`), East to Café (`X = -6, Z: [-8.5, -2.5]`).

#### Real Architectural Surfaces & Interior Elements
1. **Bright Gallery Boutique Aesthetic:**
   - Pale natural Baltic birch wood plank flooring (`#E2CEA8`), crisp sunlit gallery-white upper walls (`#F7F5F0`), high visibility straight from the south plaza and central concourse so colorful Bay Area handmade merchandise pops immediately through the glass.
2. **Modular Pale Birch Pegboard Walls & Stepped Display Cubes:**
   - Full-height modular **pale Baltic birch pegboard panels** (`#E9D8BC`, crisp circular peg grid) lining the west (`X = -19.6`) and east (`X = -6.4`) walls, outfitted with interchangeable birch dowels, slotted floating shelves, hanging print rails, and crisp black-and-white maker bio cards.
   - **Stepped Birch Display Cubes & Pedestals:** Clustered architectural modular cubes (`0.45 m`, `0.70 m`, `0.95 m` heights, pale birch veneer `#E6D3B3` with subtle crisp mitered seams) arranged as inviting gallery islands alongside low birch display tables (`height 0.78 m`) with wide walkable circulation around them.
3. **Curated Colorful Bay Area Local Goods:**
   - Tactile, dense boutique merchandising celebrating documented local makers:
     - **Wheel-Thrown Ceramics:** Speckled stoneware espresso tumblers, terracotta vases, matte sage bowls, hand-painted planters.
     - **Botanical Prints & Risographs:** Framed California poppy, Coast live oak, and Mountain View prints (*Little Shop of Florals*, *SJMADE*).
     - **Apothecary Candles & Soaps:** Amber-glass & ceramic botanical soy candles, stacked pastel cold-process soaps (*Light & Flicker*).
     - **Textiles, Pins & Plants:** Folded woven linen runners, colorful totes, whimsical woodland stationery/enamel pin trays (*Midnight Cottage Co.*), and mini potted succulents/trailing pothos in stoneware pots.
4. **Hanging Gallery Track Lighting & Featured-Partner Header Signage:**
   - Suspended crisp matte-white/charcoal architectural gallery track grid (`Y ≈ 4.3 m`) studded with directional cylindrical museum spotlights (`3500K` high-CRI) focused on pegboards and stepped display islands.
   - Clean, bold interchangeable **featured-partner architectural header signage** suspended along the north feature wall and facing the south promenade glass: e.g. **`POP-UP SHOP`** paired with rotating partner placard **`FEATURED CURATOR · MOMENT BY SJMADE`** and **`THE VILLAGE MARKET · BAY AREA MAKERS`**, plus a friendly compact birch checkout counter with maker-spotlight signage.

---

## 2. Wikimedia Commons Open-License Photography Audit & Scannable Art Card Schema

### 2.1 Verified Wikimedia Commons Audit (Strict Zero-Guessing Policy)
We searched `commons.wikimedia.org` systematically for CC-licensed and public-domain photographs of Gradient Canopy, its 6 permanent outdoor sculptures (*The Orb*, *Halo*, *Curious*, *Rockspinner*, *Quantum Meditation II*, *Go*), its 3 indoor artworks, and neighboring Mountain View campuses.

#### Key Legal Finding: U.S. Freedom of Panorama & Contemporary Sculptures
- Under **17 U.S.C. § 120(a)**, U.S. Freedom of Panorama covers **architectural works (buildings)** photographed from public spaces—allowing Wikimedia Commons to host CC-licensed photos of **Google Bay View**, **Googleplex**, and **Gradient Canopy** (`Category:Gradient Canopy (Google)`).
- However, **U.S. copyright law does NOT grant Freedom of Panorama for post-1989 public sculptures**. Consequently, Wikimedia Commons does **not** host freely licensed photographs of the 6 contemporary 2023 Gradient Canopy sculptures (*The Orb*, *Halo*, *Curious*, *Rockspinner*, *Quantum Meditation II*, *Go*) or indoor AiR works unless uploaded directly by the artist. (Julian Voss-Andreae uploaded earlier pieces such as *Quantum Man* to Wikimedia Commons, but *Quantum Meditation II* is not hosted there.)
- Per strict verification hygiene, `referencePhotoUrl` is **omitted (`undefined`)** on every artwork without a directly verified Wikimedia Commons photo—**zero invented, guessed, or mismatched URLs**.

#### 100% Verified Direct Wikimedia Commons URLs (MD5-Hash & Attribution Confirmed)
| Target Entry in `siteContent.ts` | Verified `upload.wikimedia.org` URL | Author | License | MD5 Dir Check |
| :--- | :--- | :--- | :--- | :--- |
| `arch-dragonscale` (Twin-Campus BIPV Reference) & `landmark-bay-view` | `https://upload.wikimedia.org/wikipedia/commons/7/7b/Google_Bay_View_complex.jpg` | Dicklyon | CC BY-SA 4.0 | `md5("Google_Bay_View_complex.jpg")[:2] === "7b"` ✓ |
| `landmark-googleplex` | `https://upload.wikimedia.org/wikipedia/commons/a/a5/Googleplex_%284104387867%29.jpg` | Håkan Dahlström | CC BY 2.0 | `md5("Googleplex_(4104387867).jpg")[:2] === "a5"` ✓ |

*(Note: `Category:Gradient Canopy (Google)` on Wikimedia Commons also lists `File:Google´s Gradient Canopy, Mountain View, California 17.jpg`, and `Category:Googleplex` lists `File:Google Charleston East under construction 2022.jpg`, but because their exact author/license metadata pages could not be directly read through search summaries without guessing, they are deliberately excluded from `referencePhotoUrl`.)*

### 2.2 Non-Texty, Scannable Art & Architecture Card Schema (`src/data/siteContent.ts`)
Every item in `PUBLIC_ARTWORKS` (all 9 items) and `ARCHITECTURE_HOTSPOTS` (all 8 items, via `ArchitectureHotspotItem extends Hotspot`) is now enriched with concise visual-first fields so modals can render crisp gallery cards instead of dense text walls (while preserving 100% of existing fields for zero breakage):
- `tagline: string` — One punchy **8–14 word** visual hook.
- `quickFacts: Array<{ label: string; value: string }>` — **3 compact metadata chips** (e.g., `Height`, `Material`, `Detail` or `Output`, `Share`, `System`).
- `highlights: string[]` — **3 crisp single-line bullets** replacing paragraphs.
- `referencePhotoUrl?: string` & `referencePhotoCredit?: string` — Strictly verified Wikimedia Commons CC URLs only.

---

## 3. Real Surrounding Mountain View & Google Campus Context (All 4 Compass Directions)

Centered on **Gradient Canopy (`2000 N. Shoreline Blvd`, `37.4215° N, 122.0782° W`)** and aligned directly to the 3D world axes (`North = -Z`, `South = +Z`, `West = -X`, `East = +X`):

```text
                             NORTH (-Z)
              Shoreline Amphitheatre (~9 min walk, NNW)
              Shoreline Lake & Bay Trail (~20 min walk, N)
              Google Bay View Campus (~15 min walk / 5 min bike, NNE)
              [ Gradient Canopy Offices — Googlers Only (Immediate N) ]
                                  ▲
                                  │
   WEST (-X) ◄────────────────────┼────────────────────► EAST (+X)
   N. Shoreline Blvd Bikeway      │       Google Alta & Huff Ave Offices
   (Adjacent, X ≈ -62)            │       + Free Alta Visitor Garage (~4 min walk)
   Google Buildings 40–43 / Quad  │       Stevens Creek Trail (~9 min walk / 3 min bike)
   (~4 min walk)                  │       NASA Ames / Moffett Hangar One
   Googleplex (1600 Amphitheatre) │       (~12 min bike · Eastern Horizon Silhouette)
   (~4–6 min walk across Shoreline)
                                  ▼
                             SOUTH (+Z)
              Charleston Park (Immediately Adjacent, Z > +58)
              Google Charleston Campus (~3 min walk)
              Computer History Museum (1401 N. Shoreline Blvd, ~12 min walk / 4 min bike)
```

### 3.1 Full 12-Landmark Reference Table (Exported as `SURROUNDING_LANDMARKS`)

| Direction | ID | Landmark & Real Address | Travel Time from Gradient Canopy | Access | 3D Surroundings Silhouette & Placement Cue (`surroundings` Builder) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **West (`-X`)** | `landmark-googleplex` | **Googleplex** · `1600 Amphitheatre Pkwy` (`37.4220° N, 122.0842° W`) | ~4–6 min walk · ~2 min bike (`~0.33 mi`) | Exterior walkways public; interiors Googlers Only | Low-slung colorful stepped stucco & curved-glass Silicon Valley headquarters pavilions across N. Shoreline Blvd (`x ≈ -135, z ≈ -6`) with warm earth-tone/ochre & slate accents and treetop courtyard canopy. |
| **West (`-X`)** | `landmark-bldg-40-43` | **Google Buildings 40–43 & Quad** · `1600 Amphitheatre Pkwy` | ~4 min walk · ~2 min bike (`~0.25 mi`) | Exterior plaza public; offices Googlers Only | Four angular post-modern STUDIOS Architecture buildings (`1994` former SGI campus) framing the iconic Googleplex Quad & Stan the T-Rex (`x ≈ -110, z ≈ +12`). |
| **West (`-X`)** | `landmark-shoreline-bikeway` | **N. Shoreline Blvd Bikeway** · `N. Shoreline Blvd` | Adjacent (`0 min`) | Public | Dedicated north–south asphalt arterial + green-striped protected bicycle corridor & tree-lined median running immediately along `x ≈ -62..-74` past the West Arrival Court and GBike corral. |
| **North (`-Z`)** | `landmark-gradient-offices` | **Gradient Canopy Offices** · `2000 N. Shoreline Blvd (North Tiers)` | Adjacent (same building) | Googlers Only | Multi-tier stepped cross-laminated timber office decks rising directly behind the public concourse (`z: [-54, -20]`) beneath the same sweeping silver dragonscale roof and 64 smile clerestories. |
| **North / NE (`-Z`)** | `landmark-bay-view` | **Google Bay View Campus** · `100 Bay View Dr` (`37.4285° N, 122.0740° W`) | ~15 min walk · ~5 min bike (`~0.75 mi`) | Googlers Only (perimeter paths public) | Iconic twin sweeping silver tent-like dragonscale BIPV canopy silhouettes rising on the north-northeast horizon (`x ≈ +55, z ≈ -175`) echoing Gradient Canopy's signature curved ridges. |
| **North / NW (`-Z`)** | `landmark-shoreline-amphitheatre` | **Shoreline Amphitheatre & Shoreline Lake** · `1 Amphitheatre Pkwy` (`37.4268° N, 122.0807° W`) | ~9 min walk (Amphitheatre) / ~20 min walk (Lake) · ~3–6 min bike | Public / Ticketed Events | Unmistakable twin-peak bright-white tensile fabric tent roof (`~22,500`-seat outdoor venue & Google I/O stage) glowing on the north-northwest skyline (`x ≈ -75, z ≈ -165`), backed by Shoreline Park hills and San Francisco Bay glints. |
| **East (`+X`)** | `landmark-alta-huff` | **Google Alta & Huff Ave Offices / Alta Garage** · `1098 Alta Ave & Huff Ave` | ~4 min walk · ~1–2 min bike (`~0.25 mi`) | Alta Garage public (free visitor parking); offices Googlers Only | Contemporary glass-and-timber low-rise Silicon Valley office blocks and louvered concrete visitor parking structure across the eastern oak tree belt (`x ≈ +112, z ≈ +14`). |
| **East (`+X`)** | `landmark-stevens-creek-trail` | **Stevens Creek Trail** · `North Bayshore / Shoreline Connector` | ~9 min walk · ~3 min bike (`~0.45 mi`) | Public | Riparian cottonwood/willow tree line and paved regional multi-use greenway running north–south beyond the eastern campus edge (`x ≈ +145, z ≈ -10`) connecting San Francisco Bay Trail to Mountain View & Sunnyvale. |
| **East / SE (`+X`)** | `landmark-nasa-ames` | **NASA Ames Research Center & Hangar One** · `Moffett Federal Airfield` (`37.4140° N, 122.0505° W`) | ~12 min bike · ~6 min drive (`~1.7 mi`) | Public Visitor Area / Federal Airfield | Monumental parabolic barrel-vault steel silhouette of historic 1933 **Hangar One** (`345 m long × 60 m tall`) clearly recognizable on the far east-southeast horizon (`x ≈ +240, z ≈ +85`). |
| **South (`+Z`)** | `landmark-charleston-park` | **Charleston Park** · `1500–1650 Charleston Rd` (`37.4208° N, 122.0822° W`) | ~1 min walk (Adjacent) | Public | Seamless 5-acre public neighborhood lawn, curved gravel/paved walking loops, picnic groves, and mature Valley & Coast live oaks extending immediately south of `z = +58` (`x ≈ -18, z ≈ +92`) with zero perimeter fencing. |
| **South (`+Z`)** | `landmark-charleston-campus` | **Google Charleston Campus** · `Charleston Rd Corridor` | ~3 min walk · ~1 min bike (`~0.2 mi`) | Exterior walkways public; offices Googlers Only | Mid-rise glass & warm stucco Silicon Valley office buildings framing Charleston Rd to the south/southwest (`x ≈ -72, z ≈ +105`) linked by GBike lanes and shaded pedestrian paths. |
| **South (`+Z`)** | `landmark-chm` | **Computer History Museum** · `1401 N. Shoreline Blvd` (`37.4144° N, 122.0768° W`) | ~12 min walk · ~4 min bike (`~0.58 mi`) | Public (Ticketed Museum) | Distinctive modern white curved-fascia & glass-pavilion landmark (`x ≈ -22, z ≈ +190`) visible southward along the N. Shoreline Blvd axis just north of US-101. |

### 3.2 Physical Campus Wayfinding Signage Totems (`CAMPUS_WAYFINDING_SIGNS`)
Modeled on Mountain View's real Google campus pedestrian wayfinding totems: slim vertical **matte-charcoal anodized aluminum & FSC light-oak directional pylons** (`~2.4 m tall × 0.52 m wide × 0.14 m deep`) with subtle 4-color Google dot accent bars, crisp directional arrows, walking/biking times, and clear **`Public`** vs. **`Googlers Only`** badges:
1. `sign-west-shoreline` (`[-51.5, 0, 4.5]`) — West Arrival Forecourt: Google Store straight ahead, Googleplex & Bldgs 40–43 behind/west, Shoreline Amphitheatre & Bay View left/north, Computer History Museum & Charleston Park right/south.
2. `sign-south-charleston` (`[-6.0, 0, 50.5]`) — South Charleston Park Gateway: Charleston Park & Google Charleston Campus straight/south, Computer History Museum south down Shoreline, The Orb & Café behind/north, Halo & Stevens Creek Trail east.
3. `sign-east-gardens` (`[46.5, 0, 18.0]`) — East Native Oak & Trail Crossing: Google Alta / Alta Visitor Garage & Stevens Creek Trail east, NASA Ames Hangar One east-southeast, Halo south, The Huddle & Café west.
4. `sign-central-plaza` (`[-14.5, 0, 24.5]`) — Central Plaza Crossroads: Orients arriving guests to all 4 ground-floor public venues (Google Store, Pop-Up Shop, Café, Huddle) + *The Orb*, *Curious*, *Rockspinner*, and Charleston Park.
5. `sign-north-concourse` (`[-45.5, 0.02, -16.2]`) — West Concourse Threshold: Clearly distinguishes the public **Google Visitor Experience** ground-floor strip from **Gradient Canopy Offices (Googlers Only)** to the north, plus **Bay View Campus** & **Shoreline Amphitheatre** north.
6. `sign-sw-bikeway` (`[-54.5, 0, 34.0]`) — Southwest N. Shoreline Blvd Bikeway Marker: Cyclist-scaled directional sign for N. Shoreline Blvd Bikeway, Googleplex (`2 min bike`), Computer History Museum (`4 min bike`), Bay View (`5 min bike`), and Stevens Creek Trail (`3 min bike`).
