# Google Visitor Experience at Gradient Canopy — Ground-Truth Spatial & Architectural Revision Spec

**Site:** Google Visitor Experience at Gradient Canopy (2000 N. Shoreline Blvd, Mountain View, CA 94043)  
**Purpose:** Ground-truth architectural, street, elevation, entrance, and public-art spatial specification to correct v1 layout inaccuracies and align our 3D world with the real Mountain View campus.

---

## 1. Summary of v1 Inaccuracies vs. Real-World Ground Truth

| Area | v1 Inaccuracy (What Was Wrong) | Real-World Ground Truth (v2 Revision Target) |
|---|---|---|
| **Building Entrances** | Single generic central `"Visitor Entrance & Lobby"` (`x: -14..14, z: 10..22`) with Store/Café tucked behind it | **SEPARATE, distinct street-facing entrances** along the elevated front facade: **Google Store** (west/left), **Pop-Up Shop** (center-left), **The Huddle** (center-right), and **Café @ Mountain View** (east/right, with its own elevated outdoor patio). No generic shared lobby. |
| **Elevation & Stairs** | Everything sat flat at `Y = 0` (`floorY: 0.04`) | Gradient Canopy's public ground floor sits on an **elevated architectural podium/terrace (`Y = +1.80 m`)** above street/plaza grade (`Y = 0.0 m`). **Three wide concrete staircases** (including central stepped seating) and **two flanking ADA ramps** descend from the elevated promenade down to the street sidewalk. |
| **Street Separation** | Building opened straight onto a continuous flat plaza slab with no road | **Joaquin Road** (`z = +12.0` to `+23.0`, 11 m curb-to-curb) runs directly between the Gradient Canopy building (north side) and the Outdoor Art Plaza / Charleston Park (south side), complete with two vehicle lanes, green Class II bike lanes, sidewalks, ADA drop-off bay, and raised zebra crosswalks. |
| **Public Art Placement** | Sculptures scattered arbitrarily right outside the fake lobby on the same side as the building | All 6 Burning Man Project outdoor sculptures sit **across Joaquin Road** in the **Outdoor Art Plaza & Charleston Park** (`z = +26` to `+66`), with ***The Orb*** anchoring the central-west plaza across from the Google Store, ***Go*** and ***Curious*** on the west/southwest plaza & garden walk, ***Rockspinner*** on the central-east walkway, ***Quantum Meditation II*** on the southern promenade, and ***Halo*** perched on a **landscaped grassy knoll (`Y = +0.80 m`)** on the southeast park edge. |

---

## 2. Real-World Street & Site Geography

### 2.1 Campus Context & Street Name
- **Building Address:** 2000 N. Shoreline Blvd, Mountain View, CA 94043 (Gradient Canopy / formerly *Charleston East*, designed by BIG & Heatherwick Studio).
- **Separating Street:** **Joaquin Road** runs directly between the public frontage of **Gradient Canopy** and **The Plaza / Charleston Park** (connecting toward Charleston Road and N. Shoreline Blvd; visitor parking at Alta Garage, 1001 Alta Ave, and Shoreline Amphitheatre Lot C).
- **Cardinal Alignment in 3D World Coordinates** (Right-handed, Y-up, meters):
  - **`-Z` (North / Back):** Gradient Canopy building interior (Google Store, Pop-Up Shop, The Huddle, Café @ Mountain View) & private campus core behind it.
  - **`+Z` (South / Front):** Elevated Promenade → Stairs & Ramps → North Sidewalk → **Joaquin Road** → South Sidewalk → **Outdoor Art Plaza & Charleston Park**.
  - **`-X` (West / Left when facing the building from the Plaza):** **Google Store** wing, West ADA drop-off & ramp, *Go*, *The Orb*, *Curious*.
  - **`+X` (East / Right when facing the building from the Plaza):** **Café @ Mountain View** wing, Elevated Outdoor Café Patio, East ADA ramp, *Rockspinner*, *Halo* (on grassy knoll).

### 2.2 Joaquin Road Cross-Section (`z = +9.0` to `z = +26.0`)
Total street corridor width = **17.0 m** (`z = +9.0` to `+26.0`), running East–West along the X-axis (`x = -75` to `+75`):

