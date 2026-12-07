import * as THREE from 'three';
import type { Collider, SceneModuleContext, TimeOfDay } from '../../types/world';
import {
  CONCOURSE_CEILING_Y,
  INTERIOR_FLOOR_Y,
  STRUCTURAL_COLUMNS,
  getGroundHeight,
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

interface TubeSegment {
  start: THREE.Vector3;
  end: THREE.Vector3;
  radius: number;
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
 * Generates procedural bright off-white corrugated acoustic steel decking textures
 * matching Gradient Canopy's real crisp white canopy underside soffit.
 */
function createAcousticDeckTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (dCtx && rCtx && bCtx) {
    // Crisp bright architectural off-white base (#eceef1)
    dCtx.fillStyle = '#eceef1';
    dCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#9c9c9c';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Acoustic corrugated fluted deck ribs (16 flutes per tile)
    const fluteCount = 16;
    const fluteW = size / fluteCount;
    for (let i = 0; i < fluteCount; i++) {
      const x = i * fluteW;

      // Soft shadowed trough between ribs
      const grad = dCtx.createLinearGradient(x, 0, x + fluteW, 0);
      grad.addColorStop(0.0, '#f1f3f6');
      grad.addColorStop(0.32, '#eaedf1');
      grad.addColorStop(0.5, '#d5dae1');
      grad.addColorStop(0.68, '#e3e7ec');
      grad.addColorStop(1.0, '#f1f3f6');
      dCtx.fillStyle = grad;
      dCtx.fillRect(x, 0, fluteW, size);

      // Subtle micro-perforation acoustic dots along flute crests
      dCtx.fillStyle = 'rgba(135, 145, 158, 0.14)';
      for (let py = 6; py < size; py += 12) {
        dCtx.fillRect(x + fluteW * 0.16, py, 2, 2);
        dCtx.fillRect(x + fluteW * 0.78, py, 2, 2);
      }

      // Roughness subtle contrast between rib crest and groove
      rCtx.fillStyle = '#8e8e8e';
      rCtx.fillRect(x, 0, fluteW * 0.35, size);
      rCtx.fillStyle = '#b6b6b6';
      rCtx.fillRect(x + fluteW * 0.42, 0, fluteW * 0.18, size);

      // Corrugation height profile in bump map
      const bGrad = bCtx.createLinearGradient(x, 0, x + fluteW, 0);
      bGrad.addColorStop(0.0, '#d8d8d8');
      bGrad.addColorStop(0.34, '#c8c8c8');
      bGrad.addColorStop(0.5, '#464646');
      bGrad.addColorStop(0.66, '#c8c8c8');
      bGrad.addColorStop(1.0, '#d8d8d8');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x, 0, fluteW, size);
    }

    // Crisp transverse panel joint lines (every 128px)
    for (let y = 0; y < size; y += 128) {
      dCtx.fillStyle = 'rgba(130, 138, 148, 0.24)';
      dCtx.fillRect(0, y, size, 2);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(0, y, size, 2);
    }
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 18);
    tex.anisotropy = 4;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: configure(diffCanvas, true),
    roughnessMap: configure(roughCanvas, false),
    bumpMap: configure(bumpCanvas, false),
  };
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
 * Appends a straight rectangular beam aligned between two 3D points.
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
 * Appends a smooth cylindrical/tapered structural steel tube between two 3D points
 * directly into a batched IndexedGeometryBuilder (used for angled V-column legs & braces).
 */
function appendTaperedTube(
  b: IndexedGeometryBuilder,
  start: THREE.Vector3,
  end: THREE.Vector3,
  radiusStart: number,
  radiusEnd: number,
  radialSegments = 12,
): void {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  if (len < 1e-4) return;
  dir.divideScalar(len);

  const ref = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const uAxis = new THREE.Vector3().crossVectors(dir, ref).normalize();
  const vAxis = new THREE.Vector3().crossVectors(dir, uAxis).normalize();

  const ring0 = b.positions.length / 3;
  for (let i = 0; i <= radialSegments; i++) {
    const angle = (i / radialSegments) * Math.PI * 2;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const nx = uAxis.x * ca + vAxis.x * sa;
    const ny = uAxis.y * ca + vAxis.y * sa;
    const nz = uAxis.z * ca + vAxis.z * sa;

    b.positions.push(
      start.x + nx * radiusStart,
      start.y + ny * radiusStart,
      start.z + nz * radiusStart,
    );
    b.uvs.push(i / radialSegments, 0);

    b.positions.push(
      end.x + nx * radiusEnd,
      end.y + ny * radiusEnd,
      end.z + nz * radiusEnd,
    );
    b.uvs.push(i / radialSegments, 1);
  }

  for (let i = 0; i < radialSegments; i++) {
    const a0 = ring0 + i * 2;
    const a1 = a0 + 1;
    const b0 = ring0 + (i + 1) * 2;
    const b1 = b0 + 1;
    b.indices.push(a0, a1, b1, a0, b1, b0);
  }
}

/**
 * Creates a crisp beveled rhomboidal/hex-clipped photovoltaic "dragonscale" shingle geometry.
 */
