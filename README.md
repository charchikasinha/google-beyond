# Google Visitor Experience — Gradient Canopy 3D Digital Twin

An interactive, browser-based 3D digital twin of the **Google Visitor Experience at Gradient Canopy** (`2000 N. Shoreline Blvd, Mountain View, California`), built with Three.js, React, TypeScript, Tailwind CSS, and Vite.

**Live Demo:** [https://charchikasinha.github.io/google-beyond/](https://charchikasinha.github.io/google-beyond/)

---

## Highlights

### Architecture & Biophilic Campus
- **Dragonscale Solar Canopy:** Parametric scalloped solar roof inspired by BIG (Bjarke Ingels Group) & Heatherwick Studio, with clerestory ribbon windows, angled timber soffit framing, exposed structural diagrid columns, and a shaded public colonnade.
- **Seamless Walk-In Ground Floor:** Walk straight from the travertine public plaza into every open-to-the-public interior space without loading screens:
  - **Google Store:** Warm oak *Cabinet of Curiosities*, Pixel / Watch / Buds / Nest display tables, interactive 3D Product Inspector, and Mountain View merchandise.
  - **Café @ Mountain View:** Full espresso bar, tiled backsplash, overhead menu boards, *Farm to Table Roundtrip* mural, simulated mobile coffee ordering (`#MV-...`), and shaded outdoor teak patio.
  - **The Huddle:** Acoustic timber community event hall with a live LED presentation wall synced to the Huddle Events Kiosk (distinguishing real Google Visitor Experience programs from clearly labeled simulated workshops).
  - **Pop-Up Shop:** Rotating Bay Area local maker booths and goods showcase.
  - **Gradient Canvas Concourse:** Interior pedestrian spine connecting all venues alongside generative digital art installations.
- **Mountain View Landscape & Atmosphere:** California coastal live oaks, native pollinator gardens, Santa Cruz Mountains horizon ridge, animated clouds, live ambient visitors, iconic colorful GBikes, and dynamic lighting across 5 times of day (`Morning`, `Afternoon`, `Golden Hour`, `Sunset`, `Night`).

### Public Art Collection
Explore and inspect real-world and site-inspired installations across the plaza and interiors:
- **The Orb** — *MARC FORNES / THEVERYMANY* (perforated architectural lantern pavilion)
- **Halo** — *SOFTlab / Michael Szivos & Arup* (walk-in dichroic acrylic geode pavilion with night LED glow)
- **Curious** — *Mr. & Mrs. Ferguson Art*
- **Rockspinner** — *Zachary Coffin* (interactive kinetic granite sculpture)
- **Quantum Meditation II** — *Julian Voss-Andreae* (perspective-vanishing stainless steel figure)
- **Go** — *Hou de Sousa* (600-disc interactive flip pavilion)
- **Farm to Table Roundtrip** — *John Patrick Thomas* (Café mural)
- **Maka Oniye (Breathing Earth)** — *Angelica Trimble-Yanu*
- **Gradient Canvas** — *Refik Anadol, Casey Reas, Trevor Paglen, Sasha Stiles & Alexandra Daisy Ginsberg*

### Interactive Experiences & Discovery
- **Discovery Mode & Architectural Hotspots:** Highlight structural, solar, water, ecology, and community sustainability features around the campus.
- **Virtual Discovery Hub:** Interactive Google History Timeline, Google Doodles Archive, playable 60fps Chrome Dinosaur Runner, offline Simulated Gemini Live campus guide, Android Mascot Studio, and hidden Mountain View Easter eggs.
- **Procedural Spatial Audio:** Optional Web Audio soundscape with footsteps by surface type, plaza ambience, café murmur, and UI chimes (always starts muted or waits for explicit user gesture).
- **Photo Mode & Minimap:** Clean HUD-free snapshots with instant PNG export, interactive architectural minimap teleportation, and "I'm Feeling Lucky" random campus jumps.

---

## Exploration Modes & Controls

| Input | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Walk smoothly across the plaza and inside ground-floor rooms |
| `Shift` | Sprint (or boost flight speed in Drone mode) |
| `Click & Drag` | Look around in First-Person, Third-Person, Seated, or Drone mode |
| `Click Object` / `E` | Inspect artwork, hardware, café counter, kiosks, seats & collectibles |
| `1` · `2` · `3` · `4` | Switch cameras: **Walk (1P)** · **Avatar (3P)** · **Drone** · **Orbit** |
| `Space` / `E` · `Q` / `C` | Ascend / Descend smoothly in Drone mode |
| `H` | Toggle HUD visibility for clean architectural views |
| `Esc` | Close active modal, exit Photo Mode, or stand up from a seat |

Additional HUD modes include **Guided Tour** (multi-stop narrated architectural flythrough), **Avatar Customizer** (live third-person outfit, hair, and accessories), **Seated View** at plaza benches and café tables, and **Graphics Quality** presets (`Low` / `Medium` / `High`).

---

## Local Development & Build

Requires **Node.js 20+**.

```bash
# Install dependencies
npm ci

# Start local Vite dev server
npm run dev

# Type-check with TypeScript
npm run typecheck

# Build production bundle to ./dist (uses relative ./assets/ paths for GitHub Pages)
npm run build

# Preview production build locally
npm run preview
```

---

## Deployment

This repository deploys automatically to GitHub Pages via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) on every push to `main` (and via manual `workflow_dispatch`):

1. Checks out `main` and sets up Node 20 with npm caching
2. Runs `npm ci`, `npm run typecheck`, and `npm run build`
3. Uploads `./dist` via `actions/upload-pages-artifact@v3`
4. Publishes to GitHub Pages via `actions/deploy-pages@v4`

Architectural and curatorial site notes are documented in [`docs/SITE_RESEARCH.md`](docs/SITE_RESEARCH.md).