| Z Range (m) | Width | Element | Elevation `Y` | Visual & Architectural Details |
|---|---|---|---|---|
| `z = 9.0 .. 12.0` | `3.0 m` | **North Sidewalk (Building Side)** | `0.00 m` | Light warm architectural concrete pavers (`#D5D1C8`), street trees in tree grates, bollard lighting, **ADA Drop-Off Bay** at `x = -42..-30`, G-Bike docking rack at `x = -48..-38`. |
| `z = 12.0 .. 13.5` | `1.5 m` | **Westbound Class II Bike Lane** | `-0.06 m` | Muted green thermoplastic bike lane (`#3A7D54`) with white bike stencil & solid white stripe. |
| `z = 13.5 .. 17.5` | `4.0 m` | **Westbound Traffic Lane** | `-0.06 m` | Dark charcoal asphalt (`#383B40`) with subtle aggregate noise. |
| `z = 17.5` | `0.2 m` | **Centerline** | `-0.06 m` | Double solid yellow centerline (`#E5B82E`) broken cleanly at raised crosswalks. |
| `z = 17.5 .. 21.5` | `4.0 m` | **Eastbound Traffic Lane** | `-0.06 m` | Dark charcoal asphalt (`#383B40`). |
| `z = 21.5 .. 23.0` | `1.5 m` | **Eastbound Class II Bike Lane** | `-0.06 m` | Muted green thermoplastic bike lane (`#3A7D54`) with white bike stencil & curb gutter. |
| `z = 23.0 .. 26.0` | `3.0 m` | **South Sidewalk (Plaza Side)** | `0.00 m` | Light warm concrete pavers (`#D5D1C8`), pedestrian wayfinding pylons (`Google Visitor Experience / The Plaza`), street trees. |

### 2.3 Raised Pedestrian Crosswalks (3 Crossings Across Joaquin Road)
Modeled as flush, gently ramped **raised speed-table crosswalks (`Y = 0.00 m`)** with crisp white continental zebra bars (`0.6 m` wide stripes spaced `0.6 m` apart) and yellow tactile ADA detectable-warning domes at both curbs:
1. **West Crosswalk (Google Store ↔ *The Orb* / *Go*):** `x = -26.0` to `-20.0` (width `6.0 m`), aligned directly with the **Google Store Grand Staircase**.
2. **Center Crosswalk (Central Stepped Plaza ↔ Main Plaza Arrival):** `x = -3.5` to `+3.5` (width `7.0 m`), aligned directly with the **Central Grand Stairs & Stepped Seating**.
3. **East Crosswalk (Café @ Mountain View ↔ *Rockspinner* / *Halo*):** `x = +20.0` to `+26.0` (width `6.0 m`), aligned directly with the **Café Terrace Staircase**.

---

## 3. Elevation, Podium Terrace, Stairs & ADA Ramps

### 3.1 Podium Elevation (`Y = +1.80 m`)
- Gradient Canopy's entire public interior floorplate (`z <= -4.0`), covered front promenade (`z = -4.0` to `+4.0`), and elevated outdoor Café patio (`x = +14.0` to `+44.0, z = -4.0` to `+4.0`) sit on a **raised architectural concrete plinth at `Y = +1.80 m`** above street/plaza level (`Y = 0.00 m`).
- Why `1.80 m` (~5 ft 11 in)? It matches North Bayshore's flood-resilient podium elevation, provides a dramatic elevated overlook of the street and art plaza, and divides cleanly into **12 standard architectural stair risers** (`12 × 0.15 m = 1.80 m`).

### 3.2 Transition Zone (`z = +4.0` to `z = +9.0`, Depth = `5.0 m`)
Along the entire front edge of the podium (`x = -46` to `+46`), the `1.80 m` grade drop is articulated into three staircases, two gentle ADA ramps, and landscaped concrete retaining planters:

1. **West Google Store Grand Staircase (`x = -29.0` to `-17.0`, `z = +4.0` to `+9.0`):**
   - `12.0 m` wide, 12 cast-concrete steps (`0.15 m` rise, `0.416 m` tread), brushed stainless-steel handrails on edges + center divider, subtle warm-white under-nosing LED strips (`#FFE6B8`).
   - Leads directly up to the **Google Store entrance** (`x = -23, z = -4`).
