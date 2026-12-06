import * as THREE from 'three';
import type { Collider, SceneModuleContext, TimeOfDay } from '../../types/world';
import {
  CONCOURSE_CEILING_Y,
  STRUCTURAL_COLUMNS,
} from '../siteLayout';
import {
  SMILE_SKYLIGHTS,
  evaluateCanopyBottomY,
  evaluateCanopyFrame,
  evaluateCanopyRho,
  evaluateCanopyTopY,
  isInsideSmileAperture,
  mapParametricToCanopyXZ,
} from './canopyMath';

export interface CanopyTimeResponse {
  updateLighting(timeOfDay: TimeOfDay, dt: number, elapsed: number): void;
}

export interface DragonscaleCanopyResult extends CanopyTimeResponse {
  group: THREE.Group;
  colliders: Collider[];
  dispose: () => void;
}

interface IndexedGeometryBuilder {
  positions: number[];
  normals: number[];
  uvs: number[];
  indices: number[];
}

function createGeoBuilder(): IndexedGeometryBuilder {
  return { positions: [], normals: [], uvs: [], indices: [] };
}

function finalizeBuilder(b: IndexedGeometryBuilder, computeNormals = false): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
  if (b.normals.length === b.positions.length && !computeNormals) {
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
  }
  if (b.uvs.length > 0) {
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
  }
  geo.setIndex(b.indices);
  if (computeNormals || b.normals.length !== b.positions.length) {
    geo.computeVertexNormals();
  }
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Appends a swept rectangular architectural steel beam following a 3D polyline
 * into an IndexedGeometryBuilder so dozens of ribs render in a single draw call.
 */
function appendPolylineBeam(
  b: IndexedGeometryBuilder,
  points: THREE.Vector3[],
  width: number,
  height: number,
): void {
  if (points.length < 2) return;
  const hw = width * 0.5;
  const hh = height * 0.5;
  const up = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const localUp = new THREE.Vector3();

  // 4 rectangular profile corners per station
  const ringStarts: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (i === 0) {
      tangent.subVectors(points[1], points[0]).normalize();
    } else if (i === points.length - 1) {
      tangent.subVectors(points[i], points[i - 1]).normalize();
    } else {
      tangent.subVectors(points[i + 1], points[i - 1]).normalize();
    }

    side.crossVectors(tangent, up);
    if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
    side.normalize();
    localUp.crossVectors(side, tangent).normalize();

    const p = points[i];
    const baseVertex = b.positions.length / 3;
    ringStarts.push(baseVertex);

    const offsets = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    for (let c = 0; c < 4; c++) {
      const ox = offsets[c][0];
      const oy = offsets[c][1];
      b.positions.push(
        p.x + side.x * ox + localUp.x * oy,
        p.y + side.y * ox + localUp.y * oy,
        p.z + side.z * ox + localUp.z * oy,
      );
      b.uvs.push(i / (points.length - 1), c / 4);
    }
  }

  for (let i = 0; i < points.length - 1; i++) {
    const r0 = ringStarts[i];
    const r1 = ringStarts[i + 1];
    for (let c = 0; c < 4; c++) {
      const next = (c + 1) % 4;
      const a = r0 + c;
      const d = r0 + next;
      const b1 = r1 + c;
      const c1 = r1 + next;
      b.indices.push(a, b1, c1, a, c1, d);
    }
  }
}

/**
 * Appends a straight box aligned between two 3D points (used for spider struts & mullions).
 */
function appendStrutBetween(
  b: IndexedGeometryBuilder,
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
  depth: number,
): void {
  appendPolylineBeam(b, [start, end], width, depth);
}

/**
 * Creates a crisp beveled rhomboidal/hex-clipped photovoltaic "dragonscale" shingle geometry.
 */
function createDragonscaleTileGeometry(): THREE.BufferGeometry {
  const b = createGeoBuilder();
  const w = 1.02; // half-width (total ~2.04m)
  const h = 0.88; // half-length along slope (total ~1.76m)
  const thick = 0.055;
  const bevel = 0.14;

  // Top face: subtle beveled diamond-trapezoid shingle catching sunlight
  const topPts: Array<[number, number, number]> = [
    [-w + bevel, thick, -h],
    [w - bevel, thick, -h],
    [w, thick * 1.15, 0],
    [w - bevel * 1.35, thick * 1.45, h],
    [-w + bevel * 1.35, thick * 1.45, h],
    [-w, thick * 1.15, 0],
  ];

  // Bottom lip skirt giving authentic layered shadow overhang
  const botPts: Array<[number, number, number]> = [
    [-w + bevel, 0, -h],
    [w - bevel, 0, -h],
    [w, 0, 0],
    [w - bevel * 1.35, 0, h],
    [-w + bevel * 1.35, 0, h],
    [-w, 0, 0],
  ];

  // Top polygon vertices (0..5) + center vertex (6) for smooth facet lighting
  for (let i = 0; i < 6; i++) {
    const p = topPts[i];
    b.positions.push(p[0], p[1], p[2]);
    b.uvs.push(p[0] / (2 * w) + 0.5, p[2] / (2 * h) + 0.5);
  }
  b.positions.push(0, thick * 1.32, 0.06);
  b.uvs.push(0.5, 0.5);

  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    b.indices.push(6, next, i);
  }

  // Front/side beveled thickness rim (vertices 7..18)
  const rimStart = 7;
  for (let i = 0; i < 6; i++) {
    const tp = topPts[i];
    const bp = botPts[i];
    b.positions.push(tp[0], tp[1], tp[2]);
    b.uvs.push(i / 6, 1);
    b.positions.push(bp[0], bp[1], bp[2]);
    b.uvs.push(i / 6, 0);
  }
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    const t0 = rimStart + i * 2;
    const b0 = t0 + 1;
    const t1 = rimStart + next * 2;
    const b1 = t1 + 1;
    b.indices.push(t0, t1, b1, t0, b1, b0);
  }

  return finalizeBuilder(b, true);
}

