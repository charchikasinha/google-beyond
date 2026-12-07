import * as THREE from 'three';
import type { Interactable, SceneModuleContext, TimeOfDay } from '../../types/world';
import { PINWHEEL_ANCHORS } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';

export interface PinwheelsResult {
  group: THREE.Group;
  interactables: Interactable[];
  update: (dt: number, elapsed: number, timeOfDay: TimeOfDay) => void;
  dispose: () => void;
}

const GOOGLE_BLADE_COLORS = [
  '#34A853', // Google Green
  '#4285F4', // Google Blue
  '#EA4335', // Google Red
  '#FBBC04', // Google Yellow
] as const;

/**
 * Builds a single thickened 3D curved triangular pinwheel outer sail wing
 * (unit radius = 1.0, sits cleanly in quadrant 0 and rotated by k * PI/2 for all 4 blades).
 * Designed directly from Photo 4's real Gradient Canopy kinetic pinwheels.
 */
function createOuterSailGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Parametric curved triangular sail lofted from hub root out to swept outer corner tip
  // u in [0, 1]: radial from hub to outer perimeter; v in [0, 1]: across blade width
  const segU = 10;
  const segV = 8;
  const halfThick = 0.022;

  const evalMidPoint = (u: number, v: number): THREE.Vector3 => {
    // Leading straight-ish radial edge (v=0) sweeps out toward (0.98, 0.24)
    // Trailing swept corner tip (v=1) flares dramatically up to (0.38, 1.02)
    const pLeadX = 0.08 + u * 0.88;
    const pLeadY = 0.04 + u * 0.14;

    const pTrailX = 0.04 + u * 0.22;
    const pTrailY = 0.10 + u * 0.96;

    // Slight convex curve along outer edge (u near 1) for authentic crisp folded wing silhouette
    const edgeBow = Math.sin(v * Math.PI) * 0.10 * u * u;

    const x = pLeadX * (1 - v) + pTrailX * v + edgeBow * 0.65;
    const y = pLeadY * (1 - v) + pTrailY * v + edgeBow * 0.65;

    // Subtle 3D sculptural twist & cup depth catching bright California sky reflections
    const z = -0.04 - 0.14 * u * (1 - v * 0.65) + 0.08 * Math.sin(v * Math.PI) * u;
    return new THREE.Vector3(x, y, z);
  };

  const cols = segV + 1;
  const rows = segU + 1;

  // Front & back surfaces of thickened wing
  const frontPts: THREE.Vector3[] = [];
  const backPts: THREE.Vector3[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const p = evalMidPoint(u, v);
      frontPts.push(new THREE.Vector3(p.x, p.y, p.z + halfThick));
      backPts.push(new THREE.Vector3(p.x, p.y, p.z - halfThick));
    }
  }

  // Push front vertices [0 .. rows*cols - 1]
  for (let i = 0; i < frontPts.length; i++) {
    const p = frontPts[i];
    positions.push(p.x, p.y, p.z);
    uvs.push((i % cols) / segV, Math.floor(i / cols) / segU);
  }
  const backOffset = frontPts.length;
  // Push back vertices
  for (let i = 0; i < backPts.length; i++) {
    const p = backPts[i];
    positions.push(p.x, p.y, p.z);
    uvs.push((i % cols) / segV, Math.floor(i / cols) / segU);
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * cols + iv;
      const b = a + 1;
      const c = (iu + 1) * cols + iv;
      const d = c + 1;
      // Front face (+Z)
      indices.push(a, c, b, b, c, d);
      // Back face (-Z)
      indices.push(backOffset + a, backOffset + b, backOffset + c, backOffset + b, backOffset + d, backOffset + c);
    }
  }

  // Stitch outer perimeter rim so blade has solid crisp architectural edges from every side view
  const stitchEdge = (ringIndices: number[]) => {
    for (let i = 0; i < ringIndices.length - 1; i++) {
      const i0 = ringIndices[i];
      const i1 = ringIndices[i + 1];
      const f0 = i0;
      const f1 = i1;
      const b0 = backOffset + i0;
      const b1 = backOffset + i1;
      indices.push(f0, b0, b1, f0, b1, f1);
    }
  };

  // Outer tip edge (iu = segU), leading edge (iv = 0), trailing edge (iv = segV)
  const outerEdge: number[] = [];
  for (let iv = 0; iv <= segV; iv++) outerEdge.push(segU * cols + iv);
  stitchEdge(outerEdge);

  const leadEdge: number[] = [];
  for (let iu = 0; iu <= segU; iu++) leadEdge.push(iu * cols);
  stitchEdge(leadEdge.reverse());

  const trailEdge: number[] = [];
  for (let iu = 0; iu <= segU; iu++) trailEdge.push(iu * cols + segV);
  stitchEdge(trailEdge);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds the unmistakable sculptural 3D curled/folded WHITE inner paper loop
 * arching forward from the colored sail's edge and tucking neatly into the central white hub!
 * (Exact structural match to the folded white center curls in Photo 4!)
 */
function createWhiteInnerCurlGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // u in [0, 1]: along the sweeping curled loop from outer sail fold (u=0) -> arch crest (u=0.5) -> hub pin (u=1)
  // v in [0, 1]: ribbon width from inner center spine to outer curved rim
  const segU = 16;
  const segV = 6;
  const halfThick = 0.018;

  const evalCurlCenter = (u: number, v: number): THREE.Vector3 => {
    // Cubic Bezier curve in 3D sweeping from the outer sail fold forward (+Z) and curling cleanly into hub (0, 0, +0.23)
    const t = u;
    const mt = 1 - t;

    // Control points shift slightly across v to give the folded white petal its sculptural tapered fan width
    const p0x = 0.64 * (1 - v * 0.55) + 0.14 * v;
    const p0y = 0.12 + v * 0.42;
    const p0z = -0.05;

    const p1x = 0.56 * (1 - v * 0.35) + 0.08;
    const p1y = 0.36 + v * 0.24;
    const p1z = 0.24 + v * 0.05;

    const p2x = 0.20 * (1 - v * 0.45);
    const p2y = 0.26 + v * 0.14;
    const p2z = 0.35 + v * 0.03;

    const p3x = 0.02 + v * 0.04;
    const p3y = 0.03 + v * 0.05;
    const p3z = 0.22;

    const w0 = mt * mt * mt;
    const w1 = 3 * mt * mt * t;
    const w2 = 3 * mt * t * t;
    const w3 = t * t * t;

    return new THREE.Vector3(
      w0 * p0x + w1 * p1x + w2 * p2x + w3 * p3x,
      w0 * p0y + w1 * p1y + w2 * p2y + w3 * p3y,
      w0 * p0z + w1 * p1z + w2 * p2z + w3 * p3z,
    );
  };

  const cols = segV + 1;
  const midPts: THREE.Vector3[] = [];
  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      midPts.push(evalCurlCenter(u, v));
    }
  }

  // Compute approximate smooth surface normals to offset front & back faces cleanly
  const normals: THREE.Vector3[] = new Array(midPts.length);
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  for (let iu = 0; iu <= segU; iu++) {
    for (let iv = 0; iv <= segV; iv++) {
      const idx = iu * cols + iv;
      const uPrev = Math.max(0, iu - 1) * cols + iv;
      const uNext = Math.min(segU, iu + 1) * cols + iv;
      const vPrev = iu * cols + Math.max(0, iv - 1);
      const vNext = iu * cols + Math.min(segV, iv + 1);
      du.subVectors(midPts[uNext], midPts[uPrev]);
      dv.subVectors(midPts[vNext], midPts[vPrev]);
      const n = new THREE.Vector3().crossVectors(dv, du);
      if (n.lengthSq() < 1e-6) n.set(0, 0, 1);
      else n.normalize();
      normals[idx] = n;
    }
  }

  // Front & back vertices
  for (let i = 0; i < midPts.length; i++) {
    const p = midPts[i];
    const n = normals[i];
    positions.push(p.x + n.x * halfThick, p.y + n.y * halfThick, p.z + n.z * halfThick);
    uvs.push((i % cols) / segV, Math.floor(i / cols) / segU);
  }
  const backOff = midPts.length;
  for (let i = 0; i < midPts.length; i++) {
    const p = midPts[i];
    const n = normals[i];
    positions.push(p.x - n.x * halfThick, p.y - n.y * halfThick, p.z - n.z * halfThick);
    uvs.push((i % cols) / segV, Math.floor(i / cols) / segU);
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * cols + iv;
      const b = a + 1;
      const c = (iu + 1) * cols + iv;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
      indices.push(backOff + a, backOff + c, backOff + b, backOff + b, backOff + c, backOff + d);
    }
  }

  // Stitch the visible side edges of the folded white ribbon
  const stitch = (ring: number[]) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const i0 = ring[i];
      const i1 = ring[i + 1];
      indices.push(i0, backOff + i0, backOff + i1, i0, backOff + i1, i1);
    }
  };
  const side0: number[] = [];
  const side1: number[] = [];
  for (let iu = 0; iu <= segU; iu++) {
    side0.push(iu * cols);
    side1.push(iu * cols + segV);
  }
  stitch(side0);
  stitch(side1.reverse());

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