2. **Central Grand Stairs & Amphitheater Stepped Seating (`x = -6.0` to `+6.0`, `z = +4.0` to `+9.0`):**
   - `12.0 m` wide split design: outer `3.0 m` flanking stairs (`x = -6..-3` and `x = +3..+6`) for brisk walking + central `6.0 m` wide **warm-oak-topped stepped seating tiers** (`4 × 0.45 m` seat steps) facing south toward Joaquin Rd and *The Orb*.
   - Leads up to the promenade between the **Pop-Up Shop** (`-X`) and **The Huddle** (`+X`).
3. **East Café Terrace Staircase (`x = +17.0` to `+29.0`, `z = +4.0` to `+9.0`):**
   - `12.0 m` wide, 12 cast-concrete steps with brushed stainless-steel handrails and step-nosing LEDs.
   - Leads directly up to the **Café @ Mountain View entrance** (`x = +24, z = -4`) and the **Elevated Outdoor Café Patio**.
4. **West ADA Accessible Ramp (`x = -46.0` to `-29.0`, `z = +4.0` to `+7.5`):**
   - Gentle `1:10`–`1:12` architectural concrete ramp (`17.0 m` run for `1.80 m` rise) running parallel to the building facade from the West ADA Drop-Off sidewalk (`x = -46, Y = 0.0`) up to the Google Store promenade (`x = -29, Y = 1.80`), with brushed aluminum double-rail balustrades and low planter backing.
5. **East ADA Accessible Ramp (`x = +29.0` to `+46.0`, `z = +4.0` to `+7.5`):**
   - Symmetric `17.0 m` concrete ramp rising westward from the East sidewalk (`x = +46, Y = 0.0`) up to the Elevated Café Patio (`x = +29, Y = 1.80`), with brushed aluminum balustrades.
6. **Landscaped Retaining Walls & Planters (`x = -17.0..-6.0` and `x = +6.0..+17.0`, `z = +4.0..+9.0`):**
   - Architectural poured-concrete retaining walls (`#D5D1C8`, `1.80 m` tall) tiered into lush native planter beds filled with coastal sagebrush, golden bunchgrass, California poppies, and low glass safety railings along the top promenade edge (`z = +4.0`).

---

## 4. Separate Entrances & Elevated Gradient Canopy Facade

### 4.1 Architectural Facade Character (Viewed from Street Level)
- **Sweeping Dragonscale Solar Canopy (`Y = 8.2 m` eave → `18.5 m` crown):** Overhangs the elevated promenade (`z = -30` to `+5.5`, `x = -48` to `+48`) with shimmering silver-pewter BIPV diamond shingles (`#8E979F`) on top and warm FSC blond-oak slatted acoustic timber soffits (`#D4B48C`) underneath.
- **Cruciform White Steel Columns (`#EDEBE6`):** Rise from the elevated podium (`Y = 1.80 m`) along the promenade colonnade (`z = +3.2`) and interior structural bays.
- **Floor-to-Ceiling Low-Iron Glass Curtain Wall (`z = -4.0`, `Y = 1.80 m` to `8.0 m`):** Slender dark-charcoal anodized mullions (`#34373B`), transparent glazing revealing interior wood fixtures, café counters, and murals from street level.

### 4.2 Four Separate Public Entrances (West-to-East Along `z = -4.0`, Floor `Y = +1.80 m`)
**NO shared generic lobby.** Each venue has its own distinct glazed storefront, dedicated automatic sliding/double glass doors, and clean architectural signage mounted on the mullion transom (`Y = 5.2 m`):

| Order (L→R) | Venue | Interior Bounds `(X, Z)` | Floor `Y` | Dedicated Entrance Portal | Facade Signage & Distinguishing Features |
|---|---|---|---|---|---|
| **1 (Far Left / West)** | **Google Store** | `x: -38 .. -14`<br>`z: -24 .. -4` | `1.80 m` | **`x = -23.0, z = -4.0`**<br>(4.2 m wide glass sliding doors) | Crisp **`G  Google Store`** illuminated fascia sign; warm oak ceiling baffles visible through glass; iconic 120-ft curved blond-oak display spine, Pixel/Nest/Fitbit tables, and exclusive merch wall inside. |
| **2 (Center-Left)** | **Pop-Up Shop** | `x: -14 .. -2`<br>`z: -24 .. -4` | `1.80 m` | **`x = -8.0, z = -4.0`**<br>(3.2 m wide glass doors) | **`Pop-Up Shop`** clean minimal sign + rotating Bay Area makers window vitrines (San José Made / MOMENT aesthetic). Internal doorway connects east to The Huddle. |
| **3 (Center-Right)** | **The Huddle** | `x: -2 .. +14`<br>`z: -24 .. -4` | `1.80 m` | **`x = +6.0, z = -4.0`**<br>(3.6 m wide glass doors) | **`The Huddle`** signage; acoustic timber wall ribs, flexible tiered seating, panoramic AV screen, and Kelly Ording's *The Optimist* mural visible inside. Internal passage connects east to Café. |
| **4 (Far Right / East)** | **Café @ Mountain View** | `x: +14 .. +38`<br>`z: -24 .. -4` | `1.80 m` | **`x = +24.0, z = -4.0`**<br>(4.2 m wide glass sliding doors) | **`Café @ Mountain View`** signage; honed white marble espresso counter, subway tile backsplash, warm globe pendants, and *Farm to Table Roadtrip* mural visible through glass. |

