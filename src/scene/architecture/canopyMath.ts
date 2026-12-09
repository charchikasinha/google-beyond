import * as THREE from 'three';
import {
  CANOPY_EAVE_Y,
  CANOPY_PEAK_Y,
  CANOPY_ROOF_BOUNDS,
} from '../siteLayout';

/**
 * Mathematical surface definition for BIG + Heatherwick Studio's
 * Gradient Canopy sweeping catenary "dragonscale" solar roof (v3 elevations).
 *
 * All roof components — upper BIPV shell, instanced 3D dragonscale shingles,
 * crisp off-white acoustic canopy decking soffit, exposed white structural steel
 * space-frame truss grid, 37 crescent "smile" clerestory skylights, curved
 * brushed-silver fascia, 2-story glass office curtain wall top edge, and angled
 * V-shaped white steel masts — evaluate this single surface contract so every
 * element meets cleanly with zero gaps.
 */

export const CANOPY_CENTER_X = (CANOPY_ROOF_BOUNDS.minX + CANOPY_ROOF_BOUNDS.maxX) * 0.5; // -1
export const CANOPY_CENTER_Z = (CANOPY_ROOF_BOUNDS.minZ + CANOPY_ROOF_BOUNDS.maxZ) * 0.5; // -23.5
export const CANOPY_HALF_W = (CANOPY_ROOF_BOUNDS.maxX - CANOPY_ROOF_BOUNDS.minX) * 0.5; // 61
export const CANOPY_HALF_D = (CANOPY_ROOF_BOUNDS.maxZ - CANOPY_ROOF_BOUNDS.minZ) * 0.5; // 36.5

const SUPERELLIPSE_P = 7.4;

export interface CanopyBayPeak {
  x: number;
  z: number;
  boost: number;
  rx: number;
  rz: number;
  sharpness: number;
}

/**
 * Seven sweeping billowing catenary tent bays recreating Gradient Canopy's
 * iconic multi-peak hangar pavilion silhouette.
 */
export const CANOPY_BAY_PEAKS: readonly CanopyBayPeak[] = [
  // Grand central north-core cathedral crest (soars organically to ~26.4m)
  { x: -1, z: -26, boost: 9.7, rx: 16.5, rz: 13.5, sharpness: 1.45 },
  // West & East north-wing billowing peaks over the stepped office terraces (~23.8m)
  { x: -34, z: -31, boost: 7.4, rx: 16, rz: 13.5, sharpness: 1.5 },
  { x: 32, z: -31, boost: 7.4, rx: 16, rz: 13.5, sharpness: 1.5 },
  // South-West, South-Center, and South-East public pavilion sweeping peaks (~20.8–22.4m)
  { x: -32, z: -6, boost: 5.8, rx: 15, rz: 10.5, sharpness: 1.55 },
  { x: -1, z: -4, boost: 6.9, rx: 16, rz: 11, sharpness: 1.5 },
  { x: 30, z: -6, boost: 5.8, rx: 15, rz: 10.5, sharpness: 1.55 },
  // Northern ridge secondary crest over north office wing (~22.2m)
  { x: -1, z: -45, boost: 6.2, rx: 20, rz: 10.5, sharpness: 1.6 },
];