/**
 * Builds the doubly-curved upper BIPV roof shell, lower warm mass-timber soffit shell,
 * chamfered anodized aluminum perimeter fascia, and continuous recessed eave LED cove.
 */
function buildCanopyShellGeometries(): {
  topGeo: THREE.BufferGeometry;
  bottomGeo: THREE.BufferGeometry;
  fasciaGeo: THREE.BufferGeometry;
  eaveLedGeo: THREE.BufferGeometry;
} {
  const segX = 88;
  const segZ = 56;
  const cols = segX + 1;
  const rows = segZ + 1;

  const topB = createGeoBuilder();
  const botB = createGeoBuilder();

  const topGrid: THREE.Vector3[] = new Array(cols * rows);
  const botGrid: THREE.Vector3[] = new Array(cols * rows);

  for (let iz = 0; iz <= segZ; iz++) {
    const t = (iz / segZ) * 2 - 1;
    for (let ix = 0; ix <= segX; ix++) {
      const s = (ix / segX) * 2 - 1;
      const { x, z } = mapParametricToCanopyXZ(s, t);
      const topY = evaluateCanopyTopY(x, z);
      const botY = evaluateCanopyBottomY(x, z);
      const idx = iz * cols + ix;

      topGrid[idx] = new THREE.Vector3(x, topY, z);
      botGrid[idx] = new THREE.Vector3(x, botY, z);

      topB.positions.push(x, topY, z);
      topB.uvs.push((x + 62) / 122, (z + 60) / 73);

      botB.positions.push(x, botY, z);
      botB.uvs.push((x + 62) / 122, (z + 60) / 73);
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = (iz + 1) * cols + ix;
      const d = c + 1;
      // Top shell faces upward (+Y)
      topB.indices.push(a, c, b, b, c, d);
      // Bottom soffit faces downward (-Y)
      botB.indices.push(a, b, c, b, d, c);
    }
  }

  // Extract continuous perimeter loop counter-clockwise around the canopy edge
  const perimTop: THREE.Vector3[] = [];
  const perimBot: THREE.Vector3[] = [];
  const perimInboardLed: THREE.Vector3[] = [];

  const pushEdge = (ix: number, iz: number) => {
    const idx = iz * cols + ix;
    const tp = topGrid[idx];
    const bp = botGrid[idx];
    perimTop.push(tp);
    perimBot.push(bp);

    // Pull inward slightly toward center for recessed warm architectural eave LED cove
    const dx = -1 - bp.x;
    const dz = -23.5 - bp.z;
    const len = Math.hypot(dx, dz) || 1;
    const lx = bp.x + (dx / len) * 0.65;
    const lz = bp.z + (dz / len) * 0.65;
    perimInboardLed.push(new THREE.Vector3(lx, evaluateCanopyBottomY(lx, lz) - 0.04, lz));
  };

  // South edge (iz = segZ, ix: 0 -> segX)
  for (let ix = 0; ix <= segX; ix++) pushEdge(ix, segZ);
  // East edge (ix = segX, iz: segZ-1 -> 0)
  for (let iz = segZ - 1; iz >= 0; iz--) pushEdge(segX, iz);
  // North edge (iz = 0, ix: segX-1 -> 0)
  for (let ix = segX - 1; ix >= 0; ix--) pushEdge(ix, 0);
  // West edge (ix = 0, iz: 1 -> segZ)
  for (let iz = 1; iz <= segZ; iz++) pushEdge(0, iz);

  // Build sleek knife-edge chamfered anodized aluminum fascia ribbon
  const fasciaB = createGeoBuilder();
  const nPerim = perimTop.length;
  for (let i = 0; i < nPerim; i++) {
    const tp = perimTop[i];
    const bp = perimBot[i];
    // Push center knife-edge slightly outward for crisp architectural bevel profile
    const ox = tp.x + 1;
    const oz = tp.z + 23.5;
    const oLen = Math.hypot(ox, oz) || 1;
    const nx = ox / oLen;
    const nz = oz / oLen;
    const midY = (tp.y + bp.y) * 0.5 + 0.04;
    const mid = new THREE.Vector3(tp.x + nx * 0.24, midY, tp.z + nz * 0.24);
    const lip = new THREE.Vector3(tp.x + nx * 0.08, tp.y + 0.07, tp.z + nz * 0.08);

    const u = i / (nPerim - 1);
    fasciaB.positions.push(
      tp.x, tp.y, tp.z,
      lip.x, lip.y, lip.z,
      mid.x, mid.y, mid.z,
      bp.x, bp.y, bp.z,
    );
    fasciaB.uvs.push(u, 0, u, 0.33, u, 0.66, u, 1);
  }
  for (let i = 0; i < nPerim - 1; i++) {
    const r0 = i * 4;
    const r1 = (i + 1) * 4;
    for (let k = 0; k < 3; k++) {
      fasciaB.indices.push(r0 + k, r0 + k + 1, r1 + k + 1, r0 + k, r1 + k + 1, r1 + k);
    }
  }

  // Build continuous recessed perimeter LED cove ribbon along the soffit eave
  const ledB = createGeoBuilder();
  appendPolylineBeam(ledB, perimInboardLed, 0.14, 0.05);

  return {
    topGeo: finalizeBuilder(topB, true),
    bottomGeo: finalizeBuilder(botB, true),
    fasciaGeo: finalizeBuilder(fasciaB, true),
    eaveLedGeo: finalizeBuilder(ledB, true),
  };
}