### 4.3 Elevated Outdoor Café Patio (`Y = +1.80 m`)
- **Footprint:** `x = +14.0` to `+44.0`, `z = -4.0` to `+4.0` (seamlessly integrated with the east half of the elevated promenade, plus an extra east terrace deck `x = +38.0..+46.0, z = -16.0..+4.0` on the right flank of the Café).
- **Furnishings:** Circular light-oak/stone bistro tables, sage-green & cream canvas umbrellas, modern café chairs, low planter borders, and a frameless glass balustrade along the elevated drop-off edge overlooking Joaquin Rd and *Halo*.

---

## 5. Exact Public Art Placement (Across Joaquin Road in the Outdoor Plaza)

All 6 real-world Burning Man Project outdoor sculptures are located **south of Joaquin Road** (`z >= +26.0`) in the **Outdoor Art Plaza & Charleston Park** (`Y = 0.00 m`, except *Halo* on its `+0.80 m` grassy knoll):

| # | Sculpture | Artist | Exact 3D Position `(X, Y, Z)` | Footprint / Height | Real-World Spatial Context & Sightlines |
|---|---|---|---|---|---|
| **1** | ***The Orb*** | Marc Fornes / THEVERYMANY | **`(-10, 0.0, +38)`** | `~14 m Ø × 10.0 m H` | **Central-West Plaza Anchor.** Directly across Joaquin Rd from the **Google Store** crosswalk (`x = -23` to `-10`). Monumental white riveted aluminum shell visitors can walk directly underneath and through. |
| **2** | ***Go*** | Hou de Sousa | **`(-28, 0.0, +36)`** | `~5.5 m Ø × 2.6 m H` | **West Paved Plaza.** Positioned west of *The Orb* near the Google Store crosswalk; open ribbed dome with 600 flippable black/white interactive discs. |
| **3** | ***Curious*** | Mr & Mrs Ferguson Art | **`(-34, 0.0, +50)`** | `~2.2 m W × 2.7 m H` | **Southwest Garden Walkway.** Life-sized copper-penny grizzly bear standing beside native California oak & coastal sagebrush planting beds south-west of *Go*. |
| **4** | ***Rockspinner*** | Zachary Coffin | **`(+8, 0.0, +42)`** | `~2.4 m Ø × 2.4 m H` | **Central-East Plaza Walkway.** Multi-ton Sierra granite boulder on stainless pivot along the main pedestrian spine between the Center and Café crosswalks. |
| **5** | ***Quantum Meditation II*** | Julian Voss-Andreae | **`(-14, 0.0, +56)`** | `~1.8 m W × 2.5 m H` | **South Promenade / Meadow Edge.** Sliced mirror-polished stainless-steel meditating figure oriented along the north–south garden path behind *The Orb* so walking straight toward it triggers the optical disappearing effect. |
| **6** | ***Halo*** | SOFTlab | **`(+30, +0.80, +52)`** | `~7.0 m Ø × 8.5 m H` | **Southeast Landscaped Grassy Knoll.** Perched slightly apart from the main paved plaza on a gentle `0.80 m` tall grassy hill (`radius 11 m`) near the oak tree line, directly visible across Joaquin Rd from the Elevated Café Patio! |

---

## 6. Top-Down Master Site Plan & Elevation Cross-Section

### 6.1 Top-Down ASCII Plan (`-Z` North = Top, `+Z` South = Bottom, `-X` West = Left, `+X` East = Right)

