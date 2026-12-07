import * as THREE from 'three';
import type {
  Collider,
  GraphicsQuality,
  Interactable,
  LocationId,
  SceneModuleContext,
  TimeOfDay,
  Vec3Tuple,
} from '../../types/world';
import {
  CAMPUS_WAYFINDING_SIGNS,
  SURROUNDING_LANDMARKS,
  type CampusWayfindingSign,
  type CompassDirection,
  type WayfindingEntry,
} from '../../data/siteContent';
import { STREET_BOUNDS } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';
import { createSeededRng, type PlazaTextureFactory } from './textures';
import { bakeGroupByMaterial } from './merge';

export interface SurroundingsBuildResult {
  group: THREE.Group;
  colliders: Collider[];
  interactables: Interactable[];
  update: (dt: number, elapsed: number, timeOfDay: TimeOfDay) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

const GOOGLE_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'] as const;

const COMPASS_VECTORS: Record<CompassDirection, [number, number]> = {
  N: [0, -1],
  NE: [Math.SQRT1_2, -Math.SQRT1_2],
  E: [1, 0],
  SE: [Math.SQRT1_2, Math.SQRT1_2],
  S: [0, 1],
  SW: [-Math.SQRT1_2, Math.SQRT1_2],
  W: [-1, 0],
  NW: [-Math.SQRT1_2, -Math.SQRT1_2],
};

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to create 2D canvas context for surroundings signage');
  }
  return [canvas, ctx];
}

/**
 * Computes the exact physical 8-way arrow glyph relative to a viewer standing
 * directly in front of a sign face whose outward world normal points along
 * `(sin(faceNormalYaw), 0, cos(faceNormalYaw))`.
 *
 * Guarantees both front AND back faces of every totem point in the true
 * physical 3D compass direction!
 */
function resolveDirectionalArrow(compass: CompassDirection, faceNormalYaw: number): string {
  const [cx, cz] = COMPASS_VECTORS[compass];
  // Viewer looks inward toward the sign along `ahead = (-sin(yaw), -cos(yaw))`
  const aheadX = -Math.sin(faceNormalYaw);
  const aheadZ = -Math.cos(faceNormalYaw);
  // Viewer's right = ahead x up = (cos(yaw), -sin(yaw))
  const rightX = Math.cos(faceNormalYaw);
  const rightZ = -Math.sin(faceNormalYaw);

  const localX = cx * rightX + cz * rightZ; // + right, - left
  const localY = cx * aheadX + cz * aheadZ; // + straight ahead, - behind

  const angle = Math.atan2(localX, localY); // [-PI, PI], 0 = straight ahead
  const octant = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
  const glyphs = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'] as const;
  return glyphs[octant];
}

/** Wraps text cleanly onto at most `maxLines` lines within `maxWidth` pixels */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        let tail = words.slice(i).join(' ');
        while (tail.length > 3 && ctx.measureText(tail).width > maxWidth) {
          tail = `${tail.slice(0, -4).trimEnd()}…`;
        }
        lines.push(tail);
        return lines;
      }
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Merges multiple BufferGeometries preserving position, normal, uv, and vertex color.
 * Disposes all source geometries and tracks the merged geometry for clean cleanup.
 */
function mergeColoredGeos(
  parts: THREE.BufferGeometry[],
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const nonIndexed = parts.map((g) => (g.index ? g.toNonIndexed() : g.clone()));
  const hasUv = nonIndexed.every((g) => Boolean(g.attributes.uv));
  const hasColor = nonIndexed.every((g) => Boolean(g.attributes.color));

  let total = 0;
  for (const g of nonIndexed) {
    if (!g.attributes.normal) g.computeVertexNormals();
    total += g.attributes.position.count;
  }

  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = hasUv ? new Float32Array(total * 2) : null;
  const col = hasColor ? new Float32Array(total * 3) : null;

  let off = 0;
  for (const g of nonIndexed) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array as Float32Array, off * 3);
    nor.set(g.attributes.normal.array as Float32Array, off * 3);
    if (uv && g.attributes.uv) uv.set(g.attributes.uv.array as Float32Array, off * 2);
    if (col && g.attributes.color) col.set(g.attributes.color.array as Float32Array, off * 3);
    off += n;
    g.dispose();
  }
  for (const orig of parts) {
    orig.dispose();
  }

  const merged = trackGeo(new THREE.BufferGeometry());
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (uv) merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  merged.computeBoundingSphere();
  return merged;
}

/** Stamps an sRGB color (with optional soft ground-to-roof AO gradient) onto vertices */
function tintGeo(
  geo: THREE.BufferGeometry,
  hex: string,
  bottomDarken = 0.0,
): THREE.BufferGeometry {
  const base = new THREE.Color(hex);
  const pos = geo.attributes.position;
  const count = pos.count;
  const arr = new Float32Array(count * 3);

  let minY = Infinity;
  let maxY = -Infinity;
  if (bottomDarken > 0) {
    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const spanY = Math.max(0.001, maxY - minY);

  for (let i = 0; i < count; i++) {
    const shade =
      bottomDarken > 0 ? 1 - bottomDarken * (1 - (pos.getY(i) - minY) / spanY) : 1;
    arr[i * 3] = base.r * shade;
    arr[i * 3 + 1] = base.g * shade;
    arr[i * 3 + 2] = base.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/**
 * Renders one crisp 512×1024 (exact 1:2 aspect) face of a Google Campus Wayfinding Totem
 * onto a power-of-two 2048×2048 atlas context, matching the 0.86m × 1.72m physical sign face
 * 1:1 so circular arrow medallions stay true circles and typography stays crisp and un-cramped.
 */
function drawWayfindingTotemFace(
  c: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  faceW: number,
  faceH: number,
  sign: CampusWayfindingSign,
  faceNormalYaw: number,
  isBack: boolean,
): void {
  c.save();
  c.translate(offsetX, offsetY);

  // Sleek satin anodized charcoal slate face
  const bgGrad = c.createLinearGradient(0, 0, 0, faceH);
  bgGrad.addColorStop(0, '#252930');
  bgGrad.addColorStop(0.55, '#1e2228');
  bgGrad.addColorStop(1, '#181b20');
  c.fillStyle = bgGrad;
  c.fillRect(0, 0, faceW, faceH);

  // Fine horizontal brushed anodized aluminum grain
  c.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let y = 0; y < faceH; y += 5) {
    c.fillRect(0, y, faceW, 1);
  }

  // Crisp hairline inner perimeter frame
  c.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  c.lineWidth = 2.5;
  c.strokeRect(14, 14, faceW - 28, faceH - 28);

  // Minimalist 4-color Google top pinstripe band
  const segW = (faceW - 56) / 4;
  GOOGLE_COLORS.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(28 + i * segW, 28, segW - 5, 6);
  });

  // Warm white-oak vertical architectural accent rule
  c.fillStyle = '#d6b488';
  c.fillRect(28, 52, 5, 134);

  // Eyebrow
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '700 13px Inter, system-ui, sans-serif';
  c.fillStyle = '#8ab4f8';
  c.fillText('GOOGLE MOUNTAIN VIEW  ·  WAYFINDING', 44, 54);

  // Main totem location heading (2 crisp lines max, never clipped)
  c.font = '700 25px "Space Grotesk", Inter, system-ui, sans-serif';
  c.fillStyle = '#f8fafc';
  const titleLines = wrapCanvasText(c, sign.title, faceW - 72, 2);
  titleLines.forEach((line, idx) => {
    c.fillText(line, 44, 80 + idx * 32);
  });

  // Subtitle / campus address
  const subY = 86 + titleLines.length * 32;
  c.font = '500 15px Inter, system-ui, sans-serif';
  c.fillStyle = '#adb5bd';
  const subLines = wrapCanvasText(c, sign.subtitle, faceW - 72, 1);
  c.fillText(subLines[0] ?? '', 44, subY);

  // Hairline divider
  const listTop = 210;
  c.fillStyle = 'rgba(255, 255, 255, 0.14)';
  c.fillRect(28, listTop - 12, faceW - 56, 2);

  // 4 Directional Wayfinding Rows
  const rowH = 176;
  sign.entries.forEach((entry: WayfindingEntry, idx: number) => {
    const ry = listTop + idx * rowH;

    // Subtle recessed architectural card fill
    c.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.044)' : 'rgba(255,255,255,0.022)';
    c.beginPath();
    c.roundRect(24, ry + 4, faceW - 48, rowH - 14, 14);
    c.fill();

    // True circular arrow medallion pointing in exact 3D world direction for THIS face
    const arrowGlyph = resolveDirectionalArrow(entry.compass, faceNormalYaw);
    const accentHex = GOOGLE_COLORS[idx % GOOGLE_COLORS.length];

    c.fillStyle = 'rgba(255, 255, 255, 0.08)';
    c.beginPath();
    c.arc(68, ry + 82, 31, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = accentHex;
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(68, ry + 82, 31, 0, Math.PI * 2);
    c.stroke();

    c.fillStyle = '#ffffff';
    c.font = '700 34px Inter, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(arrowGlyph, 68, ry + 84);

    // Destination label (crisp off-white, 2-line wrap)
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.font = '700 20px "Space Grotesk", Inter, system-ui, sans-serif';
    c.fillStyle = '#f8f9fa';
    const labelLines = wrapCanvasText(c, entry.label, faceW - 144, 2);
    labelLines.forEach((ln, lIdx) => {
      c.fillText(ln, 114, ry + 20 + lIdx * 26);
    });

    // Compass bearing + walking/biking time
    const metaY = ry + 26 + labelLines.length * 26 + 10;
    c.font = '600 15px Inter, system-ui, sans-serif';
    c.fillStyle = '#93c5fd';
    c.fillText(`${entry.compass} · ${entry.travelTime}`, 114, metaY);

    // Public vs Googlers Only access pill (placed neatly below travel time if long, or right-aligned)
    if (entry.accessBadge) {
      const isPublic = entry.accessBadge === 'Public';
      const badgeText = isPublic ? 'PUBLIC' : 'GOOGLERS ONLY';
      c.font = '700 11px Inter, system-ui, sans-serif';
      const bw = c.measureText(badgeText).width + 16;
      const metaTextW = c.measureText(`${entry.compass} · ${entry.travelTime}`).width * 1.35;
      const fitsRight = 114 + metaTextW + bw + 14 < faceW - 36;
      const bx = fitsRight ? faceW - 38 - bw : 114;
      const by = fitsRight ? metaY - 2 : metaY + 24;

      c.fillStyle = isPublic ? 'rgba(52, 168, 83, 0.22)' : 'rgba(251, 188, 5, 0.20)';
      c.beginPath();
      c.roundRect(bx, by, bw, 22, 11);
      c.fill();

      c.strokeStyle = isPublic ? 'rgba(52, 168, 83, 0.65)' : 'rgba(251, 188, 5, 0.65)';
      c.lineWidth = 1.4;
      c.stroke();

      c.fillStyle = isPublic ? '#86efac' : '#fde68a';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(badgeText, bx + bw * 0.5, by + 11.5);
    }
  });

  // Footer compass strip & interactive hint
  const footY = faceH - 96;
  c.fillStyle = 'rgba(255, 255, 255, 0.13)';
  c.fillRect(28, footY, faceW - 56, 2);

  const aheadX = -Math.sin(faceNormalYaw);
  const aheadZ = -Math.cos(faceNormalYaw);
  const headingLabel =
    Math.abs(aheadX) > Math.abs(aheadZ)
      ? aheadX > 0
        ? 'EAST → ALTA / MOFFETT'
        : 'WEST → GOOGLEPLEX'
      : aheadZ < 0
        ? 'NORTH → BAY VIEW / SHORELINE'
        : 'SOUTH → CHARLESTON / CHM';

  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.font = '700 12px Inter, system-ui, sans-serif';
  c.fillStyle = '#d6b488';
  c.fillText(headingLabel, 28, footY + 16);

  c.textAlign = 'right';
  c.fillStyle = '#8ab4f8';
  c.fillText(isBack ? 'REVERSE' : 'YOU ARE HERE', faceW - 28, footY + 16);

  c.textAlign = 'center';
  c.font = '600 13px Inter, system-ui, sans-serif';
  c.fillStyle = '#9aa0a6';
  c.fillText('CLICK OR PRESS [E] FOR DIRECTIONS', faceW * 0.5, footY + 48);

  c.restore();
}