function createDragonscaleTileGeometry(): THREE.BufferGeometry {
  const b = createGeoBuilder();
  const w = 1.02;
  const h = 0.88;
  const thick = 0.055;
  const bevel = 0.14;

  const topPts: Array<[number, number, number]> = [
    [-w + bevel, thick, -h],
    [w - bevel, thick, -h],
    [w, thick * 1.15, 0],
    [w - bevel * 1.35, thick * 1.45, h],
    [-w + bevel * 1.35, thick * 1.45, h],
    [-w, thick * 1.15, 0],
  ];

  const botPts: Array<[number, number, number]> = [
    [-w + bevel, 0, -h],
    [w - bevel, 0, -h],
    [w, 0, 0],
    [w - bevel * 1.35, 0, h],
    [-w + bevel * 1.35, 0, h],
    [-w, 0, 0],
  ];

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
 * Builds the doubly-curved upper BIPV roof shell, bright off-white acoustic decking soffit shell,
 * sweeping brushed-silver metallic knife-edge fascia, and recessed perimeter eave LED cove.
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

  // Continuous perimeter loop counter-clockwise around the canopy eave
  const perimTop: THREE.Vector3[] = [];
  const perimBot: THREE.Vector3[] = [];
  const perimInboardLed: THREE.Vector3[] = [];

  const pushEdge = (ix: number, iz: number) => {
    const idx = iz * cols + ix;
    const tp = topGrid[idx];
    const bp = botGrid[idx];
    perimTop.push(tp);
    perimBot.push(bp);

    const dx = -1 - bp.x;
    const dz = -23.5 - bp.z;
    const len = Math.hypot(dx, dz) || 1;
    const lx = bp.x + (dx / len) * 0.72;
    const lz = bp.z + (dz / len) * 0.72;
    perimInboardLed.push(new THREE.Vector3(lx, evaluateCanopyBottomY(lx, lz) - 0.04, lz));
  };

  for (let ix = 0; ix <= segX; ix++) pushEdge(ix, segZ);
  for (let iz = segZ - 1; iz >= 0; iz--) pushEdge(segX, iz);
  for (let ix = segX - 1; ix >= 0; ix--) pushEdge(ix, 0);
  for (let iz = 1; iz <= segZ; iz++) pushEdge(0, iz);

  // Sweeping curved brushed-silver metallic aerodynamic fascia band (matching Photo 4!)
  const fasciaB = createGeoBuilder();
  const nPerim = perimTop.length;
  for (let i = 0; i < nPerim; i++) {
    const tp = perimTop[i];
    const bp = perimBot[i];
    const ox = tp.x + 1;
    const oz = tp.z + 23.5;
    const oLen = Math.hypot(ox, oz) || 1;
    const nx = ox / oLen;
    const nz = oz / oLen;

    // Sculpted 5-station aerodynamic curved knife-edge profile (~0.88m vertical fascia sweep)
    const upperCrown = new THREE.Vector3(tp.x + nx * 0.14, tp.y + 0.18, tp.z + nz * 0.14);
    const outerUpper = new THREE.Vector3(tp.x + nx * 0.36, tp.y - 0.10, tp.z + nz * 0.36);
    const outerLower = new THREE.Vector3(tp.x + nx * 0.30, bp.y - 0.14, tp.z + nz * 0.30);
    const lowerDrip = new THREE.Vector3(bp.x - nx * 0.08, bp.y - 0.04, bp.z - nz * 0.08);

    const u = i / (nPerim - 1);
    fasciaB.positions.push(
      tp.x, tp.y, tp.z,
      upperCrown.x, upperCrown.y, upperCrown.z,
      outerUpper.x, outerUpper.y, outerUpper.z,
      outerLower.x, outerLower.y, outerLower.z,
      lowerDrip.x, lowerDrip.y, lowerDrip.z,
    );
    fasciaB.uvs.push(u, 0, u, 0.25, u, 0.5, u, 0.78, u, 1);
  }
  for (let i = 0; i < nPerim - 1; i++) {
    const r0 = i * 5;
    const r1 = (i + 1) * 5;
    for (let k = 0; k < 4; k++) {
      fasciaB.indices.push(r0 + k, r0 + k + 1, r1 + k + 1, r0 + k, r1 + k + 1, r1 + k);
    }
  }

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
 * Builds all 37 sculpted crescent "smile" clerestory skylights merged cleanly into
 * 4 batched geometries: silver eyebrow cowls, crescent clerestory glazing arcs,
 * dark-bronze vertical mullions/frames, and underside daylight soffit diffusers.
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
    const dirSpanX = cosY;
    const dirSpanZ = -sinY;
    const dirFwdX = sinY;
    const dirFwdZ = cosY;

    const halfW = spec.width * 0.5;

    const cowlBase = cowlB.positions.length / 3;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const backDist = -v * spec.depth;
      const vFalloff = Math.pow(1 - v, 1.32);

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1;
        const spanOffset = u * halfW;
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

    appendPolylineBeam(mullionB, browPts, 0.11, 0.11);
    appendPolylineBeam(mullionB, sillPts, 0.12, 0.09);

    const mullionIndices = [2, 4, 6, 8, 10];
    for (const mi of mullionIndices) {
      if (browPts[mi].y - sillPts[mi].y > 0.25) {
        appendStrutBetween(mullionB, sillPts[mi], browPts[mi], 0.075, 0.09);
      }
    }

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
 * Generates the exposed WHITE 3D structural steel space-frame truss grid (upper chord purlins,
 * staggered lower chord tubular grid, diagonal tetrahedral web chords, and spherical truss nodes)
 * hugging the bright off-white acoustic canopy underside — matching Photos 4, 8, 9, and 10!
 */
function buildWhiteSpaceFrameData(): {
  tubes: TubeSegment[];
  nodes: THREE.Vector3[];
} {
  const tubes: TubeSegment[] = [];
  const nodes: THREE.Vector3[] = [];

  const minX = -59.0;
  const maxX = 57.0;
  const minZ = -56.0;
  const maxZ = 11.4;
  const stepX = 4.64; // 25 cols
  const stepZ = 4.49; // 15 rows

  const nx = Math.round((maxX - minX) / stepX);
  const nz = Math.round((maxZ - minZ) / stepZ);

  const topNodes: Array<THREE.Vector3 | null> = new Array((nx + 1) * (nz + 1)).fill(null);
  const botNodes: Array<THREE.Vector3 | null> = new Array(nx * nz).fill(null);

  const topIdx = (ix: number, iz: number) => iz * (nx + 1) + ix;
  const botIdx = (ix: number, iz: number) => iz * nx + ix;

  // 1. Evaluate upper chord nodes hugging the off-white acoustic decking
  for (let iz = 0; iz <= nz; iz++) {
    const z = minZ + (iz / nz) * (maxZ - minZ);
    for (let ix = 0; ix <= nx; ix++) {
      const x = minX + (ix / nx) * (maxX - minX);
      const rho = evaluateCanopyRho(x, z);
      if (rho <= 0.968) {
        topNodes[topIdx(ix, iz)] = new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - 0.09, z);
      }
    }
  }

  // 2. Evaluate staggered lower chord nodes (space-frame depth ~0.95m tapering to ~0.34m at eave)
  for (let iz = 0; iz < nz; iz++) {
    const z = minZ + ((iz + 0.5) / nz) * (maxZ - minZ);
    for (let ix = 0; ix < nx; ix++) {
      const x = minX + ((ix + 0.5) / nx) * (maxX - minX);
      const rho = evaluateCanopyRho(x, z);
      if (rho <= 0.948) {
        const edgeFade = Math.max(0, Math.min(1, (rho - 0.72) / 0.24));
        const depth = 0.94 * (1 - edgeFade) + 0.34 * edgeFade;
        const p = new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - depth, z);
        botNodes[botIdx(ix, iz)] = p;
        nodes.push(p);
      }
    }
  }

  // 3. Upper chord tubular purlins (X & Z runs)
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const a = topNodes[topIdx(ix, iz)];
      if (!a) continue;
      if (ix < nx) {
        const bx = topNodes[topIdx(ix + 1, iz)];
        if (bx) tubes.push({ start: a, end: bx, radius: 0.058 });
      }
      if (iz < nz) {
        const bz = topNodes[topIdx(ix, iz + 1)];
        if (bz) tubes.push({ start: a, end: bz, radius: 0.058 });
      }
    }
  }

  // 4. Lower chord grid + 4 diagonal web struts per pyramid cell
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const bNode = botNodes[botIdx(ix, iz)];
      if (!bNode) continue;

      if (ix + 1 < nx) {
        const bRight = botNodes[botIdx(ix + 1, iz)];
        if (bRight) tubes.push({ start: bNode, end: bRight, radius: 0.052 });
      }
      if (iz + 1 < nz) {
        const bFwd = botNodes[botIdx(ix, iz + 1)];
        if (bFwd) tubes.push({ start: bNode, end: bFwd, radius: 0.052 });
      }

      // 4 diagonal web struts connecting this lower chord node to its 4 surrounding top chord nodes
      const corners: Array<THREE.Vector3 | null> = [
        topNodes[topIdx(ix, iz)],
        topNodes[topIdx(ix + 1, iz)],
        topNodes[topIdx(ix, iz + 1)],
        topNodes[topIdx(ix + 1, iz + 1)],
      ];
      for (const topCorner of corners) {
        if (topCorner) {
          tubes.push({ start: bNode, end: topCorner, radius: 0.038 });
        }
      }
    }
  }

  return { tubes, nodes };
}