interface PinwheelRuntime {
  id: string;
  label: string;
  rotor: THREE.Group;
  baseSpeed: number;
  burstSpeed: number;
  phase: number;
  direction: number;
}

/**
 * Builds the 3 iconic giant spinning Google-colored kinetic pinwheel sculptures
 * mounted along the elevated concrete terrace in front of Google Store (Photo 4!).
 * - Anchored cleanly at `PINWHEEL_ANCHORS` (`y = TERRACE_Y = 0.96m`)
 * - Sleek tapered white powder-coated steel poles with circular bolted base flanges
 * - Sculptural 3D 4-blade pinwheel heads (~3.1m diameter) featuring vivid glossy
 *   Google Blue, Green, Yellow & Red wings + 3D folded white inner paper curls + white hub cap
 * - Gentle breeze-modulated spinning in `update(dt, elapsed)` + clickable spin-burst & toast!
 */
export function buildGooglePinwheels(ctx: SceneModuleContext): PinwheelsResult {
  const group = new THREE.Group();
  group.name = 'google-kinetic-pinwheels';
  const disposables: Array<{ dispose: () => void }> = [];
  const interactables: Interactable[] = [];
  const runtimes: PinwheelRuntime[] = [];

  // Shared geometries across all 3 pinwheels
  const outerSailGeo = createOuterSailGeometry();
  const whiteCurlGeo = createWhiteInnerCurlGeometry();
  const baseFlangeGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.09, 24);
  const baseCollarGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.16, 20);
  const axleBarrelGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.86, 20);
  axleBarrelGeo.rotateX(Math.PI * 0.5);
  const axleEndCapGeo = new THREE.SphereGeometry(0.20, 16, 12);
  const centerHubGeo = new THREE.CylinderGeometry(0.19, 0.21, 0.14, 24);
  centerHubGeo.rotateX(Math.PI * 0.5);
  const centerCapDomeGeo = new THREE.SphereGeometry(0.19, 18, 12);
  const hitSphereGeo = new THREE.SphereGeometry(1.9, 10, 10);

  disposables.push(
    outerSailGeo,
    whiteCurlGeo,
    baseFlangeGeo,
    baseCollarGeo,
    axleBarrelGeo,
    axleEndCapGeo,
    centerHubGeo,
    centerCapDomeGeo,
    hitSphereGeo,
  );

  // Materials
  const whitePowderCoatMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f6f8fa'),
    metalness: 0.12,
    roughness: 0.26,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.15,
  });

  const whiteCurlMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#fbfcfd'),
    metalness: 0.06,
    roughness: 0.24,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.1,
  });

  const flangeSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfd5dc'),
    metalness: 0.78,
    roughness: 0.28,
    envMapIntensity: 1.25,
  });

  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // Vivid glossy Google-brand blade paint materials
  const bladeMats = GOOGLE_BLADE_COLORS.map((hex) => {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hex),
      metalness: 0.08,
      roughness: 0.22,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
      reflectivity: 0.92,
      envMapIntensity: 1.35,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 0.02,
    });
    disposables.push(m);
    return m;
  });

  disposables.push(whitePowderCoatMat, whiteCurlMat, flangeSteelMat, hitMat);

  // Staggered sculptural facing yaws matching Photo 4 (left & center face South toward Visitor Drive,
  // east pinwheel angled 3/4 to reveal the white horizontal axle barrel and 3D curled paper depth!)
  const yawPresets = [-0.14, 0.08, 0.46];
  const baseSpeeds = [0.42, 0.52, 0.36];
  const directions = [-1, 1, -1];

  PINWHEEL_ANCHORS.forEach((anchor, idx) => {
    const [px, py, pz] = anchor.position;
    const poleH = anchor.poleHeight;
    const bladeScale = anchor.bladeRadius * 0.90; // Crisp ~3.0-3.3m sculptural diameter with clean spacing

    const pwRoot = new THREE.Group();
    pwRoot.name = anchor.id;
    pwRoot.position.set(px, py, pz);
    pwRoot.rotation.y = yawPresets[idx] ?? 0;

    // 1. Circular steel base flange & collar anchored squarely at TERRACE_Y = 0.96m
    const flange = new THREE.Mesh(baseFlangeGeo, flangeSteelMat);
    flange.position.y = 0.045;
    flange.castShadow = true;
    flange.receiveShadow = true;
    pwRoot.add(flange);

    const collar = new THREE.Mesh(baseCollarGeo, whitePowderCoatMat);
    collar.position.y = 0.16;
    collar.castShadow = true;
    collar.receiveShadow = true;
    pwRoot.add(collar);

    // 2. Sleek tapered white powder-coated steel pole
    const poleGeo = new THREE.CylinderGeometry(
      anchor.poleRadius * 0.78,
      anchor.poleRadius,
      poleH,
      20,
    );
    disposables.push(poleGeo);
    const pole = new THREE.Mesh(poleGeo, whitePowderCoatMat);
    pole.position.y = 0.08 + poleH * 0.5;
    pole.castShadow = true;
    pole.receiveShadow = true;
    pwRoot.add(pole);

    // 3. Horizontal white axle nacelle mounted cleanly at the top of the pole (Photo 4!)
    const headY = 0.08 + poleH - 0.14;
    const axleBarrel = new THREE.Mesh(axleBarrelGeo, whitePowderCoatMat);
    axleBarrel.position.set(0, headY, 0.16);
    axleBarrel.castShadow = true;
    pwRoot.add(axleBarrel);

    const axleRearCap = new THREE.Mesh(axleEndCapGeo, whitePowderCoatMat);
    axleRearCap.position.set(0, headY, -0.26);
    axleRearCap.scale.set(1, 1, 0.65);
    pwRoot.add(axleRearCap);

    // 4. Spinning 4-blade 3D folded pinwheel rotor mounted proud of the pole front face
    const rotor = new THREE.Group();
    rotor.name = `${anchor.id}-rotor`;
    rotor.position.set(0, headY, 0.56);
    rotor.rotation.z = anchor.initialSpinOffset;

    for (let b = 0; b < 4; b++) {
      const bladeGroup = new THREE.Group();
      bladeGroup.rotation.z = b * (Math.PI * 0.5);
      bladeGroup.scale.setScalar(bladeScale);

      // Vivid glossy Google-colored outer triangular sail
      const sail = new THREE.Mesh(outerSailGeo, bladeMats[(b + idx) % 4]);
      sail.castShadow = true;
      sail.receiveShadow = true;
      bladeGroup.add(sail);

      // Sculptural 3D folded pure-white inner paper curl loop
      const curl = new THREE.Mesh(whiteCurlGeo, whiteCurlMat);
      curl.castShadow = true;
      curl.receiveShadow = true;
      bladeGroup.add(curl);

      rotor.add(bladeGroup);
    }

    // Crisp white central hub cap pinning all 4 white folded loops together
    const hub = new THREE.Mesh(centerHubGeo, whitePowderCoatMat);
    hub.scale.setScalar(bladeScale);
    hub.position.z = 0.24 * bladeScale;
    rotor.add(hub);

    const hubDome = new THREE.Mesh(centerCapDomeGeo, whitePowderCoatMat);
    hubDome.scale.set(bladeScale, bladeScale, bladeScale * 0.42);
    hubDome.position.z = 0.30 * bladeScale;
    rotor.add(hubDome);

    pwRoot.add(rotor);

    // 5. Generous invisible click/raycast hit sphere enveloping the pinwheel head
    const hitMesh = new THREE.Mesh(hitSphereGeo, hitMat);
    hitMesh.position.set(0, headY, 0.48);
    pwRoot.add(hitMesh);

    group.add(pwRoot);

    const runtime: PinwheelRuntime = {
      id: anchor.id,
      label: anchor.label,
      rotor,
      baseSpeed: baseSpeeds[idx] ?? 0.44,
      burstSpeed: 0,
      phase: anchor.initialSpinOffset,
      direction: directions[idx] ?? -1,
    };
    runtimes.push(runtime);

    // Register as clickable Interactable giving a joyful spin burst & Mountain View breeze toast!
    interactables.push({
      id: anchor.id,
      kind: 'info-kiosk',
      label: anchor.label,
      subtitle: 'Gradient Canopy Kinetic Sculpture',
      promptText: `Spin ${anchor.label}`,
      zone: 'entrance',
      position: [px, py + headY, pz],
      mesh: pwRoot,
      radius: 36,
      onInteract: () => {
        runtime.burstSpeed = Math.min(10.5, runtime.burstSpeed + 5.8);
        // Gentle sympathetic breeze ripple to its neighboring pinwheels!
        for (const other of runtimes) {
          if (other.id !== runtime.id) {
            other.burstSpeed = Math.min(7.0, other.burstSpeed + 2.1);
          }
        }
        useWorldStore.getState().showToast(
          'Google Kinetic Pinwheels',
          'A Bayshore breeze sends all three Google-colored pinwheels spinning above the Visitor Terrace!',
        );
      },
    });
  });

  // Subtle ambient night accent sheen so the Google colors stay luminous after sunset
  let curNightAccent = 0.02;

  function resolveNightAccent(time: TimeOfDay): number {
    switch (time) {
      case 'morning':
      case 'afternoon':
        return 0.02;
      case 'golden-hour':
        return 0.08;
      case 'sunset':
        return 0.14;
      case 'night':
        return 0.22;
    }
  }

  function update(dt: number, elapsed: number, timeOfDay: TimeOfDay): void {
    const safeDt = Math.min(0.05, Math.max(0.0001, dt));
    const targetAccent = resolveNightAccent(timeOfDay);
    curNightAccent += (targetAccent - curNightAccent) * Math.min(1, safeDt * 3.5);
    for (let i = 0; i < bladeMats.length; i++) {
      bladeMats[i].emissiveIntensity = curNightAccent;
    }

    // Gentle North Bayshore breeze modulation + smooth decay of click spin bursts
    const globalGust = 0.16 * Math.sin(elapsed * 0.42) + 0.09 * Math.sin(elapsed * 1.15 + 0.7);
    const decay = Math.exp(-safeDt * 1.15);

    for (let i = 0; i < runtimes.length; i++) {
      const r = runtimes[i];
      r.burstSpeed *= decay;
      if (r.burstSpeed < 0.005) r.burstSpeed = 0;
      const localWave = 0.11 * Math.sin(elapsed * 0.68 + r.phase);
      const omega = r.baseSpeed + globalGust + localWave + r.burstSpeed;
      r.rotor.rotation.z += r.direction * omega * safeDt;
    }
  }

  // Initialize cleanly to current TimeOfDay
  update(0.016, 0, ctx.getTimeOfDay());

  return {
    group,
    interactables,
    update,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      group.clear();
    },
  };
}