/**
 * Packs up to 4 double-sided wayfinding totems (8 faces) into a single pure power-of-two
 * `2048 × 2048` texture atlas (4 columns × 2 rows -> each face EXACTLY `512 × 1024`, 1:2 aspect).
 * Cuts 12 individual totem-face draw calls down to JUST 2 DRAW CALLS with zero squish!
 */
function createWayfindingTexture(
  signs: CampusWayfindingSign[],
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const atlasW = 2048;
  const atlasH = 2048;
  const cellW = 512;
  const cellH = 1024;
  const [canvas, c] = makeCanvas(atlasW, atlasH);

  c.fillStyle = '#1b1e24';
  c.fillRect(0, 0, atlasW, atlasH);

  signs.forEach((sign, idx) => {
    const ox = idx * cellW;
    // Top row (canvas y: 0..1024 -> UV v: 0.5..1.0): Front face
    drawWayfindingTotemFace(c, ox, 0, cellW, cellH, sign, sign.facingYaw, false);
    // Bottom row (canvas y: 1024..2048 -> UV v: 0.0..0.5): Back face
    drawWayfindingTotemFace(c, ox, cellH, cellW, cellH, sign, sign.facingYaw + Math.PI, true);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return trackTex(tex);
}

interface HorizonMonumentPanelData {
  eyebrow: string;
  title: string;
  lines: string[];
  accentColor: string;
  badgeText: string;
  footer: string;
}

/**
 * Fits text on one clean line by stepping font size down smoothly so landmark titles
 * never truncate with an awkward ellipsis.
 */
function fitSingleLineFont(
  c: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxPx: number,
  minPx: number,
  family: string,
  weight = 700,
): number {
  let px = maxPx;
  while (px > minPx) {
    c.font = `${weight} ${px}px ${family}`;
    if (c.measureText(text).width <= maxWidth) return px;
    px -= 1;
  }
  c.font = `${weight} ${minPx}px ${family}`;
  return minPx;
}

/**
 * Packs all 6 Cardinal Horizon Direction Monuments & Roadside Campus Markers into
 * ONE power-of-two `2048 × 1024` 2×3 CanvasTexture atlas (each cell `1024 × 341`,
 * exact 3:1 aspect ratio matching the 5.40m × 1.80m and 4.80m × 1.60m physical quads!).
 * Zero horizontal stretch, true circular W/N/E/S medallions, and zero title truncation!
 */
function createHorizonMonumentsAtlasTexture(
  panels: HorizonMonumentPanelData[],
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const atlasW = 2048;
  const atlasH = 1024;
  const cols = 2;
  const rows = 3;
  const cellW = atlasW / cols; // 1024
  const cellH = atlasH / rows; // 341.333
  const [canvas, c] = makeCanvas(atlasW, atlasH);

  c.fillStyle = '#1b1e24';
  c.fillRect(0, 0, atlasW, atlasH);

  panels.forEach((opts, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const ox = col * cellW;
    const oy = Math.round(row * cellH);
    const ch = Math.round((row + 1) * cellH) - oy;

    c.save();
    c.translate(ox, oy);

    // Architectural charcoal-slate slab background
    const grad = c.createLinearGradient(0, 0, cellW, ch);
    grad.addColorStop(0, '#242830');
    grad.addColorStop(1, '#191d24');
    c.fillStyle = grad;
    c.fillRect(0, 0, cellW, ch);

    // Subtle horizontal brushed sheen
    c.fillStyle = 'rgba(255,255,255,0.018)';
    for (let y = 0; y < ch; y += 5) {
      c.fillRect(0, y, cellW, 1);
    }

    // Crisp inner perimeter keyline
    c.strokeStyle = 'rgba(255,255,255,0.18)';
    c.lineWidth = 3;
    c.strokeRect(14, 14, cellW - 28, ch - 28);

    // 4-color Google minimalist pinstripe band along top
    const segW = (cellW - 60) / 4;
    GOOGLE_COLORS.forEach((gCol, i) => {
      c.fillStyle = gCol;
      c.fillRect(30 + i * segW, 24, segW - 8, 6);
    });

    // True geometric circular compass / directional medallion on left
    const badgeR = 54;
    const badgeCX = 98;
    const badgeCY = ch * 0.53;
    c.fillStyle = 'rgba(255,255,255,0.075)';
    c.beginPath();
    c.arc(badgeCX, badgeCY, badgeR, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = opts.accentColor;
    c.lineWidth = 5;
    c.stroke();

    c.fillStyle = '#ffffff';
    c.font = '700 50px "Space Grotesk", Inter, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(opts.badgeText, badgeCX, badgeCY + 2);

    // Eyebrow
    const textX = 180;
    const maxTextW = cellW - textX - 34; // 810px
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.font = '700 16px Inter, system-ui, sans-serif';
    c.fillStyle = '#d6b488';
    c.fillText(opts.eyebrow, textX, 44);

    // Bold single-line landmark headline — auto-scaled so full title fits with ZERO truncation!
    const titlePx = fitSingleLineFont(
      c,
      opts.title,
      maxTextW,
      34,
      21,
      '"Space Grotesk", Inter, system-ui, sans-serif',
      700,
    );
    c.fillStyle = '#f8fafc';
    c.fillText(opts.title, textX, 68);

    // Clean warm divider
    const dividerY = 68 + titlePx + 14;
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.fillRect(textX, dividerY, maxTextW, 2);

    // Destination bullets with Google accent dots (auto-fitted, zero ellipsis!)
    const listStartY = dividerY + 14;
    const rowStep = opts.lines.length <= 2 ? 46 : 38;
    opts.lines.forEach((ln, lIdx) => {
      const ly = listStartY + lIdx * rowStep;
      c.fillStyle = GOOGLE_COLORS[lIdx % GOOGLE_COLORS.length];
      c.beginPath();
      c.arc(textX + 9, ly + 13, 5.5, 0, Math.PI * 2);
      c.fill();

      fitSingleLineFont(c, ln, maxTextW - 30, 22, 16, 'Inter, system-ui, sans-serif', 600);
      c.fillStyle = '#e2e8f0';
      c.fillText(ln, textX + 26, ly + 1);
    });

    // Crisp footer
    c.font = '600 15px Inter, system-ui, sans-serif';
    c.fillStyle = '#8ab4f8';
    c.fillText(opts.footer, textX, ch - 46);

    c.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return trackTex(tex);
}

/**
 * Generates an architectural Silicon Valley glass curtain-wall window grid texture
 * (diffuse + warm evening interior emissive map) so distant Googleplex, Bay View,
 * Alta/Huff, Charleston Campus, and CHM windows reflect sky by day and glow warmly at night!
 */
function createCampusCurtainGlassTextures(
  trackTex: <T extends THREE.Texture>(t: T) => T,
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cEmis, ctxE] = makeCanvas(size, size);
  const rand = createSeededRng(16004043);

  // Base slate-blue architectural glass + spandrel framing
  ctxD.fillStyle = '#47657f';
  ctxD.fillRect(0, 0, size, size);
  ctxE.fillStyle = '#09090b';
  ctxE.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 4;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * rh;

      // Sky-reflective glazed pane gradient
      const paneGrad = ctxD.createLinearGradient(x, y, x, y + rh);
      paneGrad.addColorStop(0, '#6a8fab');
      paneGrad.addColorStop(0.55, '#4b6c88');
      paneGrad.addColorStop(1, '#395268');
      ctxD.fillStyle = paneGrad;
      ctxD.fillRect(x + 2, y + 4, cw - 4, rh - 10);

      // Floor slab spandrel band
      ctxD.fillStyle = '#2d3742';
      ctxD.fillRect(x, y + rh - 6, cw, 6);
      // Slim vertical aluminum mullion
      ctxD.fillStyle = '#2b323b';
      ctxD.fillRect(x, y, 2, rh);

      // Realistic warm lit office bays at dusk/night (~62% softly lit, varied warmth)
      const litRoll = rand();
      if (litRoll > 0.34) {
        const warm = litRoll > 0.72 ? '#ffd38a' : '#d6a465';
        ctxE.fillStyle = warm;
        ctxE.fillRect(x + 3, y + 6, cw - 6, rh - 14);
      } else {
        ctxE.fillStyle = '#262b38';
        ctxE.fillRect(x + 3, y + 6, cw - 6, rh - 14);
      }
    }
  }

  const wrap = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return trackTex(tex);
  };

  return { map: wrap(cDiff), emissiveMap: wrap(cEmis) };
}

/**
 * Generates a realistic aerial Mountain View / North Bayshore macro ground canvas
 * (`1024 × 1024` mapped over `540m × 540m`) so the surrounding horizon looks like
 * real California North Bayshore campus parcels, parks & baylands instead of empty green!
 */
function createMacroCampusGroundTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
): THREE.CanvasTexture {
  const size = 1024;
  const [canvas, c] = makeCanvas(size, size);
  const rand = createSeededRng(9404301);

  const toCanvas = (wx: number, wz: number): [number, number] => [
    ((wx + 270) / 540) * size,
    ((wz + 270) / 540) * size,
  ];

  // Warm sunlit Santa Clara Valley California coastal meadow base
  c.fillStyle = '#738956';
  c.fillRect(0, 0, size, size);

  // Subtle organic California landscape parcels & seasonal grass mottling
  const meadowPatches = ['#6a814e', '#7e935d', '#627949', '#8a9966', '#6e8353'];
  for (let i = 0; i < 180; i++) {
    c.fillStyle = meadowPatches[Math.floor(rand() * meadowPatches.length)];
    c.globalAlpha = 0.34;
    c.beginPath();
    c.ellipse(
      rand() * size,
      rand() * size,
      26 + rand() * 88,
      20 + rand() * 72,
      rand() * Math.PI,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.globalAlpha = 1;

  // Northern Shoreline Park hills & San Francisco Baylands marsh tint (Z < -120)
  const northGrad = c.createLinearGradient(0, 0, 0, size * 0.32);
  northGrad.addColorStop(0, '#5a7361');
  northGrad.addColorStop(0.65, 'rgba(98, 122, 86, 0.55)');
  northGrad.addColorStop(1, 'rgba(115, 137, 86, 0)');
  c.fillStyle = northGrad;
  c.fillRect(0, 0, size, size * 0.32);

  // Lush irrigated green turf for expanded Charleston Park
  const [cpX0, cpY0] = toCanvas(-60, 62);
  const [cpX1, cpY1] = toCanvas(72, 114);
  c.fillStyle = '#5f8b47';
  c.beginPath();
  c.roundRect(cpX0, cpY0, cpX1 - cpX0, cpY1 - cpY0, 18);
  c.fill();

  // Campus architectural hardscape plazas & courtyards around neighboring Google campuses
  const drawCampusPad = (minX: number, minZ: number, maxX: number, maxZ: number, fill: string) => {
    const [x0, y0] = toCanvas(minX, minZ);
    const [x1, y1] = toCanvas(maxX, maxZ);
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x0, y0, x1 - x0, y1 - y0, 10);
    c.fill();
  };
  drawCampusPad(-186, -64, -96, 52, '#8b9087'); // Googleplex & Bldgs 40–43 courts
  drawCampusPad(-136, -6, -106, 28, '#668c4d'); // Green central Googleplex Quad
  drawCampusPad(16, -196, 152, -120, '#87918d'); // Google Bay View apron
  drawCampusPad(-154, -186, -68, -110, '#6a8752'); // Shoreline Amphitheatre park
  drawCampusPad(94, -44, 138, 82, '#8b8f8b'); // Google Alta & Huff Ave campus pad
  drawCampusPad(-126, 122, -48, 168, '#8a8e89'); // Google Charleston SW
  drawCampusPad(26, 122, 108, 166, '#8a8e89'); // Google Charleston SE
  drawCampusPad(-62, 152, 16, 198, '#959994'); // Computer History Museum plaza
  drawCampusPad(162, -26, 232, 86, '#7f848a'); // Moffett Field tarmac apron

  // Riparian Stevens Creek greenbelt strip (X ≈ 146)
  const [scX, scY0] = toCanvas(138, -220);
  const [scX1, scY1] = toCanvas(156, 220);
  c.fillStyle = 'rgba(68, 102, 58, 0.72)';
  c.fillRect(scX, scY0, scX1 - scX, scY1 - scY0);

  // Subtle fine terrain grain
  for (let i = 0; i < 6000; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    c.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(25,35,20,0.045)';
    c.fillRect(gx, gy, 2, 2);
  }

  // Soft perimeter blend toward horizon fog
  const edgeFade = c.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.34,
    size * 0.5,
    size * 0.5,
    size * 0.52,
  );
  edgeFade.addColorStop(0, 'rgba(118, 134, 96, 0)');
  edgeFade.addColorStop(1, 'rgba(138, 150, 122, 0.52)');
  c.fillStyle = edgeFade;
  c.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return trackTex(tex);
}