/**
 * Builds primary sweeping curved white structural steel arch girders lining the major
 * column bays under the white space-frame soffit (1 single batched draw call).
 */
function buildUndersideMainGirders(): THREE.BufferGeometry {
  const b = createGeoBuilder();

  // Primary North-South curved white steel structural girders aligned to mast lines
  const ribXs = [-53.4, -36, -21, -6, 8, 22, 36, 48];
  for (const x of ribXs) {
    const pts: THREE.Vector3[] = [];
    for (let z = -57; z <= 11.8; z += 2.2) {
      if (evaluateCanopyRho(x, z) <= 0.962) {
        pts.push(new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - 0.22, z));
      }
    }
    appendPolylineBeam(b, pts, 0.24, 0.30);
  }

  // Primary East-West curved white steel transfer beams (especially visible across South overhang)
  const ribZs = [10.6, 4.0, -5.5, -14.0, -26.0, -38.0, -50.0];
  for (const z of ribZs) {
    const pts: THREE.Vector3[] = [];
    for (let x = -59; x <= 57; x += 2.6) {
      if (evaluateCanopyRho(x, z) <= 0.962) {
        pts.push(new THREE.Vector3(x, evaluateCanopyBottomY(x, z) - 0.20, z));
      }
    }
    appendPolylineBeam(b, pts, 0.22, 0.28);
  }

  return finalizeBuilder(b, true);
}