```
                                 NORTH (-Z) — GRADIENT CANOPY PRIVATE CAMPUS CORE (z = -45..-24)
       +=======================================================================================================+
       |  [DRAGONSCALE SOLAR CANOPY ROOF: x = -48..+48, z = -30..+5.5 | Eave Y = 8.2m, Crown Y = 18.5m]       |
       |                                                                                                       |
       |   +---------------------+  +-----------+  +---------------+  +---------------------+                  |
       |   |    GOOGLE STORE     |  |  POP-UP   |  |  THE HUDDLE   |  |  CAFÉ @ MTN VIEW    |  [East Patio     |
       |   |   x: -38 .. -14     |  |   SHOP    |  |  x: -2 .. +14 |  |   x: +14 .. +38     |   Extension      |
       |   |   z: -24 .. -4      |  | -14 .. -2 |  |  z: -24 .. -4 |  |   z: -24 .. -4      |   x: +38..+46    |
       |   |   Floor Y = 1.80m   |  | Y = 1.80m |  |  Floor Y=1.80 |  |   Floor Y = 1.80m   |   z: -16..+4     |
       |   +======[DOOR -23]=====+  +=[DOOR -8]=+  +===[DOOR +6]===+  +======[DOOR +24]=====+   Y = 1.80m]     |
       |                                                                                                       |
       |   ELEVATED COVERED PROMENADE (x: -44..+14, z: -4..+4, Y=1.80m) | ELEVATED CAFÉ PATIO (x: +14..+44)   |
       +=========+===========+===========+===========+===========+===========+===========+=========+===========+
       | W. RAMP | W. STAIRS | PLANTER   | C. STAIRS | PLANTER   | E. STAIRS | E. RAMP   |                     |
       | -46..-29| -29..-17  | -17..-6   |  -6..+6   |  +6..+17  | +17..+29  | +29..+46  |  z = +4.0 .. +9.0   |
       | 0→1.80m | 1.80→0m   | Retaining | (Stepped  | Retaining | 1.80→0m   | 1.80→0m   |  (Grade Transition) |
       +---------+-----------+-----------+-----------+-----------+-----------+-----------+---------------------+
       |  [GBikes] [ADA Drop-Off]        NORTH SIDEWALK (z = +9.0 .. +12.0, Y = 0.0m)                          |
       +===================+=====+===================+=====+===================+=====+=========================+
       |   Bike Lane (WB)  | ||| |                   | ||| |                   | ||| |   z = +12.0 .. +13.5    |
       |   JOAQUIN ROAD    | ||| |  2-Lane Asphalt   | ||| |   JOAQUIN ROAD    | ||| |   z = +13.5 .. +21.5    |
       |   (Y = -0.06m)    | ||| |  (Double Yellow)  | ||| |   (Y = -0.06m)    | ||| |   (Crosswalks Y = 0.0m) |
       |   Bike Lane (EB)  | ||| |                   | ||| |                   | ||| |   z = +21.5 .. +23.0    |
       +===================+=====+===================+=====+===================+=====+=========================+
       |                                 SOUTH SIDEWALK (z = +23.0 .. +26.0, Y = 0.0m)                         |
       +-------------------------------------------------------------------------------------------------------+
       |                                                                                                       |
       |                      OUTDOOR ART PLAZA & CHARLESTON PARK (z = +26.0 .. +75.0, Y = 0.0m)               |
       |                                          [SPAWN: (0, 1.7, +29) looking -Z]                            |
       |                                                                                                       |
       |         (Go)                 (( THE ORB ))                                                            |
       |     x: -28, z: +36          x: -10, z: +38                   (Rockspinner)                            |
       |                                                              x: +8, z: +42                            |
       |                                                                                                       |
       |     (Curious - Bear)                                                                                  |
       |      x: -34, z: +50                                                    ((( HALO )))                   |
       |                                                                       x: +30, z: +52                  |
       |                          (Quantum Meditation II)                     [Grassy Knoll +0.80m]            |
       |                              x: -14, z: +56                                                           |
       |                                                                                                       |
       |~~~~~~~~~~~~~~~~~~~~~~~ NATIVE OAK WOODLANDS, POLLINATOR MEADOWS & GREEN LOOP ~~~~~~~~~~~~~~~~~~~~~~~~~|
                                          SOUTH (+Z) — CHARLESTON PARK (z = +65..+80)
```