/**
 * Builds a double-sided sign face quad pair positioned in world space with custom
 * front & back UV atlas sub-rectangles `[u0, v0, u1, v1]`!
 */
function createWorldDoubleSidedSignQuad(opts: {
  width: number;
  height: number;
  zOff: number;
  centerY: number;
  pos: Vec3Tuple;
  rotY: number;
  frontUv: [number, number, number, number];
  backUv: [number, number, number, number];
}): THREE.BufferGeometry {
  const hw = opts.width * 0.5;
  const hh = opts.height * 0.5;
  const y0 = opts.centerY - hh;
  const y1 = opts.centerY + hh;
  const z = opts.zOff;
  const [fu0, fv0, fu1, fv1] = opts.frontUv;
  const [bu0, bv0, bu1, bv1] = opts.backUv;

  const positions = new Float32Array([
    // Front (+Z)
    -hw, y0, z, hw, y0, z, hw, y1, z,
    -hw, y0, z, hw, y1, z, -hw, y1, z,
    // Back (-Z, horizontally mirrored so text reads left-to-right from behind!)
    hw, y0, -z, -hw, y0, -z, -hw, y1, -z,
    hw, y0, -z, -hw, y1, -z, hw, y1, -z,
  ]);
  const normals = new Float32Array([
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
    0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
  ]);
  const uvs = new Float32Array([
    fu0, fv0, fu1, fv0, fu1, fv1, fu0, fv0, fu1, fv1, fu0, fv1,
    bu0, bv0, bu1, bv0, bu1, bv1, bu0, bv0, bu1, bv1, bu0, bv1,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.rotateY(opts.rotY);
  geo.translate(opts.pos[0], opts.pos[1], opts.pos[2]);
  return geo;
}

/**
 * Builds Shoreline Amphitheatre's iconic twin-peak bright-white parabolic tensile tent canopy!
 */
function buildShorelineTentRoofGeo(): THREE.BufferGeometry {
  const segX = 36;
  const segZ = 22;
  const spanX = 56;
  const spanZ = 34;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ;
    const z = (vz - 0.5) * spanZ;
    for (let ix = 0; ix <= segX; ix++) {
      const ux = ix / segX;
      const x = (ux - 0.5) * spanX;

      const d1 = Math.hypot((x + 11.5) / 14.5, (z + 1.5) / 13.5);
      const d2 = Math.hypot((x - 11.5) / 14.5, (z - 0.8) / 13.5);
      const peak1 = 16.5 * Math.exp(-d1 * d1 * 1.45);
      const peak2 = 14.8 * Math.exp(-d2 * d2 * 1.45);
      const saddle = 4.6 * Math.exp(-((x / 24) ** 2 + (z / 16) ** 2));

      const edgeNorm = Math.max(Math.abs(x) / (spanX * 0.5), Math.abs(z) / (spanZ * 0.5));
      const scallop = Math.cos(ux * Math.PI * 6) * 0.9 * Math.max(0, edgeNorm - 0.45);
      const y = 7.2 + Math.max(peak1, peak2) + saddle - edgeNorm * edgeNorm * 3.1 + scallop;

      positions.push(x, Math.max(4.5, y), z);
      uvs.push(ux, vz);
    }
  }

  const row = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = (iz + 1) * row + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds Google Bay View Campus's sweeping sister BIG + Heatherwick twin dragonscale
 * undulating silver catenary tent roof silhouette!
 */
function buildBayViewCanopyRoofGeo(): THREE.BufferGeometry {
  const segX = 36;
  const segZ = 20;
  const spanX = 76;
  const spanZ = 42;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ;
    const z = (vz - 0.5) * spanZ;
    for (let ix = 0; ix <= segX; ix++) {
      const ux = ix / segX;
      const x = (ux - 0.5) * spanX;

      const domeA = 11.2 * Math.exp(-(((x + 17) / 18) ** 2 + (z / 16) ** 2));
      const domeB = 10.2 * Math.exp(-(((x - 17) / 18) ** 2 + ((z + 2) / 15.5) ** 2));
      const bridgeWave = 3.2 * Math.cos(ux * Math.PI * 2) * Math.exp(-((z / 18) ** 2));
      const eaveDip = 1.6 * Math.sin(ux * Math.PI) * Math.sin(vz * Math.PI);

      const y = 9.4 + Math.max(domeA, domeB) + Math.max(0, bridgeWave) + eaveDip;
      positions.push(x, y, z);
      uvs.push(ux, vz);
    }
  }

  const row = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = (iz + 1) * row + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds historic 1933 NASA Ames / Moffett Field Hangar One's unmistakable
 * parabolic barrel-vault airship hangar shell!
 */
function buildHangarOneVaultGeo(
  width: number,
  height: number,
  length: number,
): THREE.BufferGeometry {
  const halfW = width * 0.5;
  const shape = new THREE.Shape();
  const steps = 28;
  shape.moveTo(-halfW, 0);
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 - 1;
    const x = t * halfW;
    const y = height * Math.pow(Math.max(0, 1 - t * t), 0.72);
    shape.lineTo(x, y);
  }
  shape.lineTo(halfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    steps: 1,
  });
  geo.translate(0, 0, -length * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a smooth sweeping flat path ribbon along 2D (x, z) waypoints */
function buildRibbonGeo(
  pointsXZ: Array<[number, number]>,
  width: number,
  segments = 28,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pointsXZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'catmullrom',
    0.5,
  );
  const pts = curve.getPoints(segments);
  const halfW = width * 0.5;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i > 0) accum += p.distanceTo(pts[i - 1]);
    const tan = curve.getTangent(i / segments).normalize();
    const nx = -tan.z;
    const nz = tan.x;

    positions.push(p.x - nx * halfW, 0, p.z - nz * halfW);
    positions.push(p.x + nx * halfW, 0, p.z + nz * halfW);

    const v = accum / width;
    uvs.push(0, v, 1, v);

    if (i < pts.length - 1) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a lightweight distant California shade tree trunk geometry (instanced) */
function buildDistantTreeTrunkGeo(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const trunk = new THREE.CylinderGeometry(0.24, 0.42, 3.6, 6);
  trunk.translate(0, 1.8, 0);
  return trackGeo(trunk);
}

/** Builds a lush multi-lobe distant oak/bayland foliage canopy geometry (instanced) */
function buildDistantTreeCanopyGeo(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const lobes: Array<{
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
    hex: string;
  }> = [
    { x: 0, y: 5.4, z: 0, rx: 3.1, ry: 2.1, rz: 3.0, hex: '#4f6e3a' },
    { x: 1.8, y: 4.7, z: 1.1, rx: 2.1, ry: 1.5, rz: 2.0, hex: '#446232' },
    { x: -1.7, y: 4.8, z: -1.1, rx: 2.2, ry: 1.5, rz: 2.1, hex: '#415d2f' },
    { x: 0.4, y: 6.8, z: -0.3, rx: 2.2, ry: 1.45, rz: 2.1, hex: '#688948' },
  ];
  const parts = lobes.map((l) => {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    g.scale(l.rx, l.ry, l.rz);
    g.translate(l.x, l.y, l.z);
    return tintGeo(g, l.hex);
  });
  return mergeColoredGeos(parts, trackGeo);
}

/**
 * Builds the complete Mountain View & Google Campus Wayfinding and Surrounding
 * Architectural Context for Gradient Canopy (2000 N. Shoreline Blvd):
 * - 6 Authentic Sculpted Google Campus Wayfinding Totems (clickable, backlit, collidable)
 * - 4 Cardinal Perimeter Horizon Direction Monuments + 2 Roadside Campus Markers
 * - Extended Mountain View Terrain, Shaded Boulevards & Expanded Charleston Park
 * - Real 4-Compass Surrounding Campus Landmarks (Googleplex, Bldgs 40–43, Bay View,
 *   Shoreline Amphitheatre & Lake, Alta/Huff Offices, Stevens Creek Trail, NASA Ames
 *   Hangar One, Charleston Park & Campus, and Computer History Museum)
 * - Total footprint: ~27 draw calls (well under the < 40 draw-call target!), with
 *   castShadow disabled on all distant buildings, roads, and perimeter tree groves!
 */
export function buildSurroundings(
  ctx: SceneModuleContext,
  texFactory: PlazaTextureFactory,
): SurroundingsBuildResult {
  const group = new THREE.Group();
  group.name = 'plaza-surroundings-and-wayfinding';

  const colliders: Collider[] = [];
  const interactables: Interactable[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // ============================================================================
  // SHARED ARCHITECTURAL MATERIALS FOR WAYFINDING & MONUMENTS
  // ============================================================================
  const charcoalSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#24272c',
      metalness: 0.68,
      roughness: 0.36,
    }),
  );
  const whiteOakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d6b488',
      roughness: 0.56,
      metalness: 0.04,
    }),
  );
  const concretePlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cfc9be',
      roughness: 0.82,
      metalness: 0.04,
    }),
  );

  // Crisp 4-color Google minimalist pinstripe texture (1 shared material across all totems!)
  const [stripCanvas, stripCtx] = makeCanvas(256, 16);
  GOOGLE_COLORS.forEach((col, i) => {
    stripCtx.fillStyle = col;
    stripCtx.fillRect(i * 64, 0, 64, 16);
  });
  const googleStripTex = trackTex(new THREE.CanvasTexture(stripCanvas));
  googleStripTex.colorSpace = THREE.SRGBColorSpace;
  const googleStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: googleStripTex,
      roughness: 0.34,
      metalness: 0.14,
    }),
  );

  // Warm architectural top/edge light strip glowing cleanly at sunset & night
  const totemLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff6e5',
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.1,
      roughness: 0.2,
      metalness: 0.05,
    }),
  );

  // Raycast-only invisible hit material (material.visible = false -> 0 WebGL draw calls!)
  const invisibleHitMat = trackMat(
    new THREE.MeshBasicMaterial({
      visible: false,
    }),
  );

  const backlitSignMaterials: THREE.MeshStandardMaterial[] = [];

  // ============================================================================
  // 1. SIX AUTHENTIC GOOGLE CAMPUS WAYFINDING TOTEMS (CAMPUS_WAYFINDING_SIGNS)
  // Exact 1:2 physical face (0.86m x 1.72m) matched 1:1 to 512x1024 atlas cells!
  // Batched into 5 chassis DCs + 2 high-res 2048x2048 backlit signage DCs = 7 DCs!
  // ============================================================================
  const closeSignageChassisGroup = new THREE.Group();
  closeSignageChassisGroup.name = 'wayfinding-chassis-baked';

  const totemHitGeo = trackGeo(new THREE.BoxGeometry(1.06, 2.54, 0.36));
  const totemFaceBatches: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  const totemAtlasChunks: [CampusWayfindingSign[], CampusWayfindingSign[]] = [
    CAMPUS_WAYFINDING_SIGNS.slice(0, 4),
    CAMPUS_WAYFINDING_SIGNS.slice(4, 6),
  ];

  CAMPUS_WAYFINDING_SIGNS.forEach((sign, signIdx) => {
    const [sx, sy, sz] = sign.position;
    const yaw = sign.facingYaw;

    // 1A. Sculpted architectural monolith chassis (baked across all totems + close monuments)
    const shell = new THREE.Group();
    shell.position.set(sx, sy, sz);
    shell.rotation.y = yaw;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.06, 0.09, 0.32)),
      concretePlinthMat,
    );
    plinth.position.y = 0.045;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    shell.add(plinth);

    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.94, 2.36, 0.18)),
      charcoalSteelMat,
    );
    body.position.y = 1.27;
    body.castShadow = true;
    body.receiveShadow = true;
    shell.add(body);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.98, 0.06, 0.22)),
      charcoalSteelMat,
    );
    cap.position.y = 2.48;
    cap.castShadow = true;
    shell.add(cap);

    // Warm white-oak vertical accent reveals on both narrow flanks + lower reveal kickplate
    for (const side of [-1, 1]) {
      const oakReveal = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.045, 2.24, 0.12)),
        whiteOakMat,
      );
      oakReveal.position.set(side * 0.476, 1.27, 0);
      oakReveal.castShadow = true;
      shell.add(oakReveal);
    }

    const oakKick = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.88, 0.34, 0.19)),
      whiteOakMat,
    );
    oakKick.position.y = 0.30;
    shell.add(oakKick);

    // Minimalist 4-color Google pinstripe inlay band across upper brow
    const stripBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.88, 0.036, 0.194)),
      googleStripMat,
    );
    stripBand.position.y = 2.405;
    shell.add(stripBand);

    // Warm architectural LED top crown diffuser + subtle side reveal light strips
    const topLed = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.92, 0.032, 0.198)),
      totemLedMat,
    );
    topLed.position.y = 2.442;
    shell.add(topLed);

    for (const side of [-1, 1]) {
      const sideLed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.014, 1.76, 0.022)),
        totemLedMat,
      );
      sideLed.position.set(side * 0.502, 1.44, 0);
      shell.add(sideLed);
    }

    closeSignageChassisGroup.add(shell);

    // 1B. Add front & back directional faces (exact 512x1024 UV cell -> 0.86m x 1.72m = 1:2!)
    const batchIdx = signIdx < 4 ? 0 : 1;
    const slot = signIdx < 4 ? signIdx : signIdx - 4;
    const u0 = slot * 0.25;
    const u1 = (slot + 1) * 0.25;
    const padU = 2 / 2048;
    const padV = 4 / 2048;

    totemFaceBatches[batchIdx].push(
      createWorldDoubleSidedSignQuad({
        width: 0.86,
        height: 1.72,
        zOff: 0.094,
        centerY: 1.44,
        pos: [sx, sy, sz],
        rotY: yaw,
        // Top half of canvas (v: 0.5..1.0) = front face; bottom half (v: 0.0..0.5) = back face
        frontUv: [u0 + padU, 0.5 + padV, u1 - padU, 1.0 - padV],
        backUv: [u0 + padU, 0.0 + padV, u1 - padU, 0.5 - padV],
      }),
    );

    // 1C. Individual raycast hitbox so every totem is cleanly clickable (0 WebGL draw calls!)
    const hitMesh = new THREE.Mesh(totemHitGeo, invisibleHitMat);
    hitMesh.name = sign.id;
    hitMesh.position.set(sx, sy + 1.27, sz);
    hitMesh.rotation.y = yaw;
    group.add(hitMesh);

    // 1D. Collision Cylinder around totem plinth
    colliders.push({
      type: 'cylinder',
      id: `${sign.id}-col`,
      x: sx,
      z: sz,
      radius: 0.54,
      minY: sy,
      maxY: sy + 2.55,
      tag: 'wayfinding-totem',
    });

    // 1E. Clickable Interactable -> informative directional toast (zero broken modals!)
    const summaryLines = sign.entries
      .map((e) => {
        const arr = resolveDirectionalArrow(e.compass, yaw);
        return `${arr}${e.compass} ${e.label} (${e.travelTime})`;
      })
      .join('  ·  ');

    interactables.push({
      id: sign.id,
      kind: 'info-kiosk',
      label: sign.title,
      subtitle: `${sign.subtitle} · Click for campus directions & walking times`,
      promptText: `Campus Wayfinding · ${sign.title}`,
      zone: sign.zone,
      position: [sx, sy, sz],
      mesh: hitMesh,
      radius: 16,
      onInteract: () => {
        useWorldStore.getState().showToast(`Campus Wayfinding · ${sign.title}`, summaryLines);
      },
    });
  });

  // Mount the 2 batched high-res totem signage meshes (only 2 draw calls for all 12 faces!)
  totemAtlasChunks.forEach((chunk, idx) => {
    if (chunk.length === 0 || totemFaceBatches[idx].length === 0) return;
    const atlasTex = createWayfindingTexture(chunk, trackTex);
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: atlasTex,
        emissiveMap: atlasTex,
        emissive: new THREE.Color('#fff5e4'),
        emissiveIntensity: 0.05,
        roughness: 0.42,
        metalness: 0.06,
      }),
    );
    backlitSignMaterials.push(mat);

    const mergedFaces = mergeColoredGeos(totemFaceBatches[idx], trackGeo);
    const mesh = new THREE.Mesh(mergedFaces, mat);
    mesh.name = `wayfinding-totem-faces-batch-${idx}`;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  });

  // ============================================================================
  // 2. FOUR CARDINAL PERIMETER HORIZON DIRECTION MONUMENTS + 2 ROADSIDE MARKERS
  // All 6 sign faces packed into ONE 2048x2048 atlas = 1 draw call!
  // ============================================================================
  const distantRoadsideChassisGroup = new THREE.Group();
  distantRoadsideChassisGroup.name = 'roadside-marker-chassis-baked';

  interface HorizonMonumentSpec {
    id: string;
    label: string;
    zone: LocationId;
    position: Vec3Tuple;
    rotY: number;
    width: number;
    height: number;
    eyebrow: string;
    title: string;
    lines: string[];
    accentColor: string;
    badgeText: string;
    footer: string;
    addCollider: boolean;
    insideShadowBounds: boolean;
    toastTitle: string;
    toastBody: string;
  }

  const monumentSpecs: HorizonMonumentSpec[] = [
    // 4 Cardinal Perimeter Horizon Direction Markers (exact 3:1 aspect -> 5.40m x 1.80m!)
    {
      id: 'horizon-monument-west',
      label: 'West Horizon · Googleplex & Shoreline',
      zone: 'gardens',
      position: [-68.5, 0, 8.0],
      rotY: Math.PI * 0.5,
      width: 5.4,
      height: 1.8,
      eyebrow: 'WEST  ·  ACROSS N. SHORELINE BLVD',
      title: 'Googleplex & Shoreline',
      lines: [
        'Googleplex · 1600 Amphitheatre Pkwy  ·  4 min walk',
        'Google Bldgs 40–43 & Main Quad  ·  4 min walk',
        'N. Shoreline Blvd Protected Bikeway  ·  Direct Access',
      ],
      accentColor: '#4285F4',
      badgeText: 'W',
      footer: 'WEST HORIZON  ·  GOOGLEPLEX & SHORELINE CORRIDOR',
      addCollider: true,
      insideShadowBounds: true,
      toastTitle: 'West Direction · Googleplex & N. Shoreline Blvd',
      toastBody:
        '← Googleplex (1600 Amphitheatre Pkwy · 4 min walk) · Google Bldgs 40–43 & Stan the T-Rex Quad (4 min walk) · N. Shoreline Blvd Bikeway.',
    },
    {
      id: 'horizon-monument-north',
      label: 'North Horizon · Bay View & Shoreline Lake',
      zone: 'canopy-overlook',
      position: [16.0, 0, -63.5],
      rotY: 0,
      width: 5.4,
      height: 1.8,
      eyebrow: 'NORTH  ·  NORTH BAYSHORE & SF BAY',
      title: 'Gradient Canopy Offices · Bay View · Shoreline Lake',
      lines: [
        'Gradient Canopy Offices · North Timber Tiers (Googlers Only)',
        'Google Bay View Campus (NE)  ·  15 min walk · 5 min bike',
        'Shoreline Amphitheatre & Lake (NW)  ·  9–20 min walk',
      ],
      accentColor: '#FBBC05',
      badgeText: 'N',
      footer: 'NORTH HORIZON  ·  BAY VIEW & SHORELINE PARK',
      addCollider: true,
      insideShadowBounds: true,
      toastTitle: 'North Direction · Bay View & Shoreline Park',
      toastBody:
        '↑ Gradient Canopy North Offices (Googlers Only) · ↗ Google Bay View Campus (15 min walk / 5 min bike) · ↖ Shoreline Amphitheatre & Shoreline Lake (9–20 min walk).',
    },
    {
      id: 'horizon-monument-east',
      label: 'East Horizon · Alta/Huff, Stevens Creek & NASA Ames',
      zone: 'gardens',
      position: [66.5, 0, 2.0],
      rotY: -Math.PI * 0.5,
      width: 5.4,
      height: 1.8,
      eyebrow: 'EAST  ·  ALTA AVE & MOFFETT HORIZON',
      title: 'Google Alta/Huff Offices · Stevens Creek · NASA Ames',
      lines: [
        'Google Alta & Huff Offices / Free Alta Garage  ·  4 min walk',
        'Stevens Creek Trail Greenway  ·  9 min walk · 3 min bike',
        'NASA Ames / Moffett Field Hangar One (SE)  ·  12 min bike',
      ],
      accentColor: '#34A853',
      badgeText: 'E',
      footer: 'EAST HORIZON  ·  ALTA AVE, STEVENS CREEK & MOFFETT',
      addCollider: true,
      insideShadowBounds: true,
      toastTitle: 'East Direction · Google Alta/Huff & NASA Ames',
      toastBody:
        '→ Google Alta & Huff Ave Offices + Free Alta Visitor Garage (4 min walk) · Stevens Creek Trail (9 min walk / 3 min bike) · ↘ NASA Ames / Hangar One (12 min bike).',
    },
    {
      id: 'horizon-monument-south',
      label: 'South Horizon · Charleston Park & Computer History Museum',
      zone: 'gardens',
      position: [2.0, 0, 67.6],
      rotY: Math.PI,
      width: 5.4,
      height: 1.8,
      eyebrow: 'SOUTH  ·  CHARLESTON PARK & SHORELINE CORRIDOR',
      title: 'Charleston Park · Google Charleston · Computer History Museum',
      lines: [
        'Charleston Park 5-Acre Oak Meadow  ·  1 min walk',
        'Google Charleston Campus (SW)  ·  3 min walk',
        'Computer History Museum (1401 Shoreline)  ·  12 min walk',
      ],
      accentColor: '#EA4335',
      badgeText: 'S',
      footer: 'SOUTH HORIZON  ·  CHARLESTON PARK & CHM',
      addCollider: true,
      insideShadowBounds: true,
      toastTitle: 'South Direction · Charleston Park & Computer History Museum',
      toastBody:
        '↓ Charleston Park Oak Meadow (1 min walk) · ↙ Google Charleston Campus (3 min walk) · ↓ Computer History Museum at 1401 N. Shoreline Blvd (12 min walk / 4 min bike).',
    },
    // West Roadside Architectural Googleplex Campus Marker (exact 3:1 aspect -> 4.80m x 1.60m!)
    {
      id: 'roadside-googleplex-marker',
      label: 'Googleplex Campus Roadside Marker',
      zone: 'gardens',
      position: [-77.5, 0, -4.0],
      rotY: Math.PI * 0.5,
      width: 4.8,
      height: 1.6,
      eyebrow: 'GOOGLE HEADQUARTERS  ·  ACROSS N. SHORELINE BLVD',
      title: '← GOOGLEPLEX · 1600 AMPHITHEATRE PKWY',
      lines: [
        'Buildings 40–43 · Central Quad & Stan the T-Rex  ·  4 min walk',
        'Exterior campus walkways public  ·  Interiors Googlers Only',
      ],
      accentColor: '#4285F4',
      badgeText: '←',
      footer: '1600 AMPHITHEATRE PKWY  ·  MOUNTAIN VIEW, CA 94043',
      addCollider: false,
      insideShadowBounds: false,
      toastTitle: 'Googleplex · 1600 Amphitheatre Pkwy',
      toastBody:
        '← 4 min walk / 2 min bike across N. Shoreline Blvd to Google Buildings 40–43, the Main Quad, colorful patio umbrellas, and Stan the T-Rex.',
    },
    // South Charleston Park Directional Sign pointing SE toward Computer History Museum (exact 3:1!)
    {
      id: 'roadside-charleston-chm-marker',
      label: 'Charleston Park & Computer History Museum Sign',
      zone: 'gardens',
      position: [-23.5, 0, 74.5],
      rotY: Math.PI * 0.85,
      width: 4.8,
      height: 1.6,
      eyebrow: 'CHARLESTON PARK TRAILHEAD  ·  PUBLIC GREENWAY',
      title: 'Charleston Park · ↘ Computer History Museum',
      lines: [
        'Computer History Museum (1401 N. Shoreline)  ·  12 min walk · 4 min bike',
        'Google Charleston Campus (SW)  ·  3 min walk across Charleston Rd',
      ],
      accentColor: '#34A853',
      badgeText: '↘',
      footer: 'PUBLIC PARK & BIKEWAY  ·  MOUNTAIN VIEW',
      addCollider: false,
      insideShadowBounds: false,
      toastTitle: 'Charleston Park · Computer History Museum',
      toastBody:
        '↘ 12 min walk / 4 min bike south down N. Shoreline Blvd to the Computer History Museum (1401 N. Shoreline Blvd) · ↙ 3 min walk to Google Charleston Campus.',
    },
  ];

  const monumentFaceGeos: THREE.BufferGeometry[] = [];
  const monAtlasCols = 2;
  const monAtlasRows = 3;
  const monCellHFrac = 1 / monAtlasRows;

  monumentSpecs.forEach((m, idx) => {
    const [mx, my, mz] = m.position;
    const panelCenterY = 0.56 + m.height * 0.5;

    // Architectural low-slung monument shroud
    const frame = new THREE.Group();
    frame.position.set(mx, my, mz);
    frame.rotation.y = m.rotY;

    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(m.width + 0.55, 0.34, 0.62)),
      concretePlinthMat,
    );
    base.position.y = 0.17;
    base.castShadow = false;
    base.receiveShadow = m.insideShadowBounds;
    frame.add(base);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.30, 0.34)),
        charcoalSteelMat,
      );
      leg.position.set(side * (m.width * 0.36), 0.45, 0);
      frame.add(leg);
    }

    const cabinet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(m.width + 0.16, m.height + 0.14, 0.24)),
      charcoalSteelMat,
    );
    cabinet.position.y = panelCenterY;
    frame.add(cabinet);

    for (const side of [-1, 1]) {
      const oakReturn = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, m.height + 0.08, 0.27)),
        whiteOakMat,
      );
      oakReturn.position.set(side * (m.width * 0.5 + 0.11), panelCenterY, 0);
      frame.add(oakReturn);
    }

    const gStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(m.width, 0.055, 0.26)),
      googleStripMat,
    );
    gStrip.position.y = panelCenterY + m.height * 0.5 + 0.095;
    frame.add(gStrip);

    const ledBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(m.width - 0.16, 0.036, 0.27)),
      totemLedMat,
    );
    ledBar.position.y = panelCenterY + m.height * 0.5 + 0.135;
    frame.add(ledBar);

    if (m.insideShadowBounds) {
      closeSignageChassisGroup.add(frame);
    } else {
      distantRoadsideChassisGroup.add(frame);
    }

    // Atlas UV cell (2048x1024 -> exact 3:1 cells with aspect-preserving inset!)
    const col = idx % monAtlasCols;
    const row = Math.floor(idx / monAtlasCols);
    const padU = 3 / 2048;
    const padV = 1 / 1024;
    const u0 = col / monAtlasCols + padU;
    const u1 = (col + 1) / monAtlasCols - padU;
    const vTop = 1.0 - row * monCellHFrac - padV;
    const vBot = 1.0 - (row + 1) * monCellHFrac + padV;
    const cellUv: [number, number, number, number] = [u0, vBot, u1, vTop];

    monumentFaceGeos.push(
      createWorldDoubleSidedSignQuad({
        width: m.width,
        height: m.height,
        zOff: 0.128,
        centerY: panelCenterY,
        pos: [mx, my, mz],
        rotY: m.rotY,
        frontUv: cellUv,
        backUv: cellUv,
      }),
    );

    // Individual raycast-only hit box (0 WebGL draw calls!)
    const hitBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(m.width + 0.35, m.height + 0.55, 0.46)),
      invisibleHitMat,
    );
    hitBox.name = m.id;
    hitBox.position.set(mx, my + panelCenterY, mz);
    hitBox.rotation.y = m.rotY;
    group.add(hitBox);

    if (m.addCollider) {
      const halfX =
        Math.abs(Math.cos(m.rotY)) * (m.width * 0.54) + Math.abs(Math.sin(m.rotY)) * 0.42;
      const halfZ =
        Math.abs(Math.sin(m.rotY)) * (m.width * 0.54) + Math.abs(Math.cos(m.rotY)) * 0.42;
      colliders.push({
        type: 'aabb',
        id: `${m.id}-col`,
        minX: mx - halfX,
        maxX: mx + halfX,
        minY: my,
        maxY: my + m.height + 0.75,
        minZ: mz - halfZ,
        maxZ: mz + halfZ,
        tag: 'horizon-monument',
      });
    }

    interactables.push({
      id: m.id,
      kind: 'info-kiosk',
      label: m.label,
      subtitle: m.lines[0],
      promptText: `Explore ${m.label}`,
      zone: m.zone,
      position: [mx, my, mz],
      mesh: hitBox,
      radius: 44,
      onInteract: () => {
        useWorldStore.getState().showToast(m.toastTitle, m.toastBody);
      },
    });
  });

  // Bake close signage chassis (all 6 totems + 4 cardinal monuments -> 5 DCs!)
  bakeGroupByMaterial(closeSignageChassisGroup, trackGeo);
  group.add(closeSignageChassisGroup);

  // Bake distant roadside sign chassis (2 markers, strictly castShadow = false -> 5 DCs)
  // Wait: merge non-shadow roadside chassis frames into the same non-shadow bucket?
  // Even better: only castShadow = false on all roadside markers (already false above!).
  bakeGroupByMaterial(distantRoadsideChassisGroup, trackGeo);
  group.add(distantRoadsideChassisGroup);

  // Mount ALL 6 Horizon Monument & Roadside Sign faces as ONE single draw call!
  const monumentAtlasTex = createHorizonMonumentsAtlasTexture(
    monumentSpecs.map((m) => ({
      eyebrow: m.eyebrow,
      title: m.title,
      lines: m.lines,
      accentColor: m.accentColor,
      badgeText: m.badgeText,
      footer: m.footer,
    })),
    trackTex,
  );
  const monumentFacesMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: monumentAtlasTex,
      emissiveMap: monumentAtlasTex,
      emissive: new THREE.Color('#fff5e4'),
      emissiveIntensity: 0.06,
      roughness: 0.42,
      metalness: 0.05,
    }),
  );
  backlitSignMaterials.push(monumentFacesMat);

  const mergedMonumentFaces = new THREE.Mesh(
    mergeColoredGeos(monumentFaceGeos, trackGeo),
    monumentFacesMat,
  );
  mergedMonumentFaces.name = 'horizon-monument-faces-batched';
  mergedMonumentFaces.castShadow = false;
  mergedMonumentFaces.receiveShadow = false;
  group.add(mergedMonumentFaces);

  // ============================================================================
  // 3. EXTENDED MOUNTAIN VIEW TERRAIN, SHADED BOULEVARDS & CHARLESTON PARK
  // ============================================================================
  // 3A. Macro Mountain View / North Bayshore ground plane (540m x 540m, y = -0.06)
  const macroGroundTex = createMacroCampusGroundTexture(trackTex);
  const macroGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: macroGroundTex,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const macroGroundGeo = trackGeo(new THREE.PlaneGeometry(540, 540));
  macroGroundGeo.rotateX(-Math.PI / 2);
  const macroGroundMesh = new THREE.Mesh(macroGroundGeo, macroGroundMat);
  macroGroundMesh.name = 'surroundings-macro-ground';
  macroGroundMesh.position.set(0, -0.06, 0);
  macroGroundMesh.receiveShadow = false;
  macroGroundMesh.castShadow = false;
  group.add(macroGroundMesh);

  // 3B. Shaded Boulevard Streetscapes, Bikeway Continuations & Expanded Charleston Park
  const streetscapeGroup = new THREE.Group();
  streetscapeGroup.name = 'surrounding-streetscapes-baked';

  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3f444b',
      roughness: 0.88,
      metalness: 0.03,
    }),
  );
  const laneMarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eceff3',
      roughness: 0.72,
      metalness: 0.02,
    }),
  );
  const bikeGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2e955a',
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const parkDgTex = texFactory.createDecomposedGraniteTexture();
  const parkPathMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: parkDgTex,
      color: '#dfd3be',
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const parkTurfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5b8a45',
      roughness: 0.94,
      metalness: 0.0,
    }),
  );

  const addFlatPlane = (
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ) => {
    const g = trackGeo(new THREE.PlaneGeometry(w, d));
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    streetscapeGroup.add(mesh);
  };

  // --- N. Shoreline Blvd (West 4-lane arterial, X = -86, Z: [-215, +215]) ---
  addFlatPlane(15.2, 430, -86, -0.008, 0, asphaltMat);
  for (const [mz, mLen] of [
    [-156, 108],
    [-46, 64],
    [4, 22],
    [39, 26],
    [88, 42],
    [166, 86],
  ] as const) {
    const med = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.14, mLen)), parkTurfMat);
    med.position.set(-86, 0.06, mz);
    streetscapeGroup.add(med);
  }
  for (let z = -205; z <= 205; z += 14) {
    if (
      Math.abs(z - 20.5) < 7 ||
      Math.abs(z - 60.5) < 9 ||
      Math.abs(z - 116) < 9 ||
      Math.abs(z + 84) < 9
    ) {
      continue;
    }
    addFlatPlane(0.24, 5.2, -90.0, -0.003, z, laneMarkMat);
    addFlatPlane(0.24, 5.2, -82.0, -0.003, z, laneMarkMat);
  }

  // --- Visitor Drive / Joaquin Rd Seamless Connectors to N. Shoreline Blvd (West) & Alta Ave (East) ---
  const streetD = STREET_BOUNDS.maxZ - STREET_BOUNDS.minZ; // 7.0m
  const streetCZ = (STREET_BOUNDS.minZ + STREET_BOUNDS.maxZ) * 0.5; // 20.5
  // West connector bridging X:[-86, -62] cleanly across Shoreline Blvd arterial
  addFlatPlane(24.0, streetD, -74.0, -0.004, streetCZ, asphaltMat);
  for (let x = -78; x <= -67; x += 6) {
    addFlatPlane(2.4, 0.16, x, 0.001, streetCZ, laneMarkMat);
  }
  // East connector bridging X:[56, 86] cleanly into Alta Ave
  addFlatPlane(30.4, streetD, 71.0, -0.004, streetCZ, asphaltMat);
  for (let x = 60; x <= 79; x += 6) {
    addFlatPlane(2.4, 0.16, x, 0.001, streetCZ, laneMarkMat);
  }

  // --- Seamless North & South Extensions of N. Shoreline Blvd Bikeway (X = -62) ---
  addFlatPlane(6.8, 150, -62, 0.002, -138.2, asphaltMat);
  addFlatPlane(5.2, 150, -62, 0.004, -138.2, bikeGreenMat);
  addFlatPlane(6.8, 148, -62, 0.002, 140.5, asphaltMat);
  addFlatPlane(5.2, 148, -62, 0.004, 140.5, bikeGreenMat);

  // --- Seamless West & East Extensions of Charleston Bikeway (Z = 60.5) ---
  addFlatPlane(138, 5.4, -144.2, 0.002, 60.5, asphaltMat);
  addFlatPlane(138, 4.0, -144.2, 0.004, 60.5, bikeGreenMat);
  addFlatPlane(138, 5.4, 144.2, 0.002, 60.5, asphaltMat);
  addFlatPlane(138, 4.0, 144.2, 0.004, 60.5, bikeGreenMat);

  // --- Charleston Rd South Boulevard (East-West, Z = 116, framing south edge of Charleston Park) ---
  addFlatPlane(420, 11.6, 0, -0.007, 116, asphaltMat);
  for (let x = -200; x <= 200; x += 14) {
    if (Math.abs(x + 86) < 10 || Math.abs(x - 86) < 10) continue;
    addFlatPlane(5.2, 0.24, x, -0.002, 116, laneMarkMat);
  }
  // Crisp pedestrian crosswalks at Shoreline × Charleston (X = -86, Z = 116)
  for (let s = -3; s <= 3; s++) {
    addFlatPlane(4.2, 0.62, -76.5, -0.002, 116 + s * 1.45, laneMarkMat);
    addFlatPlane(0.62, 4.2, -86 + s * 1.7, -0.002, 108.5, laneMarkMat);
  }

  // --- Alta Ave / Huff Ave Street Corridor (East, X = +86, Z: [-145, +155]) ---
  addFlatPlane(10.8, 300, 86, -0.007, 5, asphaltMat);
  for (let z = -135; z <= 145; z += 14) {
    if (
      Math.abs(z - 20.5) < 7 ||
      Math.abs(z - 60.5) < 9 ||
      Math.abs(z - 116) < 9 ||
      Math.abs(z + 84) < 9
    ) {
      continue;
    }
    addFlatPlane(0.24, 5.2, 86, -0.002, z, laneMarkMat);
  }

  // --- North Bayshore Campus Connector Road (North, Z = -84, X: [-180, +160]) ---
  addFlatPlane(340, 10.0, -10, -0.007, -84, asphaltMat);
  for (let x = -170; x <= 150; x += 16) {
    if (Math.abs(x + 86) < 10 || Math.abs(x - 86) < 10) continue;
    addFlatPlane(5.2, 0.24, x, -0.002, -84, laneMarkMat);
  }

  // --- Stevens Creek Trail Paved Class I Greenway (East, X = +146) ---
  const creekTrailGeo = trackGeo(
    buildRibbonGeo(
      [
        [146, -180],
        [143, -110],
        [148, -35],
        [145, 35],
        [149, 105],
        [144, 175],
      ],
      4.4,
      36,
    ),
  );
  const creekTrail = new THREE.Mesh(creekTrailGeo, parkPathMat);
  creekTrail.position.y = -0.002;
  streetscapeGroup.add(creekTrail);

  // --- Expanded 5-Acre Charleston Park Lush Lawn & Winding Walking Loops (Z: 66.2..110) ---
  addFlatPlane(124, 43.2, 4, -0.011, 88.2, parkTurfMat);
  const parkLoops: Array<Array<[number, number]>> = [
    [
      [-50, 68],
      [-34, 78],
      [-12, 92],
      [14, 96],
      [38, 86],
      [56, 70],
    ],
    [
      [2, 65.5],
      [1, 79],
      [-2, 94],
      [-6, 109.5],
    ],
    [
      [-22, 74],
      [-38, 88],
      [-52, 103],
      [-60, 110],
    ],
  ];
  for (const pts of parkLoops) {
    const rGeo = trackGeo(buildRibbonGeo(pts, 3.0, 24));
    const rMesh = new THREE.Mesh(rGeo, parkPathMat);
    rMesh.position.y = -0.002;
    streetscapeGroup.add(rMesh);
  }

  bakeGroupByMaterial(streetscapeGroup, trackGeo);
  group.add(streetscapeGroup);

  // ============================================================================
  // 4. SURROUNDING MOUNTAIN VIEW & GOOGLE CAMPUS ARCHITECTURAL LANDMARKS (ALL 4 AXES)
  // Positioned cleanly between 80m and 205m from origin (strictly inside 310m sky dome
  // & 420m far plane), castShadow = false, batched into ONLY 8 DRAW CALLS TOTAL!
  // ============================================================================
  const landmarkStuccoGeos: THREE.BufferGeometry[] = [];
  const landmarkGlassGeos: THREE.BufferGeometry[] = [];
  const landmarkSilverGeos: THREE.BufferGeometry[] = [];
  const landmarkTensileGeos: THREE.BufferGeometry[] = [];
  const landmarkDarkSteelGeos: THREE.BufferGeometry[] = [];
  const landmarkTimberGeos: THREE.BufferGeometry[] = [];
  const landmarkBeaconGeos: THREE.BufferGeometry[] = [];

  const pushBox = (
    bucket: THREE.BufferGeometry[],
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    tintHex?: string,
    bottomDarken = 0.14,
  ) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY !== 0) g.rotateY(rotY);
    g.translate(x, y, z);
    if (tintHex) tintGeo(g, tintHex, bottomDarken);
    bucket.push(g);
  };

  /** Pushes a glazed curtain-wall envelope with real-world scaled window grid UVs */
  const pushGlassBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
  ) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const uvAttr = g.attributes.uv;
    const normAttr = g.attributes.normal;
    // Scale UVs cleanly by facade span so windows look properly proportioned on every wing!
    for (let i = 0; i < uvAttr.count; i++) {
      const nx = Math.abs(normAttr.getX(i));
      const nz = Math.abs(normAttr.getZ(i));
      const spanU = nx > 0.5 ? d / 16 : nz > 0.5 ? w / 16 : w / 16;
      const spanV = h / 7.5;
      uvAttr.setXY(i, uvAttr.getX(i) * Math.max(1, spanU), uvAttr.getY(i) * Math.max(0.5, spanV));
    }
    if (rotY !== 0) g.rotateY(rotY);
    g.translate(x, y, z);
    landmarkGlassGeos.push(g);
  };

  /**
   * Builds an authentic California Silicon Valley campus office pavilion with warm stucco,
   * real-proportioned glazed curtain walls (glowing softly at sunset/night), silver roof fascia,
   * and optional vertical mass-timber sun-shading fins.
   */
  const addCampusOfficeWing = (cfg: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    rotY?: number;
    stuccoHex: string;
    roofHex?: string;
    withTimberFins?: boolean;
  }) => {
    const rotY = cfg.rotY ?? 0;
    const floors = cfg.h > 10.5 ? 3 : 2;
    const floorH = cfg.h / floors;

    // Stucco architectural core
    pushBox(
      landmarkStuccoGeos,
      cfg.w,
      cfg.h,
      cfg.d,
      cfg.x,
      cfg.h * 0.5,
      cfg.z,
      rotY,
      cfg.stuccoHex,
      0.16,
    );

    // Overhanging brushed-aluminum architectural roof fascia
    pushBox(
      landmarkSilverGeos,
      cfg.w + 1.4,
      0.55,
      cfg.d + 1.4,
      cfg.x,
      cfg.h + 0.25,
      cfg.z,
      rotY,
    );

    // Rooftop mechanical screen
    pushBox(
      landmarkStuccoGeos,
      cfg.w * 0.42,
      1.1,
      cfg.d * 0.36,
      cfg.x,
      cfg.h + 0.95,
      cfg.z,
      rotY,
      cfg.roofHex ?? '#c9c6be',
      0.08,
    );

    // Horizontal architectural window ribbons (sky-reflective by day, warmly lit at night!)
    for (let f = 0; f < floors; f++) {
      const wy = f * floorH + floorH * 0.52;
      const wh = floorH * 0.56;
      pushGlassBox(cfg.w + 0.24, wh, cfg.d + 0.24, cfg.x, wy, cfg.z, rotY);
    }

    // Optional warm contemporary timber sun-shading fins (Google Alta & Huff Ave!)
    if (cfg.withTimberFins) {
      const finCount = Math.max(4, Math.floor(cfg.w / 4.2));
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      for (let i = 0; i < finCount; i++) {
        const lx = -cfg.w * 0.45 + (i / Math.max(1, finCount - 1)) * (cfg.w * 0.9);
        for (const side of [-1, 1]) {
          const lz = side * (cfg.d * 0.5 + 0.26);
          const wx = cfg.x + lx * cosR + lz * sinR;
          const wz = cfg.z - lx * sinR + lz * cosR;
          pushBox(
            landmarkTimberGeos,
            0.22,
            cfg.h * 0.88,
            0.46,
            wx,
            cfg.h * 0.48,
            wz,
            rotY,
          );
        }
      }
    }
  };

  // --------------------------------------------------------------------------
  // 4A. WEST (X: -104..-178) — GOOGLEPLEX (1600 AMPHITHEATRE PKWY) & BLDGS 40–43
  // --------------------------------------------------------------------------
  addCampusOfficeWing({ x: -112, z: -12, w: 28, d: 14, h: 9.2, rotY: 0.12, stuccoHex: '#d49d64' }); // Bldg 40
  addCampusOfficeWing({ x: -136, z: 6, w: 15, d: 28, h: 9.6, rotY: -0.08, stuccoHex: '#849b83' }); // Bldg 41
  addCampusOfficeWing({ x: -114, z: 32, w: 30, d: 14, h: 9.4, rotY: -0.14, stuccoHex: '#c87e62' }); // Bldg 42
  addCampusOfficeWing({ x: -105, z: 10, w: 13, d: 22, h: 8.8, rotY: 0.06, stuccoHex: '#dfd3be' }); // Bldg 43

  // Iconic colorful 4-color Googleplex Quad courtyard patio umbrellas
  const quadUmbrellas: Array<[number, number, string]> = [
    [-122, 4, '#4285F4'],
    [-117, 10, '#EA4335'],
    [-125, 14, '#FBBC05'],
    [-119, 18, '#34A853'],
    [-128, 9, '#4285F4'],
    [-116, 2, '#FBBC05'],
  ];
  for (const [ux, uz, uCol] of quadUmbrellas) {
    const pole = new THREE.CylinderGeometry(0.08, 0.08, 2.8, 5);
    pole.translate(ux, 1.4, uz);
    landmarkDarkSteelGeos.push(pole);

    const canopy = new THREE.ConeGeometry(1.9, 0.72, 8);
    canopy.translate(ux, 3.05, uz);
    landmarkStuccoGeos.push(tintGeo(canopy, uCol, 0.12));
  }

  // Googleplex West Headquarters Pavilions (1600 Amphitheatre Pkwy)
  addCampusOfficeWing({ x: -162, z: -34, w: 32, d: 18, h: 11.2, rotY: 0.08, stuccoHex: '#cf9a62' });
  addCampusOfficeWing({ x: -166, z: 2, w: 28, d: 20, h: 10.6, rotY: -0.05, stuccoHex: '#d9ceb9' });
  addCampusOfficeWing({ x: -158, z: 36, w: 30, d: 16, h: 9.8, rotY: 0.10, stuccoHex: '#849a85' });

  const gpAtrium = new THREE.CylinderGeometry(9.5, 9.8, 10.4, 20);
  const gpUv = gpAtrium.attributes.uv;
  for (let i = 0; i < gpUv.count; i++) {
    gpUv.setXY(i, gpUv.getX(i) * 4, gpUv.getY(i) * 1.6);
  }
  gpAtrium.translate(-148, 5.2, -16);
  landmarkGlassGeos.push(gpAtrium);

  const gpAtriumCap = new THREE.CylinderGeometry(10.6, 10.6, 0.7, 20);
  gpAtriumCap.translate(-148, 10.7, -16);
  landmarkSilverGeos.push(gpAtriumCap);

  // --------------------------------------------------------------------------
  // 4B. NORTH / NW / NE (Z: -120..-185) — SHORELINE AMPHITHEATRE, BAY VIEW & LAKE
  // --------------------------------------------------------------------------
  // Shoreline Amphitheatre (NW: X = -112, Z = -146) — unmistakable twin-peak white tent!
  const ampX = -112;
  const ampZ = -146;
  const ampRot = 0.34;
  const tentRoof = buildShorelineTentRoofGeo();
  tentRoof.rotateY(ampRot);
  tentRoof.translate(ampX, 0, ampZ);
  landmarkTensileGeos.push(tentRoof);

  for (const mSide of [-11.5, 11.5]) {
    const mx = ampX + mSide * Math.cos(ampRot);
    const mz = ampZ - mSide * Math.sin(ampRot);
    const mast = new THREE.CylinderGeometry(0.28, 0.42, 26.5, 8);
    mast.translate(mx, 13.25, mz);
    landmarkDarkSteelGeos.push(mast);

    const tip = new THREE.SphereGeometry(0.42, 8, 6);
    tip.translate(mx, 26.7, mz);
    landmarkBeaconGeos.push(tip);
  }
  pushBox(landmarkDarkSteelGeos, 36, 8.2, 16, ampX, 4.1, ampZ, ampRot);
  const ampBerm = new THREE.CylinderGeometry(28, 42, 6.2, 18, 1, false, Math.PI * 0.1, Math.PI * 1.15);
  ampBerm.rotateY(ampRot + Math.PI * 0.45);
  ampBerm.translate(ampX - 6, 3.0, ampZ - 14);
  landmarkStuccoGeos.push(tintGeo(ampBerm, '#5e8247', 0.25));

  // Google Bay View Campus (NE: X = +62, Z = -164) — twin silver dragonscale tent canopies!
  const bvX = 62;
  const bvZ = -164;
  const bvRot = -0.18;
  const bvRoof = buildBayViewCanopyRoofGeo();
  bvRoof.rotateY(bvRot);
  bvRoof.translate(bvX, 0, bvZ);
  landmarkSilverGeos.push(bvRoof);
  pushGlassBox(66, 9.2, 34, bvX, 4.6, bvZ, bvRot);
  pushBox(landmarkTimberGeos, 68, 1.1, 35, bvX, 9.2, bvZ, bvRot);

  // Secondary Bay View sister pavilion (NE: X = +124, Z = -142)
  const bv2Roof = buildBayViewCanopyRoofGeo();
  bv2Roof.scale(0.68, 0.85, 0.72);
  bv2Roof.rotateY(0.14);
  bv2Roof.translate(124, 0, -142);
  landmarkSilverGeos.push(bv2Roof);
  pushGlassBox(44, 7.6, 24, 124, 3.8, -142, 0.14);

  // Shoreline Lake reflective coastal water basin (North horizon: X = -18, Z = -176)
  const lakeGeo = trackGeo(new THREE.CircleGeometry(36, 32));
  lakeGeo.scale(1.65, 0.72, 1);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4c7fa3',
      roughness: 0.18,
      metalness: 0.42,
    }),
  );
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeMesh.name = 'surroundings-shoreline-lake';
  lakeMesh.position.set(-18, -0.008, -176);
  lakeMesh.castShadow = false;
  lakeMesh.receiveShadow = false;
  group.add(lakeMesh);

  // --------------------------------------------------------------------------
  // 4C. EAST (X: +100..+198) — GOOGLE ALTA/HUFF OFFICES, ALTA GARAGE & HANGAR ONE
  // --------------------------------------------------------------------------
  addCampusOfficeWing({
    x: 114,
    z: -24,
    w: 28,
    d: 20,
    h: 11.4,
    rotY: 0.04,
    stuccoHex: '#e4dfd5',
    withTimberFins: true,
  });
  addCampusOfficeWing({
    x: 116,
    z: 14,
    w: 30,
    d: 22,
    h: 12.0,
    rotY: -0.03,
    stuccoHex: '#dbd8cf',
    withTimberFins: true,
  });

  // Louvered precast concrete Alta Visitor Parking Garage with rooftop solar arrays
  pushBox(landmarkStuccoGeos, 28, 10.2, 22, 114, 5.1, 58, 0, '#c8c4bc', 0.18);
  for (let deck = 1; deck <= 3; deck++) {
    pushBox(landmarkDarkSteelGeos, 28.4, 1.2, 22.4, 114, deck * 2.8 - 0.6, 58, 0);
  }
  for (const rz of [51, 58, 65]) {
    const pv = new THREE.BoxGeometry(24, 0.22, 4.6);
    pv.rotateX(0.14);
    pv.translate(114, 12.2, rz);
    landmarkSilverGeos.push(pv);
    pushBox(landmarkDarkSteelGeos, 22, 2.0, 0.35, 114, 11.1, rz, 0);
  }

  // NASA Ames / Moffett Field Hangar One (Far East-Southeast horizon: X = +194, Z = +28)
  const h1X = 194;
  const h1Z = 28;
  const h1Rot = 0.24;
  const h1W = 34;
  const h1H = 26.5;
  const h1L = 74;
  const h1Vault = buildHangarOneVaultGeo(h1W, h1H, h1L);
  h1Vault.rotateY(h1Rot);
  h1Vault.translate(h1X, 0, h1Z);
  landmarkSilverGeos.push(h1Vault);

  const ribSteps = 9;
  for (let r = 0; r < ribSteps; r++) {
    const localZ = -h1L * 0.46 + (r / (ribSteps - 1)) * (h1L * 0.92);
    const ribGeo = buildHangarOneVaultGeo(h1W + 0.9, h1H + 0.55, 1.1);
    ribGeo.translate(0, 0, localZ);
    ribGeo.rotateY(h1Rot);
    ribGeo.translate(h1X, 0, h1Z);
    landmarkDarkSteelGeos.push(ribGeo);
  }
  for (const bz of [-28, 0, 28]) {
    const bx = h1X + bz * Math.sin(h1Rot);
    const bzz = h1Z + bz * Math.cos(h1Rot);
    const beacon = new THREE.SphereGeometry(0.55, 8, 6);
    beacon.translate(bx, h1H + 0.95, bzz);
    landmarkBeaconGeos.push(beacon);
  }

  // --------------------------------------------------------------------------
  // 4D. SOUTH (Z: +68..+178) — CHARLESTON PARK, CHARLESTON CAMPUS & CHM
  // --------------------------------------------------------------------------
  const picnicSpots: Array<[number, number, number]> = [
    [-34, 84, 0.3],
    [-16, 80, -0.2],
    [16, 84, 0.4],
    [34, 78, -0.35],
    [-8, 98, 0.15],
    [24, 96, -0.25],
  ];
  for (const [px, pz, prot] of picnicSpots) {
    pushBox(landmarkTimberGeos, 2.2, 0.08, 0.85, px, 0.74, pz, prot);
    const cosP = Math.cos(prot);
    const sinP = Math.sin(prot);
    for (const bs of [-0.72, 0.72]) {
      pushBox(landmarkTimberGeos, 2.2, 0.07, 0.32, px + bs * sinP, 0.44, pz + bs * cosP, prot);
    }
    pushBox(landmarkDarkSteelGeos, 1.6, 0.72, 1.15, px, 0.36, pz, prot);
  }

  // Google Charleston Campus office wings across Charleston Rd
  addCampusOfficeWing({ x: -102, z: 142, w: 32, d: 18, h: 10.6, rotY: 0.04, stuccoHex: '#d9cbb3' });
  addCampusOfficeWing({ x: -64, z: 144, w: 28, d: 18, h: 9.8, rotY: -0.05, stuccoHex: '#8d9f8c' });
  addCampusOfficeWing({
    x: 48,
    z: 142,
    w: 30,
    d: 18,
    h: 10.4,
    rotY: 0.02,
    stuccoHex: '#dfd8cc',
    withTimberFins: true,
  });
  addCampusOfficeWing({
    x: 88,
    z: 144,
    w: 28,
    d: 18,
    h: 9.6,
    rotY: -0.04,
    stuccoHex: '#d2a273',
  });

  // Computer History Museum (1401 N. Shoreline Blvd — South: X = -26, Z = +174)
  const chmX = -26;
  const chmZ = 174;
  pushBox(landmarkTensileGeos, 46, 11.2, 22, chmX, 5.6, chmZ, 0);
  const chmCurve = new THREE.CylinderGeometry(
    16,
    16,
    3.2,
    24,
    1,
    false,
    -Math.PI * 0.42,
    Math.PI * 0.84,
  );
  chmCurve.rotateY(Math.PI);
  chmCurve.translate(chmX, 11.8, chmZ - 4);
  landmarkTensileGeos.push(chmCurve);
  pushGlassBox(24, 9.2, 8.5, chmX, 4.6, chmZ - 11.5, 0);
  pushBox(landmarkStuccoGeos, 28, 0.72, 0.4, chmX, 10.2, chmZ - 15.8, 0, '#d93829', 0);

  // ---- Merge all distant landmark geometry into just 7 single draw calls! ----
  const glassTex = createCampusCurtainGlassTextures(trackTex);
  const landmarkStuccoMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.03,
    }),
  );
  const landmarkGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: glassTex.map,
      emissiveMap: glassTex.emissiveMap,
      emissive: new THREE.Color('#ffca7a'),
      emissiveIntensity: 0.04,
      roughness: 0.22,
      metalness: 0.52,
    }),
  );
  const landmarkSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cfd6de',
      roughness: 0.32,
      metalness: 0.74,
      side: THREE.DoubleSide,
    }),
  );
  const landmarkTensileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f4f6f8',
      roughness: 0.54,
      metalness: 0.06,
      emissive: new THREE.Color('#dbe8ff'),
      emissiveIntensity: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  const landmarkDarkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#323840',
      roughness: 0.45,
      metalness: 0.65,
    }),
  );
  const landmarkTimberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c79a6b',
      roughness: 0.68,
      metalness: 0.04,
    }),
  );
  const landmarkBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: new THREE.Color('#ff3b30'),
      emissiveIntensity: 0.15,
      roughness: 0.25,
    }),
  );

  const addBakedLandmarkBucket = (
    name: string,
    geos: THREE.BufferGeometry[],
    mat: THREE.Material,
  ) => {
    if (geos.length === 0) return;
    const merged = mergeColoredGeos(geos, trackGeo);
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  };

  addBakedLandmarkBucket('surroundings-stucco', landmarkStuccoGeos, landmarkStuccoMat);
  addBakedLandmarkBucket('surroundings-glass', landmarkGlassGeos, landmarkGlassMat);
  addBakedLandmarkBucket('surroundings-silver-canopies', landmarkSilverGeos, landmarkSilverMat);
  addBakedLandmarkBucket('surroundings-tensile-white', landmarkTensileGeos, landmarkTensileMat);
  addBakedLandmarkBucket('surroundings-dark-steel', landmarkDarkSteelGeos, landmarkDarkSteelMat);
  addBakedLandmarkBucket('surroundings-timber', landmarkTimberGeos, landmarkTimberMat);
  addBakedLandmarkBucket('surroundings-beacons', landmarkBeaconGeos, landmarkBeaconMat);

  // ============================================================================
  // 5. INSTANCED SURROUNDING CAMPUS & PARK SHADE TREE GROVES (ONLY 2 DRAW CALLS!)
  // Strictly outside CAMPUS_BOUNDS with castShadow = false!
  // ============================================================================
  const rand = createSeededRng(200094043);
  interface DistantTree {
    x: number;
    z: number;
    scale: number;
    rot: number;
    hueOffset: number;
    lightness: number;
  }
  const treeList: DistantTree[] = [];

  const isTreeSpotValid = (x: number, z: number): boolean => {
    // Strictly outside Gradient Canopy core CAMPUS_BOUNDS
    if (x > -77 && x < 77 && z > -67 && z < 69) return false;
    if (Math.hypot(x, z) > 218) return false;
    // Clear of N. Shoreline Blvd asphalt lanes (keep center median at X = -86 allowed!)
    if (x > -95.2 && x < -76.8 && Math.abs(x + 86) > 1.1) return false;
    // Clear of extended bikeways, Visitor Drive connectors, Charleston Rd, Alta Ave, North Bayshore Loop, Stevens Creek Trail
    if (x > -66.5 && x < -57.5) return false;
    if (x > -92.0 && x < 92.0 && z > 15.2 && z < 25.8) return false;
    if (z > 56.2 && z < 64.8) return false;
    if (z > 109.2 && z < 122.8) return false;
    if (x > 79.5 && x < 92.5) return false;
    if (z > -90.0 && z < -78.0) return false;
    if (x > 142.5 && x < 150.5) return false;
    // Clear of Shoreline Lake water basin
    if (Math.hypot((x + 18) / 62, (z + 176) / 29) < 1.0) return false;
    // Clear of all surrounding landmark footprints
    const buildings: Array<[number, number, number, number]> = [
      [-126, -21, -98, -3],
      [-145, -10, -127, 22],
      [-131, 23, -97, 41],
      [-113, -3, -97, 23],
      [-180, -46, -144, -22],
      [-182, -10, -150, 14],
      [-175, 26, -141, 46],
      [-160, -28, -136, -4],
      [-144, -172, -80, -124],
      [20, -188, 104, -140],
      [98, -162, 150, -122],
      [98, -38, 132, 72],
      [168, -18, 222, 74],
      [-120, 130, -48, 156],
      [31, 130, 105, 156],
      [-52, 156, 2, 190],
    ];
    for (const [minX, minZ, maxX, maxZ] of buildings) {
      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) return false;
    }
    return true;
  };

  const pushTree = (x: number, z: number, scale: number, hueOffset = 0, lightness = 0.96) => {
    if (!isTreeSpotValid(x, z)) return;
    treeList.push({
      x,
      z,
      scale,
      rot: rand() * Math.PI * 2,
      hueOffset,
      lightness,
    });
  };

  // N. Shoreline Blvd landscaped tree median (X = -86)
  for (let z = -196; z <= 196; z += 14) {
    if (
      Math.abs(z - 20.5) < 8 ||
      Math.abs(z - 60.5) < 10 ||
      Math.abs(z - 116) < 10 ||
      Math.abs(z + 84) < 10
    ) {
      continue;
    }
    pushTree(-86, z, 0.88 + rand() * 0.22, 0.02, 0.98);
  }

  // Expanded Charleston Park oak & sycamore groves (Z: 72..106)
  const charlestonParkTrees: Array<[number, number, number]> = [
    [-48, 76, 1.25], [-40, 92, 1.32], [-28, 76, 1.18], [-22, 98, 1.28],
    [-10, 74, 1.15], [-4, 88, 1.35], [10, 76, 1.22], [18, 102, 1.30],
    [30, 88, 1.24], [42, 75, 1.28], [46, 98, 1.22], [58, 86, 1.30],
    [-52, 102, 1.16], [-32, 104, 1.20], [4, 104, 1.18], [36, 104, 1.24],
    [60, 104, 1.18], [-14, 104, 1.15], [22, 74, 1.16], [52, 72, 1.20],
  ];
  for (const [tx, tz, sc] of charlestonParkTrees) {
    pushTree(tx, tz, sc, (rand() - 0.5) * 0.04, 0.95 + (rand() - 0.5) * 0.14);
  }

  // Stevens Creek Trail dense riparian willow & cottonwood corridor (East: X = 136..160)
  for (let z = -175; z <= 170; z += 11.5) {
    pushTree(138.5 + (rand() - 0.5) * 4.5, z + (rand() - 0.5) * 4, 1.15 + rand() * 0.35, 0.025, 1.0);
    pushTree(154.5 + (rand() - 0.5) * 5.0, z + 5 + (rand() - 0.5) * 4, 1.18 + rand() * 0.38, -0.015, 0.94);
  }

  // Alta Ave shaded street trees (East: X = 78 & 95)
  for (let z = -128; z <= 136; z += 16) {
    if (
      Math.abs(z - 20.5) < 8 ||
      Math.abs(z - 60.5) < 10 ||
      Math.abs(z - 116) < 10 ||
      Math.abs(z + 84) < 10
    ) {
      continue;
    }
    pushTree(78.0, z, 1.02 + rand() * 0.2, 0.01, 0.96);
    pushTree(94.8, z + 6, 1.04 + rand() * 0.22, -0.01, 0.95);
  }

  // Googleplex & Bldgs 40–43 California shade tree groves (West)
  for (let i = 0; i < 65; i++) {
    const wx = -98 - rand() * 98;
    const wz = -92 + rand() * 194;
    pushTree(wx, wz, 1.08 + rand() * 0.42, (rand() - 0.5) * 0.05, 0.92 + rand() * 0.16);
  }

  // North Bayshore & Shoreline Park baylands treeline (North framing Bay View & Amphitheatre)
  for (let i = 0; i < 65; i++) {
    const nx = -168 + rand() * 320;
    const nz = -72 - rand() * 116;
    pushTree(nx, nz, 1.06 + rand() * 0.45, (rand() - 0.5) * 0.04, 0.90 + rand() * 0.16);
  }

  // South Charleston Corridor & Computer History Museum perimeter groves
  for (let i = 0; i < 55; i++) {
    const sx = -155 + rand() * 300;
    const sz = 124 + rand() * 68;
    pushTree(sx, sz, 1.05 + rand() * 0.38, (rand() - 0.5) * 0.04, 0.93 + rand() * 0.14);
  }

  const distantTrunkGeo = buildDistantTreeTrunkGeo(trackGeo);
  const distantCanopyGeo = buildDistantTreeCanopyGeo(trackGeo);
  const distantBarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5a4e43',
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const distantCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
      flatShading: true,
    }),
  );

  const treeCount = treeList.length;
  const distantTrunksInst = new THREE.InstancedMesh(distantTrunkGeo, distantBarkMat, treeCount);
  const distantCanopiesInst = new THREE.InstancedMesh(distantCanopyGeo, distantCanopyMat, treeCount);
  distantTrunksInst.name = 'surroundings-trees-trunks';
  distantCanopiesInst.name = 'surroundings-trees-canopies';
  distantTrunksInst.castShadow = false;
  distantTrunksInst.receiveShadow = false;
  distantCanopiesInst.castShadow = false;
  distantCanopiesInst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  treeList.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale * (0.92 + rand() * 0.18), t.scale);
    dummy.updateMatrix();
    distantTrunksInst.setMatrixAt(i, dummy.matrix);
    distantCanopiesInst.setMatrixAt(i, dummy.matrix);

    colorTmp.setHSL(0.24 + t.hueOffset, 0.32, t.lightness);
    distantCanopiesInst.setColorAt(i, colorTmp);
  });
  distantTrunksInst.instanceMatrix.needsUpdate = true;
  distantCanopiesInst.instanceMatrix.needsUpdate = true;
  if (distantCanopiesInst.instanceColor) distantCanopiesInst.instanceColor.needsUpdate = true;
  group.add(distantTrunksInst, distantCanopiesInst);

  // Catalog metadata
  group.userData.landmarkCount = SURROUNDING_LANDMARKS.length;
  group.userData.totemCount = CAMPUS_WAYFINDING_SIGNS.length;

  // ============================================================================
  // 6. DYNAMIC SUNSET / NIGHT ARCHITECTURAL GLOW & GRAPHICS QUALITY SCALING
  // ============================================================================
  let currentGlow = 0;

  const resolveTargetGlow = (t: TimeOfDay): number => {
    switch (t) {
      case 'morning':
        return 0.14;
      case 'afternoon':
        return 0.0;
      case 'golden-hour':
        return 0.45;
      case 'sunset':
        return 0.82;
      case 'night':
        return 1.0;
    }
  };

  const update = (dt: number, elapsed: number, timeOfDay: TimeOfDay) => {
    const target = resolveTargetGlow(timeOfDay);
    currentGlow += (target - currentGlow) * Math.min(1, Math.max(0.001, dt) * 3.2);

    // Warm architectural top/edge LED reveal glow on totems & horizon monuments
    totemLedMat.emissiveIntensity = 0.08 + currentGlow * 2.15;

    // Subtle crisp signage face backlighting at dusk/night
    const signGlow = 0.04 + currentGlow * 0.42;
    for (let i = 0; i < backlitSignMaterials.length; i++) {
      backlitSignMaterials[i].emissiveIntensity = signGlow;
    }

    // Warm illuminated office window grids across Googleplex, Bay View, Alta/Huff & CHM
    landmarkGlassMat.emissiveIntensity = 0.04 + currentGlow * 1.15;
    landmarkTensileMat.emissiveIntensity = 0.03 + currentGlow * 0.24;

    // Subtle aviation beacon glow atop Moffett Field Hangar One & Shoreline Amphitheatre
    const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.6);
    landmarkBeaconMat.emissiveIntensity = 0.12 + currentGlow * 2.2 * pulse;
  };

  const setGraphicsQuality = (quality: GraphicsQuality) => {
    const activeTrees =
      quality === 'low'
        ? Math.floor(treeCount * 0.55)
        : quality === 'medium'
          ? Math.floor(treeCount * 0.8)
          : treeCount;
    distantTrunksInst.count = activeTrees;
    distantCanopiesInst.count = activeTrees;
  };

  setGraphicsQuality(ctx.getGraphicsQuality());
  update(1.0, 0, ctx.getTimeOfDay());

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    group.clear();
  };

  return {
    group,
    colliders,
    interactables,
    update,
    setGraphicsQuality,
    dispose,
  };
}