/**
 * Builds all 36 sculpted crescent "smile" clerestory skylights merged cleanly into
 * 4 batched geometries: silver eyebrow cowls, crescent clerestory glazing arcs,
 * dark-bronze vertical mullions/frames, and underside glowing soffit diffusers.
 */
function buildSmileSkylightGeometries(): {
  cowlGeo: THREE.BufferGeometry;
  glassGeo: THREE.BufferGeometry;
  mullionGeo: THREE.BufferGeometry;
  soffitGlowGeo: THREE.BufferGeometry;
} {
  const cowlB = createGeoBuilder();
  const glassB = createGeoBuilder();
  const mullionB = createGeoBuilder();
  const soffitGlowB = createGeoBuilder();

  const uSegs = 12;
  const vSegs = 5;

  for (const spec of SMILE_SKYLIGHTS) {
    const cosY = Math.cos(spec.facingYaw);
    const sinY = Math.sin(spec.facingYaw);
    // Span runs perpendicular to facing direction; forward runs along facing direction
    const dirSpanX = cosY;
    const dirSpanZ = -sinY;
    const dirFwdX = sinY;
    const dirFwdZ = cosY;

    const halfW = spec.width * 0.5;

    // 1. Sculpted silver eyebrow cowl sweeping smoothly from lifted crescent lip back into roof
    const cowlBase = cowlB.positions.length / 3;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = lifted front brow, 1 = merges smoothly into roof
      const backDist = -v * spec.depth;
      const vFalloff = Math.pow(1 - v, 1.32);

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1; // -1..1 across smile span
        const spanOffset = u * halfW;
        // Subtle smile plan curvature so the front lip curves gracefully like a smile
        const planArc = Math.cos(u * Math.PI * 0.5) * 0.36 * (1 - v);

        const wx = spec.x + dirSpanX * spanOffset + dirFwdX * (backDist + planArc);
        const wz = spec.z + dirSpanZ * spanOffset + dirFwdZ * (backDist + planArc);
        const roofY = evaluateCanopyTopY(wx, wz);

        const smileProfile = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 0.78);
        const lift = spec.scoopHeight * smileProfile * vFalloff;

        cowlB.positions.push(wx, roofY + lift + 0.04, wz);
        cowlB.uvs.push(iu / uSegs, v);
      }
    }

    const rowStride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = cowlBase + iv * rowStride + iu;
        const b = a + 1;
        const c = cowlBase + (iv + 1) * rowStride + iu;
        const d = c + 1;
        cowlB.indices.push(a, b, c, b, d, c);
      }
    }

    // 2. Curved crescent clerestory glazing sheet filling the open smile mouth
    const glassBase = glassB.positions.length / 3;
    const browPts: THREE.Vector3[] = [];
    const sillPts: THREE.Vector3[] = [];
    const soffitArchA: THREE.Vector3[] = [];
    const soffitArchB: THREE.Vector3[] = [];

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const spanOffset = u * halfW * 0.96;
      const planArc = Math.cos(u * Math.PI * 0.5) * 0.28;
      const wx = spec.x + dirSpanX * spanOffset + dirFwdX * (planArc - 0.14);
      const wz = spec.z + dirSpanZ * spanOffset + dirFwdZ * (planArc - 0.14);
      const roofY = evaluateCanopyTopY(wx, wz);
      const smileProfile = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 0.78);
      const topY = roofY + spec.scoopHeight * smileProfile + 0.02;
      const botY = roofY - 0.06;

      glassB.positions.push(wx, botY, wz);
      glassB.uvs.push(iu / uSegs, 0);
      glassB.positions.push(wx, topY, wz);
      glassB.uvs.push(iu / uSegs, 1);

      browPts.push(new THREE.Vector3(wx, topY + 0.02, wz));
      sillPts.push(new THREE.Vector3(wx, roofY + 0.02, wz));

      // Underside timber soffit daylight crescent well
      const sx1 = spec.x + dirSpanX * (spanOffset * 0.88) + dirFwdX * (planArc * 0.5);
      const sz1 = spec.z + dirSpanZ * (spanOffset * 0.88) + dirFwdZ * (planArc * 0.5);
      const wellDepth = 0.25 + smileProfile * 1.15;
      const sx2 = sx1 - dirFwdX * wellDepth;
      const sz2 = sz1 - dirFwdZ * wellDepth;
      soffitArchA.push(new THREE.Vector3(sx1, evaluateCanopyBottomY(sx1, sz1) - 0.04, sz1));
      soffitArchB.push(new THREE.Vector3(sx2, evaluateCanopyBottomY(sx2, sz2) - 0.04, sz2));
    }

    for (let iu = 0; iu < uSegs; iu++) {
      const a0 = glassBase + iu * 2;
      const a1 = a0 + 1;
      const b0 = glassBase + (iu + 1) * 2;
      const b1 = b0 + 1;
      glassB.indices.push(a0, b0, b1, a0, b1, a1);
    }

    // 3. Dark bronze brow arch trim, sill flashing, and 5 vertical window mullions
    appendPolylineBeam(mullionB, browPts, 0.11, 0.11);
    appendPolylineBeam(mullionB, sillPts, 0.12, 0.09);

    const mullionIndices = [2, 4, 6, 8, 10];
    for (const mi of mullionIndices) {
      if (browPts[mi].y - sillPts[mi].y > 0.25) {
        appendStrutBetween(mullionB, sillPts[mi], browPts[mi], 0.075, 0.09);
      }
    }

    // 4. Underside soffit glowing crescent diffuser strip (visible from plaza & interiors)
    const sgBase = soffitGlowB.positions.length / 3;
    for (let iu = 0; iu <= uSegs; iu++) {
      const pa = soffitArchA[iu];
      const pb = soffitArchB[iu];
      soffitGlowB.positions.push(pa.x, pa.y, pa.z);
      soffitGlowB.uvs.push(iu / uSegs, 0);
      soffitGlowB.positions.push(pb.x, pb.y, pb.z);
      soffitGlowB.uvs.push(iu / uSegs, 1);
    }
    for (let iu = 0; iu < uSegs; iu++) {
      const a0 = sgBase + iu * 2;
      const a1 = a0 + 1;
      const b0 = sgBase + (iu + 1) * 2;
      const b1 = b0 + 1;
      // Face downward toward ground
      soffitGlowB.indices.push(a0, a1, b1, a0, b1, b0);
    }
  }

  return {
    cowlGeo: finalizeBuilder(cowlB, true),
    glassGeo: finalizeBuilder(glassB, true),
    mullionGeo: finalizeBuilder(mullionB, true),
    soffitGlowGeo: finalizeBuilder(soffitGlowB, true),
  };
}