export interface SmileSkylightSpec {
  id: string;
  x: number;
  z: number;
  /** Width of the sculpted crescent smile aperture along its span (meters) */
  width: number;
  /** Vertical scoop opening height of the crescent eyebrow (meters) */
  scoopHeight: number;
  /** Depth of the crescent cowl back into the roof slope (meters) */
  depth: number;
  /** Facing yaw in radians (direction the glazing opens toward; 0 = +Z south) */
  facingYaw: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Maps a normalized parametric square coordinate (s, t) in [-1, 1]^2
 * smoothly onto Gradient Canopy's organic rounded-corner plan footprint.
 */
export function mapParametricToCanopyXZ(s: number, t: number): { x: number; z: number; rho: number } {
  const absS = Math.abs(s);
  const absT = Math.abs(t);
  const rInf = Math.max(absS, absT);

  if (rInf < 1e-6) {
    return { x: CANOPY_CENTER_X, z: CANOPY_CENTER_Z, rho: 0 };
  }

  const rP = Math.pow(
    Math.pow(absS, SUPERELLIPSE_P) + Math.pow(absT, SUPERELLIPSE_P),
    1 / SUPERELLIPSE_P,
  );
  const squash = rInf / rP;
  const u = s * squash;
  const v = t * squash;

  // Subtle organic wave along the overhanging south/west eaves
  const edgeMask = smoothstep(0.75, 1.0, rInf);
  const southScallop =
    v > 0.65 ? Math.cos(u * Math.PI * 3.0) * 0.65 * edgeMask * smoothstep(0.65, 0.95, v) : 0;

  const x = CANOPY_CENTER_X + u * CANOPY_HALF_W;
  const z = CANOPY_CENTER_Z + v * CANOPY_HALF_D + southScallop;
  return { x, z, rho: rInf };
}

/**
 * Evaluates normalized superellipse radial distance rho in [0, 1+] for any world (x, z).
 */
export function evaluateCanopyRho(x: number, z: number): number {
  const u = (x - CANOPY_CENTER_X) / CANOPY_HALF_W;
  const v = (z - CANOPY_CENTER_Z) / CANOPY_HALF_D;
  return Math.pow(
    Math.pow(Math.abs(u), SUPERELLIPSE_P) + Math.pow(Math.abs(v), SUPERELLIPSE_P),
    1 / SUPERELLIPSE_P,
  );
}

/**
 * Evaluates the outer upper skin height Y (meters) of Gradient Canopy at world (x, z).
 * Dips gracefully to ~CANOPY_EAVE_Y (13.4m) along the scalloped perimeter eaves
 * and soars smoothly up to CANOPY_PEAK_Y (27.5m) at the central cathedral crest.
 */
export function evaluateCanopyTopY(x: number, z: number): number {
  const u = (x - CANOPY_CENTER_X) / CANOPY_HALF_W;
  const v = (z - CANOPY_CENTER_Z) / CANOPY_HALF_D;
  const rho = Math.min(
    1.15,
    Math.pow(
      Math.pow(Math.abs(u), SUPERELLIPSE_P) + Math.pow(Math.abs(v), SUPERELLIPSE_P),
      1 / SUPERELLIPSE_P,
    ),
  );

  // Scalloped catenary eave curve: dips subtly over mast lines, arches gracefully over public portals
  const eaveInfluence = smoothstep(0.58, 1.0, rho);
  const southMask = smoothstep(0.35, 0.92, v);
  const eastWestMask = smoothstep(0.45, 0.92, Math.abs(u));

  // South eave arches smoothly upward over the Office Entrance, Store, Café, and Huddle portals
  const southArch =
    Math.cos(((x + 1) / 31) * Math.PI) * 0.85 * southMask +
    Math.exp(-Math.pow((x + 4) / 22, 2)) * 1.15 * southMask;
  // Subtle perimeter ripple along West/East eaves
  const sideArch = Math.sin(((z + 25) / 26) * Math.PI) * 0.72 * eastWestMask;

  const baseEave = CANOPY_EAVE_Y + (southArch + sideArch - 0.25) * eaveInfluence;

  // Broad continuous hangar vault rising smoothly from perimeter eaves
  const clampedRho = Math.min(1.0, rho);
  const broadVault = 3.45 * Math.pow(1 - Math.pow(clampedRho, 2.8), 0.9);

  // Sum the 7 sculpted billowing catenary tent-bay lobes (distinct peaks + catenary saddles)
  let baySum = 0;
  for (let i = 0; i < CANOPY_BAY_PEAKS.length; i++) {
    const p = CANOPY_BAY_PEAKS[i];
    const dx = (x - p.x) / p.rx;
    const dz = (z - p.z) / p.rz;
    const d2 = dx * dx + dz * dz;
    // Taut catenary tent peak profile with graceful sweeping valleys between bays
    const lobe = Math.exp(-Math.pow(d2, p.sharpness * 0.55));
    baySum += p.boost * lobe;
  }

  // Smoothly taper bay peaks down toward the outer eave skirt so perimeter reads clean & continuous
  const interiorEnvelope = 1 - smoothstep(0.75, 1.02, rho);

  // Subtle rhythmic secondary wave mimicking BIG + Heatherwick's undulating shingle tiers
  const subtleWave =
    (Math.cos(x * 0.14) * Math.cos((z + 20) * 0.16) * 0.34) * interiorEnvelope;

  // Soft hyperbolic saturation only above CANOPY_PEAK_Y so curves NEVER flat-top
  const rawY = baseEave + broadVault + baySum * interiorEnvelope + subtleWave;
  if (rawY <= CANOPY_PEAK_Y - 1.5) return rawY;
  const excess = rawY - (CANOPY_PEAK_Y - 1.5);
  return CANOPY_PEAK_Y - 1.5 + 1.5 * Math.tanh(excess / 1.5);
}

/**
 * Evaluates structural shell thickness (meters) at (x, z):
 * deep sculptural structural vault (~1.05m) over main spans tapering cleanly to
 * a sleek curved brushed-silver metallic fascia (~0.56m) at the perimeter eave.
 */
export function evaluateCanopyThickness(x: number, z: number): number {
  const rho = Math.min(1, evaluateCanopyRho(x, z));
  const edgeTaper = smoothstep(0.68, 1.0, rho);
  return 1.05 * (1 - edgeTaper) + 0.56 * edgeTaper;
}

/**
 * Evaluates the crisp off-white acoustic canopy underside decking Y (meters) at world (x, z).
 */
export function evaluateCanopyBottomY(x: number, z: number): number {
  return evaluateCanopyTopY(x, z) - evaluateCanopyThickness(x, z);
}

/**
 * Evaluates outward surface normal and tangent vectors (Tx, Tz, N) on the upper canopy skin.
 */
export function evaluateCanopyFrame(
  x: number,
  z: number,
  outNormal = new THREE.Vector3(),
  outTangentX = new THREE.Vector3(),
  outTangentZ = new THREE.Vector3(),
): { y: number; normal: THREE.Vector3; tangentX: THREE.Vector3; tangentZ: THREE.Vector3 } {
  const eps = 0.45;
  const y = evaluateCanopyTopY(x, z);
  const yPosX = evaluateCanopyTopY(x + eps, z);
  const yNegX = evaluateCanopyTopY(x - eps, z);
  const yPosZ = evaluateCanopyTopY(x, z + eps);
  const yNegZ = evaluateCanopyTopY(x, z - eps);

  const dydx = (yPosX - yNegX) / (2 * eps);
  const dydz = (yPosZ - yNegZ) / (2 * eps);

  outTangentX.set(1, dydx, 0).normalize();
  outTangentZ.set(0, dydz, 1).normalize();
  // Cross product Tz x Tx points upward (+Y)
  outNormal.crossVectors(outTangentZ, outTangentX).normalize();

  return { y, normal: outNormal, tangentX: outTangentX, tangentZ: outTangentZ };
}

/**
 * Generates 36 sculpted clerestory "smile" skylight placements arrayed across
 * the sweeping slopes of Gradient Canopy's billowing catenary bays.
 * Inspired by the real building's 64 smile-shaped clerestory windows, scaled
 * cleanly for crisp visual read from aerial, drone, plaza, and interior views.
 */
export function buildSmileSkylightSpecs(): SmileSkylightSpec[] {
  const specs: SmileSkylightSpec[] = [];

  // 4 sweeping east-west rows of smile windows across the south-facing & north-facing slopes
  const rows: Array<{
    z: number;
    xs: number[];
    width: number;
    scoopHeight: number;
    depth: number;
    facingYaw: number;
  }> = [
    // Row 1: Prominent South public-facing clerestory smiles (visible from Plaza, Entrance & Orbit!)
    {
      z: 3.5,
      xs: [-44, -33, -22, -11, 0, 11, 22, 33, 43],
      width: 7.4,
      scoopHeight: 1.55,
      depth: 2.8,
      facingYaw: 0, // Faces +Z (south)
    },
    // Row 2: Mid-south grand clerestory band sweeping across the central cathedral slope
    {
      z: -14.5,
      xs: [-46, -34, -22, -10, 2, 14, 26, 38, 46],
      width: 8.2,
      scoopHeight: 1.85,
      depth: 3.2,
      facingYaw: 0, // Faces +Z (south)
    },
    // Row 3: Upper north-central crest smiles illuminating the stepped office terraces
    {
      z: -33.5,
      xs: [-44, -32, -20, -8, 4, 16, 28, 40],
      width: 8.0,
      scoopHeight: 1.8,
      depth: 3.1,
      facingYaw: Math.PI, // Faces -Z (north daylight scoop, classic glare-free north clerestory!)
    },
    // Row 4: Outer north slope smiles for complete 360-degree drone/orbit fidelity
    {
      z: -48.5,
      xs: [-38, -25, -12, 1, 14, 27, 39],
      width: 7.2,
      scoopHeight: 1.5,
      depth: 2.7,
      facingYaw: Math.PI,
    },
  ];

  // Add subtle west & east angled flank smiles for dramatic side silhouettes
  const sideFlanks: Array<{ x: number; z: number; yaw: number }> = [
    { x: -51, z: -22, yaw: -Math.PI * 0.5 },
    { x: -50, z: -6, yaw: -Math.PI * 0.42 },
    { x: 49, z: -22, yaw: Math.PI * 0.5 },
    { x: 48, z: -6, yaw: Math.PI * 0.42 },
  ];

  let idx = 1;
  for (const row of rows) {
    for (const x of row.xs) {
      // Slight gentle curve in Z so rows echo the canopy's organic contours
      const zCurve = row.z - Math.cos((x / 52) * Math.PI * 0.5) * 1.1;
      if (evaluateCanopyRho(x, zCurve) > 0.88) continue;
      specs.push({
        id: `smile-${idx++}`,
        x,
        z: zCurve,
        width: row.width,
        scoopHeight: row.scoopHeight,
        depth: row.depth,
        facingYaw: row.facingYaw,
      });
    }
  }

  for (const flank of sideFlanks) {
    if (evaluateCanopyRho(flank.x, flank.z) > 0.9) continue;
    specs.push({
      id: `smile-${idx++}`,
      x: flank.x,
      z: flank.z,
      width: 6.6,
      scoopHeight: 1.45,
      depth: 2.5,
      facingYaw: flank.yaw,
    });
  }

  return specs;
}

export const SMILE_SKYLIGHTS: readonly SmileSkylightSpec[] = buildSmileSkylightSpecs();

/**
 * Returns true if (x, z) falls inside a smile skylight opening footprint
 * so instanced dragonscale shingles part cleanly around every clerestory window.
 */
export function isInsideSmileAperture(x: number, z: number): boolean {
  for (let i = 0; i < SMILE_SKYLIGHTS.length; i++) {
    const s = SMILE_SKYLIGHTS[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const cos = Math.cos(-s.facingYaw);
    const sin = Math.sin(-s.facingYaw);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const halfW = s.width * 0.48;
    const halfD = s.depth * 0.55;
    if (Math.abs(lx) < halfW && Math.abs(lz) < halfD) {
      // Elliptical crescent check
      const nx = lx / halfW;
      const nz = lz / halfD;
      if (nx * nx + nz * nz < 1.05) {
        return true;
      }
    }
  }
  return false;
}