/**
 * Builds the entire BIG + Heatherwick Gradient Canopy roof assembly (v3 Photo-Accurate):
 * - Doubly-curved silver metallic dragonscale BIPV upper skin + ~2,200 instanced 3D shingles
 * - 37 sculpted crescent "smile" clerestory skylights
 * - Bright off-white corrugated acoustic canopy decking soffit + exposed WHITE 3D space-frame truss grid
 * - Sweeping curved brushed-silver metallic aerodynamic knife-edge fascia
 * - Dramatic angled V-shaped WHITE structural steel perimeter columns anchored cleanly to terrace/ground
 * - Recessed overhang soffit downlights + smooth 5-mode TimeOfDay atmospheric lighting
 */
export function buildDragonscaleCanopy(ctx: SceneModuleContext): DragonscaleCanopyResult {
  const group = new THREE.Group();
  group.name = 'gradient-canopy-roof';
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: Collider[] = [];

  // 1. Textures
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
  timberMap.repeat.set(4, 4);
  timberMap.needsUpdate = true;
  disposables.push(timberMap);

  const acousticDeckTex = createAcousticDeckTextures();
  disposables.push(acousticDeckTex.map, acousticDeckTex.roughnessMap, acousticDeckTex.bumpMap);

  // 2. Canopy upper BIPV skin, bright off-white acoustic soffit, brushed-silver fascia & eave LED
  const { topGeo, bottomGeo, fasciaGeo, eaveLedGeo } = buildCanopyShellGeometries();
  disposables.push(topGeo, bottomGeo, fasciaGeo, eaveLedGeo);

  const upperSkinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ccd6e2'),
    map: roofMap,
    roughnessMap: roofRough,
    bumpMap: roofBump,
    bumpScale: 0.08,
    metalness: 0.76,
    roughness: 0.27,
    envMapIntensity: 1.55,
  });

  // Bright off-white corrugated acoustic canopy decking (Photos 4, 8, 9, 10)
  const soffitWhiteDeckMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef0f3'),
    map: acousticDeckTex.map,
    roughnessMap: acousticDeckTex.roughnessMap,
    bumpMap: acousticDeckTex.bumpMap,
    bumpScale: 0.06,
    metalness: 0.08,
    roughness: 0.62,
    emissive: new THREE.Color('#e6edf5'),
    emissiveIntensity: 0.14,
    envMapIntensity: 0.92,
  });

  // Sweeping brushed-silver metallic aerodynamic knife-edge fascia (Photo 4)
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ccd1d7'),
    metalness: 0.86,
    roughness: 0.23,
    envMapIntensity: 1.55,
  });

  const eaveLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff5e4'),
    emissive: new THREE.Color('#ffc47a'),
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.1,
  });
  disposables.push(upperSkinMat, soffitWhiteDeckMat, fasciaMat, eaveLedMat);

  const upperSkinMesh = new THREE.Mesh(topGeo, upperSkinMat);
  upperSkinMesh.name = 'canopy-bipv-skin';
  upperSkinMesh.castShadow = true;
  upperSkinMesh.receiveShadow = true;
  group.add(upperSkinMesh);

  const soffitMesh = new THREE.Mesh(bottomGeo, soffitWhiteDeckMat);
  soffitMesh.name = 'canopy-white-acoustic-soffit';
  soffitMesh.receiveShadow = true;
  group.add(soffitMesh);

  const fasciaMesh = new THREE.Mesh(fasciaGeo, fasciaMat);
  fasciaMesh.name = 'canopy-silver-fascia';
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
  tileInstanced.castShadow = false;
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
    orthoZ.crossVectors(txVec, nVec).normalize();

    rotMat.makeBasis(txVec, nVec, orthoZ);
    const slopeSign = p.z > -23.5 ? 0.125 : -0.125;
    pitchMat.makeRotationX(slopeSign);
    rotMat.multiply(pitchMat);

    posVec.set(p.x, y + 0.035, p.z);
    dummyMat.copy(rotMat);
    dummyMat.setPosition(posVec);
    tileInstanced.setMatrixAt(i, dummyMat);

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

  // 4. 37 Sculpted Clerestory "Smile" Skylights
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
    color: new THREE.Color('#f4f8fc'),
    emissive: new THREE.Color('#dceeff'),
    emissiveIntensity: 0.36,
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

  // 5. Exposed WHITE Structural Steel Space-Frame Truss Grid & Primary White Girders
  //    (Photos 4, 8, 9, 10 — rendered in just 3 draw calls total!)
  const whiteSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f1f3f6'),
    metalness: 0.24,
    roughness: 0.38,
    emissive: new THREE.Color('#e8edf5'),
    emissiveIntensity: 0.08,
    envMapIntensity: 1.0,
  });
  const whiteColumnSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f2f4f7'),
    metalness: 0.22,
    roughness: 0.34,
    envMapIntensity: 1.05,
  });
  const concretePedestalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfd3d7'),
    roughness: 0.82,
    metalness: 0.04,
  });
  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2d2e30'),
    metalness: 0.76,
    roughness: 0.34,
  });
  const oakColumnMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d0a878'),
    map: timberMap,
    roughness: 0.62,
    metalness: 0.04,
  });
  const mastUplightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff5e4'),
    emissive: new THREE.Color('#ffbe6a'),
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  disposables.push(
    whiteSteelMat,
    whiteColumnSteelMat,
    concretePedestalMat,
    darkBronzeMat,
    oakColumnMat,
    mastUplightMat,
  );

  // 5A. Primary sweeping white steel girders
  const mainGirdersGeo = buildUndersideMainGirders();
  disposables.push(mainGirdersGeo);
  const mainGirdersMesh = new THREE.Mesh(mainGirdersGeo, whiteSteelMat);
  mainGirdersMesh.name = 'canopy-white-main-girders';
  mainGirdersMesh.receiveShadow = true;
  group.add(mainGirdersMesh);

  // 5B. Instanced white space-frame tubular chords & diagonal web struts (1 draw call)
  const { tubes, nodes } = buildWhiteSpaceFrameData();
  const unitTubeGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const nodeSphereGeo = new THREE.IcosahedronGeometry(0.11, 0);
  disposables.push(unitTubeGeo, nodeSphereGeo);

  const spaceFrameTubes = new THREE.InstancedMesh(unitTubeGeo, whiteSteelMat, Math.max(1, tubes.length));
  spaceFrameTubes.name = 'canopy-white-space-frame-trusses';
  spaceFrameTubes.castShadow = false;
  spaceFrameTubes.receiveShadow = false;

  const yUp = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const midVec = new THREE.Vector3();
  const sclVec = new THREE.Vector3();
  const qRot = new THREE.Quaternion();
  const mInst = new THREE.Matrix4();

  for (let i = 0; i < tubes.length; i++) {
    const seg = tubes[i];
    dirVec.subVectors(seg.end, seg.start);
    const len = dirVec.length();
    if (len < 1e-4) continue;
    midVec.addVectors(seg.start, seg.end).multiplyScalar(0.5);
    dirVec.divideScalar(len);
    qRot.setFromUnitVectors(yUp, dirVec);
    sclVec.set(seg.radius, len, seg.radius);
    mInst.compose(midVec, qRot, sclVec);
    spaceFrameTubes.setMatrixAt(i, mInst);
  }
  spaceFrameTubes.instanceMatrix.needsUpdate = true;
  group.add(spaceFrameTubes);

  const spaceFrameNodes = new THREE.InstancedMesh(nodeSphereGeo, whiteSteelMat, Math.max(1, nodes.length));
  spaceFrameNodes.name = 'canopy-white-space-frame-nodes';
  for (let i = 0; i < nodes.length; i++) {
    mInst.makeTranslation(nodes[i].x, nodes[i].y, nodes[i].z);
    spaceFrameNodes.setMatrixAt(i, mInst);
  }
  spaceFrameNodes.instanceMatrix.needsUpdate = true;
  group.add(spaceFrameNodes);

  // 6. Dramatic Angled V-Shaped WHITE Structural Steel Perimeter Columns (Photos 9 & 10!)
  //    + Interior Concourse Columns (anchored cleanly to TERRACE_Y / ground level!)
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
      maxY: 16,
      tag: 'structural-column',
    });
  }

  const allPerimeterMasts = [
    ...STRUCTURAL_COLUMNS.filter((c) => c.id.startsWith('mast-')),
    ...northExtraMasts,
  ];
  const interiorCols = STRUCTURAL_COLUMNS.filter((c) => c.id.startsWith('col-'));

  const vStrutsBuilder = createGeoBuilder();
  const baseConcreteGeo = new THREE.CylinderGeometry(0.47, 0.54, 0.44, 20);
  const pinCollarGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.48, 20);
  const collarRingGeo = new THREE.TorusGeometry(0.45, 0.045, 10, 24);
  collarRingGeo.rotateX(Math.PI * 0.5);
  disposables.push(baseConcreteGeo, pinCollarGeo, collarRingGeo);

  const mastGroup = new THREE.Group();
  mastGroup.name = 'structural-white-v-columns';

  const baseConcreteInst = new THREE.InstancedMesh(
    baseConcreteGeo,
    concretePedestalMat,
    allPerimeterMasts.length,
  );
  baseConcreteInst.name = 'v-column-concrete-bases';
  baseConcreteInst.castShadow = true;
  baseConcreteInst.receiveShadow = true;

  const pinCollarInst = new THREE.InstancedMesh(
    pinCollarGeo,
    whiteColumnSteelMat,
    allPerimeterMasts.length,
  );
  pinCollarInst.name = 'v-column-steel-collars';
  pinCollarInst.castShadow = true;
  pinCollarInst.receiveShadow = true;

  const uplightRingInst = new THREE.InstancedMesh(
    collarRingGeo,
    mastUplightMat,
    allPerimeterMasts.length,
  );
  uplightRingInst.name = 'v-column-uplight-rings';

  const clampInsideCanopy = (tx: number, tz: number, maxRho = 0.945): [number, number] => {
    const r = evaluateCanopyRho(tx, tz);
    if (r <= maxRho) return [tx, tz];
    const pull = maxRho / r;
    return [-1 + (tx + 1) * pull, -23.5 + (tz + 23.5) * pull];
  };

  allPerimeterMasts.forEach((m, idx) => {
    const baseY = getGroundHeight(m.x, m.z);

    // Sculpted circular concrete curb base + heavy white steel pin collar (Photo 10 left!)
    mInst.makeTranslation(m.x, baseY + 0.22, m.z);
    baseConcreteInst.setMatrixAt(idx, mInst);

    mInst.makeTranslation(m.x, baseY + 0.64, m.z);
    pinCollarInst.setMatrixAt(idx, mInst);

    mInst.makeTranslation(m.x, baseY + 0.90, m.z);
    uplightRingInst.setMatrixAt(idx, mInst);

    const pinOrigin = new THREE.Vector3(m.x, baseY + 0.68, m.z);

    // Determine perimeter edge tangent & inward direction so V-legs splay parallel to the eave
    const isEastWestSide = m.id.startsWith('mast-w') || m.id.startsWith('mast-e');
    const isSouth = m.id.startsWith('mast-s');
    const isWest = m.id.startsWith('mast-w');

    const splaySpan = 3.15;
    const inwardPull = 1.25;
    const backBracePull = 3.2;

    let arm1Raw: [number, number];
    let arm2Raw: [number, number];
    let braceRaw: [number, number];

    if (!isEastWestSide) {
      const inZ = isSouth ? -1 : 1;
      arm1Raw = [m.x - splaySpan, m.z + inZ * inwardPull];
      arm2Raw = [m.x + splaySpan, m.z + inZ * inwardPull];
      braceRaw = [m.x, m.z + inZ * backBracePull];
    } else {
      const inX = isWest ? 1 : -1;
      arm1Raw = [m.x + inX * inwardPull, m.z - splaySpan];
      arm2Raw = [m.x + inX * inwardPull, m.z + splaySpan];
      braceRaw = [m.x + inX * backBracePull, m.z];
    }

    const [a1x, a1z] = clampInsideCanopy(arm1Raw[0], arm1Raw[1]);
    const [a2x, a2z] = clampInsideCanopy(arm2Raw[0], arm2Raw[1]);
    const [bx, bz] = clampInsideCanopy(braceRaw[0], braceRaw[1], 0.92);

    const top1 = new THREE.Vector3(a1x, evaluateCanopyBottomY(a1x, a1z) - 0.14, a1z);
    const top2 = new THREE.Vector3(a2x, evaluateCanopyBottomY(a2x, a2z) - 0.14, a2z);
    const topBrace = new THREE.Vector3(bx, evaluateCanopyBottomY(bx, bz) - 0.16, bz);

    // Twin dramatic angled V-shaped white structural steel column legs (Photos 9 & 10!)
    appendTaperedTube(vStrutsBuilder, pinOrigin, top1, 0.25, 0.19, 12);
    appendTaperedTube(vStrutsBuilder, pinOrigin, top2, 0.25, 0.19, 12);

    // Third slender inboard raking diagonal strut tying the V-column into the space-frame (Photo 9)
    appendTaperedTube(vStrutsBuilder, pinOrigin, topBrace, 0.17, 0.14, 10);

    // Upper white tubular tie-bars bracing the V-fork ~2.6m below the canopy soffit
    const tie1 = new THREE.Vector3().lerpVectors(pinOrigin, top1, 0.78);
    const tie2 = new THREE.Vector3().lerpVectors(pinOrigin, top2, 0.78);
    const tieB = new THREE.Vector3().lerpVectors(pinOrigin, topBrace, 0.78);
    appendTaperedTube(vStrutsBuilder, tie1, tie2, 0.085, 0.085, 8);
    appendTaperedTube(vStrutsBuilder, tie1, tieB, 0.075, 0.075, 8);
    appendTaperedTube(vStrutsBuilder, tie2, tieB, 0.075, 0.075, 8);
  });

  baseConcreteInst.instanceMatrix.needsUpdate = true;
  pinCollarInst.instanceMatrix.needsUpdate = true;
  uplightRingInst.instanceMatrix.needsUpdate = true;
  mastGroup.add(baseConcreteInst, pinCollarInst, uplightRingInst);

  // Interior structural columns along Z = -14 (anchored cleanly at INTERIOR_FLOOR_Y = 0.98)
  const intHeight = CONCOURSE_CEILING_Y - INTERIOR_FLOOR_Y - 0.22;
  const intBaseGeo = new THREE.CylinderGeometry(0.34, 0.35, 0.22, 16);
  const intOakGeo = new THREE.CylinderGeometry(0.32, 0.32, intHeight, 20);
  disposables.push(intBaseGeo, intOakGeo);

  for (const col of interiorCols) {
    const base = new THREE.Mesh(intBaseGeo, darkBronzeMat);
    base.position.set(col.x, INTERIOR_FLOOR_Y + 0.11, col.z);
    mastGroup.add(base);

    const oakWrap = new THREE.Mesh(intOakGeo, oakColumnMat);
    oakWrap.position.set(col.x, INTERIOR_FLOOR_Y + 0.22 + intHeight * 0.5, col.z);
    oakWrap.castShadow = true;
    oakWrap.receiveShadow = true;
    mastGroup.add(oakWrap);

    // Upper white structural steel mast & 4-way diagonal braces from Concourse roof to canopy soffit
    const topY = evaluateCanopyBottomY(col.x, col.z);
    const extStart = new THREE.Vector3(col.x, CONCOURSE_CEILING_Y, col.z);
    const extHub = new THREE.Vector3(col.x, Math.max(CONCOURSE_CEILING_Y + 1.0, topY - 2.6), col.z);
    appendTaperedTube(vStrutsBuilder, extStart, extHub, 0.26, 0.23, 10);

    for (const [dx, dz] of [
      [2.2, 1.9],
      [-2.2, 1.9],
      [2.2, -1.9],
      [-2.2, -1.9],
    ] as Array<[number, number]>) {
      const target = new THREE.Vector3(
        col.x + dx,
        evaluateCanopyBottomY(col.x + dx, col.z + dz) - 0.14,
        col.z + dz,
      );
      appendTaperedTube(vStrutsBuilder, extHub, target, 0.12, 0.10, 8);
    }
  }

  const vStrutsGeo = finalizeBuilder(vStrutsBuilder, true);
  disposables.push(vStrutsGeo);
  const vStrutsMesh = new THREE.Mesh(vStrutsGeo, whiteColumnSteelMat);
  vStrutsMesh.name = 'canopy-white-v-column-struts';
  vStrutsMesh.castShadow = true;
  vStrutsMesh.receiveShadow = true;
  mastGroup.add(vStrutsMesh);
  group.add(mastGroup);

  // 7. Instanced Recessed Overhang Soffit Downlights + 6 Warm Evening Fill PointLights
  const downlightPositions: Array<[number, number]> = [];
  for (let x = -50; x <= 48; x += 4.5) {
    if (evaluateCanopyRho(x, 6.2) < 0.94) downlightPositions.push([x, 6.2]);
    if (evaluateCanopyRho(x, 10.2) < 0.96) downlightPositions.push([x, 10.2]);
  }
  for (let z = -36; z <= 4; z += 5.5) {
    if (evaluateCanopyRho(-52.5, z) < 0.95) downlightPositions.push([-52.5, z]);
    if (evaluateCanopyRho(47.5, z) < 0.95) downlightPositions.push([47.5, z]);
  }

  const dlGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12);
  const dlMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff7e8'),
    emissive: new THREE.Color('#ffc97c'),
    emissiveIntensity: 0.08,
    roughness: 0.25,
  });
  disposables.push(dlGeo, dlMat);

  const dlInst = new THREE.InstancedMesh(dlGeo, dlMat, downlightPositions.length);
  dlInst.name = 'canopy-soffit-downlights';
  const dlMat4 = new THREE.Matrix4();
  for (let i = 0; i < downlightPositions.length; i++) {
    const [dx, dz] = downlightPositions[i];
    const dy = evaluateCanopyBottomY(dx, dz) - 0.05;
    dlMat4.makeTranslation(dx, dy, dz);
    dlInst.setMatrixAt(i, dlMat4);
  }
  dlInst.instanceMatrix.needsUpdate = true;
  group.add(dlInst);

  const overhangLightCoords: Array<[number, number, number]> = [
    [-34, 12.2, 8.2], // Above Google Store & Pinwheel Promenade
    [-13, 12.6, 8.2], // Above Pop-Up Promenade
    [7, 12.6, 8.6], // Above Café @ Mountain View & Dark-Wood Deck
    [31, 12.2, 8.2], // Above The Huddle South Terrace
    [-52, 11.4, -6.0], // West Arrival Court (ADA Ramp & Shoreline entrance)
    [47, 11.4, -6.0], // East Native Oak Terrace
  ];
  const overhangLights: THREE.PointLight[] = [];
  for (const [lx, ly, lz] of overhangLightCoords) {
    const pl = new THREE.PointLight('#ffbf78', 0, 34, 1.5);
    pl.position.set(lx, ly, lz);
    pl.castShadow = false;
    group.add(pl);
    overhangLights.push(pl);
  }

  // Smoothly interpolated Day/Night lighting response state
  const targetValues = {
    warmGlow: 0.0,
    roofSheen: 1.75,
    soffitBounce: 0.14,
    smileEmissive: 0.12,
    lightIntensity: 0.0,
  };
  const currentValues = { ...targetValues };
  const targetRoofTint = new THREE.Color('#dce5f0');
  const currentRoofTint = new THREE.Color('#dce5f0');
  const targetSoffitEmissive = new THREE.Color('#e8eff7');
  const currentSoffitEmissive = new THREE.Color('#e8eff7');
  const targetSmileTint = new THREE.Color('#eef6ff');
  const currentSmileTint = new THREE.Color('#eef6ff');

  function setTargetsForTime(time: TimeOfDay): void {
    switch (time) {
      case 'morning':
        targetValues.warmGlow = 0.12;
        targetValues.roofSheen = 1.65;
        targetValues.soffitBounce = 0.15;
        targetValues.smileEmissive = 0.22;
        targetValues.lightIntensity = 2.0;
        targetRoofTint.set('#e2eaf4');
        targetSoffitEmissive.set('#edf3fa');
        targetSmileTint.set('#fff0d8');
        break;
      case 'afternoon':
        targetValues.warmGlow = 0.04;
        targetValues.roofSheen = 2.05;
        targetValues.soffitBounce = 0.16;
        targetValues.smileEmissive = 0.18;
        targetValues.lightIntensity = 0.0;
        targetRoofTint.set('#e6eef7');
        targetSoffitEmissive.set('#edf4fc');
        targetSmileTint.set('#e6f2ff');
        break;
      case 'golden-hour':
        targetValues.warmGlow = 0.56;
        targetValues.roofSheen = 1.95;
        targetValues.soffitBounce = 0.18;
        targetValues.smileEmissive = 0.65;
        targetValues.lightIntensity = 18;
        targetRoofTint.set('#f0dfc8');
        targetSoffitEmissive.set('#ffd9ae');
        targetSmileTint.set('#ffbb66');
        break;
      case 'sunset':
        targetValues.warmGlow = 0.84;
        targetValues.roofSheen = 1.45;
        targetValues.soffitBounce = 0.22;
        targetValues.smileEmissive = 1.05;
        targetValues.lightIntensity = 30;
        targetRoofTint.set('#d5c0c8');
        targetSoffitEmissive.set('#ffc184');
        targetSmileTint.set('#ffa64d');
        break;
      case 'night':
        targetValues.warmGlow = 1.0;
        targetValues.roofSheen = 0.95;
        targetValues.soffitBounce = 0.24;
        targetValues.smileEmissive = 1.45;
        targetValues.lightIntensity = 44;
        targetRoofTint.set('#8c9cb8');
        targetSoffitEmissive.set('#ffbc75');
        targetSmileTint.set('#ffb45c');
        break;
    }
  }

  setTargetsForTime(ctx.getTimeOfDay());
  Object.assign(currentValues, targetValues);
  currentRoofTint.copy(targetRoofTint);
  currentSoffitEmissive.copy(targetSoffitEmissive);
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
    currentSoffitEmissive.lerp(targetSoffitEmissive, alpha);
    currentSmileTint.lerp(targetSmileTint, alpha);

    const shimmer = 1 + Math.sin(elapsed * 0.45) * 0.03;
    dragonscaleMat.envMapIntensity = currentValues.roofSheen * shimmer;
    dragonscaleMat.color.copy(currentRoofTint);
    upperSkinMat.envMapIntensity = currentValues.roofSheen * 0.82;

    // Bright sky-bounce off-white soffit & white steel space-frame warming softly at dusk/night
    soffitWhiteDeckMat.emissive.copy(currentSoffitEmissive);
    soffitWhiteDeckMat.emissiveIntensity = currentValues.soffitBounce;
    whiteSteelMat.emissive.copy(currentSoffitEmissive);
    whiteSteelMat.emissiveIntensity = currentValues.soffitBounce * 0.55;

    smileGlassMat.emissive.copy(currentSmileTint);
    smileGlassMat.emissiveIntensity = currentValues.smileEmissive;
    soffitSkylightMat.emissive.copy(currentSmileTint);
    soffitSkylightMat.emissiveIntensity = 0.28 + currentValues.smileEmissive * 0.85;

    const fixtureGlow = 0.08 + currentValues.warmGlow * 2.1;
    dlMat.emissiveIntensity = fixtureGlow;
    eaveLedMat.emissiveIntensity = 0.08 + currentValues.warmGlow * 1.65;
    mastUplightMat.emissiveIntensity = 0.1 + currentValues.warmGlow * 1.8;

    for (let i = 0; i < overhangLights.length; i++) {
      overhangLights[i].intensity = currentValues.lightIntensity;
    }
  }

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