/**
 * Builds the sweeping curved structural steel diagrid & arch ribs hugging the underside
 * of the mass-timber canopy soffit.
 */
function buildUndersideDiagridGeometry(): THREE.BufferGeometry {
  const b = createGeoBuilder();

  // Primary North-South curved structural steel arch ribs
  const ribXs = [-50, -35, -21, -6, 8, 22, 35, 48];
  for (const x of ribXs) {
    const pts: THREE.Vector3[] = [];
    for (let z = -58; z <= 12.2; z += 2.2) {
      if (evaluateCanopyRho(x, z) <= 0.965) {
        pts.push(new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - 0.16, z));
      }
    }
    appendPolylineBeam(b, pts, 0.28, 0.34);
  }

  // Primary East-West curved structural steel purlin arches
  const ribZs = [10.5, -1.5, -14, -26, -38, -50];
  for (const z of ribZs) {
    const pts: THREE.Vector3[] = [];
    for (let x = -59; x <= 57; x += 2.6) {
      if (evaluateCanopyRho(x, z) <= 0.965) {
        pts.push(new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - 0.14, z));
      }
    }
    appendPolylineBeam(b, pts, 0.24, 0.30);
  }

  // Diagonal architectural diagrid ribs across the dramatic overhanging south & central vault
  const diagStarts: Array<[number, number, number, number]> = [
    [-50, 10.5, -21, -14],
    [-21, 10.5, -50, -14],
    [-21, 10.5, 8, -14],
    [8, 10.5, -21, -14],
    [8, 10.5, 35, -14],
    [35, 10.5, 8, -14],
    [22, 10.5, 48, -14],
    [-35, -14, -6, -38],
    [-6, -14, -35, -38],
    [-6, -14, 22, -38],
    [22, -14, -6, -38],
    [22, -14, 48, -38],
  ];

  for (const [x0, z0, x1, z1] of diagStarts) {
    const steps = 14;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const x = x0 + (x1 - x0) * f;
      const z = z0 + (z1 - z0) * f;
      if (evaluateCanopyRho(x, z) <= 0.96) {
        pts.push(new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - 0.13, z));
      }
    }
    appendPolylineBeam(b, pts, 0.18, 0.22);
  }

  return finalizeBuilder(b, true);
}

/**
 * Builds the entire BIG + Heatherwick Gradient Canopy roof assembly:
 * - Doubly-curved upper BIPV shell + ~2,200 instanced 3D silver dragonscale shingles
 * - Sculpted warm FSC mass-timber underside soffit + anodized aluminum knife-edge fascia
 * - 36 sculpted crescent "smile" clerestory skylights with glowing dusk response
 * - Curved structural steel diagrid ribs + tapered steel perimeter masts & cruciform capitals
 * - Recessed overhang soffit downlights + warm dynamic evening uplight washes
 */