### 6.2 North–South Elevation Cross-Section (Along `x = -23` Store Axis or `x = +24` Café Axis)

```
Y (m)
18.5 +           ___---~~~---___  Dragonscale Solar Canopy (BIPV Shingles)
     |       _--~               ~--_
 8.2 +     _~  Timber Soffit        ~_ (Overhang to z=+5.5)
     |     |      |                  |
     |     |Glass |   Store / Café   |
 1.8 +-----+======+==================+====+ (Elevated Promenade Y=1.80m)
     |     |   Interior Floor 1.80m       |\
     |     |                              | \  12-Step Grand Stairs (z=+4..+9)
 0.0 +-----+------------------------------+--\----+------------+-----------+----------------------+
     |                                            |  N. Walk   | JOAQUIN   | S. Walk & ART PLAZA  |
-0.06+                                            |            | RD (-0.06)| (The Orb / Halo)     |
     z=-24       z=-4                          z=+4           z=+9   +12..+23  z=+26             z=+65
```

---

## 7. Concrete 3D Coordinate & Code Revision Plan for `src/config/worldLayout.ts`

### 7.1 Updated Constants
- **`WORLD_BOUNDS`:** `{ minX: -75, maxX: 75, minZ: -45, maxZ: 80, groundY: 0 }`
- **`PODIUM_HEIGHT`:** `1.8` (meters)
- **`CANOPY_BOUNDS`:** `{ minX: -48, maxX: 48, minZ: -30, maxZ: 5.5, eaveHeight: 8.2, crownHeight: 18.5, floorY: 1.8 }`
- **`STREET_BOUNDS`:** `{ minX: -75, maxX: 75, minZ: 12.0, maxZ: 23.0, northSidewalkMinZ: 9.0, southSidewalkMaxZ: 26.0, roadY: -0.06 }`
- **`ZONE_FOOTPRINTS` (Remove generic `entrance` lobby; use separate entrances & `street` / `promenade`):**
  - `store`: `x: -38..-14, z: -24..-4, floorY: 1.8, ceilingY: 11.5`
  - `popup`: `x: -14..-2, z: -24..-4, floorY: 1.8, ceilingY: 11.5`
  - `huddle`: `x: -2..+14, z: -24..-4, floorY: 1.8, ceilingY: 11.5`
  - `cafe`: `x: +14..+38, z: -24..-4, floorY: 1.8, ceilingY: 11.5`
  - `entrance` (repurposed as **Elevated Promenade & Terrace** so existing `LocationId` union stays backwards-compatible!): `x: -46..+46, z: -4..+9, floorY: 1.8, ceilingY: 10.0`
  - `plaza`: `x: -44..+44, z: +26..+66, floorY: 0.0, ceilingY: 30`
  - `art-walk`: `x: -44..-16, z: +30..+62, floorY: 0.0, ceilingY: 30`
  - `gardens`: `x: -75..+75, z: -45..+80, floorY: 0.0, ceilingY: 30`
- **`CAFE_PATIO_BOUNDS`:** `{ minX: 14, maxX: 46, minZ: -16, maxZ: 4, floorY: 1.8 }`

### 7.2 Smooth Walkable Ground Height Function: `getGroundHeightAt(x: number, z: number): number`
`architect` should export `getGroundHeightAt(x, z)` from `src/config/worldLayout.ts` and wire it into the player controller / camera height (`eyeHeight = getGroundHeightAt(x, z) + 1.65`) so walking up/down all stairs, ADA ramps, raised crosswalks, and Halo's grassy knoll is completely smooth:

```ts
export const PODIUM_Y = 1.8;
export const ROAD_Y = -0.06;

export function getGroundHeightAt(x: number, z: number): number {
  // 1. Elevated Gradient Canopy podium, interior, promenade & café patio
  if (z <= 4.0 && x >= -48 && x <= 48) {
    return PODIUM_Y;
  }

  // 2. Grade transition zone: stairs & ADA ramps (z = 4.0 .. 9.0)
  if (z > 4.0 && z < 9.0) {
    const stairT = 1 - (z - 4.0) / 5.0; // 1.0 at z=4 (top), 0.0 at z=9 (bottom)

    // West Google Store Grand Stairs
    if (x >= -29 && x <= -17) return stairT * PODIUM_Y;

    // Central Grand Stairs & Stepped Seating
    if (x >= -6 && x <= 6) return stairT * PODIUM_Y;

    // East Café Terrace Stairs
    if (x >= 17 && x <= 29) return stairT * PODIUM_Y;

    // West ADA Ramp (rises eastbound from x=-46 @ Y=0 to x=-29 @ Y=1.80)
    if (x >= -46 && x < -29 && z <= 7.5) {
      const rampT = (x - -46) / 17.0;
      return Math.max(0, Math.min(1, rampT)) * PODIUM_Y;
    }

    // East ADA Ramp (rises westbound from x=+46 @ Y=0 to x=+29 @ Y=1.80)
    if (x > 29 && x <= 46 && z <= 7.5) {
      const rampT = (46 - x) / 17.0;
      return Math.max(0, Math.min(1, rampT)) * PODIUM_Y;
    }

    // Retaining wall / planter sections snap to street level if approached from south
    return 0;
  }

  // 3. Joaquin Roadway (z = 12.0 .. 23.0), with flush raised crosswalks at Y = 0
  if (z > 12.0 && z < 23.0) {
    const onCrosswalk =
      (x >= -26 && x <= -20) ||
      (x >= -3.5 && x <= 3.5) ||
      (x >= 20 && x <= 26);
    return onCrosswalk ? 0 : ROAD_Y;
  }

  // 4. Halo's landscaped grassy knoll in Southeast Plaza (center: +30, +52; radius: 11m; height: +0.80m)
  const dx = x - 30;
  const dz = z - 52;
  const dist = Math.hypot(dx, dz);
  if (dist < 11.0) {
    return 0.8 * (0.5 + 0.5 * Math.cos((Math.PI * dist) / 11.0));
  }

  // 5. Default street sidewalk, Outdoor Art Plaza & Charleston Park ground level
  return 0;
}
```

### 7.3 Updated Spawn & Teleport Destinations (All Eye Heights = `getGroundHeightAt(x, z) + 1.65`)
- **`INITIAL_SPAWN`:** `position: [0, 1.65, 28.5]`, `lookAt: [0, 4.5, 0]` — Standing on the Outdoor Art Plaza edge looking directly across **Joaquin Road** toward the **elevated Gradient Canopy**, grand stairs, separate **Google Store** (left) and **Café @ Mountain View** (right) entrances, with *The Orb* framing the foreground.
- **`plaza`:** `position: [0, 1.65, 31]`, `lookAt: [-10, 4.0, 38]`
- **`entrance` (Elevated Promenade):** `position: [0, 3.45, 2.0]`, `lookAt: [0, 2.5, 28]` (elevated overlook of Joaquin Rd & Plaza!)
- **`store`:** `position: [-23, 3.45, 1.0]`, `lookAt: [-23, 3.2, -14]` (directly outside & facing the separate Google Store entrance!)
- **`cafe`:** `position: [24, 3.45, 1.0]`, `lookAt: [24, 3.2, -14]` (directly outside & facing the separate Café @ Mountain View entrance!)
- **`huddle`:** `position: [6, 3.45, -8]`, `lookAt: [6, 3.6, -22]`
- **`popup`:** `position: [-8, 3.45, -8]`, `lookAt: [-8, 3.2, -18]`
- **`art-walk`:** `position: [-22, 1.65, 44]`, `lookAt: [-10, 4.0, 38]` (surrounded by *The Orb*, *Go*, *Curious*, and *Quantum Meditation II*)
- **`gardens`:** `position: [18, 1.65, 52]`, `lookAt: [30, 4.2, 52]` (facing *Halo* perched on its grassy knoll)

### 7.4 Collision & Retaining Wall Rules
- Add solid collision boxes for the **retaining wall planters** (`x: -17..-6, z: 4..9` and `x: +6..+17, z: 4..9`) and the **glass patio balustrade** (`x: +29..+46, z: 3.8..4.2`) so players naturally use the 3 staircases or 2 ADA ramps to transition between `Y = 0` and `Y = 1.80 m` rather than walking off a 1.8 m ledge.
- Ensure all interior furniture, walls, signage, lighting, and NPCs/props inside `store`, `popup`, `huddle`, `cafe`, and `cafePatio` sit on `Y = 1.80 m` (e.g., wrap the entire Gradient Canopy interior + promenade group in `<group position={[0, PODIUM_Y, 0]}>`!).
