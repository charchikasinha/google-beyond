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
import { SITE_ANCHORS } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';
import type { PlazaTextureFactory } from './textures';
import { bakeGroupByMaterial } from './merge';

export interface ArtworksBuildResult {
  group: THREE.Group;
  colliders: Collider[];
  interactables: Interactable[];
  update: (dt: number, elapsed: number, timeOfDay: TimeOfDay) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

/**
 * Deterministic seeded PRNG for procedural sculpture textures in artworks.ts.
 */
function createArtSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function normalizeAngleRad(a: number): number {
  let r = (((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (r > Math.PI) r -= Math.PI * 2;
  return r;
}

/**
 * Generates a high-resolution fine micro-perforated pleated pearl-white aluminum
 * PBR texture set matching real photographs of Marc Fornes / THEVERYMANY's *The Orb*.
 * Keeps diffuse luminous pearl-white everywhere (zero dark pinhole collars -> zero noisy
 * black speckling at medium distance!) while crisp pleated micro-bump + clean regular
 * micro-perforation pinholes create airy lacy sheen and dappled shadows.
 */
function createOrbMicroPerforatedTextures(): {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const makeCvs = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Unable to create 2D canvas for Orb micro-perforation texture');
    return [c, ctx];
  };

  const [cDiff, ctxD] = makeCvs();
  const [cAlpha, ctxA] = makeCvs();
  const [cBump, ctxB] = makeCvs();
  const rand = createArtSeededRng(20231029);

  // Pure luminous pearl-white powder-coated aluminum base (NO dark rings -> zero distant black speckle!)
  ctxD.fillStyle = '#fbfcfe';
  ctxD.fillRect(0, 0, size, size);

  // Subtle flowing structural aluminum strip / pleat bands
  const stripCount = 28;
  const stripH = size / stripCount;
  for (let s = 0; s < stripCount; s++) {
    const y0 = s * stripH;
    const shade = 247 + Math.floor((rand() - 0.5) * 6);
    ctxD.fillStyle = `rgb(${shade},${shade + 1},${Math.min(255, shade + 3)})`;
    ctxD.fillRect(0, y0, size, stripH + 1);
  }

  // Opaque white aluminum alpha base
  ctxA.fillStyle = '#ffffff';
  ctxA.fillRect(0, 0, size, size);

  // Smooth pleated structural fluting bump map
  ctxB.fillStyle = '#b0b0b0';
  ctxB.fillRect(0, 0, size, size);
  for (let s = 0; s < stripCount; s++) {
    const y0 = s * stripH;
    const g = ctxB.createLinearGradient(0, y0, 0, y0 + stripH);
    g.addColorStop(0.0, '#969696');
    g.addColorStop(0.22, '#cfcfcf');
    g.addColorStop(0.5, '#bababa');
    g.addColorStop(0.78, '#d2d2d2');
    g.addColorStop(1.0, '#929292');
    ctxB.fillStyle = g;
    ctxB.fillRect(0, y0, size, stripH);

    // Delicate pale-silver riveted strip seam lines
    ctxD.strokeStyle = 'rgba(205, 214, 226, 0.28)';
    ctxD.lineWidth = 1.1;
    ctxD.beginPath();
    ctxD.moveTo(0, y0 + 0.5);
    ctxD.lineTo(size, y0 + 0.5);
    ctxD.stroke();
  }

  // Subtle diagonal CNC riveted strip seams
  ctxD.strokeStyle = 'rgba(210, 218, 230, 0.20)';
  ctxD.lineWidth = 1.0;
  ctxB.strokeStyle = '#9c9c9c';
  ctxB.lineWidth = 1.2;
  for (let i = -4; i <= 12; i++) {
    const x0 = (i / 8) * size;
    ctxD.beginPath();
    ctxD.moveTo(x0, 0);
    ctxD.lineTo(x0 + size * 0.5, size);
    ctxD.stroke();

    ctxB.beginPath();
    ctxB.moveTo(x0, 0);
    ctxB.lineTo(x0 + size * 0.5, size);
    ctxB.stroke();
  }

  // Clean, regularly spaced laser-cut micro-perforations (solid structural bands near throat & outer rim edges
  // keep petal silhouettes razor-smooth while mid-belly curves glow with fine aluminum lace!)
  const rows = 44;
  const cols = 44;
  const dy = size / rows;
  const dx = size / cols;

  for (let r = 0; r < rows; r++) {
    const vFrac = (r + 0.5) / rows;
    // Keep narrow solid structural rim bands opaque so flared lips & throats have crisp clean edges!
    if (vFrac < 0.14 || vFrac > 0.88 || r % 7 === 0) continue;

    const cy = (r + 0.5) * dy;
    const rowEnv = Math.sin(((vFrac - 0.14) / 0.74) * Math.PI);

    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2) * 0.5) * dx;
      const holeR = 2.4 + rowEnv * 1.4 + (rand() - 0.5) * 0.35;

      // Soft pale sky-silver micro-tint on diffuse (NEVER black!)
      ctxD.fillStyle = 'rgba(208, 218, 232, 0.36)';
      ctxD.beginPath();
      ctxD.arc(cx, cy, holeR + 0.7, 0, Math.PI * 2);
      ctxD.fill();

      // Crisp micro-emboss + dimple on bump map
      ctxB.fillStyle = '#e4e4e4';
      ctxB.beginPath();
      ctxB.arc(cx, cy, holeR + 0.8, 0, Math.PI * 2);
      ctxB.fill();
      ctxB.fillStyle = '#383838';
      ctxB.beginPath();
      ctxB.arc(cx, cy, holeR, 0, Math.PI * 2);
      ctxB.fill();

      // Clean pinhole perforation on alpha map
      ctxA.fillStyle = '#000000';
      ctxA.beginPath();
      ctxA.arc(cx, cy, holeR, 0, Math.PI * 2);
      ctxA.fill();
    }
  }

  const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrap(cDiff, true),
    alphaMap: wrap(cAlpha, false),
    bumpMap: wrap(cBump, false),
  };
}

/**
 * Generates Marc Fornes / THEVERYMANY's *The Orb* monumental spherical coral-like
 * sculpture (~9.3m wide × ~9.4m tall): an airy, interconnected network of 12 flaring
 * concave-hyperbolic pearl-white pleated aluminum coral petals with WIDE see-through
 * smooth-rimmed oval oculi, 4 completely open cardinal walk-in arches, continuously
 * grounded diagonal piers (zero floating flaps!), and vertex-color cool-sky concave AO.
 */
