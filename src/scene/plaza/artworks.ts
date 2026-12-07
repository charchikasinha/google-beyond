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
 * Generates Marc Fornes / THEVERYMANY's *The Orb* parametric multi-lobed
 * doubly-curved aluminum shell (10.1m tall) with 4 walk-in arched portals
 * and a dramatic open sky oculus at the summit.
 */
function buildOrbShellGeometry(): THREE.BufferGeometry {
  const segU = 96;
  const segV = 54;
  const maxHeight = 10.15;

  const gridX: number[][] = [];
  const gridY: number[][] = [];
  const gridZ: number[][] = [];
  const gridU: number[][] = [];
  const gridV: number[][] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base, 1 = summit oculus rim
    gridX[iv] = [];
    gridY[iv] = [];
    gridZ[iv] = [];
    gridU[iv] = [];
    gridV[iv] = [];

    // Sculpted vertical profile: grounded skirt -> bulbous mid-belly -> subtle waist -> soaring crown -> oculus
    const baseProfile =
      v < 0.88
        ? Math.sin(v * Math.PI * 0.96 + 0.34) * 4.75 +
          Math.sin(v * Math.PI * 2.4) * 0.42 +
          0.95 * (1 - v)
        : 2.35 * (1 - (v - 0.88) / 0.12) + 0.92;

    // Height progression with slight easing near the dome summit
    const yBase = Math.pow(v, 0.92) * maxHeight;

    for (let iu = 0; iu <= segU; iu++) {
      const uFrac = iu / segU;
      const theta = uFrac * Math.PI * 2;

      // Multi-lobed biomorphic organic bulges (4 primary lobes at 45/135/225/315 deg
      // supporting the structure between the 4 walk-in arches + higher organic coral ripples)
      const fourLobe = Math.cos(4 * theta - Math.PI) * 0.56 * Math.sin(v * Math.PI);
      const coralRipple =
        Math.sin(3 * theta + v * 4.2) * 0.32 * Math.sin(v * Math.PI) +
        Math.cos(5 * theta - v * 3.1) * 0.22 * Math.sin(v * Math.PI * 0.9);
      const topAsym = Math.sin(2 * theta + 0.7) * 0.28 * Math.pow(v, 1.4) * (1 - v * 0.65);

      const radius = Math.max(0.85, baseProfile + fourLobe + coralRipple + topAsym);

      // Gentle crown undulation at summit oculus
      const yOffset = Math.sin(3 * theta + 0.5) * 0.32 * v * (1 - (1 - v) * 0.5);

      gridX[iv][iu] = Math.cos(theta) * radius;
      gridY[iv][iu] = Math.max(0, yBase + yOffset);
      gridZ[iv][iu] = Math.sin(theta) * radius;
      gridU[iv][iu] = uFrac;
      gridV[iv][iu] = v;
    }
  }

  // Test whether a face centroid sits inside one of the 4 sweeping walk-in arched portals
  const archCenters = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  const archHalfAngle = 0.41; // ~3.4m wide clear portals at base
  const archMaxHeight = 3.55;

  const isInsidePortal = (x: number, y: number, z: number): boolean => {
    if (y > archMaxHeight) return false;
    let ang = Math.atan2(z, x);
    if (ang < 0) ang += Math.PI * 2;
    for (const c of archCenters) {
      let diff = Math.abs(ang - c);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < archHalfAngle) {
        const archCeiling = archMaxHeight * Math.cos((diff / archHalfAngle) * (Math.PI * 0.5));
        if (y < archCeiling) return true;
      }
    }
    return false;
  };

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushVert = (iv: number, iu: number) => {
    positions.push(gridX[iv][iu], gridY[iv][iu], gridZ[iv][iu]);
    uvs.push(gridU[iv][iu], gridV[iv][iu]);
  };

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const cx =
        (gridX[iv][iu] + gridX[iv + 1][iu] + gridX[iv + 1][iu + 1] + gridX[iv][iu + 1]) * 0.25;
      const cy =
        (gridY[iv][iu] + gridY[iv + 1][iu] + gridY[iv + 1][iu + 1] + gridY[iv][iu + 1]) * 0.25;
      const cz =
        (gridZ[iv][iu] + gridZ[iv + 1][iu] + gridZ[iv + 1][iu + 1] + gridZ[iv][iu + 1]) * 0.25;

      if (isInsidePortal(cx, cy, cz)) continue;

      // Two triangles per quad
      pushVert(iv, iu);
      pushVert(iv + 1, iu);
      pushVert(iv + 1, iu + 1);

      pushVert(iv, iu);
      pushVert(iv + 1, iu + 1);
      pushVert(iv, iu + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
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

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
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
  //    10m tall self-supporting white/silver cellular Voronoi perforated aluminum shell
  // ============================================================================
  const orbAnchor = SITE_ANCHORS.artOrb.position;
  const orbGroup = new THREE.Group();
  orbGroup.name = 'art-the-orb';
  orbGroup.position.set(orbAnchor[0], orbAnchor[1], orbAnchor[2]);

  const orbVoronoi = texFactory.createOrbVoronoiTexture();
  const orbShellGeo = trackGeo(buildOrbShellGeometry());

  const orbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f5f7fb',
      emissive: new THREE.Color('#ffbe76'),
      emissiveIntensity: 0.0,
      map: orbVoronoi.map,
      alphaMap: orbVoronoi.alphaMap,
      bumpMap: orbVoronoi.bumpMap,
      bumpScale: 0.028,
      alphaTest: 0.44,
      metalness: 0.44,
      roughness: 0.30,
      side: THREE.DoubleSide,
      envMapIntensity: 1.25,
    }),
  );

  const orbShell = new THREE.Mesh(orbShellGeo, orbMat);
  orbShell.castShadow = true;
  orbShell.receiveShadow = true;
  // Custom depth material so the sun casts REAL intricate dappled Voronoi lace shadows!
  const orbDepthMat = trackMat(
    new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      alphaMap: orbVoronoi.alphaMap,
      alphaTest: 0.44,
    }),
  );
  orbShell.customDepthMaterial = orbDepthMat;
  orbGroup.add(orbShell);

  // Subtle metallic footing plinth pads at the 4 structural leg lobes (45°, 135°, 225°, 315°)
  const footingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cfd5de',
      metalness: 0.65,
      roughness: 0.32,
    }),
  );
  for (let i = 0; i < 4; i++) {
    const ang = (i + 0.5) * Math.PI * 0.5;
    const fx = Math.cos(ang) * 4.25;
    const fz = Math.sin(ang) * 4.25;
    const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.12, 0.14, 16)), footingMat);
    foot.position.set(fx, 0.07, fz);
    foot.receiveShadow = true;
    orbGroup.add(foot);

    // Collider ONLY on the 4 structural leg piers — leaves all 4 cardinal walk-in arches wide open!
    colliders.push({
      type: 'cylinder',
      id: `art-orb-pier-${i}`,
      x: orbAnchor[0] + fx,
      z: orbAnchor[2] + fz,
      radius: 1.05,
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
  //    Architectural black-steel lattice wall frame filled with 600 instanced
  //    two-sided flippable black-and-white discs + interactive ripple wave!
  // ============================================================================
  const goAnchor = SITE_ANCHORS.artGo.position;
  const goRotY = -0.32;
  const goGroup = new THREE.Group();
  goGroup.name = 'art-go';
  goGroup.position.set(goAnchor[0], goAnchor[1], goAnchor[2]);
  goGroup.rotation.y = goRotY;

  const goFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1e2024',
      metalness: 0.72,
      roughness: 0.36,
    }),
  );
  const goCurbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d4cec3',
      roughness: 0.82,
    }),
  );

  const wallW = 7.2;
  const wallH = 3.05;
  const cols = 30;
  const rows = 20; // 30 × 20 = 600 exact real-world question discs!
  const totalDiscs = cols * rows;

  // Low concrete anchor curb
  const goCurb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallW + 0.5, 0.16, 0.72)),
    goCurbMat,
  );
  goCurb.position.y = 0.08;
  goCurb.castShadow = true;
  goCurb.receiveShadow = true;
  goGroup.add(goCurb);

  // Outer matte black steel architectural frame
  const postGeo = trackGeo(new THREE.BoxGeometry(0.14, wallH, 0.34));
  const leftPost = new THREE.Mesh(postGeo, goFrameMat);
  leftPost.position.set(-wallW * 0.5, 0.16 + wallH * 0.5, 0);
  leftPost.castShadow = true;
  goGroup.add(leftPost);

  const rightPost = new THREE.Mesh(postGeo, goFrameMat);
  rightPost.position.set(wallW * 0.5, 0.16 + wallH * 0.5, 0);
  rightPost.castShadow = true;
  goGroup.add(rightPost);

  const beamGeo = trackGeo(new THREE.BoxGeometry(wallW + 0.14, 0.14, 0.34));
  const topBeam = new THREE.Mesh(beamGeo, goFrameMat);
  topBeam.position.set(0, 0.16 + wallH, 0);
  topBeam.castShadow = true;
  goGroup.add(topBeam);

  const bottomBeam = new THREE.Mesh(beamGeo, goFrameMat);
  bottomBeam.position.set(0, 0.23, 0);
  goGroup.add(bottomBeam);

  // Mid structural steel mullions dividing the 600-disc lattice into 3 crisp architectural bays
  for (const mx of [-wallW / 6, wallW / 6]) {
    const mullion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, wallH, 0.26)),
      goFrameMat,
    );
    mullion.position.set(mx, 0.16 + wallH * 0.5, 0);
    goGroup.add(mullion);
  }

  // Slender vertical steel spindle rods (1 InstancedMesh for all 30 columns)
  const spindleGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, wallH - 0.1, 6));
  const spindleInst = new THREE.InstancedMesh(spindleGeo, goFrameMat, cols);
  const innerW = wallW - 0.34;
  const innerH = wallH - 0.28;
  const stepX = innerW / cols;
  const stepY = innerH / rows;

  for (let c = 0; c < cols; c++) {
    const cx = -innerW * 0.5 + (c + 0.5) * stepX;
    dummy.position.set(cx, 0.16 + wallH * 0.5, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spindleInst.setMatrixAt(c, dummy.matrix);
  }
  spindleInst.instanceMatrix.needsUpdate = true;
  goGroup.add(spindleInst);

  // Two-sided 600 discs: synced black-half & white-half InstancedMeshes (2 draw calls total!)
  const discRadius = Math.min(stepX, stepY) * 0.44;
  const halfDiscGeo = trackGeo(new THREE.CylinderGeometry(discRadius, discRadius, 0.014, 16));
  halfDiscGeo.rotateX(Math.PI / 2); // face along Z

  const whiteFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texFactory.createGoDiscTexture(true),
      color: '#f6f7f9',
      roughness: 0.42,
      metalness: 0.06,
    }),
  );
  const blackFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texFactory.createGoDiscTexture(false),
      color: '#22252a',
      roughness: 0.38,
      metalness: 0.14,
    }),
  );

  const whiteDiscsInst = new THREE.InstancedMesh(halfDiscGeo, whiteFaceMat, totalDiscs);
  const blackDiscsInst = new THREE.InstancedMesh(halfDiscGeo, blackFaceMat, totalDiscs);
  whiteDiscsInst.castShadow = true;
  blackDiscsInst.castShadow = true;
  whiteDiscsInst.receiveShadow = true;
  blackDiscsInst.receiveShadow = true;
  goGroup.add(whiteDiscsInst, blackDiscsInst);

  // Per-disc animation state (zero per-frame allocations!)
  const discX = new Float32Array(totalDiscs);
  const discY = new Float32Array(totalDiscs);
  const discStartAngle = new Float32Array(totalDiscs);
  const discTargetAngle = new Float32Array(totalDiscs);
  const discCurrentAngle = new Float32Array(totalDiscs);
  const discDelay = new Float32Array(totalDiscs);
  const discAnimTime = new Float32Array(totalDiscs);
  let goAnimating = false;
  let goWaveMode = 0;

  // Initialize artistic curved Go-stone mosaic pattern (black vs white)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      discX[idx] = -innerW * 0.5 + (c + 0.5) * stepX;
      discY[idx] = 0.34 + (r + 0.5) * stepY;

      const waveVal = Math.sin(c * 0.34 + r * 0.24) + Math.cos(c * 0.16 - r * 0.38);
      const initialAngle = waveVal > 0.08 ? 0 : Math.PI;
      discStartAngle[idx] = initialAngle;
      discTargetAngle[idx] = initialAngle;
      discCurrentAngle[idx] = initialAngle;
      discDelay[idx] = 0;
      discAnimTime[idx] = 1;
    }
  }

  // Pre-allocated temp transform objects for fast 600-disc updates
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpMat = new THREE.Matrix4();
  const yAxis = new THREE.Vector3(0, 1, 0);

  const syncAllGoDiscs = () => {
    for (let i = 0; i < totalDiscs; i++) {
      const ang = discCurrentAngle[i];
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      tmpQuat.setFromAxisAngle(yAxis, ang);

      // White half offset +0.008 along local disc normal
      tmpPos.set(discX[i] + sinA * 0.008, discY[i], cosA * 0.008);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      whiteDiscsInst.setMatrixAt(i, tmpMat);

      // Black half offset -0.008 along local disc normal
      tmpPos.set(discX[i] - sinA * 0.008, discY[i], -cosA * 0.008);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      blackDiscsInst.setMatrixAt(i, tmpMat);
    }
    whiteDiscsInst.instanceMatrix.needsUpdate = true;
    blackDiscsInst.instanceMatrix.needsUpdate = true;
  };
  syncAllGoDiscs();

  const triggerGoRipple = (showFeedbackToast = false) => {
    const mode = goWaveMode % 3;
    goWaveMode += 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        discStartAngle[idx] = discCurrentAngle[idx];
        discTargetAngle[idx] = discTargetAngle[idx] + Math.PI;
        discAnimTime[idx] = 0;

        if (mode === 0) {
          // Radial ripple burst from center of the 600-disc wall
          const dist = Math.hypot((c - cols * 0.5) * 0.85, (r - rows * 0.5) * 1.1);
          discDelay[idx] = dist * 0.055;
        } else if (mode === 1) {
          // Sweeping diagonal curtain wave
          discDelay[idx] = (c * 0.036 + r * 0.028);
        } else {
          // Dual-source interference ripple
          const d1 = Math.hypot(c - cols * 0.25, r - rows * 0.5);
          const d2 = Math.hypot(c - cols * 0.75, r - rows * 0.5);
          discDelay[idx] = Math.min(d1, d2) * 0.075;
        }
      }
    }
    goAnimating = true;
    useWorldStore.getState().markArtInspected('art-go');
    if (showFeedbackToast) {
      useWorldStore
        .getState()
        .showToast(
          'Go · 600 Question Discs Flipping!',
          'Each black-and-white disc sparks a new community question across Hou de Sousa’s lattice wall.',
        );
    }
  };

  // Invisible crisp raycast target plane over the 600 discs for effortless clicking
  const goHitPlane = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallW, wallH, 0.45)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  goHitPlane.position.set(0, 0.16 + wallH * 0.5, 0);
  goGroup.add(goHitPlane);

  group.add(goGroup);

  const halfGoX = Math.abs(Math.cos(goRotY)) * (wallW * 0.52) + Math.abs(Math.sin(goRotY)) * 0.48;
  const halfGoZ = Math.abs(Math.sin(goRotY)) * (wallW * 0.52) + Math.abs(Math.cos(goRotY)) * 0.48;
  colliders.push({
    type: 'aabb',
    id: 'art-go-col',
    minX: goAnchor[0] - halfGoX,
    maxX: goAnchor[0] + halfGoX,
    minY: 0,
    maxY: 3.3,
    minZ: goAnchor[2] - halfGoZ,
    maxZ: goAnchor[2] + halfGoZ,
    tag: 'art-go',
  });

  const goPlaque = createArtPlaque({
    title: 'Go',
    artist: 'Hou de Sousa',
    year: '2023',
    subtitle: 'Architectural lattice wall of 600 flippable black-and-white question discs. Click wall to flip!',
    pos: [goAnchor[0] - 4.3, 0, goAnchor[2] + 1.4],
    rotY: -0.62,
  });

  interactables.push({
    id: 'art-go-flip',
    kind: 'info-kiosk',
    label: 'Go Interactive Disc Wall',
    subtitle: 'Hou de Sousa · 600 Flippable Question Discs',
    promptText: 'Flip Go Question Discs',
    zone: 'art-walk',
    position: [goAnchor[0], 1.7, goAnchor[2]],
    mesh: goHitPlane,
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
    position: [goAnchor[0] - 4.3, 0.95, goAnchor[2] + 1.4],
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