export function buildDragonscaleCanopy(ctx: SceneModuleContext): DragonscaleCanopyResult {
  const group = new THREE.Group();
  group.name = 'gradient-canopy-roof';
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: Collider[] = [];

  // 1. Textures (clone cached PBR textures so custom UV repeats don't mutate shared textures)
  const roofTexSrc = ctx.textures.getDragonscaleRoof();
  const roofMap = roofTexSrc.map.clone();
  const roofRough = roofTexSrc.roughnessMap.clone();
  const roofBump = roofTexSrc.bumpMap.clone();
  for (const t of [roofMap, roofRough, roofBump]) {
    t.repeat.set(18, 11);
    t.needsUpdate = true;
    disposables.push(t);
  }

  const timberTexSrc = ctx.textures.getMassTimberSlats();
  const timberMap = timberTexSrc.map.clone();
  const timberRough = timberTexSrc.roughnessMap.clone();
  const timberBump = timberTexSrc.bumpMap.clone();
  for (const t of [timberMap, timberRough, timberBump]) {
    t.repeat.set(24, 15);
    t.needsUpdate = true;
    disposables.push(t);
  }

  // 2. Canopy upper skin, timber soffit, knife-edge fascia, and eave LED cove
  const { topGeo, bottomGeo, fasciaGeo, eaveLedGeo } = buildCanopyShellGeometries();
  disposables.push(topGeo, bottomGeo, fasciaGeo, eaveLedGeo);

  const upperSkinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c9d4e0'),
    map: roofMap,
    roughnessMap: roofRough,
    bumpMap: roofBump,
    bumpScale: 0.08,
    metalness: 0.74,
    roughness: 0.28,
    envMapIntensity: 1.55,
  });
  const soffitTimberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e8c398'),
    map: timberMap,
    roughnessMap: timberRough,
    bumpMap: timberBump,
    bumpScale: 0.055,
    metalness: 0.05,
    roughness: 0.68,
    emissive: new THREE.Color('#ff9d44'),
    emissiveIntensity: 0.0,
    envMapIntensity: 0.75,
  });
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfd5dc'),
    metalness: 0.84,
    roughness: 0.24,
    envMapIntensity: 1.4,
  });
  const eaveLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff1d6'),
    emissive: new THREE.Color('#ffbd6b'),
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.1,
  });
  disposables.push(upperSkinMat, soffitTimberMat, fasciaMat, eaveLedMat);

  const upperSkinMesh = new THREE.Mesh(topGeo, upperSkinMat);
  upperSkinMesh.name = 'canopy-bipv-skin';
  upperSkinMesh.castShadow = true;
  upperSkinMesh.receiveShadow = true;
  group.add(upperSkinMesh);

  const soffitMesh = new THREE.Mesh(bottomGeo, soffitTimberMat);
  soffitMesh.name = 'canopy-timber-soffit';
  soffitMesh.receiveShadow = true;
  group.add(soffitMesh);

  const fasciaMesh = new THREE.Mesh(fasciaGeo, fasciaMat);
  fasciaMesh.name = 'canopy-fascia';
  fasciaMesh.castShadow = true;
  fasciaMesh.receiveShadow = true;
  group.add(fasciaMesh);

  const eaveLedMesh = new THREE.Mesh(eaveLedGeo, eaveLedMat);
  eaveLedMesh.name = 'canopy-eave-led';
  group.add(eaveLedMesh);

  // 3. Instanced 3D Silver Prismatic "Dragonscale" BIPV Shingles (1 draw call!)
  const tileGeo = createDragonscaleTileGeometry();
  const dragonscaleMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dce5f0'),
    metalness: 0.84,
    roughness: 0.21,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    reflectivity: 0.95,
    envMapIntensity: 1.85,
  });
  disposables.push(tileGeo, dragonscaleMat);

  const tilePlacements: Array<{ x: number; z: number; row: number; col: number }> = [];
  const stepX = 2.08;
  const stepZ = 1.72;
  let rowIdx = 0;
  for (let z = -58.5; z <= 11.8; z += stepZ) {
    const stagger = rowIdx % 2 === 0 ? 0 : stepX * 0.5;
    let colIdx = 0;
    for (let x = -60.5 + stagger; x <= 58.5; x += stepX) {
      if (evaluateCanopyRho(x, z) < 0.955 && !isInsideSmileAperture(x, z)) {
        tilePlacements.push({ x, z, row: rowIdx, col: colIdx });
      }
      colIdx++;
    }
    rowIdx++;
  }

  const tileInstanced = new THREE.InstancedMesh(tileGeo, dragonscaleMat, tilePlacements.length);
  tileInstanced.name = 'dragonscale-solar-tiles';
  tileInstanced.castShadow = false; // Upper skin already casts crisp canopy shadow
  tileInstanced.receiveShadow = true;

  const dummyMat = new THREE.Matrix4();
  const rotMat = new THREE.Matrix4();
  const pitchMat = new THREE.Matrix4();
  const posVec = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const txVec = new THREE.Vector3();
  const tzVec = new THREE.Vector3();
  const orthoZ = new THREE.Vector3();
  const tileColor = new THREE.Color();

  for (let i = 0; i < tilePlacements.length; i++) {
    const p = tilePlacements[i];
    const { y } = evaluateCanopyFrame(p.x, p.z, nVec, txVec, tzVec);
    // Re-orthogonalize tangent basis so instanced matrix has zero shear
    orthoZ.crossVectors(txVec, nVec).normalize();

    rotMat.makeBasis(txVec, nVec, orthoZ);
    // Shingle louver tilt: slightly lifts lower edge outward so sun catches overlapping dragonscale facets
    const slopeSign = p.z > -23.5 ? 0.125 : -0.125;
    pitchMat.makeRotationX(slopeSign);
    rotMat.multiply(pitchMat);

    posVec.set(p.x, y + 0.035, p.z);
    dummyMat.copy(rotMat);
    dummyMat.setPosition(posVec);
    tileInstanced.setMatrixAt(i, dummyMat);

    // Subtle prismatic silver-titanium-slate metallic variation mimicking real BIPV cells
    const hash = Math.sin(p.row * 12.9898 + p.col * 78.233) * 43758.5453;
    const frac = hash - Math.floor(hash);
    const lightness = 0.72 + frac * 0.14;
    const hue = 0.57 + (frac - 0.5) * 0.04;
    tileColor.setHSL(hue, 0.16, lightness);
    tileInstanced.setColorAt(i, tileColor);
  }
  tileInstanced.instanceMatrix.needsUpdate = true;
  if (tileInstanced.instanceColor) tileInstanced.instanceColor.needsUpdate = true;
  group.add(tileInstanced);

  // 4. 36 Sculpted Clerestory "Smile" Skylights
  const { cowlGeo, glassGeo, mullionGeo, soffitGlowGeo } = buildSmileSkylightGeometries();
  disposables.push(cowlGeo, glassGeo, mullionGeo, soffitGlowGeo);

  const smileCowlMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2dae4'),
    metalness: 0.82,
    roughness: 0.24,
    envMapIntensity: 1.65,
    side: THREE.DoubleSide,
  });
  const smileGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d7e9f6'),
    metalness: 0.08,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.82,
    emissive: new THREE.Color('#ffbb66'),
    emissiveIntensity: 0.1,
    envMapIntensity: 1.7,
    side: THREE.DoubleSide,
  });
  const smileMullionMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c2b29'),
    metalness: 0.72,
    roughness: 0.34,
  });
  const soffitSkylightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef5fb'),
    emissive: new THREE.Color('#ffe0ad'),
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  disposables.push(smileCowlMat, smileGlassMat, smileMullionMat, soffitSkylightMat);

  const cowlMesh = new THREE.Mesh(cowlGeo, smileCowlMat);
  cowlMesh.name = 'smile-skylight-cowls';
  cowlMesh.castShadow = true;
  cowlMesh.receiveShadow = true;
  group.add(cowlMesh);

  const smileGlassMesh = new THREE.Mesh(glassGeo, smileGlassMat);
  smileGlassMesh.name = 'smile-skylight-glazing';
  group.add(smileGlassMesh);

  const smileMullionMesh = new THREE.Mesh(mullionGeo, smileMullionMat);
  smileMullionMesh.name = 'smile-skylight-mullions';
  group.add(smileMullionMesh);

  const soffitGlowMesh = new THREE.Mesh(soffitGlowGeo, soffitSkylightMat);
  soffitGlowMesh.name = 'smile-skylight-soffit-wells';
  group.add(soffitGlowMesh);

  // 5. Sweeping Curved Structural Steel Diagrid Ribs under the Timber Soffit
  const diagridGeo = buildUndersideDiagridGeometry();
  const steelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d6d3cb'),
    metalness: 0.68,
    roughness: 0.32,
    envMapIntensity: 1.15,
  });
  disposables.push(diagridGeo, steelMat);

  const diagridMesh = new THREE.Mesh(diagridGeo, steelMat);
  diagridMesh.name = 'canopy-steel-diagrid';
  diagridMesh.receiveShadow = true;
  group.add(diagridMesh);

  // 6. Tapered Steel Canopy Masts, Cruciform Spider Capitals & Interior Columns
  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2e2b27'),
    metalness: 0.78,
    roughness: 0.32,
  });
  const oakColumnMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c89c6a'),
    map: timberMap,
    roughness: 0.64,
    metalness: 0.04,
  });
  const mastUplightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff4df'),
    emissive: new THREE.Color('#ffb860'),
    emissiveIntensity: 0.12,
    roughness: 0.2,
  });
  disposables.push(darkBronzeMat, oakColumnMat, mastUplightMat);

  // Extra north perimeter masts (outside NORTH_OFFICE_WING minZ = -54) for full 360° structural realism
  const northExtraMasts = [
    { id: 'mast-n1', x: -44, z: -56, radius: 0.52 },
    { id: 'mast-n2', x: -15, z: -56, radius: 0.52 },
    { id: 'mast-n3', x: 15, z: -56, radius: 0.52 },
    { id: 'mast-n4', x: 42, z: -56, radius: 0.52 },
  ];
  for (const nm of northExtraMasts) {
    colliders.push({
      type: 'cylinder',
      id: nm.id,
      x: nm.x,
      z: nm.z,
      radius: nm.radius,
      minY: 0,
      maxY: 14,
      tag: 'structural-column',
    });
  }

  const allPerimeterMasts = [
    ...STRUCTURAL_COLUMNS.filter((c) => c.id.startsWith('mast-')),
    ...northExtraMasts,
  ];
  const interiorCols = STRUCTURAL_COLUMNS.filter((c) => c.id.startsWith('col-'));

  const strutsBuilder = createGeoBuilder();
  const basePlinthGeo = new THREE.CylinderGeometry(0.42, 0.50, 0.55, 20);
  const collarRingGeo = new THREE.TorusGeometry(0.41, 0.045, 10, 24);
  collarRingGeo.rotateX(Math.PI * 0.5);
  const capHubGeo = new THREE.CylinderGeometry(0.48, 0.34, 0.65, 20);
  disposables.push(basePlinthGeo, collarRingGeo, capHubGeo);

  const mastGroup = new THREE.Group();
  mastGroup.name = 'structural-canopy-masts';

  for (const m of allPerimeterMasts) {
    const canopyY = evaluateCanopyBottomY(m.x, m.z);
    const hubY = Math.max(8.5, canopyY - 3.4);

    // Base plinth
    const plinth = new THREE.Mesh(basePlinthGeo, darkBronzeMat);
    plinth.position.set(m.x, 0.275, m.z);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    mastGroup.add(plinth);

    // Tapered sculptural steel mast (slightly bowed architectural entasis profile)
    const lathePts = [
      new THREE.Vector2(0.40, 0.5),
      new THREE.Vector2(0.44, hubY * 0.35),
      new THREE.Vector2(0.39, hubY * 0.72),
      new THREE.Vector2(0.32, hubY),
    ];
    const shaftGeo = new THREE.LatheGeometry(lathePts, 20);
    disposables.push(shaftGeo);
    const shaft = new THREE.Mesh(shaftGeo, steelMat);
    shaft.position.set(m.x, 0, m.z);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    mastGroup.add(shaft);

    // Capital collar hub
    const hub = new THREE.Mesh(capHubGeo, darkBronzeMat);
    hub.position.set(m.x, hubY, m.z);
    mastGroup.add(hub);

    // Warm architectural ring uplights at pedestrian scale & capital hub
    const uplightLow = new THREE.Mesh(collarRingGeo, mastUplightMat);
    uplightLow.position.set(m.x, 3.2, m.z);
    mastGroup.add(uplightLow);

    const uplightHigh = new THREE.Mesh(collarRingGeo, mastUplightMat);
    uplightHigh.position.set(m.x, hubY + 0.34, m.z);
    uplightHigh.scale.setScalar(1.16);
    mastGroup.add(uplightHigh);

    // 4 sculptural cruciform diagonal tree struts flaring cleanly into canopy soffit
    // Pull any perimeter-side arm tip gently inboard so 100% of struts land cleanly inside the fascia
    const hubCenter = new THREE.Vector3(m.x, hubY + 0.15, m.z);
    const armDirs: Array<[number, number]> = [
      [2.1, 2.1],
      [-2.1, 2.1],
      [2.1, -2.1],
      [-2.1, -2.1],
    ];
    for (const [dx, dz] of armDirs) {
      let tx = m.x + dx;
      let tz = m.z + dz;
      const armRho = evaluateCanopyRho(tx, tz);
      if (armRho > 0.945) {
        const pull = 0.945 / armRho;
        tx = -1 + (tx + 1) * pull;
        tz = -23.5 + (tz + 23.5) * pull;
      }
      const targetY = evaluateCanopyBottomY(tx, tz) - 0.08;
      appendStrutBetween(
        strutsBuilder,
        hubCenter,
        new THREE.Vector3(tx, targetY, tz),
        0.19,
        0.19,
      );
    }
  }

  // Interior concourse sculptural fluted oak-and-steel columns (col-i1..i3)
  const intBaseGeo = new THREE.CylinderGeometry(0.34, 0.35, 0.22, 20);
  const intOakGeo = new THREE.CylinderGeometry(0.33, 0.33, CONCOURSE_CEILING_Y - 0.24, 24);
  disposables.push(intBaseGeo, intOakGeo);

  for (const col of interiorCols) {
    const base = new THREE.Mesh(intBaseGeo, darkBronzeMat);
    base.position.set(col.x, 0.13, col.z);
    mastGroup.add(base);

    const oakWrap = new THREE.Mesh(intOakGeo, oakColumnMat);
    oakWrap.position.set(col.x, 0.22 + (CONCOURSE_CEILING_Y - 0.24) * 0.5, col.z);
    oakWrap.castShadow = true;
    oakWrap.receiveShadow = true;
    mastGroup.add(oakWrap);

    // Upper steel structural mast extending from concourse roof slab up to canopy soffit
    const topY = evaluateCanopyBottomY(col.x, col.z);
    const extH = Math.max(1.0, topY - CONCOURSE_CEILING_Y);
    const extGeo = new THREE.CylinderGeometry(0.28, 0.32, extH, 16);
    disposables.push(extGeo);
    const extMesh = new THREE.Mesh(extGeo, steelMat);
    extMesh.position.set(col.x, CONCOURSE_CEILING_Y + extH * 0.5, col.z);
    mastGroup.add(extMesh);

    // Subtle 4-way interior steel struts bracing the high canopy
    const intHub = new THREE.Vector3(col.x, topY - 2.6, col.z);
    for (const [dx, dz] of [
      [2.1, 1.8],
      [-2.1, 1.8],
      [2.1, -1.8],
      [-2.1, -1.8],
    ] as Array<[number, number]>) {
      appendStrutBetween(
        strutsBuilder,
        intHub,
        new THREE.Vector3(
          col.x + dx,
          evaluateCanopyBottomY(col.x + dx, col.z + dz) - 0.1,
          col.z + dz,
        ),
        0.16,
        0.16,
      );
    }
  }

  const strutsGeo = finalizeBuilder(strutsBuilder, true);
  disposables.push(strutsGeo);
  const strutsMesh = new THREE.Mesh(strutsGeo, steelMat);
  strutsMesh.name = 'canopy-spider-struts';
  strutsMesh.castShadow = true;
  mastGroup.add(strutsMesh);
  group.add(mastGroup);

  // 7. Instanced Recessed Overhang Soffit Downlights + Strategic Warm Fill PointLights
  const downlightPositions: Array<[number, number]> = [];
  // Two rhythmic rows beneath the grand south public overhang (Z = 6.2 & Z = 10.2)
  for (let x = -50; x <= 48; x += 4.5) {
    if (evaluateCanopyRho(x, 6.2) < 0.94) downlightPositions.push([x, 6.2]);
    if (evaluateCanopyRho(x, 10.2) < 0.96) downlightPositions.push([x, 10.2]);
  }
  // West & East overhanging arrival walkways
  for (let z = -36; z <= 4; z += 5.5) {
    if (evaluateCanopyRho(-52.5, z) < 0.95) downlightPositions.push([-52.5, z]);
    if (evaluateCanopyRho(47.5, z) < 0.95) downlightPositions.push([47.5, z]);
  }

  const dlGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14);
  const dlMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff5e0'),
    emissive: new THREE.Color('#ffc470'),
    emissiveIntensity: 0.08,
    roughness: 0.25,
  });
  disposables.push(dlGeo, dlMat);

  const dlInst = new THREE.InstancedMesh(dlGeo, dlMat, downlightPositions.length);
  dlInst.name = 'canopy-soffit-downlights';
  const dlMat4 = new THREE.Matrix4();
  for (let i = 0; i < downlightPositions.length; i++) {
    const [dx, dz] = downlightPositions[i];
    const dy = evaluateCanopyBottomY(dx, dz) - 0.03;
    dlMat4.makeTranslation(dx, dy, dz);
    dlInst.setMatrixAt(i, dlMat4);
  }
  dlInst.instanceMatrix.needsUpdate = true;
  group.add(dlInst);

  // 6 non-shadow-casting warm architectural overhang lights for rich golden-hour/sunset/night atmosphere
  const overhangLightCoords: Array<[number, number, number]> = [
    [-34, 10.2, 8.2], // Above Google Store South Arrival
    [-13, 10.8, 8.2], // Above Visitor Entrance & Pop-Up Promenade
    [7, 10.8, 8.6], // Above Café @ Mountain View & Outdoor Patio
    [31, 10.2, 8.2], // Above The Huddle South Terrace
    [-52, 9.6, -6.0], // West Arrival Court (Shoreline entrance)
    [47, 9.6, -6.0], // East Native Oak Terrace
  ];
  const overhangLights: THREE.PointLight[] = [];
  for (const [lx, ly, lz] of overhangLightCoords) {
    const pl = new THREE.PointLight('#ffbd72', 0, 32, 1.55);
    pl.position.set(lx, ly, lz);
    pl.castShadow = false;
    group.add(pl);
    overhangLights.push(pl);
  }

  // Smoothly interpolated Day/Night lighting response state
  const targetValues = {
    warmGlow: 0.0,
    roofSheen: 1.75,
    soffitBounce: 0.0,
    smileEmissive: 0.12,
    lightIntensity: 0.0,
  };
  const currentValues = { ...targetValues };
  const targetRoofTint = new THREE.Color('#dce5f0');
  const currentRoofTint = new THREE.Color('#dce5f0');
  const targetSmileTint = new THREE.Color('#ffbe66');
  const currentSmileTint = new THREE.Color('#ffbe66');

  function setTargetsForTime(time: TimeOfDay): void {
    switch (time) {
      case 'morning':
        targetValues.warmGlow = 0.14;
        targetValues.roofSheen = 1.65;
        targetValues.soffitBounce = 0.02;
        targetValues.smileEmissive = 0.18;
        targetValues.lightIntensity = 1.8;
        targetRoofTint.set('#e0e8f2');
        targetSmileTint.set('#ffe4be');
        break;
      case 'afternoon':
        targetValues.warmGlow = 0.05;
        targetValues.roofSheen = 2.05;
        targetValues.soffitBounce = 0.0;
        targetValues.smileEmissive = 0.12;
        targetValues.lightIntensity = 0.0;
        targetRoofTint.set('#e4ecf5');
        targetSmileTint.set('#eef6ff');
        break;
      case 'golden-hour':
        targetValues.warmGlow = 0.56;
        targetValues.roofSheen = 1.95;
        targetValues.soffitBounce = 0.11;
        targetValues.smileEmissive = 0.65;
        targetValues.lightIntensity = 16;
        targetRoofTint.set('#f0dfc8');
        targetSmileTint.set('#ffbb66');
        break;
      case 'sunset':
        targetValues.warmGlow = 0.84;
        targetValues.roofSheen = 1.45;
        targetValues.soffitBounce = 0.19;
        targetValues.smileEmissive = 1.05;
        targetValues.lightIntensity = 28;
        targetRoofTint.set('#d5c0c8');
        targetSmileTint.set('#ffa64d');
        break;
      case 'night':
        targetValues.warmGlow = 1.0;
        targetValues.roofSheen = 0.95;
        targetValues.soffitBounce = 0.28;
        targetValues.smileEmissive = 1.45;
        targetValues.lightIntensity = 42;
        targetRoofTint.set('#8c9cb8');
        targetSmileTint.set('#ffb45c');
        break;
    }
  }

  // Initialize cleanly to current store TimeOfDay
  setTargetsForTime(ctx.getTimeOfDay());
  Object.assign(currentValues, targetValues);
  currentRoofTint.copy(targetRoofTint);
  currentSmileTint.copy(targetSmileTint);

  function updateLighting(timeOfDay: TimeOfDay, dt: number, elapsed: number): void {
    setTargetsForTime(timeOfDay);
    const alpha = Math.min(1, 1 - Math.exp(-Math.max(0.001, dt) * 3.8));

    currentValues.warmGlow += (targetValues.warmGlow - currentValues.warmGlow) * alpha;
    currentValues.roofSheen += (targetValues.roofSheen - currentValues.roofSheen) * alpha;
    currentValues.soffitBounce += (targetValues.soffitBounce - currentValues.soffitBounce) * alpha;
    currentValues.smileEmissive += (targetValues.smileEmissive - currentValues.smileEmissive) * alpha;
    currentValues.lightIntensity += (targetValues.lightIntensity - currentValues.lightIntensity) * alpha;

    currentRoofTint.lerp(targetRoofTint, alpha);
    currentSmileTint.lerp(targetSmileTint, alpha);

    // Subtle organic sun sheen shimmer across the silver dragonscale roof
    const shimmer = 1 + Math.sin(elapsed * 0.45) * 0.03;
    dragonscaleMat.envMapIntensity = currentValues.roofSheen * shimmer;
    dragonscaleMat.color.copy(currentRoofTint);
    upperSkinMat.envMapIntensity = currentValues.roofSheen * 0.82;

    // Warm architectural uplight glow on mass-timber soffit, smile windows, eave LED cove & masts
    soffitTimberMat.emissiveIntensity = currentValues.soffitBounce;
    smileGlassMat.emissive.copy(currentSmileTint);
    smileGlassMat.emissiveIntensity = currentValues.smileEmissive;
    soffitSkylightMat.emissive.copy(currentSmileTint);
    soffitSkylightMat.emissiveIntensity = 0.25 + currentValues.smileEmissive * 0.85;

    const fixtureGlow = 0.08 + currentValues.warmGlow * 2.1;
    dlMat.emissiveIntensity = fixtureGlow;
    eaveLedMat.emissiveIntensity = 0.08 + currentValues.warmGlow * 1.65;
    mastUplightMat.emissiveIntensity = 0.1 + currentValues.warmGlow * 1.8;

    for (let i = 0; i < overhangLights.length; i++) {
      overhangLights[i].intensity = currentValues.lightIntensity;
    }
  }

  // Apply initial material state immediately
  updateLighting(ctx.getTimeOfDay(), 1, 0);

  return {
    group,
    colliders,
    updateLighting,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      group.clear();
    },
  };
}