function buildOrbShellGeometry(): THREE.BufferGeometry {
  const centerY = 4.24;
  const outerSphereR = 4.36;
  const scaleY = 1.045; // ~9.3m wide × ~9.4m tall matching Photo 7!

  interface TrumpetAxis {
    dir: THREE.Vector3;
    neckRatio: number;
    ovalEcc: number;
    ovalAngle: number;
    lipFlare: number;
    isGroundPortal: boolean;
  }

  const makeAxis = (
    azDeg: number,
    elevDeg: number,
    neckRatio: number,
    ovalEcc: number,
    ovalAngle: number,
    lipFlare: number,
    isGroundPortal = false,
  ): TrumpetAxis => {
    const az = (azDeg * Math.PI) / 180;
    const el = (elevDeg * Math.PI) / 180;
    const ce = Math.cos(el);
    return {
      dir: new THREE.Vector3(Math.cos(az) * ce, Math.sin(el), Math.sin(az) * ce).normalize(),
      neckRatio,
      ovalEcc,
      ovalAngle,
      lipFlare,
      isGroundPortal,
    };
  };

  // 12 monumental airy flaring coral petal bells (dodecahedral-organic balance matching Photo 7!):
  // - 4 cardinal walk-in ground arches (wide open portals, continuously grounded piers at 45°/135°/225°/315°)
  // - 4 giant staggered mid-equatorial see-through oval oculi
  // - 3 soaring upper-crown billowing coral petals (NO flat umbrella cap!)
  // - 1 sculptural tilted sky oculus
  const trumpets: TrumpetAxis[] = [
    makeAxis(0, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(90, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(180, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(270, -28, 0.56, 0.14, 0.0, 0.18, true),
    makeAxis(42, 16, 0.57, 0.22, 0.35, 0.24),
    makeAxis(134, 21, 0.56, 0.24, -0.38, 0.26),
    makeAxis(222, 14, 0.58, 0.20, 0.48, 0.24),
    makeAxis(312, 19, 0.56, 0.22, -0.28, 0.26),
    makeAxis(84, 54, 0.55, 0.22, 0.42, 0.28),
    makeAxis(204, 58, 0.55, 0.20, -0.32, 0.30),
    makeAxis(324, 52, 0.56, 0.22, 0.26, 0.28),
    makeAxis(148, 85, 0.56, 0.16, 0.5, 0.22),
  ];

  // Virtual floor-void direction keeps the open interior concrete pad unobstructed
  const allNeighborDirs: THREE.Vector3[] = [
    ...trumpets.map((t) => t.dir),
    new THREE.Vector3(0, -1, 0),
  ];

  const worldUp = new THREE.Vector3(0, 1, 0);
  const altRef = new THREE.Vector3(1, 0, 0);

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  // Smooth vertex-color radial throat AO palette:
  // deep concave coral bowl cool sky-blue shadow -> pearlescent mid wall -> crisp sunlit pearl-white rim!
  const colThroatAO = new THREE.Color('#c3d3e5');
  const colMidShell = new THREE.Color('#e6eef6');
  const colOuterRim = new THREE.Color('#fafcff');
  const colGroundBounce = new THREE.Color('#cdd9e6');
  const workCol = new THREE.Color();

  const segA = 48;
  const segT = 20;

  const uDir = new THREE.Vector3();
  const sampleDir = new THREE.Vector3();

  for (let k = 0; k < trumpets.length; k++) {
    const tr = trumpets[k];
    const D = tr.dir;

    const T1 = new THREE.Vector3();
    if (Math.abs(D.y) < 0.94) {
      T1.crossVectors(worldUp, D).normalize();
    } else {
      T1.crossVectors(altRef, D).normalize();
    }
    const T2 = new THREE.Vector3().crossVectors(D, T1).normalize();
    if (T2.y < 0) {
      T2.negate();
      T1.negate();
    }

    // Precompute smooth spherical-Voronoi boundary angle thetaVor(alpha)
    const thetaVorArr = new Float32Array(segA + 1);
    for (let ia = 0; ia <= segA; ia++) {
      const alpha = (ia / segA) * Math.PI * 2;
      const ca = Math.cos(alpha);
      const sa = Math.sin(alpha);
      uDir.set(
        ca * T1.x + sa * T2.x,
        ca * T1.y + sa * T2.y,
        ca * T1.z + sa * T2.z,
      );

      const kSmooth = 7.8;
      let sumExp = 0;
      let minPhi = Math.PI * 0.48;
      const phis: number[] = [];

      for (let j = 0; j < allNeighborDirs.length; j++) {
        if (j === k) continue;
        const Dj = allNeighborDirs[j];
        const dotKD = D.dot(Dj);
        if (dotKD < -0.92) continue;
        const a = uDir.dot(Dj);
        const b = 1.0 - dotKD;
        let phiJ = a > 0.001 ? Math.atan2(b, a) : Math.PI * 0.48;
        if (tr.isGroundPortal && j === trumpets.length) {
          phiJ *= 1.24;
        }
        if (phiJ < minPhi) minPhi = phiJ;
        phis.push(phiJ);
      }
      for (const p of phis) {
        sumExp += Math.exp(-kSmooth * (p - minPhi));
      }
      const sminPhi = minPhi - Math.log(Math.max(1e-6, sumExp)) / kSmooth;
      thetaVorArr[ia] = Math.max(0.36, Math.min(Math.PI * 0.47, sminPhi));
    }

    // Ground portals sweep strictly across [-0.58 .. PI + 0.58] so BOTH boundary rows anchor
    // continuously onto y = 0.008 with ZERO severed floating flaps!
    const alphaMin = tr.isGroundPortal ? -0.58 : 0;
    const alphaMax = tr.isGroundPortal ? Math.PI + 0.58 : Math.PI * 2;
    const saCut = Math.sin(-0.58);

    const gx: number[][] = [];
    const gy: number[][] = [];
    const gz: number[][] = [];
    const gu: number[][] = [];
    const gv: number[][] = [];
    const gr: number[][] = [];
    const gg: number[][] = [];
    const gb: number[][] = [];

    for (let it = 0; it <= segT; it++) {
      const s = it / segT; // 0 = inner curved collar, 0.22 = wide oval throat, 1.0 = flaring coral petal rim
      gx[it] = [];
      gy[it] = [];
      gz[it] = [];
      gu[it] = [];
      gv[it] = [];
      gr[it] = [];
      gg[it] = [];
      gb[it] = [];

      for (let ia = 0; ia <= segA; ia++) {
        const alpha = alphaMin + (ia / segA) * (alphaMax - alphaMin);
        const wrappedIdx = ((((alpha / (Math.PI * 2)) % 1) + 1) % 1) * segA;
        const i0 = Math.floor(wrappedIdx) % segA;
        const i1 = (i0 + 1) % segA;
        const frac = wrappedIdx - Math.floor(wrappedIdx);
        const thetaVor = thetaVorArr[i0] * (1 - frac) + thetaVorArr[i1] * frac;

        const ca = Math.cos(alpha);
        const sa = Math.sin(alpha);
        const ovalMod = 1.0 + tr.ovalEcc * Math.cos(2 * (alpha - tr.ovalAngle));
        // Wide open airy oval oculi (56–70% of cell width -> blue sky & opposite shells shine straight through!)
        const phiNeck = Math.min(thetaVor * 0.72, Math.max(0.24, thetaVor * tr.neckRatio * ovalMod));

        const throatS = 0.22;
        const innerNeckR = tr.isGroundPortal ? 3.00 : 2.86;
        let phi: number;
        let rad: number;

        if (s < throatS) {
          // Short graceful rolled inner catenoid return collar
          const uIn = (throatS - s) / throatS;
          phi = phiNeck * (1.0 + 0.22 * uIn * uIn);
          rad = innerNeckR - 0.34 * Math.sin(uIn * Math.PI * 0.5);
        } else {
          // True concave hyperbolic coral flare (rises radially then sweeps into thin blooming calla-lily lips!)
          const w = (s - throatS) / (1.0 - throatS);
          const outerTargetPhi = thetaVor * 1.12;
          phi = phiNeck + (outerTargetPhi - phiNeck) * Math.pow(w, 1.48);

          const lipWave =
            (Math.sin(3 * alpha + k * 1.7) * 0.13 + Math.cos(2 * alpha - k * 1.1) * 0.10) *
            Math.pow(w, 1.7);
          const pleat = Math.sin(alpha * 12 + w * 3.5 + k) * 0.016 * Math.sin(w * Math.PI);
          const radCurve = Math.pow(w, 0.74);
          rad =
            innerNeckR +
            (outerSphereR + tr.lipFlare * Math.pow(w, 1.8) - innerNeckR) * radCurve +
            lipWave +
            pleat;
        }

        const sp = Math.sin(phi);
        const cp = Math.cos(phi);
        sampleDir.set(
          cp * D.x + sp * (ca * T1.x + sa * T2.x),
          cp * D.y + sp * (ca * T1.y + sa * T2.y),
          cp * D.z + sp * (ca * T1.z + sa * T2.z),
        );

        let vx = sampleDir.x * rad;
        let vy = (centerY + sampleDir.y * rad) * scaleY;
        let vz = sampleDir.z * rad;

        // Continuous smooth grounding of the 4 cardinal walk-in arches onto y = 0.008 (zero floating flaps!)
        if (tr.isGroundPortal && sa < 0.14) {
          const footT = THREE.MathUtils.clamp((0.14 - sa) / (0.14 - saCut), 0, 1);
          const hScale = 1.0 - Math.pow(footT, 1.38);
          vy = 0.008 + Math.max(0, vy - 0.008) * hScale;
          const spread = 1.0 + Math.pow(footT, 2.2) * 0.05;
          vx *= spread;
          vz *= spread;
        }

        if (vy < 0.008) vy = 0.008;

        // Radial throat AO + cool sky-blue concave bowl shading -> sunlit pearl-white outer rim
        if (s < 0.48) {
          workCol.copy(colThroatAO).lerp(colMidShell, THREE.MathUtils.smoothstep(s, 0.04, 0.48));
        } else {
          workCol.copy(colMidShell).lerp(colOuterRim, THREE.MathUtils.smoothstep(s, 0.48, 0.94));
        }
        // Subtle cool-sky ground-proximity ambient shade on lowest grounded pier ankles
        const groundShade = 1.0 - THREE.MathUtils.smoothstep(vy, 0.0, 2.2);
        if (groundShade > 0.001) {
          workCol.lerp(colGroundBounce, groundShade * 0.34);
        }

        gx[it][ia] = vx;
        gy[it][ia] = vy;
        gz[it][ia] = vz;
        gu[it][ia] = (ia / segA) * (tr.isGroundPortal ? 1.85 : 2.6);
        gv[it][ia] = s;
        gr[it][ia] = workCol.r;
        gg[it][ia] = workCol.g;
        gb[it][ia] = workCol.b;
      }
    }

    const pushVert = (it: number, ia: number) => {
      positions.push(gx[it][ia], gy[it][ia], gz[it][ia]);
      uvs.push(gu[it][ia], gv[it][ia]);
      colors.push(gr[it][ia], gg[it][ia], gb[it][ia]);
    };

    for (let it = 0; it < segT; it++) {
      for (let ia = 0; ia < segA; ia++) {
        pushVert(it, ia);
        pushVert(it + 1, ia);
        pushVert(it + 1, ia + 1);

        pushVert(it, ia);
        pushVert(it + 1, ia + 1);
        pushVert(it, ia + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Projects *The Orb*'s actual 3D coral-arch mesh along the California afternoon sun ray
 * onto a crisp 1024×1024 ground shadow map (matching Photo 7's sculptural curved arch shadows
 * + bright sunlit oculus pools + subtle micro-lace edge dapple over the circular concrete pad!).
 */
function createOrbSunShadowTexture(orbGeo: THREE.BufferGeometry, padRadius: number): THREE.CanvasTexture {
  const size = 1024;
  const span = padRadius * 2;
  const cMask = document.createElement('canvas');
  cMask.width = size;
  cMask.height = size;
  const ctxM = cMask.getContext('2d');
  const cFinal = document.createElement('canvas');
  cFinal.width = size;
  cFinal.height = size;
  const ctxF = cFinal.getContext('2d');
  if (!ctxM || !ctxF) throw new Error('Unable to create 2D context for Orb ground shadow');

  // Afternoon sun vector (azimuth 222° SW, elevation 52°) -> casts shadows NE (+X, -Z)
  const az = (222 * Math.PI) / 180;
  const el = (52 * Math.PI) / 180;
  const sunX = Math.cos(el) * Math.sin(az);
  const sunY = Math.sin(el);
  const sunZ = -Math.cos(el) * Math.cos(az);
  const shiftX = -sunX / sunY;
  const shiftZ = -sunZ / sunY;

  const toPxX = (wx: number) => ((wx / span) + 0.5) * size;
  const toPxY = (wz: number) => ((wz / span) + 0.5) * size;

  const pos = orbGeo.attributes.position;
  ctxM.fillStyle = '#000000';
  for (let i = 0; i < pos.count; i += 3) {
    const ax = pos.getX(i), ay = pos.getY(i), azp = pos.getZ(i);
    const bx = pos.getX(i + 1), by = pos.getY(i + 1), bzp = pos.getZ(i + 1);
    const cx = pos.getX(i + 2), cy = pos.getY(i + 2), czp = pos.getZ(i + 2);

    const pax = toPxX(ax + ay * shiftX);
    const pay = toPxY(azp + ay * shiftZ);
    const pbx = toPxX(bx + by * shiftX);
    const pby = toPxY(bzp + by * shiftZ);
    const pcx = toPxX(cx + cy * shiftX);
    const pcy = toPxY(czp + cy * shiftZ);

    ctxM.beginPath();
    ctxM.moveTo(pax, pay);
    ctxM.lineTo(pbx, pby);
    ctxM.lineTo(pcx, pcy);
    ctxM.closePath();
    ctxM.fill();
  }

  // Subtle fine micro-perforation lace dapple punched lightly across shadow interior
  ctxM.globalCompositeOperation = 'destination-out';
  ctxM.fillStyle = 'rgba(0, 0, 0, 0.22)';
  const step = 11;
  for (let y = 0; y < size; y += step) {
    const off = ((y / step) % 2) * (step * 0.5);
    for (let x = 0; x < size; x += step) {
      ctxM.beginPath();
      ctxM.arc(x + off, y, 1.5, 0, Math.PI * 2);
      ctxM.fill();
    }
  }
  ctxM.globalCompositeOperation = 'source-over';

  // Composite cool California sunlit concrete shadow with delicate penumbra softness
  ctxF.save();
  ctxF.filter = 'blur(2.5px)';
  ctxF.globalAlpha = 0.56;
  ctxF.drawImage(cMask, 0, 0);
  ctxF.restore();

  // Tint pure shadow alpha to cool sunlit concrete blue-slate (#1a2a42)
  ctxF.globalCompositeOperation = 'source-in';
  ctxF.fillStyle = '#1a2a42';
  ctxF.fillRect(0, 0, size, size);
  ctxF.globalCompositeOperation = 'source-over';

  // Soft contact AO anchoring the 4 grounded diagonal coral leg piers onto the brushed concrete pad
  for (let i = 0; i < 4; i++) {
    const ang = (i + 0.5) * Math.PI * 0.5;
    const px = toPxX(Math.cos(ang) * 3.15);
    const py = toPxY(Math.sin(ang) * 3.15);
    const g = ctxF.createRadialGradient(px, py, 10, px, py, 74);
    g.addColorStop(0, 'rgba(20, 32, 48, 0.42)');
    g.addColorStop(0.6, 'rgba(20, 32, 48, 0.16)');
    g.addColorStop(1, 'rgba(20, 32, 48, 0.0)');
    ctxF.fillStyle = g;
    ctxF.beginPath();
    ctxF.arc(px, py, 74, 0, Math.PI * 2);
    ctxF.fill();
  }

  // Smooth circular fade near the concrete pad perimeter so shadow never hard-clips
  ctxF.globalCompositeOperation = 'destination-in';
  const maskGrad = ctxF.createRadialGradient(size * 0.5, size * 0.5, size * 0.42, size * 0.5, size * 0.5, size * 0.5);
  maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
  maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctxF.fillStyle = maskGrad;
  ctxF.fillRect(0, 0, size, size);
  ctxF.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(cFinal);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Projects EVERY SINGLE ONE of *Go*'s 284 3D circular discs and white lattice struts
 * along the California afternoon sun vector onto a crisp 1024×1024 ground shadow map —
 * reproducing Photo 6's iconic razor-sharp circular polka-dot geodesic shadow pattern
 * across the hexagonal plaza pavers inside the dome!
 */
function createGoSunShadowTexture(layout: GoDomeLayout, planeSize: number): THREE.CanvasTexture {
  const size = 1024;
  const cFinal = document.createElement('canvas');
  cFinal.width = size;
  cFinal.height = size;
  const ctx = cFinal.getContext('2d');
  if (!ctx) throw new Error('Unable to create 2D context for Go polka-dot shadow');

  // Afternoon sun vector (azimuth 222° SW, elevation 54° so polka-dot shadow fills the interior pavers like Photo 6!)
  const az = (222 * Math.PI) / 180;
  const el = (54 * Math.PI) / 180;
  const sunX = Math.cos(el) * Math.sin(az);
  const sunY = Math.sin(el);
  const sunZ = -Math.cos(el) * Math.cos(az);
  const shiftX = -sunX / sunY;
  const shiftZ = -sunZ / sunY;

  const toPxX = (wx: number) => ((wx / planeSize) + 0.5) * size;
  const toPxY = (wz: number) => ((wz / planeSize) + 0.5) * size;

  // 1. Project every white steel diagonal lattice strut & base ring onto the ground
  ctx.strokeStyle = 'rgba(26, 38, 56, 0.44)';
  ctx.lineCap = 'round';
  for (const [p1, p2, rad] of layout.struts) {
    const x1 = toPxX(p1.x + p1.y * shiftX);
    const y1 = toPxY(p1.z + p1.y * shiftZ);
    const x2 = toPxX(p2.x + p2.y * shiftX);
    const y2 = toPxY(p2.z + p2.y * shiftZ);
    ctx.lineWidth = Math.max(1.8, (rad * 2.2 / planeSize) * size);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // 2. Project all 284 3D circular Go discs as crisp exact elliptical polka-dots on the hex pavers!
  const discR = 0.138;
  const tVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();
  const rimPt = new THREE.Vector3();

  ctx.fillStyle = 'rgba(22, 34, 52, 0.62)';
  for (const node of layout.discs) {
    tVec.set(1, 0, 0).applyQuaternion(node.baseQuat);
    bVec.set(0, 1, 0).applyQuaternion(node.baseQuat);
    // Apply disc's rest tilt angle so slightly tilted discs cast narrower elliptical shadows!
    const cosTilt = Math.cos(node.restTilt);
    bVec.multiplyScalar(cosTilt);

    ctx.beginPath();
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      rimPt
        .copy(node.pos)
        .addScaledVector(tVec, Math.cos(a) * discR)
        .addScaledVector(bVec, Math.sin(a) * discR);
      const sx = toPxX(rimPt.x + rimPt.y * shiftX);
      const sy = toPxY(rimPt.z + rimPt.y * shiftZ);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 3. Soft contact shadow ring directly beneath the curved segmented concrete curb
  const nonArchStart = layout.archCenter + layout.archHalfAngle;
  const nonArchSpan = Math.PI * 2 - layout.archHalfAngle * 2;
  ctx.strokeStyle = 'rgba(22, 32, 48, 0.30)';
  ctx.lineWidth = (0.48 / planeSize) * size;
  ctx.beginPath();
  for (let i = 0; i <= 56; i++) {
    const a = nonArchStart + (i / 56) * nonArchSpan;
    const cx = toPxX(Math.cos(a) * (layout.domeRadius + 0.04));
    const cy = toPxY(Math.sin(a) * (layout.domeRadius + 0.04));
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  }
  ctx.stroke();

  // 4. Clean radial edge feather inside Go's hexagonal paver medallion (r = 4.6m)
  ctx.globalCompositeOperation = 'destination-in';
  const fade = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.41, size * 0.5, size * 0.5, size * 0.495);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(cFinal);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp matte-black or matte-white beveled circular Go disc face texture
 * matching Hou de Sousa's real discs (matte finish, subtle machined bevel ring,
 * two tiny mounting screw dots near the edge, and delicate inscribed question motif).
 */
function createGoDomeDiscTexture(isWhite: boolean): THREE.CanvasTexture {
  const size = 192;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create 2D canvas for Go disc texture');
  const rand = createArtSeededRng(isWhite ? 5501 : 5502);

  // Authentic matte-white (#f4f4f2) vs matte charcoal-black (#2b2d30)
  ctx.fillStyle = isWhite ? '#f4f4f2' : '#2b2d30';
  ctx.fillRect(0, 0, size, size);

  // Subtle fine brushed/bead-blasted matte surface texture (visible in close-up Photo 5!)
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 8;
    ctx.fillStyle = isWhite
      ? rand() > 0.5
        ? 'rgba(255,255,255,0.22)'
        : 'rgba(180,184,190,0.12)'
      : rand() > 0.5
        ? 'rgba(255,255,255,0.06)'
        : 'rgba(12,14,18,0.14)';
    ctx.fillRect(x, y, w, 1.2);
  }

  // Soft beveled rim shadow / highlight ring
  const cx = size * 0.5;
  const cy = size * 0.5;
  ctx.strokeStyle = isWhite ? 'rgba(150,156,164,0.28)' : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  // Two authentic tiny countersunk stainless fastener dots opposite each other near the rim (Photo 5!)
  ctx.fillStyle = isWhite ? 'rgba(120,126,134,0.68)' : 'rgba(190,196,204,0.52)';
  for (const dx of [-size * 0.34, size * 0.34]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate subtle engraved question inscription at center
  ctx.fillStyle = isWhite ? 'rgba(62,68,78,0.28)' : 'rgba(232,236,242,0.28)';
  ctx.font = '600 26px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', cx, cy - 8);
  ctx.fillRect(cx - 26, cy + 16, 52, 2.5);
  ctx.fillRect(cx - 18, cy + 24, 36, 2.2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface GoDiscNode {
  pos: THREE.Vector3;
  normal: THREE.Vector3;
  axis: THREE.Vector3;
  baseQuat: THREE.Quaternion;
  phi: number;
  theta: number;
  row: number;
  startsWhite: boolean;
  restTilt: number;
}

interface GoDomeLayout {
  domeRadius: number;
  baseY: number;
  domeTopY: number;
  archCenter: number;
  archHalfAngle: number;
  archMaxH: number;
  struts: Array<[THREE.Vector3, THREE.Vector3, number]>; // [p1, p2, tubeRadius]
  basePlateAngles: number[];
  discs: GoDiscNode[];
}

/**
 * Computes the exact 5-sector geodesic diagonal white-steel tubular grid-shell lattice
 * and ~285 curved-surface Go disc placements for Hou de Sousa's *Go* dome pavilion
 * (matching Photos 5 & 6: uniform diamond spacing from base to summit, zero pole pinching,
 * and a wide open walk-in arch!).
 */
function buildGoDomeLayout(archCenter: number): GoDomeLayout {
  const domeRadius = 2.68;
  const baseY = 0.17;
  const domeTopY = 2.38;
  const domeH = domeTopY - baseY;
  const archHalfAngle = 0.72; // ~82.5° wide walk-in arch (~3.5m clear opening)
  const archMaxH = 2.02;

  const pointOnDome = (phi: number, theta: number): THREE.Vector3 => {
    const r = domeRadius * Math.sin(phi);
    const y = baseY + domeH * Math.cos(phi);
    return new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
  };

  const normalOnDome = (phi: number, theta: number): THREE.Vector3 => {
    const nx = (Math.sin(phi) * Math.cos(theta)) / domeRadius;
    const ny = Math.cos(phi) / domeH;
    const nz = (Math.sin(phi) * Math.sin(theta)) / domeRadius;
    return new THREE.Vector3(nx, ny, nz).normalize();
  };

  const archCeilingAt = (theta: number, halfA = archHalfAngle, maxH = archMaxH): number => {
    const diff = Math.abs(normalizeAngleRad(theta - archCenter));
    if (diff >= halfA) return -1;
    return maxH * Math.pow(Math.cos((diff / halfA) * (Math.PI * 0.5)), 0.68);
  };

  const isInsideArch = (p: THREE.Vector3, anglePad = 0, heightPad = 0): boolean => {
    const theta = Math.atan2(p.z, p.x);
    const ceil = archCeilingAt(theta, archHalfAngle + anglePad, archMaxH + heightPad);
    return ceil > 0 && p.y < ceil;
  };

  const sectors = 5;
  const M = 12; // 12 meridian subdivisions -> 5*12*11/2 = 330 diamonds minus ~46 in arch = ~284 discs!
  const sectorSpan = (Math.PI * 2) / sectors;
  const sectorOffset = archCenter - sectorSpan * 0.5;

  // Map rows 0..11 cleanly up to phi=85° so lowest disc edges hover just above the base ring like Photo 5,
  // and row 12 rests right on the circular white base ring at phi = PI/2!
  const rowPhi = (r: number): number => {
    if (r >= M) return Math.PI * 0.5;
    return (r / (M - 0.32)) * (Math.PI * 0.5);
  };

  const gridPt = (s: number, r: number, c: number): THREE.Vector3 => {
    if (r === 0) return pointOnDome(0, 0);
    const phi = rowPhi(r);
    const theta = sectorOffset + (s + c / r) * sectorSpan;
    return pointOnDome(phi, theta);
  };

  const struts: Array<[THREE.Vector3, THREE.Vector3, number]> = [];
  const strutKeys = new Set<string>();

  const pushStrut = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
    const aIn = isInsideArch(a, -0.01, -0.02);
    const bIn = isInsideArch(b, -0.01, -0.02);
    if (aIn && bIn) return;

    let p1 = a;
    let p2 = b;

    // If a diagonal strut crosses the walk-in arch rim, bisect cleanly onto the arch curve so zero stubs protrude!
    if (aIn !== bIn) {
      let lo = aIn ? 0 : 1;
      let hi = aIn ? 1 : 0;
      const tmp = new THREE.Vector3();
      for (let iter = 0; iter < 8; iter++) {
        const mid = (lo + hi) * 0.5;
        tmp.lerpVectors(a, b, mid);
        if (isInsideArch(tmp, -0.01, -0.02)) lo = mid;
        else hi = mid;
      }
      const clipPt = new THREE.Vector3().lerpVectors(a, b, hi);
      if (aIn) p1 = clipPt;
      else p2 = clipPt;
    }

    if (p1.distanceTo(p2) < 0.05) return;
    const key =
      `${Math.round(p1.x * 50)},${Math.round(p1.y * 50)},${Math.round(p1.z * 50)}-` +
      `${Math.round(p2.x * 50)},${Math.round(p2.y * 50)},${Math.round(p2.z * 50)}`;
    if (strutKeys.has(key)) return;
    strutKeys.add(key);
    struts.push([p1.clone(), p2.clone(), radius]);
  };

  // 1. Diagonal helical grid-shell tubular steel struts across all 5 geodesic sectors
  for (let s = 0; s < sectors; s++) {
    for (let r = 0; r < M; r++) {
      for (let c = 0; c <= r; c++) {
        const p = gridPt(s, r, c);
        const pL = gridPt(s, r + 1, c);
        const pR = gridPt(s, r + 1, c + 1);
        pushStrut(p, pL, 0.0175);
        pushStrut(p, pR, 0.0175);
      }
    }
  }

  // 2. Curved white tubular steel base ring around the non-arch perimeter (y = baseY)
  const ringSegs = 60;
  const nonArchStart = archCenter + archHalfAngle;
  const nonArchSpan = Math.PI * 2 - archHalfAngle * 2;
  for (let i = 0; i < ringSegs; i++) {
    const a0 = nonArchStart + (i / ringSegs) * nonArchSpan;
    const a1 = nonArchStart + ((i + 1) / ringSegs) * nonArchSpan;
    struts.push([
      new THREE.Vector3(Math.cos(a0) * domeRadius, baseY, Math.sin(a0) * domeRadius),
      new THREE.Vector3(Math.cos(a1) * domeRadius, baseY, Math.sin(a1) * domeRadius),
      0.024,
    ]);
  }

  // 3. Curved white tubular steel walk-in arch portal rim binding all clipped diagonal struts cleanly
  const archRimSegs = 28;
  const archRimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= archRimSegs; i++) {
    const u = i / archRimSegs; // 0 -> 1 from left arch pier to right arch pier
    const theta = archCenter - archHalfAngle + u * (archHalfAngle * 2);
    const yTarget = Math.max(baseY, archCeilingAt(theta));
    const cosPhi = Math.max(0, Math.min(1, (yTarget - baseY) / domeH));
    const phi = Math.acos(cosPhi);
    archRimPts.push(pointOnDome(phi, theta));
  }
  for (let i = 0; i < archRimSegs; i++) {
    struts.push([archRimPts[i], archRimPts[i + 1], 0.023]);
  }

  // 4. Circular white steel base plate angles bolted onto the segmented concrete curb
  const basePlateCount = 12;
  const basePlateAngles: number[] = [];
  for (let i = 0; i <= basePlateCount; i++) {
    basePlateAngles.push(nonArchStart + (i / basePlateCount) * nonArchSpan);
  }

  // 5. Populate every diamond cell (outside walk-in arch) with a circular flippable Go disc + slender white spindle!
  const discs: GoDiscNode[] = [];
  const xAxisVec = new THREE.Vector3();
  const yAxisVec = new THREE.Vector3();
  const zAxisVec = new THREE.Vector3();
  const basisMat = new THREE.Matrix4();

  for (let s = 0; s < sectors; s++) {
    for (let r = 1; r < M; r++) {
      const phi = rowPhi(r);
      for (let c = 0; c < r; c++) {
        const pLeft = gridPt(s, r, c);
        const pRight = gridPt(s, r, c + 1);
        const thetaMid = sectorOffset + (s + (c + 0.5) / r) * sectorSpan;
        const center = pointOnDome(phi, thetaMid);

        // Keep wide walk-in arch completely clear of discs (with clean clearance from arch rim)
        if (isInsideArch(center, -0.02, 0.08)) continue;

        // Add slender white tubular axle spindle crossing the diamond behind/through the disc
        const spindleL = pLeft.clone().lerp(pRight, 0.08);
        const spindleR = pLeft.clone().lerp(pRight, 0.92);
        if (!isInsideArch(spindleL, -0.02, 0) && !isInsideArch(spindleR, -0.02, 0)) {
          struts.push([spindleL, spindleR, 0.0085]);
        }

        const normal = normalOnDome(phi, thetaMid);
        // Tangent spindle axis along Left -> Right projected orthogonal to surface normal
        xAxisVec.subVectors(pRight, pLeft);
        xAxisVec.addScaledVector(normal, -xAxisVec.dot(normal)).normalize();
        zAxisVec.copy(normal);
        yAxisVec.crossVectors(zAxisVec, xAxisVec).normalize();

        basisMat.makeBasis(xAxisVec, yAxisVec, zAxisVec);
        const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

        // Authentic organic Go-stone cluster pattern (~66% charcoal black, ~34% crisp white like Photos 5 & 6!)
        const clusterField =
          Math.sin(thetaMid * 3.2 + phi * 4.4) +
          Math.cos(thetaMid * 5.1 - phi * 3.6) * 0.72 +
          Math.sin(s * 2.1 + r * 0.9 + c * 1.3) * 0.48;
        const startsWhite = clusterField > 0.42;

        // Playful tactile realism: ~10% of discs subtly cocked partway on their spindles as if just flipped by visitors!
        const hash = Math.abs(Math.sin(s * 127.1 + r * 311.7 + c * 74.7) * 43758.5453) % 1;
        const restTilt = hash > 0.89 ? ((hash - 0.89) / 0.11 - 0.5) * 1.05 : 0;

        discs.push({
          pos: center,
          normal: normal.clone(),
          axis: xAxisVec.clone(),
          baseQuat,
          phi,
          theta: thetaMid,
          row: r,
          startsWhite,
          restTilt,
        });
      }
    }
  }

  return {
    domeRadius,
    baseY,
    domeTopY,
    archCenter,
    archHalfAngle,
    archMaxH,
    struts,
    basePlateAngles,
    discs,
  };
}

/**
 * Helper: appends a straight cylinder between two 3D points into a parent Group
 * (prior to baking with bakeGroupByMaterial).
 */
function addTubeSegment(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  radialSegments = 7,
): void {
  const len = p1.distanceTo(p2);
  if (len < 1e-4) return;
  const geo = trackGeo(new THREE.CylinderGeometry(radius, radius, len, radialSegments));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    p2.clone().sub(p1).normalize(),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/**
 * Generates SOFTlab's *Halo* faceted interior dichroic acrylic geode dome
 * (triangulated crystalline cavern with 3 arched walk-in portal cutouts and top oculus).
 */
function buildHaloDichroicDomeGeometry(
  portalAngles: number[],
  portalHalfAngle: number,
  portalMaxHeight: number,
): THREE.BufferGeometry {
  const segU = 36; // Crisp architectural triangular facets
  const segV = 14;
  const cylRadius = 2.74;
  const wallHeight = 3.25;
  const domeTopY = 5.42;
  const oculusRadius = 0.96;

  // Compute faceted grid vertices with slight crystalline jitter so every panel catches distinct light!
  const gx: number[][] = [];
  const gy: number[][] = [];
  const gz: number[][] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    gx[iv] = [];
    gy[iv] = [];
    gz[iv] = [];

    let r: number;
    let y: number;
    if (v <= 0.55) {
      const t = v / 0.55;
      y = t * wallHeight;
      r = cylRadius - Math.sin(t * Math.PI) * 0.08;
    } else {
      const t = (v - 0.55) / 0.45; // 0..1 dome curvature into oculus
      const phi = t * (Math.PI * 0.48);
      r = oculusRadius + (cylRadius - oculusRadius) * Math.cos(phi);
      y = wallHeight + (domeTopY - wallHeight) * Math.sin(phi);
    }

    for (let iu = 0; iu <= segU; iu++) {
      const theta = ((iu % segU) / segU) * Math.PI * 2 + (iv % 2 === 1 ? Math.PI / segU : 0);
      // Faceted crystalline geode depth variation (deterministic)
      const crystalInset =
        iv > 0 && iv < segV
          ? Math.sin(iu * 2.7 + iv * 1.9) * 0.095 + Math.cos(iu * 4.3 - iv * 3.1) * 0.055
          : 0;
      const rr = r + crystalInset;
      gx[iv][iu] = Math.cos(theta) * rr;
      gy[iv][iu] = y;
      gz[iv][iu] = Math.sin(theta) * rr;
    }
  }

  const isInsideArch = (x: number, y: number, z: number): boolean => {
    if (y > portalMaxHeight) return false;
    let ang = Math.atan2(z, x);
    if (ang < 0) ang += Math.PI * 2;
    for (const c of portalAngles) {
      let diff = Math.abs(ang - c);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < portalHalfAngle) {
        const archY = portalMaxHeight * Math.cos((diff / portalHalfAngle) * (Math.PI * 0.5));
        if (y < archY) return true;
      }
    }
    return false;
  };

  // Vibrant daylight dichroic facet palette (amber, gold, emerald, aquamarine, coral-gold)
  const facetPalette = [
    new THREE.Color('#f59e0b'), // amber gold
    new THREE.Color('#fbbf24'), // solar yellow
    new THREE.Color('#10b981'), // dichroic emerald
    new THREE.Color('#14b8a6'), // turquoise green
    new THREE.Color('#f97316'), // tangerine gold
    new THREE.Color('#38bdf8'), // sky prism cyan
    new THREE.Color('#eab308'), // honey gold
  ];

  const positions: number[] = [];
  const colors: number[] = [];

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    facetIdx: number,
  ) => {
    const mx = (ax + bx + cx) / 3;
    const my = (ay + by + cy) / 3;
    const mz = (az + bz + cz) / 3;
    if (isInsideArch(mx, my, mz)) return;

    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    const col = facetPalette[facetIdx % facetPalette.length];
    colors.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
  };

  let fIdx = 0;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      pushTri(
        gx[iv][iu],
        gy[iv][iu],
        gz[iv][iu],
        gx[iv + 1][iu],
        gy[iv + 1][iu],
        gz[iv + 1][iu],
        gx[iv + 1][iu + 1],
        gy[iv + 1][iu + 1],
        gz[iv + 1][iu + 1],
        fIdx++,
      );
      pushTri(
        gx[iv][iu],
        gy[iv][iu],
        gz[iv][iu],
        gx[iv + 1][iu + 1],
        gy[iv + 1][iu + 1],
        gz[iv + 1][iu + 1],
        gx[iv][iu + 1],
        gy[iv][iu + 1],
        gz[iv][iu + 1],
        fIdx++,
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Computes front/back Z extents of Julian Voss-Andreae's seated cross-legged
 * meditative human figure at a given vertical slice X and elevation Y.
 * Used to waterjet-slice 36 real parallel vertical mirror-polished steel slabs
 * producing the genuine real-world optical vanishing phenomenon!
 */
function sampleMeditatingFigureZRange(x: number, y: number): [number, number] | null {
  const ax = Math.abs(x);
  let zMin = Infinity;
  let zMax = -Infinity;

  const includeEllipsoid = (
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
  ) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    const rem = 1 - dx * dx - dy * dy;
    if (rem > 0) {
      const dz = Math.sqrt(rem) * rz;
      if (cz - dz < zMin) zMin = cz - dz;
      if (cz + dz > zMax) zMax = cz + dz;
    }
  };

  // 1. Crossed lotus legs & wide knees resting on plinth (y: 0.0..0.60, x: -1.05..+1.05)
  includeEllipsoid(0, 0.24, 0.04, 1.06, 0.26, 0.62);
  // Projecting left & right knees
  includeEllipsoid(-0.76, 0.25, 0.36, 0.34, 0.24, 0.42);
  includeEllipsoid(0.76, 0.25, 0.36, 0.34, 0.24, 0.42);
  // Folded shins & calves crossing in front
  includeEllipsoid(0, 0.22, 0.48, 0.72, 0.20, 0.26);

  // 2. Pelvis & upright serene torso (y: 0.35..1.66)
  includeEllipsoid(0, 0.56, -0.04, 0.48, 0.34, 0.34);
  includeEllipsoid(0, 0.96, -0.03, 0.40, 0.42, 0.29);
  includeEllipsoid(0, 1.38, -0.02, 0.56, 0.30, 0.28);

  // 3. Broad relaxed shoulders & gently sloping meditative arms
  includeEllipsoid(-0.52, 1.42, -0.02, 0.22, 0.20, 0.22);
  includeEllipsoid(0.52, 1.42, -0.02, 0.22, 0.20, 0.22);
  // Upper arms descending to elbows
  includeEllipsoid(-0.56, 1.08, 0.04, 0.16, 0.34, 0.17);
  includeEllipsoid(0.56, 1.08, 0.04, 0.16, 0.34, 0.17);
  // Forearms & hands resting in dhyana mudra on lap
  includeEllipsoid(-0.34, 0.68, 0.24, 0.28, 0.14, 0.20);
  includeEllipsoid(0.34, 0.68, 0.24, 0.28, 0.14, 0.20);
  includeEllipsoid(0, 0.62, 0.36, 0.26, 0.13, 0.18);

  // 4. Graceful neck & serene contemplative head (y: 1.62..2.46)
  includeEllipsoid(0, 1.72, -0.01, 0.15, 0.18, 0.15);
  includeEllipsoid(0, 2.09, 0.02, 0.24, 0.34, 0.27);
  // Slight serene facial brow/nose projection
  if (ax < 0.12) {
    includeEllipsoid(0, 2.04, 0.18, 0.11, 0.18, 0.15);
  }

  if (!Number.isFinite(zMin) || zMax - zMin < 0.035) return null;
  return [zMin, zMax];
}

/**
 * Builds one vertical cross-sectional slab geometry for Quantum Meditation II
 * at slice coordinate x.
 */
function buildQuantumSlabGeometry(x: number, slabThickness: number): THREE.BufferGeometry | null {
  const ySteps = 68;
  const yMax = 2.48;

  const samples: Array<{ y: number; zMin: number; zMax: number }> = [];
  for (let i = 0; i <= ySteps; i++) {
    const y = (i / ySteps) * yMax;
    const range = sampleMeditatingFigureZRange(x, y);
    if (range) {
      samples.push({ y, zMin: range[0], zMax: range[1] });
    }
  }

  if (samples.length < 4) return null;

  // Build closed 2D silhouette shape in (z, y) plane
  const shape = new THREE.Shape();
  shape.moveTo(samples[0].zMin, samples[0].y);
  for (let i = 1; i < samples.length; i++) {
    shape.lineTo(samples[i].zMin, samples[i].y);
  }
  for (let i = samples.length - 1; i >= 0; i--) {
    shape.lineTo(samples[i].zMax, samples[i].y);
  }
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: slabThickness,
    bevelEnabled: false,
    curveSegments: 4,
  });
  // Shape is in XY -> (shapeX = worldZ, shapeY = worldY), extrude depth along +Z -> map to worldX!
  // rotateY(+PI/2) preserves positive outward winding and orients figure front toward -Z (Main Plaza & Quantum Bench)!
  extrude.translate(0, 0, -slabThickness * 0.5);
  extrude.rotateY(Math.PI * 0.5);
  extrude.computeVertexNormals();
  return extrude;
}

export function buildArtworks(
  ctx: SceneModuleContext,
  texFactory: PlazaTextureFactory,
): ArtworksBuildResult {
  const group = new THREE.Group();
  group.name = 'plaza-public-art';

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

  // Shared brushed-bronze architectural plaque pedestal helper
  const plaquePostMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b2e34',
      metalness: 0.78,
      roughness: 0.34,
    }),
  );

  const createArtPlaque = (cfg: {
    title: string;
    artist: string;
    year: string;
    subtitle: string;
    pos: Vec3Tuple;
    rotY: number;
  }): THREE.Group => {
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    plaqueGroup.rotation.y = cfg.rotY;

    // Angled sleek museum pedestal post
    const post = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.92, 0.08)),
      plaquePostMat,
    );
    post.position.set(0, 0.46, 0);
    post.castShadow = true;
    plaqueGroup.add(post);

    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.03, 0.24)),
      plaquePostMat,
    );
    foot.position.set(0, 0.015, 0);
    plaqueGroup.add(foot);

    // Beveled angled reading frame
    const frameHolder = new THREE.Group();
    frameHolder.position.set(0, 0.94, 0.04);
    frameHolder.rotation.x = -0.62;

    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.84, 0.50, 0.04)),
      plaquePostMat,
    );
    backing.castShadow = true;
    frameHolder.add(backing);

    const faceTex = texFactory.createArtPlaqueTexture(
      cfg.title,
      cfg.artist,
      cfg.year,
      cfg.subtitle,
    );
    const faceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.42,
        metalness: 0.25,
      }),
    );
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.78, 0.45)), faceMat);
    face.position.z = 0.022;
    frameHolder.add(face);

    plaqueGroup.add(frameHolder);
    bakeGroupByMaterial(plaqueGroup, trackGeo);
    group.add(plaqueGroup);
    return plaqueGroup;
  };

  // ============================================================================
  // 1. THE ORB — MARC FORNES / THEVERYMANY ([2, 0, 36])
  //    Monumental ~9.2m wide × ~9.4m tall spherical coral-like network of 14 flaring
  //    pearl-white micro-perforated pleated aluminum trumpets, oval oculi & 4 walk-in arches!
  // ============================================================================
  const orbAnchor = SITE_ANCHORS.artOrb.position;
  const orbGroup = new THREE.Group();
  orbGroup.name = 'art-the-orb';
  orbGroup.position.set(orbAnchor[0], orbAnchor[1], orbAnchor[2]);

  const orbMicroPerf = createOrbMicroPerforatedTextures();
  trackTex(orbMicroPerf.map);
  trackTex(orbMicroPerf.alphaMap);
  trackTex(orbMicroPerf.bumpMap);
  const orbShellGeo = trackGeo(buildOrbShellGeometry());

  const orbMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      color: '#ffffff',
      emissive: new THREE.Color('#ffbe76'),
      emissiveIntensity: 0.0,
      map: orbMicroPerf.map,
      alphaMap: orbMicroPerf.alphaMap,
      bumpMap: orbMicroPerf.bumpMap,
      bumpScale: 0.016,
      alphaTest: 0.36,
      metalness: 0.24,
      roughness: 0.34,
      side: THREE.DoubleSide,
      envMapIntensity: 1.18,
    }),
  );

  const orbShell = new THREE.Mesh(orbShellGeo, orbMat);
  orbShell.castShadow = true;
  orbShell.receiveShadow = true;
  // Double-sided custom depth material so sunlight casts sculptural arch & micro-lace shadows cleanly!
  const orbDepthMat = trackMat(
    new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      alphaMap: orbMicroPerf.alphaMap,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
    }),
  );
  orbShell.customDepthMaterial = orbDepthMat;
  orbGroup.add(orbShell);

  // Crisp daytime curved coral-arch + micro-lace ground shadow projected onto the circular concrete pad (Photo 7!)
  const orbShadowTex = trackTex(createOrbSunShadowTexture(orbShellGeo, 6.16));
  const orbShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: orbShadowTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  const orbGroundShadow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(6.16, 64)),
    orbShadowMat,
  );
  orbGroundShadow.rotation.x = -Math.PI / 2;
  orbGroundShadow.position.y = 0.011;
  orbGroup.add(orbGroundShadow);

  // Subtle recessed architectural leg anchor colliders ONLY on the 4 diagonal coral piers
  // (45°, 135°, 225°, 315°), keeping all 4 cardinal walk-in arches & interior sanctuary 100% open!
  for (let i = 0; i < 4; i++) {
    const ang = (i + 0.5) * Math.PI * 0.5;
    const fx = Math.cos(ang) * 3.12;
    const fz = Math.sin(ang) * 3.12;

    colliders.push({
      type: 'cylinder',
      id: `art-orb-pier-${i}`,
      x: orbAnchor[0] + fx,
      z: orbAnchor[2] + fz,
      radius: 0.86,
      minY: 0,
      maxY: 4.5,
      tag: 'art-the-orb',
    });
  }

  // Recessed warm night-glow floor luminaire ring + upward sculptural light inside The Orb
  const orbLuminaireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff6e5',
      emissive: new THREE.Color('#ffad5c'),
      emissiveIntensity: 0.06,
      roughness: 0.25,
    }),
  );
  const orbFloorRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.15, 1.55, 48)),
    orbLuminaireMat,
  );
  orbFloorRing.rotation.x = -Math.PI / 2;
  orbFloorRing.position.y = 0.012;
  orbGroup.add(orbFloorRing);

  // Soft translucent volumetric night lantern glow inside The Orb
  const orbGlowConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#ffba70',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const orbGlowCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.4, 1.4, 7.6, 24, 1, true)),
    orbGlowConeMat,
  );
  orbGlowCone.position.y = 4.1;
  orbGroup.add(orbGlowCone);

  const orbPointLight = new THREE.PointLight('#ffb76b', 0, 28, 1.4);
  orbPointLight.position.set(0, 4.4, 0);
  orbGroup.add(orbPointLight);

  const orbCrownLight = new THREE.PointLight('#ffaa55', 0, 22, 1.4);
  orbCrownLight.position.set(0, 7.8, 0);
  orbGroup.add(orbCrownLight);

  group.add(orbGroup);

  const orbPlaque = createArtPlaque({
    title: 'The Orb',
    artist: 'Marc Fornes / THEVERYMANY',
    year: '2023',
    subtitle: '10m self-supporting perforated aluminum shell (6,441 parts, 217,847 rivets). Walk right inside!',
    pos: [orbAnchor[0] - 4.4, 0, orbAnchor[2] + 6.4],
    rotY: -0.45,
  });

  // Register both The Orb shell and its plaque as clickable art interactables
  interactables.push({
    id: 'art-the-orb',
    kind: 'art',
    label: 'The Orb',
    subtitle: 'Marc Fornes / THEVERYMANY · 2023',
    promptText: 'Explore The Orb (Marc Fornes / THEVERYMANY)',
    zone: 'plaza',
    position: [orbAnchor[0], 3.2, orbAnchor[2]],
    mesh: orbGroup,
    radius: 18,
    modalType: 'art-detail',
    payloadId: 'art-the-orb',
  });
  interactables.push({
    id: 'art-the-orb-plaque',
    kind: 'art',
    label: 'The Orb Plaque',
    subtitle: 'Marc Fornes / THEVERYMANY · 2023',
    promptText: 'Read The Orb Artist Story',
    zone: 'plaza',
    position: [orbAnchor[0] - 4.4, 0.95, orbAnchor[2] + 6.4],
    mesh: orbPlaque,
    radius: 10,
    modalType: 'art-detail',
    payloadId: 'art-the-orb',
  });

  // ============================================================================
  // 2. HALO — SOFTLAB / MICHAEL SZIVOS ([38, 0, 47])
  //    Walk-in 6m cylindrical pavilion: 396 instanced aluminum tubes outside,
  //    faceted iridescent dichroic acrylic geode cavern + LED shift inside!
  // ============================================================================
  const haloAnchor = SITE_ANCHORS.artHalo.position;
  const haloGroup = new THREE.Group();
  haloGroup.name = 'art-halo';
  haloGroup.position.set(haloAnchor[0], haloAnchor[1], haloAnchor[2]);

  // 3 walk-in arched portals (northwest plaza entry, south park entry, east garden entry)
  const haloPortalAngles = [Math.PI * 1.18, Math.PI * 0.52, Math.PI * 1.85];
  const haloPortalHalfAngle = 0.44;
  const haloPortalMaxHeight = 3.05;

  // Exterior: 396 instanced matte anodized aluminum vertical tubes with scalloped arch cutouts
  const tubeGeo = trackGeo(new THREE.CylinderGeometry(0.033, 0.033, 1.0, 8));
  const tubeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#dce0e6',
      metalness: 0.78,
      roughness: 0.28,
      envMapIntensity: 1.2,
    }),
  );

  const outerCount = 216;
  const innerCount = 180;
  const totalTubes = outerCount + innerCount;
  const tubesInst = new THREE.InstancedMesh(tubeGeo, tubeMat, totalTubes);
  tubesInst.castShadow = true;
  tubesInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let tIdx = 0;

  const placeRingTubes = (count: number, radius: number, phaseOffset: number) => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + phaseOffset;
      const topY = 5.82 + Math.sin(ang * 3 + 0.4) * 0.16;

      // Determine bottom Y (rises cleanly along parabolic walk-in arches!)
      let bottomY = 0.04;
      for (const pAng of haloPortalAngles) {
        let diff = Math.abs(ang - pAng);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < haloPortalHalfAngle) {
          const archLift = haloPortalMaxHeight * Math.cos((diff / haloPortalHalfAngle) * (Math.PI * 0.5));
          bottomY = Math.max(bottomY, archLift);
        }
      }

      const len = Math.max(0.4, topY - bottomY);
      dummy.position.set(Math.cos(ang) * radius, bottomY + len * 0.5, Math.sin(ang) * radius);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, len, 1);
      dummy.updateMatrix();
      tubesInst.setMatrixAt(tIdx++, dummy.matrix);
    }
  };

  placeRingTubes(outerCount, 3.24, 0);
  placeRingTubes(innerCount, 3.06, Math.PI / innerCount);
  tubesInst.instanceMatrix.needsUpdate = true;
  haloGroup.add(tubesInst);

  // Structural anodized steel upper crown ring & interior reflective dark floor disc
  const crownRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.15, 0.09, 12, 64)),
    tubeMat,
  );
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 5.74;
  haloGroup.add(crownRing);

  const haloFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#252932',
      roughness: 0.18,
      metalness: 0.34,
      envMapIntensity: 1.35,
    }),
  );
  const haloFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.04, 48)), haloFloorMat);
  haloFloor.rotation.x = -Math.PI / 2;
  haloFloor.position.y = 0.015;
  haloFloor.receiveShadow = true;
  haloGroup.add(haloFloor);

  // Interior: Faceted translucent dichroic acrylic geode cavern
  const dichroicGeo = trackGeo(
    buildHaloDichroicDomeGeometry(haloPortalAngles, haloPortalHalfAngle, haloPortalMaxHeight),
  );
  const dichroicMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#3b82f6'),
      emissiveIntensity: 0.08,
      iridescence: 1.0,
      iridescenceIOR: 1.65,
      iridescenceThicknessRange: [180, 640],
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transmission: 0.28,
      thickness: 0.18,
      metalness: 0.16,
      roughness: 0.12,
      transparent: true,
      opacity: 0.9,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
  );
  const dichroicDome = new THREE.Mesh(dichroicGeo, dichroicMat);
  haloGroup.add(dichroicDome);

  // Stainless steel structural wireframe ribs accentuating SOFTlab's 200+ faceted modules
  const ribWireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4dce6',
      metalness: 0.92,
      roughness: 0.18,
      wireframe: true,
    }),
  );
  const dichroicRibs = new THREE.Mesh(dichroicGeo, ribWireMat);
  dichroicRibs.scale.set(0.992, 0.996, 0.992);
  haloGroup.add(dichroicRibs);

  // Programmable interior LED ring & pulsing PointLight (shifts electric blue/violet at dusk/night!)
  const haloLedMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.35,
    }),
  );
  const haloLedRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.65, 0.045, 8, 48)),
    haloLedMat,
  );
  haloLedRing.rotation.x = Math.PI / 2;
  haloLedRing.position.y = 3.22;
  haloGroup.add(haloLedRing);

  const haloLight = new THREE.PointLight('#fbbf24', 0.8, 16, 1.5);
  haloLight.position.set(0, 3.5, 0);
  haloGroup.add(haloLight);

  group.add(haloGroup);

  // 6 colliders ONLY along the 3 solid wall arc piers (between the 3 walk-in arches!)
  // Leaving all 3 entrances (>2.5m wide) and the entire interior geode completely walkable!
  const solidWallCenterAngles = [
    haloPortalAngles[0] + Math.PI / 3,
    haloPortalAngles[1] + Math.PI / 3,
    haloPortalAngles[2] + Math.PI / 3,
  ];
  solidWallCenterAngles.forEach((baseAng, idx) => {
    for (const subOffset of [-0.28, 0.28]) {
      const a = baseAng + subOffset;
      colliders.push({
        type: 'cylinder',
        id: `art-halo-wall-${idx}-${subOffset > 0 ? 'b' : 'a'}`,
        x: haloAnchor[0] + Math.cos(a) * 3.05,
        z: haloAnchor[2] + Math.sin(a) * 3.05,
        radius: 0.56,
        minY: 0,
        maxY: 5.8,
        tag: 'art-halo',
      });
    }
  });

  const haloPlaque = createArtPlaque({
    title: 'Halo',
    artist: 'SOFTlab (Michael Szivos)',
    year: '2023',
    subtitle: '1,400+ anodized aluminum tubes & 200+ faceted dichroic acrylic modules. Step inside!',
    pos: [haloAnchor[0] - 3.2, 0, haloAnchor[2] - 4.4],
    rotY: -0.76,
  });

  interactables.push({
    id: 'art-halo',
    kind: 'art',
    label: 'Halo',
    subtitle: 'SOFTlab · Dichroic Light Pavilion · 2023',
    promptText: 'Explore Halo (SOFTlab)',
    zone: 'art-walk',
    position: [haloAnchor[0], 2.6, haloAnchor[2]],
    mesh: haloGroup,
    radius: 15,
    modalType: 'art-detail',
    payloadId: 'art-halo',
  });
  interactables.push({
    id: 'art-halo-plaque',
    kind: 'art',
    label: 'Halo Plaque',
    subtitle: 'SOFTlab · 2023',
    promptText: 'Read Halo Artist Story',
    zone: 'art-walk',
    position: [haloAnchor[0] - 3.2, 0.95, haloAnchor[2] - 4.4],
    mesh: haloPlaque,
    radius: 10,
    modalType: 'art-detail',
    payloadId: 'art-halo',
  });

  // ============================================================================
  // 3. CURIOUS — MR. & MRS. FERGUSON ART ([-30, 0, 29.5])
  //    Life-size (~2.4m x 3.2m) California grizzly bear in >160,000 hammered
  //    edge-set copper pennies playfully prying up the corner of its angled stone plinth!
  // ============================================================================
  const curiousAnchor = SITE_ANCHORS.artCurious.position;
  const curiousGroup = new THREE.Group();
  curiousGroup.name = 'art-curious';
  curiousGroup.position.set(curiousAnchor[0], curiousAnchor[1], curiousAnchor[2]);
  curiousGroup.rotation.y = 0.42; // facing warmly toward plaza visitors arriving from Store & Entrance

  // Two-piece stone plinth: solid anchor base + playful pried/lifted corner slab!
  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c9c2b6',
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const plinthBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.46, 2.0)),
    plinthMat,
  );
  plinthBase.position.set(-0.1, 0.23, 0);
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  curiousGroup.add(plinthBase);

  // Lifted corner cap slab pried up playfully by the grizzly bear's front paws!
  const priedSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 0.14, 1.85)),
    plinthMat,
  );
  priedSlab.position.set(0.92, 0.59, 0.06);
  priedSlab.rotation.z = 0.22; // tilted upward at front-right corner
  priedSlab.rotation.x = -0.06;
  priedSlab.castShadow = true;
  priedSlab.receiveShadow = true;
  curiousGroup.add(priedSlab);

  // Subtle dark shadow void revealed beneath the pried slab
  const voidBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.2, 0.22, 1.5)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#2b2824', roughness: 0.95 })),
  );
  voidBox.position.set(0.86, 0.42, 0.04);
  curiousGroup.add(voidBox);

  // Hammered edge-set 160,000 copper-penny PBR material
  const pennyTex = texFactory.createCopperPennyTexture();
  const copperBearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#dc854e',
      map: pennyTex.map,
      roughnessMap: pennyTex.roughnessMap,
      bumpMap: pennyTex.bumpMap,
      bumpScale: 0.055,
      metalness: 0.88,
      roughness: 0.34,
      envMapIntensity: 1.35,
    }),
  );
  const darkBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3a2214',
      metalness: 0.78,
      roughness: 0.32,
    }),
  );

  // Sculpted California Grizzly Bear group standing atop the plinth & prying the corner
  const bear = new THREE.Group();
  bear.position.set(-0.15, 0.46, 0);

  const addOrganicPart = (
    radius: number,
    sx: number,
    sy: number,
    sz: number,
    px: number,
    py: number,
    pz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    mat: THREE.Material = copperBearMat,
  ) => {
    const geo = trackGeo(new THREE.SphereGeometry(radius, 22, 18));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bear.add(mesh);
    return mesh;
  };

  // Massive muscular barrel torso, belly & iconic California grizzly shoulder hump
  addOrganicPart(0.76, 1.35, 0.92, 0.82, -0.08, 1.18, 0.0, 0, 0, -0.14); // main torso
  addOrganicPart(0.62, 0.95, 0.96, 0.85, 0.48, 1.36, 0.0, 0, 0, -0.24); // grizzly shoulder hump!
  addOrganicPart(0.66, 0.98, 0.92, 0.84, -0.78, 1.06, 0.0, 0, 0, 0.12); // broad haunches/rump
  addOrganicPart(0.16, 0.85, 0.75, 0.8, -1.36, 1.02, 0.0); // stubby bear tail

  // Hind legs firmly planted on plinth
  for (const side of [-1, 1]) {
    const zOff = side * 0.42;
    addOrganicPart(0.32, 0.92, 1.48, 0.86, -0.82, 0.64, zOff, 0, 0, 0.12); // thigh
    addOrganicPart(0.24, 0.88, 1.25, 0.82, -0.92, 0.30, zOff, 0, 0, -0.14); // lower leg
    addOrganicPart(0.22, 1.48, 0.46, 0.96, -0.82, 0.10, zOff); // broad hind paw
  }

  // Thick muscular forelegs reaching forward & downward to pry up the corner slab!
  for (const side of [-1, 1]) {
    const zOff = side * 0.40;
    addOrganicPart(0.30, 0.88, 1.42, 0.86, 0.68, 0.92, zOff, 0, 0, -0.26); // upper arm
    addOrganicPart(0.23, 0.82, 1.32, 0.80, 0.98, 0.56, zOff, 0, 0, -0.42); // forearm
    addOrganicPart(0.22, 1.38, 0.48, 0.98, 1.26, 0.32 + (side > 0 ? 0.08 : 0.02), zOff * 0.9, 0, 0, 0.2); // front paw prying slab
    // Curved dark bronze grizzly claws
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.032, 0.16, 6)),
        darkBronzeMat,
      );
      claw.position.set(1.48, 0.30 + (side > 0 ? 0.08 : 0.02), zOff * 0.9 + c * 0.07);
      claw.rotation.z = -1.25;
      bear.add(claw);
    }
  }

  // Expressive thick neck & tilted inquisitive head peering under the lifted plinth corner!
  addOrganicPart(0.42, 1.05, 0.88, 0.88, 0.94, 1.22, 0.02, 0, 0, -0.45); // neck
  const headGroup = new THREE.Group();
  headGroup.position.set(1.26, 1.04, 0.04);
  headGroup.rotation.set(0.14, 0.16, -0.58); // curious downward peek tilt!

  const addHeadPart = (
    r: number,
    sx: number,
    sy: number,
    sz: number,
    px: number,
    py: number,
    pz: number,
    mat: THREE.Material = copperBearMat,
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 18, 14)), mat);
    m.scale.set(sx, sy, sz);
    m.position.set(px, py, pz);
    m.castShadow = true;
    headGroup.add(m);
  };

  addHeadPart(0.36, 1.12, 0.96, 1.04, 0, 0, 0); // cranium & shaggy cheeks
  addHeadPart(0.22, 1.35, 0.78, 0.78, 0.36, -0.06, 0); // tapered grizzly snout
  addHeadPart(0.085, 0.95, 0.78, 1.05, 0.62, -0.03, 0, darkBronzeMat); // copper-patina nose
  // Rounded grizzly ears
  addHeadPart(0.11, 0.65, 1.0, 0.9, -0.08, 0.32, 0.24);
  addHeadPart(0.11, 0.65, 1.0, 0.9, -0.08, 0.32, -0.24);
  // Curious dark gleaming eyes
  addHeadPart(0.04, 1, 1, 1, 0.25, 0.10, 0.18, darkBronzeMat);
  addHeadPart(0.04, 1, 1, 1, 0.25, 0.10, -0.18, darkBronzeMat);

  bear.add(headGroup);
  bakeGroupByMaterial(bear, trackGeo);
  curiousGroup.add(bear);
  group.add(curiousGroup);

  colliders.push({
    type: 'aabb',
    id: 'art-curious-col',
    minX: curiousAnchor[0] - 2.1,
    maxX: curiousAnchor[0] + 2.1,
    minY: 0,
    maxY: 2.6,
    minZ: curiousAnchor[2] - 1.7,
    maxZ: curiousAnchor[2] + 1.7,
    tag: 'art-curious',
  });

  const curiousPlaque = createArtPlaque({
    title: 'Curious',
    artist: 'Mr. & Mrs. Ferguson Art',
    year: '2023',
    subtitle: 'California grizzly bear surfaced by hand with over 160,000 real edge-set U.S. copper pennies.',
    pos: [curiousAnchor[0] + 2.5, 0, curiousAnchor[2] + 2.2],
    rotY: 0.72,
  });

  interactables.push({
    id: 'art-curious',
    kind: 'art',
    label: 'Curious',
    subtitle: 'Mr. & Mrs. Ferguson · 160,000 Copper Pennies',
    promptText: 'Explore Curious (Copper Penny Grizzly Bear)',
    zone: 'art-walk',
    position: [curiousAnchor[0], 1.6, curiousAnchor[2]],
    mesh: curiousGroup,
    radius: 12,
    modalType: 'art-detail',
    payloadId: 'art-curious',
  });
  interactables.push({
    id: 'art-curious-plaque',
    kind: 'art',
    label: 'Curious Plaque',
    subtitle: 'Mr. & Mrs. Ferguson Art · 2023',
    promptText: 'Read Curious Artist Story',
    zone: 'art-walk',
    position: [curiousAnchor[0] + 2.5, 0.95, curiousAnchor[2] + 2.2],
    mesh: curiousPlaque,
    radius: 10,
    modalType: 'art-detail',
    payloadId: 'art-curious',
  });

  // ============================================================================
  // 4. ROCKSPINNER — ZACHARY COFFIN ([-36, 0, 43])
  //    Multi-ton sculpted Sierra granite boulder on a brushed-steel ball-bearing
  //    cradle pedestal — INTERACTIVE REALISTIC SPIN PHYSICS!
  // ============================================================================
  const rockAnchor = SITE_ANCHORS.artRockspinner.position;
  const rockGroup = new THREE.Group();
  rockGroup.name = 'art-rockspinner';
  rockGroup.position.set(rockAnchor[0], rockAnchor[1], rockAnchor[2]);

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7a828c',
      metalness: 0.84,
      roughness: 0.30,
      envMapIntensity: 1.25,
    }),
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3d4249',
      metalness: 0.78,
      roughness: 0.38,
    }),
  );
  const chromeBallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f0f4f8',
      metalness: 0.98,
      roughness: 0.06,
      envMapIntensity: 1.6,
    }),
  );

  // Heavy industrial anchor flange & tapered pedestal drum
  const baseFlange = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.06, 1.12, 0.14, 32)),
    darkSteelMat,
  );
  baseFlange.position.y = 0.07;
  baseFlange.castShadow = true;
  baseFlange.receiveShadow = true;
  rockGroup.add(baseFlange);

  const pedDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 0.92, 0.78, 32)),
    brushedSteelMat,
  );
  pedDrum.position.y = 0.52;
  pedDrum.castShadow = true;
  pedDrum.receiveShadow = true;
  rockGroup.add(pedDrum);

  // Machined bearing lower raceway lip
  const lowerRace = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.72, 0.065, 12, 36)),
    darkSteelMat,
  );
  lowerRace.rotation.x = Math.PI / 2;
  lowerRace.position.y = 0.93;
  rockGroup.add(lowerRace);

  // Visible ring of 18 gleaming chrome ball bearings (rotates at 0.5x angular velocity!)
  const bearingRingGroup = new THREE.Group();
  bearingRingGroup.position.y = 0.99;
  const ballGeo = trackGeo(new THREE.SphereGeometry(0.062, 12, 10));
  for (let b = 0; b < 18; b++) {
    const a = (b / 18) * Math.PI * 2;
    const ball = new THREE.Mesh(ballGeo, chromeBallMat);
    ball.position.set(Math.cos(a) * 0.71, 0, Math.sin(a) * 0.71);
    bearingRingGroup.add(ball);
  }
  bakeGroupByMaterial(bearingRingGroup, trackGeo);
  rockGroup.add(bearingRingGroup);

  // Rotating cradle + multi-ton Sierra granite boulder assembly
  const boulderPivot = new THREE.Group();
  boulderPivot.position.y = 1.05;

  const upperCradle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.84, 0.72, 0.24, 32)),
    brushedSteelMat,
  );
  upperCradle.position.y = 0.12;
  upperCradle.castShadow = true;
  boulderPivot.add(upperCradle);

  // Sculpted natural faceted Sierra granite boulder (~2.45m wide x 2.05m tall)
  const boulderGeo = trackGeo(new THREE.IcosahedronGeometry(1.18, 4));
  const bPos = boulderGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const vx = bPos.getX(i);
    const vy = bPos.getY(i);
    const vz = bPos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;

    // Multi-octave natural rock planes & asymmetric geological facets
    const ridge1 = Math.sin(nx * 3.1 + ny * 2.2) * Math.cos(nz * 2.7) * 0.18;
    const ridge2 = Math.cos(nx * 5.4 - nz * 4.1 + ny * 1.8) * 0.085;
    const flatCleavage = Math.max(-0.14, Math.min(0.14, Math.sin(nx * 2.0 - ny * 3.4 + 0.8) * 0.16));
    const scaleR = 1.0 + ridge1 + ridge2 + flatCleavage;

    // Slightly wider horizontal boulder silhouette resting snugly in cradle
    bPos.setXYZ(i, vx * scaleR * 1.12, vy * scaleR * 0.90, vz * scaleR * 1.02);
  }
  boulderGeo.computeVertexNormals();

  const graniteTex = texFactory.createGraniteTexture();
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#b4aca0',
      map: graniteTex.map,
      roughnessMap: graniteTex.roughnessMap,
      bumpMap: graniteTex.bumpMap,
      bumpScale: 0.085,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const boulderMesh = new THREE.Mesh(boulderGeo, graniteMat);
  boulderMesh.position.y = 1.04;
  boulderMesh.castShadow = true;
  boulderMesh.receiveShadow = true;
  boulderPivot.add(boulderMesh);

  rockGroup.add(boulderPivot);
  group.add(rockGroup);

  colliders.push({
    type: 'cylinder',
    id: 'art-rockspinner-col',
    x: rockAnchor[0],
    z: rockAnchor[2],
    radius: 1.48,
    minY: 0,
    maxY: 3.3,
    tag: 'art-rockspinner',
  });

  // Rockspinner physics state
  let rockAngularVel = 0.0;
  let rockAngle = 0.35;
  let rockWobbleEnergy = 0.0;

  const spinRockspinner = (impulse = 4.2, showFeedbackToast = false) => {
    rockAngularVel = Math.min(8.8, rockAngularVel + impulse);
    rockWobbleEnergy = Math.min(1.0, rockWobbleEnergy + 0.55);
    useWorldStore.getState().markArtInspected('art-rockspinner');
    if (showFeedbackToast) {
      useWorldStore
        .getState()
        .showToast(
          'Rockspinner Spinning!',
          'Multi-ton Sierra granite gliding effortlessly on precision ball bearings. Click again to spin faster!',
        );
    }
  };

  const rockPlaque = createArtPlaque({
    title: 'Rockspinner',
    artist: 'Zachary Coffin',
    year: '2023',
    subtitle: 'Multi-ton natural granite boulder balanced on industrial ball bearings. Click the boulder to spin it!',
    pos: [rockAnchor[0] + 2.4, 0, rockAnchor[2] + 1.9],
    rotY: 0.78,
  });

  // Direct click on boulder spins immediately in front of the user without a blocking modal!
  interactables.push({
    id: 'art-rockspinner-spin',
    kind: 'info-kiosk',
    label: 'Rockspinner Granite Boulder',
    subtitle: 'Zachary Coffin · Interactive Spin Physics',
    promptText: 'Spin Rockspinner Boulder',
    zone: 'art-walk',
    position: [rockAnchor[0], 2.0, rockAnchor[2]],
    mesh: boulderPivot,
    radius: 11,
    onInteract: () => spinRockspinner(4.2, true),
  });
  // Plaque opens full artist story card AND imparts a spin!
  interactables.push({
    id: 'art-rockspinner',
    kind: 'art',
    label: 'Rockspinner',
    subtitle: 'Zachary Coffin · 2023',
    promptText: 'Explore Rockspinner Artist Story',
    zone: 'art-walk',
    position: [rockAnchor[0] + 2.4, 0.95, rockAnchor[2] + 1.9],
    mesh: rockPlaque,
    radius: 10,
    modalType: 'art-detail',
    payloadId: 'art-rockspinner',
    onInteract: () => spinRockspinner(4.6, false),
  });

  // ============================================================================
  // 5. QUANTUM MEDITATION II — JULIAN VOSS-ANDREAE ([16, 0, 48])
  //    ~2.8m seated cross-legged figure of 36 parallel thin vertical mirror-polished
  //    stainless steel slabs — looks solid from the side, optically vanishes straight-on!
  // ============================================================================
  const quantumAnchor = SITE_ANCHORS.artQuantum.position;
  const quantumGroup = new THREE.Group();
  quantumGroup.name = 'art-quantum-meditation';
  quantumGroup.position.set(quantumAnchor[0], quantumAnchor[1], quantumAnchor[2]);

  // Low honed charcoal-granite plinth
  const qPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3b3f46',
      roughness: 0.42,
      metalness: 0.16,
    }),
  );
  const qPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.86, 0.36, 2.06)),
    qPlinthMat,
  );
  qPlinth.position.y = 0.18;
  qPlinth.castShadow = true;
  qPlinth.receiveShadow = true;
  quantumGroup.add(qPlinth);

  // Mirror-polished stainless steel slabs (true real-world wave-front optics!)
  const mirrorSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f2f6fc',
      metalness: 0.98,
      roughness: 0.05,
      envMapIntensity: 1.55,
    }),
  );

  // Two ultra-slim horizontal base tension rails + 36 slabs baked into 1 single mirror-steel mesh!
  const quantumSlabsGroup = new THREE.Group();
  for (const rz of [-0.36, 0.36]) {
    const rail = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 2.24, 8)),
      mirrorSteelMat,
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.38, rz);
    quantumSlabsGroup.add(rail);
  }

  const slabCount = 36;
  const spanX = 2.12; // -1.06m to +1.06m
  const slabThickness = 0.011; // 11mm thin mirror steel slabs with ~49mm clear air gaps!

  for (let i = 0; i < slabCount; i++) {
    const x = -spanX * 0.5 + (i / (slabCount - 1)) * spanX;
    const slabGeo = buildQuantumSlabGeometry(x, slabThickness);
    if (!slabGeo) continue;
    trackGeo(slabGeo);
    const slab = new THREE.Mesh(slabGeo, mirrorSteelMat);
    slab.position.set(x, 0.36, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    quantumSlabsGroup.add(slab);
  }
  bakeGroupByMaterial(quantumSlabsGroup, trackGeo);
  quantumGroup.add(quantumSlabsGroup);

  group.add(quantumGroup);

  colliders.push({
    type: 'aabb',
    id: 'art-quantum-col',
    minX: quantumAnchor[0] - 1.52,
    maxX: quantumAnchor[0] + 1.52,
    minY: 0,
    maxY: 2.9,
    minZ: quantumAnchor[2] - 1.12,
    maxZ: quantumAnchor[2] + 1.12,
    tag: 'art-quantum-meditation',
  });

  const quantumPlaque = createArtPlaque({
    title: 'Quantum Meditation II',
    artist: 'Julian Voss-Andreae',
    year: '2023',
    subtitle: '36 parallel mirror-polished steel slabs. Walk straight north/south to watch the figure vanish!',
    pos: [quantumAnchor[0] - 2.4, 0, quantumAnchor[2] - 2.3],
    rotY: -0.68,
  });

  interactables.push({
    id: 'art-quantum-meditation',
    kind: 'art',
    label: 'Quantum Meditation II',
    subtitle: 'Julian Voss-Andreae · Sliced Mirror-Steel Sculpture',
    promptText: 'Explore Quantum Meditation II',
    zone: 'art-walk',
    position: [quantumAnchor[0], 1.65, quantumAnchor[2]],
    mesh: quantumGroup,
    radius: 13,
    modalType: 'art-detail',
    payloadId: 'art-quantum-meditation',
  });
  interactables.push({
    id: 'art-quantum-plaque',
    kind: 'art',
    label: 'Quantum Meditation II Plaque',
    subtitle: 'Julian Voss-Andreae · 2023',
    promptText: 'Read Quantum Meditation II Story',
    zone: 'art-walk',
    position: [quantumAnchor[0] - 2.4, 0.95, quantumAnchor[2] - 2.3],
    mesh: quantumPlaque,
    radius: 10,
    modalType: 'art-detail',
    payloadId: 'art-quantum-meditation',
  });

  // ============================================================================
  // 6. GO — HOU DE SOUSA ([34, 0, 29.5])
  //    Photo-accurate curved hemispherical white powder-coated tubular steel
  //    diagonal lattice dome pavilion with wide SW walk-in arch, curved segmented
  //    concrete foundation curb, circular white base plates, and ~285 beveled B&W
  //    flippable Go discs casting crisp circular polka-dot shadows!
  // ============================================================================
  const goAnchor = SITE_ANCHORS.artGo.position;
  const goGroup = new THREE.Group();
  goGroup.name = 'art-go';
  goGroup.position.set(goAnchor[0], goAnchor[1], goAnchor[2]);

  // Wide arched walk-in entrance facing South-West toward the plaza walkway & The Orb
  const goArchCenter = 2.42;
  const goLayout = buildGoDomeLayout(goArchCenter);

  const goSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f1f3f5',
      metalness: 0.28,
      roughness: 0.32,
      envMapIntensity: 1.05,
    }),
  );
  const goCurbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d3d7da',
      roughness: 0.84,
      metalness: 0.03,
    }),
  );

  // Static structural group: white tubular steel lattice + base ring + arch rib + base plates + segmented concrete curb
  const goStaticGroup = new THREE.Group();

  // 6A. Low curved segmented pale-concrete foundation curb ring (open at the SW walk-in arch!)
  const curbSegCount = 6;
  const nonArchStart = goLayout.archCenter + goLayout.archHalfAngle;
  const nonArchSpan = Math.PI * 2 - goLayout.archHalfAngle * 2;
  const curbInnerR = goLayout.domeRadius - 0.21;
  const curbOuterR = goLayout.domeRadius + 0.25;
  const curbMidR = (curbInnerR + curbOuterR) * 0.5;
  const curbHalfW = (curbOuterR - curbInnerR) * 0.5;
  const curbJointGap = 0.022;

  for (let s = 0; s < curbSegCount; s++) {
    const a0 = nonArchStart + (s / curbSegCount) * nonArchSpan + (s === 0 ? 0.0 : curbJointGap * 0.5);
    const a1 =
      nonArchStart +
      ((s + 1) / curbSegCount) * nonArchSpan -
      (s === curbSegCount - 1 ? 0.0 : curbJointGap * 0.5);

    const shape = new THREE.Shape();
    const arcSteps = 14;
    for (let i = 0; i <= arcSteps; i++) {
      const a = a0 + (i / arcSteps) * (a1 - a0);
      const px = Math.cos(a) * curbOuterR;
      const py = -Math.sin(a) * curbOuterR;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    for (let i = arcSteps; i >= 0; i--) {
      const a = a0 + (i / arcSteps) * (a1 - a0);
      const px = Math.cos(a) * curbInnerR;
      const py = -Math.sin(a) * curbInnerR;
      shape.lineTo(px, py);
    }
    shape.closePath();

    const segGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.092,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 2,
      }),
    );
    segGeo.rotateX(-Math.PI / 2);
    const segMesh = new THREE.Mesh(segGeo, goCurbMat);
    segMesh.position.y = 0.008;
    segMesh.castShadow = true;
    segMesh.receiveShadow = true;
    goStaticGroup.add(segMesh);

    // Smooth rounded pill end-caps at the entrance terminals & precast joints (matching Photo 5!)
    for (const endA of [a0, a1]) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(curbHalfW * 0.96, curbHalfW * 1.03, 0.114, 14)),
        goCurbMat,
      );
      cap.position.set(Math.cos(endA) * curbMidR, 0.062, Math.sin(endA) * curbMidR);
      cap.castShadow = true;
      cap.receiveShadow = true;
      goStaticGroup.add(cap);
    }
  }

  // 6B. Circular white powder-coated steel base plates & short standoffs bolted atop the concrete curb
  const basePlateGeo = trackGeo(new THREE.CylinderGeometry(0.132, 0.138, 0.018, 16));
  const standoffGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.08, 8));
  for (const ang of goLayout.basePlateAngles) {
    const px = Math.cos(ang) * goLayout.domeRadius;
    const pz = Math.sin(ang) * goLayout.domeRadius;

    const plate = new THREE.Mesh(basePlateGeo, goSteelMat);
    plate.position.set(px, 0.122, pz);
    plate.castShadow = true;
    plate.receiveShadow = true;
    goStaticGroup.add(plate);

    const stand = new THREE.Mesh(standoffGeo, goSteelMat);
    stand.position.set(px, 0.155, pz);
    stand.castShadow = true;
    goStaticGroup.add(stand);
  }

  // 6C. Crisp white powder-coated tubular steel diagonal grid-shell lattice, spindles, base ring & arch rib
  for (const [p1, p2, rad] of goLayout.struts) {
    addTubeSegment(goStaticGroup, p1, p2, rad, goSteelMat, trackGeo, 7);
  }

  // Bake all static lattice tubes, base plates, and concrete curb blocks into 2 lean draw calls!
  bakeGroupByMaterial(goStaticGroup, trackGeo);
  goGroup.add(goStaticGroup);

  // 6D. ~285 Instanced two-sided beveled circular matte-black / matte-white Go discs (2 draw calls!)
  const totalDiscs = goLayout.discs.length;
  const discRadius = 0.135;
  // Slightly tapered cylinder creates an authentic beveled rim edge on each half-disc (thickness 0.014 each -> 0.028m total!)
  const halfDiscGeo = trackGeo(new THREE.CylinderGeometry(discRadius * 0.91, discRadius, 0.014, 18));
  halfDiscGeo.rotateX(Math.PI / 2); // outer beveled face points along +Z

  const goWhiteTex = trackTex(createGoDomeDiscTexture(true));
  const goBlackTex = trackTex(createGoDomeDiscTexture(false));

  const whiteFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: goWhiteTex,
      color: '#f8f8f6',
      roughness: 0.46,
      metalness: 0.04,
    }),
  );
  const blackFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: goBlackTex,
      color: '#34373c',
      roughness: 0.44,
      metalness: 0.08,
    }),
  );

  const whiteDiscsInst = new THREE.InstancedMesh(halfDiscGeo, whiteFaceMat, totalDiscs);
  const blackDiscsInst = new THREE.InstancedMesh(halfDiscGeo, blackFaceMat, totalDiscs);
  whiteDiscsInst.castShadow = true;
  blackDiscsInst.castShadow = true;
  whiteDiscsInst.receiveShadow = true;
  blackDiscsInst.receiveShadow = true;

  const goInteractiveGroup = new THREE.Group();
  goInteractiveGroup.add(whiteDiscsInst, blackDiscsInst);
  goGroup.add(goInteractiveGroup);

  // Per-disc animation state (zero per-frame allocations!)
  const discStartAngle = new Float32Array(totalDiscs);
  const discTargetAngle = new Float32Array(totalDiscs);
  const discCurrentAngle = new Float32Array(totalDiscs);
  const discDelay = new Float32Array(totalDiscs);
  const discAnimTime = new Float32Array(totalDiscs);
  let goAnimating = false;
  let goWaveMode = 0;

  for (let i = 0; i < totalDiscs; i++) {
    const d = goLayout.discs[i];
    const initialAngle = (d.startsWhite ? 0 : Math.PI) + d.restTilt;
    discStartAngle[i] = initialAngle;
    discTargetAngle[i] = initialAngle;
    discCurrentAngle[i] = initialAngle;
    discDelay[i] = 0;
    discAnimTime[i] = 1;
  }

  // Pre-allocated temp transform objects for fast curved-dome tangent-axis flips
  const tmpPos = new THREE.Vector3();
  const tmpNormal = new THREE.Vector3();
  const tmpFlipQuat = new THREE.Quaternion();
  const tmpQuatWhite = new THREE.Quaternion();
  const tmpQuatBlack = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpMat = new THREE.Matrix4();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const flipPiX = new THREE.Quaternion().setFromAxisAngle(xAxis, Math.PI);

  const syncAllGoDiscs = () => {
    for (let i = 0; i < totalDiscs; i++) {
      const node = goLayout.discs[i];
      const ang = discCurrentAngle[i];

      // Rotate smoothly around the disc's local tangent spindle axis (+X in baseQuat space!)
      tmpFlipQuat.setFromAxisAngle(xAxis, ang);
      tmpQuatWhite.copy(node.baseQuat).multiply(tmpFlipQuat);
      tmpQuatBlack.copy(tmpQuatWhite).multiply(flipPiX);

      // Offset white half +0.007 and black half -0.007 along the disc's current flipped normal
      tmpNormal.set(0, 0, 1).applyQuaternion(tmpQuatWhite);

      tmpPos.copy(node.pos).addScaledVector(tmpNormal, 0.007);
      tmpMat.compose(tmpPos, tmpQuatWhite, tmpScale);
      whiteDiscsInst.setMatrixAt(i, tmpMat);

      tmpPos.copy(node.pos).addScaledVector(tmpNormal, -0.007);
      tmpMat.compose(tmpPos, tmpQuatBlack, tmpScale);
      blackDiscsInst.setMatrixAt(i, tmpMat);
    }
    whiteDiscsInst.instanceMatrix.needsUpdate = true;
    blackDiscsInst.instanceMatrix.needsUpdate = true;
  };
  syncAllGoDiscs();

  const triggerGoRipple = (showFeedbackToast = false) => {
    const mode = goWaveMode % 3;
    goWaveMode += 1;

    for (let i = 0; i < totalDiscs; i++) {
      const node = goLayout.discs[i];
      discStartAngle[i] = discCurrentAngle[i];
      // Snap cleanly to opposite flat black/white face (removing any small initial restTilt)
      const snappedNext = Math.round(discCurrentAngle[i] / Math.PI) * Math.PI + Math.PI;
      discTargetAngle[i] = snappedNext;
      discAnimTime[i] = 0;

      if (mode === 0) {
        // Crown-to-base cascading dome ripple radiating from summit!
        discDelay[i] = node.phi * 0.58;
      } else if (mode === 1) {
        // Sweeping azimuthal wave circling around the curved dome from the walk-in arch!
        const relA =
          ((node.theta - (goLayout.archCenter + goLayout.archHalfAngle)) % (Math.PI * 2) +
            Math.PI * 2) %
          (Math.PI * 2);
        discDelay[i] = relA * 0.22 + node.phi * 0.14;
      } else {
        // Helical diagonal spiral sweeping up and around the diagrid!
        const spiralPhase =
          (((node.theta + node.phi * 1.4) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        discDelay[i] = spiralPhase * 0.18;
      }
    }
    goAnimating = true;
    useWorldStore.getState().markArtInspected('art-go');
    if (showFeedbackToast) {
      useWorldStore
        .getState()
        .showToast(
          'Go · Lattice Dome Discs Flipping!',
          'Watch hundreds of black-and-white discs ripple across Hou de Sousa’s curved white-steel dome.',
        );
    }
  };

  // 6E. Crisp daytime sun-projected geodesic polka-dot + lattice shadow over the hex pavers (Photo 6!)
  const goShadowSpan = 9.1;
  const goShadowTex = trackTex(createGoSunShadowTexture(goLayout, goShadowSpan));
  const goShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: goShadowTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  const goGroundShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(goShadowSpan, goShadowSpan)),
    goShadowMat,
  );
  goGroundShadow.rotation.x = -Math.PI / 2;
  goGroundShadow.position.y = 0.009;
  goGroup.add(goGroundShadow);

  group.add(goGroup);

  // Segmented curved ring colliders ONLY around the non-arch dome rim —
  // leaves the wide SW walk-in arch (~3.5m wide) & dome interior 100% open and walkable!
  const goColliderCount = 15;
  for (let i = 0; i < goColliderCount; i++) {
    const frac = (i + 0.5) / goColliderCount;
    const ang = nonArchStart + frac * nonArchSpan;
    colliders.push({
      type: 'cylinder',
      id: `art-go-rim-${i}`,
      x: goAnchor[0] + Math.cos(ang) * goLayout.domeRadius,
      z: goAnchor[2] + Math.sin(ang) * goLayout.domeRadius,
      radius: 0.34,
      minY: 0,
      maxY: 2.4,
      tag: 'art-go',
    });
  }

  const goPlaque = createArtPlaque({
    title: 'Go',
    artist: 'Hou de Sousa',
    year: '2023',
    subtitle:
      'Walk-in white-steel geodesic lattice dome of flippable black-and-white Go discs. Step inside & click to flip!',
    pos: [goAnchor[0] - 3.85, 0, goAnchor[2] + 0.5],
    rotY: -0.78,
  });

  interactables.push({
    id: 'art-go-flip',
    kind: 'info-kiosk',
    label: 'Go Interactive Lattice Dome',
    subtitle: 'Hou de Sousa · Walk-In Flippable Go Discs',
    promptText: 'Flip Go Discs Across Dome',
    zone: 'art-walk',
    position: [goAnchor[0], 1.55, goAnchor[2]],
    mesh: goGroup,
    radius: 12,
    onInteract: () => triggerGoRipple(true),
  });
  interactables.push({
    id: 'art-go',
    kind: 'art',
    label: 'Go',
    subtitle: 'Hou de Sousa · 2023',
    promptText: 'Explore Go Artist Story',
    zone: 'art-walk',
    position: [goAnchor[0] - 3.85, 0.95, goAnchor[2] + 0.5],
    mesh: goPlaque,
    radius: 10,
    modalType: 'art-detail',
    payloadId: 'art-go',
    onInteract: () => triggerGoRipple(false),
  });

  // ============================================================================
  // INTER-MODULE ART ACTION SYNC (store.artActionNonce + window gve:art-action)
  // ============================================================================
  const lastNonces: Record<string, number> = {
    'art-rockspinner': 0,
    rockspinner: 0,
    'art-go': 0,
    go: 0,
  };

  const onWindowArtAction = (ev: Event) => {
    const detail = (ev as CustomEvent<{ artId?: string; action?: string }>).detail;
    if (!detail) return;
    if (
      detail.action === 'spin' ||
      detail.artId === 'art-rockspinner' ||
      detail.artId === 'rockspinner'
    ) {
      spinRockspinner(5.2, true);
    } else if (
      detail.action === 'flip' ||
      detail.artId === 'art-go' ||
      detail.artId === 'go'
    ) {
      triggerGoRipple(true);
    }
  };
  window.addEventListener('gve:art-action', onWindowArtAction);

  // ============================================================================
  // DYNAMIC UPDATE LOOP (ZERO GARBAGE ALLOCATIONS!)
  // ============================================================================
  let nightBlend = 0;
  let graphicsQuality: GraphicsQuality = ctx.getGraphicsQuality();
  const dayColor = new THREE.Color('#fff5db');
  const sunsetColor = new THREE.Color('#f472b6');
  const nightColorA = new THREE.Color('#3b82f6');
  const nightColorB = new THREE.Color('#9333ea');
  const nightColorC = new THREE.Color('#ec4899');
  const workColor = new THREE.Color();

  const targetNightForTime = (t: TimeOfDay): number => {
    switch (t) {
      case 'morning':
        return 0.08;
      case 'afternoon':
        return 0.0;
      case 'golden-hour':
        return 0.36;
      case 'sunset':
        return 0.76;
      case 'night':
        return 1.0;
    }
  };

  const update = (dt: number, elapsed: number, timeOfDay: TimeOfDay) => {
    // 1. Poll store.artActionNonce for modal-triggered Spin / Flip buttons
    const nonces = useWorldStore.getState().artActionNonce;
    for (const key of ['art-rockspinner', 'rockspinner']) {
      const n = nonces[key] ?? 0;
      if (n !== lastNonces[key]) {
        lastNonces[key] = n;
        spinRockspinner(5.2, false);
      }
    }
    for (const key of ['art-go', 'go']) {
      const n = nonces[key] ?? 0;
      if (n !== lastNonces[key]) {
        lastNonces[key] = n;
        triggerGoRipple(false);
      }
    }

    // 2. Smooth dusk/night glow blending for The Orb & Halo
    const targetNight = targetNightForTime(timeOfDay);
    nightBlend += (targetNight - nightBlend) * Math.min(1, dt * 3.0);

    // *The Orb* warm sculptural lantern glow at golden-hour / sunset / night
    const orbPulse = 1.0 + Math.sin(elapsed * 1.4) * 0.08;
    orbMat.emissiveIntensity = nightBlend * 0.34 * orbPulse;
    orbLuminaireMat.emissiveIntensity = 0.08 + nightBlend * 4.5 * orbPulse;
    orbGlowConeMat.opacity = nightBlend * 0.34 * orbPulse;
    orbPointLight.intensity = graphicsQuality === 'low' ? 0 : nightBlend * 28.0 * orbPulse;
    orbCrownLight.intensity = graphicsQuality === 'low' ? 0 : nightBlend * 16.0 * orbPulse;

    // Fade crisp daytime sun-projected ground shadows on *Go* & *The Orb* smoothly out at dusk/night
    const dayShadowFactor = Math.max(0, 1.0 - nightBlend * 1.55);
    goShadowMat.opacity = 0.92 * dayShadowFactor;
    goGroundShadow.visible = dayShadowFactor > 0.01;
    orbShadowMat.opacity = 0.88 * dayShadowFactor;
    orbGroundShadow.visible = dayShadowFactor > 0.01;

    // *Halo* dynamic dichroic daylight (amber/gold/emerald) -> dusk/night LED shift (electric blue/violet/magenta)
    const ledCycle = 0.5 + 0.5 * Math.sin(elapsed * 0.85);
    const ledCycle2 = 0.5 + 0.5 * Math.sin(elapsed * 0.55 + 1.8);
    if (nightBlend < 0.35) {
      // Bright California daylight: warm solar iridescence + subtle emerald/amber shimmer
      workColor.copy(dayColor).lerp(sunsetColor, nightBlend * 1.4);
      dichroicMat.color.copy(workColor);
      dichroicMat.emissive.set('#f59e0b');
      dichroicMat.emissiveIntensity = 0.08 + 0.05 * ledCycle;
      haloLedMat.color.set('#fbbf24');
      haloLedMat.opacity = 0.22 + nightBlend * 0.5;
      haloLight.color.set('#fde68a');
      haloLight.intensity = graphicsQuality === 'low' ? 0 : 1.0 + nightBlend * 4.0;
    } else {
      // Sunset -> Nighttime: luminous electric sapphire blue, ultraviolet & magenta LED pulse!
      const nightFactor = (nightBlend - 0.35) / 0.65;
      workColor.copy(nightColorA).lerp(nightColorB, ledCycle).lerp(nightColorC, ledCycle2 * 0.45);
      dichroicMat.color.copy(dayColor).lerp(workColor, nightFactor * 0.82);
      dichroicMat.emissive.copy(workColor);
      dichroicMat.emissiveIntensity = 0.22 + nightFactor * (1.25 + 0.32 * ledCycle);
      haloLedMat.color.copy(workColor);
      haloLedMat.opacity = 0.55 + nightFactor * 0.42;
      haloLight.color.copy(workColor);
      haloLight.intensity = graphicsQuality === 'low' ? 0 : 3.5 + nightFactor * 11.5;
    }

    // 3. *Rockspinner* realistic angular momentum + exponential bearing friction damping
    if (rockAngularVel > 0.002) {
      rockAngle += rockAngularVel * dt;
      boulderPivot.rotation.y = rockAngle;
      // Planetary ball-bearing kinematics: balls orbit at half the upper race angular speed!
      bearingRingGroup.rotation.y = rockAngle * 0.5;

      // Subtle micro-gyroscopic settle wobble
      if (rockWobbleEnergy > 0.002) {
        const wob = Math.sin(elapsed * 9.5) * 0.014 * rockWobbleEnergy;
        boulderPivot.rotation.x = wob;
        boulderPivot.rotation.z = Math.cos(elapsed * 8.2) * 0.012 * rockWobbleEnergy;
        rockWobbleEnergy *= Math.exp(-1.2 * dt);
      } else {
        boulderPivot.rotation.x = 0;
        boulderPivot.rotation.z = 0;
      }

      rockAngularVel *= Math.exp(-0.29 * dt);
      if (rockAngularVel < 0.002) {
        rockAngularVel = 0;
      }
    }

    // 4. *Go* 600-disc ripple flip wave animation
    if (goAnimating) {
      let anyActive = false;
      const flipDuration = 0.58;

      for (let i = 0; i < totalDiscs; i++) {
        if (discDelay[i] > 0) {
          discDelay[i] = Math.max(0, discDelay[i] - dt);
          anyActive = true;
          continue;
        }
        if (discAnimTime[i] < 1) {
          discAnimTime[i] = Math.min(1, discAnimTime[i] + dt / flipDuration);
          const t = discAnimTime[i];
          // Smooth cubic ease with tiny playful mechanical spring settle
          const ease =
            t < 1
              ? 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI * 2) * 0.04 * (1 - t)
              : 1;
          discCurrentAngle[i] =
            discStartAngle[i] + (discTargetAngle[i] - discStartAngle[i]) * ease;
          if (t < 1) anyActive = true;
        }
      }

      syncAllGoDiscs();
      if (!anyActive) {
        goAnimating = false;
      }
    }
  };

  const setGraphicsQuality = (quality: GraphicsQuality) => {
    graphicsQuality = quality;
  };

  const dispose = () => {
    window.removeEventListener('gve:art-action', onWindowArtAction);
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
