import * as THREE from 'three';
import type {
  Collider,
  GraphicsQuality,
  Interactable,
  LocationId,
  SceneModuleContext,
  SeatSpot,
  TimeOfDay,
  Vec3Tuple,
} from '../../types/world';
import { INTERIOR_FLOOR_Y, ROOMS, SITE_ANCHORS } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';
import type { PlazaTextureFactory } from './textures';
import { bakeGroupByMaterial } from './merge';

export interface HardscapeBuildResult {
  group: THREE.Group;
  colliders: Collider[];
  interactables: Interactable[];
  seats: SeatSpot[];
  update: (dt: number, elapsed: number, timeOfDay: TimeOfDay) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  dispose: () => void;
}

/** Creates a flat rounded-rectangle THREE.Shape centered at (0, 0) */
function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Builds a smooth sweeping pedestrian ribbon geometry along 2D (x, z) waypoints */
function createRibbonPathGeometry(
  pointsXZ: Array<[number, number]>,
  width: number,
  segments = 36,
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

  let accumLen = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i > 0) {
      accumLen += p.distanceTo(pts[i - 1]);
    }
    const tangent = curve.getTangent(i / segments).normalize();
    // Perpendicular in XZ plane
    const nx = -tangent.z;
    const nz = tangent.x;

    positions.push(p.x - nx * halfW, 0, p.z - nz * halfW);
    positions.push(p.x + nx * halfW, 0, p.z + nz * halfW);

    const vCoord = accumLen / width;
    uvs.push(0, vCoord);
    uvs.push(1, vCoord);

    if (i < pts.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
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
 * Builds a charming, recognizable Mountain View Google Campus GBike
 * (classic step-through single-speed cruiser with red front basket & Google 4-color accents).
 * Shares materials via `getMat` so `bakeGroupByMaterial` merges an entire bike corral
 * into ~7 single draw calls total!
 */
function buildSingleGBike(
  frameHex: string,
  accentHex: string,
  basketHex: string,
  wheelRimHex: string,
  geometriesToTrack: THREE.BufferGeometry[],
  getMat: (hex: string, metalness: number, roughness: number) => THREE.MeshStandardMaterial,
): THREE.Group {
  const bike = new THREE.Group();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToTrack.push(g);
    return g;
  };

  const frameMat = getMat(frameHex, 0.42, 0.32);
  const accentMat = getMat(accentHex, 0.35, 0.36);
  const basketMat = getMat(basketHex, 0.3, 0.42);
  const rimMat = getMat(wheelRimHex, 0.6, 0.28);
  const tireMat = getMat('#232528', 0.04, 0.86);
  const chromeMat = getMat('#d9dfe6', 0.88, 0.2);
  const saddleMat = getMat('#2b2623', 0.05, 0.72);

  // Wheels (front at x=+0.56, rear at x=-0.56, radius 0.33m)
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.036, 10, 24));
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.016, 8, 22));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10));
  hubGeo.rotateX(Math.PI / 2);
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.004, 0.004, 0.54, 4));
  const fenderGeo = trackGeo(new THREE.TorusGeometry(0.355, 0.024, 6, 16, Math.PI * 0.85));

  for (const wx of [-0.54, 0.54]) {
    const wheel = new THREE.Group();
    wheel.position.set(wx, 0.35, 0);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    wheel.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    wheel.add(rim);

    const hub = new THREE.Mesh(hubGeo, chromeMat);
    wheel.add(hub);

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.z = (s / 5) * Math.PI;
      wheel.add(spoke);
    }

    const fender = new THREE.Mesh(fenderGeo, accentMat);
    fender.rotation.z = Math.PI * 0.08;
    wheel.add(fender);

    bike.add(wheel);
  }

  // Helper for frame tubes between 3D points
  const addTube = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    r: number,
    mat: THREE.Material,
  ) => {
    const dist = p1.distanceTo(p2);
    const geo = trackGeo(new THREE.CylinderGeometry(r, r, dist, 8));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      p2.clone().sub(p1).normalize(),
    );
    bike.add(mesh);
  };

  const rearAxle = new THREE.Vector3(-0.54, 0.35, 0);
  const frontAxle = new THREE.Vector3(0.54, 0.35, 0);
  const bb = new THREE.Vector3(-0.08, 0.32, 0);
  const seatCluster = new THREE.Vector3(-0.22, 0.74, 0);
  const headBottom = new THREE.Vector3(0.38, 0.68, 0);
  const headTop = new THREE.Vector3(0.34, 0.84, 0);
  const midStep = new THREE.Vector3(0.06, 0.50, 0);

  // Classic step-through cruiser tubes
  addTube(rearAxle, bb, 0.015, frameMat);
  addTube(rearAxle, seatCluster, 0.014, frameMat);
  addTube(bb, seatCluster, 0.019, frameMat);
  addTube(bb, midStep, 0.02, frameMat);
  addTube(midStep, headBottom, 0.02, frameMat);
  addTube(seatCluster, new THREE.Vector3(0.06, 0.62, 0), 0.016, frameMat);
  addTube(new THREE.Vector3(0.06, 0.62, 0), headTop, 0.016, frameMat);
  addTube(headBottom, headTop, 0.022, frameMat);
  // Fork legs
  addTube(headBottom, new THREE.Vector3(frontAxle.x, frontAxle.y, 0.045), 0.014, frameMat);
  addTube(headBottom, new THREE.Vector3(frontAxle.x, frontAxle.y, -0.045), 0.014, frameMat);

  // Seatpost & cushioned beach cruiser saddle
  const saddleTop = new THREE.Vector3(-0.25, 0.89, 0);
  addTube(seatCluster, saddleTop, 0.013, chromeMat);
  const saddleGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.065, 0.16));
  const saddle = new THREE.Mesh(saddleGeo, saddleMat);
  saddle.position.set(-0.26, 0.91, 0);
  bike.add(saddle);

  // Upright cruiser stem & swept handlebars
  const stemTop = new THREE.Vector3(0.30, 1.03, 0);
  addTube(headTop, stemTop, 0.013, chromeMat);
  addTube(stemTop, new THREE.Vector3(0.27, 1.06, 0.24), 0.012, chromeMat);
  addTube(stemTop, new THREE.Vector3(0.27, 1.06, -0.24), 0.012, chromeMat);
  addTube(
    new THREE.Vector3(0.27, 1.06, 0.24),
    new THREE.Vector3(0.17, 1.04, 0.28),
    0.016,
    saddleMat,
  );
  addTube(
    new THREE.Vector3(0.27, 1.06, -0.24),
    new THREE.Vector3(0.17, 1.04, -0.28),
    0.016,
    saddleMat,
  );

  // Iconic Google Red front basket (open-top cage) — merged into a single mesh / draw call
  const basketParts: THREE.BufferGeometry[] = [];
  const pushBasketBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.translate(x, y, z);
    basketParts.push(g);
  };
  pushBasketBox(0.25, 0.02, 0.30, 0, -0.10, 0);
  pushBasketBox(0.018, 0.20, 0.30, 0.12, 0, 0);
  pushBasketBox(0.018, 0.20, 0.30, -0.12, 0, 0);
  pushBasketBox(0.25, 0.20, 0.018, 0, 0, 0.145);
  pushBasketBox(0.25, 0.20, 0.018, 0, 0, -0.145);
  let basketVertCount = 0;
  for (const g of basketParts) basketVertCount += g.attributes.position.count;
  const bPosArr = new Float32Array(basketVertCount * 3);
  const bNormArr = new Float32Array(basketVertCount * 3);
  let bOff = 0;
  for (const g of basketParts) {
    bPosArr.set(g.attributes.position.array as Float32Array, bOff * 3);
    bNormArr.set(g.attributes.normal.array as Float32Array, bOff * 3);
    bOff += g.attributes.position.count;
    g.dispose();
  }
  const basketGeo = trackGeo(new THREE.BufferGeometry());
  basketGeo.setAttribute('position', new THREE.BufferAttribute(bPosArr, 3));
  basketGeo.setAttribute('normal', new THREE.BufferAttribute(bNormArr, 3));
  const basketMesh = new THREE.Mesh(basketGeo, basketMat);
  basketMesh.position.set(0.49, 0.84, 0);
  basketMesh.castShadow = true;
  bike.add(basketMesh);

  // Chain guard & crank
  const guardGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.12, 0.03));
  const guard = new THREE.Mesh(guardGeo, accentMat);
  guard.position.set(-0.30, 0.34, 0.045);
  bike.add(guard);

  return bike;
}

export function buildHardscape(
  ctx: SceneModuleContext,
  texFactory: PlazaTextureFactory,
): HardscapeBuildResult {
  const group = new THREE.Group();
  group.name = 'plaza-hardscape';

  const colliders: Collider[] = [];
  const interactables: Interactable[] = [];
  const seats: SeatSpot[] = [];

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

  // ============================================================================
  // 1. BASELINE CALIFORNIA EARTH / NATIVE MEADOW PLANE
  // ============================================================================
  const nativeTex = ctx.textures.getNativeGround();
  const earthMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: nativeTex.map,
      roughnessMap: nativeTex.roughnessMap,
      bumpMap: nativeTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const earthPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(300, 280)), earthMat);
  earthPlane.rotation.x = -Math.PI / 2;
  earthPlane.position.set(0, -0.025, 4);
  earthPlane.receiveShadow = true;
  group.add(earthPlane);

  // ============================================================================
  // 2. SUNLIT ARCHITECTURAL TRAVERTINE / CONCRETE PLAZA PAVERS
  // ============================================================================
  const concreteTex = ctx.textures.getPlazaConcrete();
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      roughnessMap: concreteTex.roughnessMap,
      bumpMap: concreteTex.bumpMap,
      bumpScale: 0.018,
      color: '#d2cbc0',
      roughness: 0.84,
      metalness: 0.03,
    }),
  );

  // Main South Outdoor Plaza Apron (X:[-53,49], Z:[4,52.5], rounded corners)
  const plazaShape = createRoundedRectShape(102, 48.5, 6.5);
  const plazaGeo = trackGeo(new THREE.ShapeGeometry(plazaShape, 18));
  // Normalize UVs in world meters so concrete paver scale stays crisp everywhere
  const pAttr = plazaGeo.attributes.position;
  const pUv = plazaGeo.attributes.uv;
  for (let i = 0; i < pAttr.count; i++) {
    pUv.setXY(i, pAttr.getX(i) / 48, pAttr.getY(i) / 48);
  }
  plazaGeo.rotateX(-Math.PI / 2);
  const mainPlaza = new THREE.Mesh(plazaGeo, plazaMat);
  mainPlaza.position.set(-2, 0.0, 28.25);
  mainPlaza.receiveShadow = true;
  group.add(mainPlaza);

  // West Arrival Forecourt (X:[-58.5,-48], Z:[-20,16]) — seamless outside Google Store West portal
  const westCourtGeo = trackGeo(new THREE.PlaneGeometry(11, 36));
  const wUv = westCourtGeo.attributes.uv;
  for (let i = 0; i < wUv.count; i++) {
    wUv.setXY(i, wUv.getX(i) * (11 / 48), wUv.getY(i) * (36 / 48));
  }
  westCourtGeo.rotateX(-Math.PI / 2);
  const westCourt = new THREE.Mesh(westCourtGeo, plazaMat);
  westCourt.position.set(-53.2, 0.0, -2);
  westCourt.receiveShadow = true;
  group.add(westCourt);

  // East Garden Terrace (X:[42,51], Z:[-20,16]) — seamless outside The Huddle East portal
  const eastCourtGeo = trackGeo(new THREE.PlaneGeometry(9.5, 36));
  const eUv = eastCourtGeo.attributes.uv;
  for (let i = 0; i < eUv.count; i++) {
    eUv.setXY(i, eUv.getX(i) * (9.5 / 48), eUv.getY(i) * (36 / 48));
  }
  eastCourtGeo.rotateX(-Math.PI / 2);
  const eastCourt = new THREE.Mesh(eastCourtGeo, plazaMat);
  eastCourt.position.set(46.5, 0.0, -2);
  eastCourt.receiveShadow = true;
  group.add(eastCourt);

  // Subtle dark-granite architectural expansion seam accents & art medallions
  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6b6f75',
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  const warmStoneMedallionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#c8bfb1',
      roughness: 0.80,
      metalness: 0.04,
    }),
  );

  // Concentric architectural stone medallion framing *The Orb*
  const orbPadOuter = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(6.7, 7.15, 64)),
    slateTrimMat,
  );
  orbPadOuter.rotation.x = -Math.PI / 2;
  orbPadOuter.position.set(SITE_ANCHORS.artOrb.position[0], 0.005, SITE_ANCHORS.artOrb.position[2]);
  orbPadOuter.receiveShadow = true;
  group.add(orbPadOuter);

  const orbPadInner = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(6.7, 64)),
    warmStoneMedallionMat,
  );
  orbPadInner.rotation.x = -Math.PI / 2;
  orbPadInner.position.set(SITE_ANCHORS.artOrb.position[0], 0.004, SITE_ANCHORS.artOrb.position[2]);
  orbPadInner.receiveShadow = true;
  group.add(orbPadInner);

  // Medallion rings under Halo, Curious, Rockspinner, and Quantum Meditation II
  const artMedallions: Array<{ pos: Vec3Tuple; r: number }> = [
    { pos: SITE_ANCHORS.artHalo.position, r: 4.5 },
    { pos: SITE_ANCHORS.artCurious.position, r: 3.4 },
    { pos: SITE_ANCHORS.artRockspinner.position, r: 3.1 },
    { pos: SITE_ANCHORS.artQuantum.position, r: 3.0 },
  ];
  for (const med of artMedallions) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(med.r - 0.18, med.r, 48)),
      slateTrimMat,
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(med.pos[0], 0.005, med.pos[2]);
    ring.receiveShadow = true;
    group.add(ring);
  }

  // Optical vanishing-axis brushed steel ground inlaid line leading straight to Quantum Meditation II
  const axisLine = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.14, 9.5)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#9aa4b0',
        metalness: 0.72,
        roughness: 0.35,
      }),
    ),
  );
  axisLine.rotation.x = -Math.PI / 2;
  axisLine.position.set(16, 0.006, 39.2);
  axisLine.receiveShadow = true;
  group.add(axisLine);

  // ============================================================================
  // 3. SLIGHTLY RAISED WARM TEAK CAFÉ PATIO DECK (X:[-6,22], Z:[4,16], y=0.02)
  // ============================================================================
  const patioSpec = ROOMS['cafe-patio'];
  const patioW = patioSpec.maxX - patioSpec.minX; // 28
  const patioD = patioSpec.maxZ - patioSpec.minZ; // 12
  const patioCX = (patioSpec.minX + patioSpec.maxX) * 0.5; // 8
  const patioCZ = (patioSpec.minZ + patioSpec.maxZ) * 0.5; // 10

  const deckTex = ctx.textures.getWoodDecking();
  const patioMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex.map,
      roughnessMap: deckTex.roughnessMap,
      bumpMap: deckTex.bumpMap,
      bumpScale: 0.02,
      color: '#d4a87d',
      roughness: 0.76,
      metalness: 0.04,
    }),
  );

  // Deck slab top sits precisely at INTERIOR_FLOOR_Y (0.02) matching getGroundElevation()
  const deckGeo = trackGeo(new THREE.BoxGeometry(patioW, 0.024, patioD));
  const patioDeck = new THREE.Mesh(deckGeo, patioMat);
  patioDeck.position.set(patioCX, INTERIOR_FLOOR_Y - 0.012, patioCZ);
  patioDeck.receiveShadow = true;
  group.add(patioDeck);

  // Crisp anodized bronze flush edge trim framing the teak deck
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4a433d',
      metalness: 0.65,
      roughness: 0.38,
    }),
  );
  const southTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(patioW + 0.16, 0.026, 0.12)), trimMat);
  southTrim.position.set(patioCX, INTERIOR_FLOOR_Y - 0.011, patioSpec.maxZ + 0.04);
  southTrim.receiveShadow = true;
  group.add(southTrim);

  for (const edgeX of [patioSpec.minX - 0.04, patioSpec.maxX + 0.04]) {
    const sideTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.026, patioD + 0.12)), trimMat);
    sideTrim.position.set(edgeX, INTERIOR_FLOOR_Y - 0.011, patioCZ);
    sideTrim.receiveShadow = true;
    group.add(sideTrim);
  }

  // ============================================================================
  // 4. SWEEPING CURVILINEAR PEDESTRIAN PATHWAYS (SHORELINE & CHARLESTON LINKS)
  // ============================================================================
  const dgTex = texFactory.createDecomposedGraniteTexture();
  const dgPathMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: dgTex,
      color: '#e5dac7',
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const concretePathMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      color: '#d5cec3',
      roughness: 0.86,
    }),
  );

  const pathSpecs: Array<{
    points: Array<[number, number]>;
    width: number;
    material: THREE.Material;
    y: number;
  }> = [
    // Shoreline Blvd -> Southwest Arrival past Curious & Rockspinner into Plaza
    {
      points: [
        [-58.5, 22],
        [-48, 22.5],
        [-38, 26],
        [-30, 31],
        [-18, 34],
      ],
      width: 4.0,
      material: concretePathMat,
      y: 0.005,
    },
    // Shoreline Blvd -> West Arrival Forecourt & GBike Corral
    {
      points: [
        [-58.5, 11],
        [-52, 11.5],
        [-44, 10],
        [-34, 8],
      ],
      width: 4.2,
      material: concretePathMat,
      y: 0.005,
    },
    // Charleston Rd Central Gateway -> Plaza & The Orb
    {
      points: [
        [2, 55.5],
        [2, 50.5],
        [2, 43],
        [2, 37.5],
      ],
      width: 4.6,
      material: concretePathMat,
      y: 0.005,
    },
    // Charleston Rd West Park Path -> Rockspinner & Curious
    {
      points: [
        [-35, 55.5],
        [-36, 49],
        [-36, 42],
      ],
      width: 3.6,
      material: dgPathMat,
      y: 0.006,
    },
    // Charleston Rd Southeast Oak Garden Path -> Halo & East Loop
    {
      points: [
        [36, 55.5],
        [38.5, 50.5],
        [45, 45],
        [52, 36],
        [52, 22],
        [48, 10],
      ],
      width: 3.4,
      material: dgPathMat,
      y: 0.006,
    },
    // Charleston Park South Stroll Loop (Z ~ 63.5)
    {
      points: [
        [-52, 64],
        [-24, 64.5],
        [4, 63.8],
        [32, 64.5],
        [56, 63.5],
      ],
      width: 2.8,
      material: dgPathMat,
      y: 0.004,
    },
  ];

  for (const ps of pathSpecs) {
    const geo = trackGeo(createRibbonPathGeometry(ps.points, ps.width, 32));
    const mesh = new THREE.Mesh(geo, ps.material);
    mesh.position.y = ps.y;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ============================================================================
  // 5. SHORELINE BLVD (X≈-62) & CHARLESTON RD (Z≈58) ASPHALT BIKEWAYS + ADA BAY
  // ============================================================================
  const shorelineTex = texFactory.createBikewayTexture(1, 18);
  const shorelineMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shorelineTex,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const shorelineBikeway = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.8, 128)),
    shorelineMat,
  );
  shorelineBikeway.rotation.x = -Math.PI / 2;
  shorelineBikeway.position.set(-62, 0.003, 1);
  shorelineBikeway.receiveShadow = true;
  group.add(shorelineBikeway);

  const charlestonTex = texFactory.createBikewayTexture(1, 20);
  const charlestonMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: charlestonTex,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );
  const charlestonBikeway = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.4, 150)),
    charlestonMat,
  );
  charlestonBikeway.rotation.x = -Math.PI / 2;
  charlestonBikeway.rotation.z = Math.PI / 2;
  charlestonBikeway.position.set(0, 0.004, 58.2);
  charlestonBikeway.receiveShadow = true;
  group.add(charlestonBikeway);

  // Intersection green conflict box & crosswalk stripes at Shoreline × Charleston (-62, 58.2)
  const greenBoxMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2b9e5b',
      roughness: 0.82,
    }),
  );
  const bikeBox = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 6.8)), greenBoxMat);
  bikeBox.rotation.x = -Math.PI / 2;
  bikeBox.position.set(-62, 0.006, 58.2);
  bikeBox.receiveShadow = true;
  group.add(bikeBox);

  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f4f6f8',
      roughness: 0.72,
    }),
  );
  // Crosswalks across Charleston Rd at Central Gateway (X=2) & Shoreline (X=-56)
  for (const cx of [-56.2, 2.0]) {
    for (let s = -2; s <= 2; s++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.55, 4.6)), stripeMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(cx + s * 1.0, 0.008, 58.2);
      bar.receiveShadow = true;
      group.add(bar);
    }
  }

  // Concrete road curbs (with clean gaps at every crosswalk, ADA bay & pathway!)
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#cfd0cc',
      roughness: 0.84,
    }),
  );
  const addCurbSegment = (x: number, z: number, lenX: number, lenZ: number) => {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lenX, 0.13, lenZ)), curbMat);
    curb.position.set(x, 0.065, z);
    curb.receiveShadow = true;
    group.add(curb);
  };

  // Shoreline Blvd curbs (east edge X = -58.5, leaving openings for ADA bay Z:[-10,2] & paths Z:[8,14], Z:[19,25])
  addCurbSegment(-58.5, -34, 0.24, 46);
  addCurbSegment(-58.5, 5, 0.24, 5.5);
  addCurbSegment(-58.5, 16.5, 0.24, 4.5);
  addCurbSegment(-58.5, 39.5, 0.24, 28);
  // Shoreline Blvd west outer curb
  addCurbSegment(-65.5, -4, 0.24, 114);
  // Charleston Rd north edge curb (Z = 54.9, gaps at X=-35, X=2, X=36)
  addCurbSegment(-47.5, 54.9, 20, 0.24);
  addCurbSegment(-16.5, 54.9, 31, 0.24);
  addCurbSegment(19, 54.9, 28, 0.24);
  addCurbSegment(55, 54.9, 32, 0.24);
  // Charleston Rd south edge curb
  addCurbSegment(5, 61.5, 126, 0.24);

  // ADA Passenger Drop-Off Bay right off Shoreline Blvd facing Google Store West Entrance
  const adaTex = texFactory.createAdaBayTexture();
  const adaBay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.8, 11.4)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: adaTex,
        roughness: 0.84,
      }),
    ),
  );
  adaBay.rotation.x = -Math.PI / 2;
  adaBay.position.set(-56.0, 0.006, -4.0);
  adaBay.receiveShadow = true;
  group.add(adaBay);

  // Tactile truncated-dome yellow warning strip along ADA curb edge
  const tactileStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.55, 10.6)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#f2c12e',
        roughness: 0.65,
      }),
    ),
  );
  tactileStrip.rotation.x = -Math.PI / 2;
  tactileStrip.position.set(-53.25, 0.008, -4.0);
  tactileStrip.receiveShadow = true;
  group.add(tactileStrip);

  // ============================================================================
  // 6. SLEEK GBIKE DOCKING RACKS & PARKED COLORFUL GOOGLE BICYCLES
  // ============================================================================
  const rackSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#34383e',
      metalness: 0.72,
      roughness: 0.34,
    }),
  );

  const bikeMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getSharedBikeMat = (hex: string, metalness: number, roughness: number) => {
    const key = `${hex}_${metalness}_${roughness}`;
    let m = bikeMatCache.get(key);
    if (!m) {
      m = trackMat(new THREE.MeshStandardMaterial({ color: hex, metalness, roughness }));
      bikeMatCache.set(key, m);
    }
    return m;
  };

  const buildBikeCorral = (
    corralId: string,
    label: string,
    origin: Vec3Tuple,
    rotationY: number,
    bikeCount: number,
    zone: LocationId,
  ) => {
    const corral = new THREE.Group();
    corral.position.set(origin[0], origin[1], origin[2]);
    corral.rotation.y = rotationY;

    const rackCount = bikeCount + 1;
    const spacing = 1.15;
    const totalLen = (rackCount - 1) * spacing + 1.4;

    // Base steel mounting rail
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalLen, 0.04, 0.14)),
      rackSteelMat,
    );
    rail.position.set(0, 0.02, 0);
    rail.receiveShadow = true;
    corral.add(rail);

    // Inverted-U sleek docking loops
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.74, 10));
    const archGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.024, 8, 16, Math.PI));

    for (let i = 0; i < rackCount; i++) {
      const rx = -((rackCount - 1) * spacing) * 0.5 + i * spacing;
      const loopGroup = new THREE.Group();
      loopGroup.position.set(rx, 0, 0);
      loopGroup.rotation.y = Math.PI / 2;

      const legL = new THREE.Mesh(legGeo, rackSteelMat);
      legL.position.set(-0.28, 0.37, 0);
      loopGroup.add(legL);

      const legR = new THREE.Mesh(legGeo, rackSteelMat);
      legR.position.set(0.28, 0.37, 0);
      loopGroup.add(legR);

      const arch = new THREE.Mesh(archGeo, rackSteelMat);
      arch.position.set(0, 0.74, 0);
      loopGroup.add(arch);

      corral.add(loopGroup);
    }

    // Authentic Google primary-color GBike palette combinations
    const gbikePalettes: Array<[string, string, string, string]> = [
      ['#FBBC05', '#4285F4', '#EA4335', '#34A853'], // Iconic Yellow frame, Blue fenders, Red basket, Green rims
      ['#4285F4', '#34A853', '#EA4335', '#FBBC05'], // Blue frame variant
      ['#FBBC05', '#34A853', '#EA4335', '#4285F4'], // Yellow + Green
      ['#34A853', '#FBBC05', '#EA4335', '#4285F4'], // Green frame variant
      ['#EA4335', '#FBBC05', '#4285F4', '#34A853'], // Red frame variant
    ];

    for (let i = 0; i < bikeCount; i++) {
      const [frameC, accentC, basketC, rimC] = gbikePalettes[i % gbikePalettes.length];
      const bike = buildSingleGBike(frameC, accentC, basketC, rimC, geometries, getSharedBikeMat);
      const bx = -((rackCount - 1) * spacing) * 0.5 + (i + 0.5) * spacing;
      bike.position.set(bx, 0, 0.14);
      bike.rotation.y = Math.PI * 0.5 + (i % 2 === 0 ? 0.08 : -0.07);
      corral.add(bike);
    }

    // Bake entire bike corral (racks + all parked GBikes) into ~7 merged meshes!
    bakeGroupByMaterial(corral, trackGeo);
    group.add(corral);

    // Collider sized around corral
    const halfX = Math.abs(Math.cos(rotationY)) * (totalLen * 0.52) + Math.abs(Math.sin(rotationY)) * 0.95;
    const halfZ = Math.abs(Math.sin(rotationY)) * (totalLen * 0.52) + Math.abs(Math.cos(rotationY)) * 0.95;
    colliders.push({
      type: 'aabb',
      id: `${corralId}-col`,
      minX: origin[0] - halfX,
      maxX: origin[0] + halfX,
      minY: 0,
      maxY: 1.2,
      minZ: origin[2] - halfZ,
      maxZ: origin[2] + halfZ,
      tag: 'gbike-rack',
    });

    interactables.push({
      id: corralId,
      kind: 'gbike',
      label,
      subtitle: 'Iconic four-color Mountain View campus bicycles',
      promptText: `Ring GBike Bell · ${label}`,
      zone,
      position: [origin[0], 0.85, origin[2]],
      mesh: corral,
      radius: 9,
      onInteract: () => {
        useWorldStore
          .getState()
          .showToast(
            'Bring-bring! Campus GBike',
            'Single-speed cruiser bikes connect Gradient Canopy, Shoreline Park & Googleplex.',
          );
      },
    });
  };

  buildBikeCorral(
    'gbike-dock-west',
    'Shoreline Blvd GBike Corral',
    SITE_ANCHORS.gbikeDockWest.position,
    Math.PI * 0.5,
    5,
    'entrance',
  );
  buildBikeCorral(
    'gbike-dock-south',
    'Charleston Park GBike Rack',
    SITE_ANCHORS.gbikeDockSouth.position,
    0,
    4,
    'gardens',
  );

  // ============================================================================
  // 7. SCULPTED PLANTER BENCHES, AMPHITHEATER STEPS & OUTDOOR LOUNGE SEATING (11 SEATS!)
  // ============================================================================
  const precastMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ddd7cc',
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const benchTeakMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: deckTex.map,
      roughnessMap: deckTex.roughnessMap,
      color: '#c99363',
      roughness: 0.66,
      metalness: 0.05,
    }),
  );
  const benchFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#32353b',
      metalness: 0.74,
      roughness: 0.34,
    }),
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4c3a2a',
      roughness: 0.96,
    }),
  );
  const shrubMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5a7844',
      roughness: 0.86,
    }),
  );

  /** Builds a sculpted organic timber-and-concrete planter bench and registers SeatSpot */
  const addPlanterBench = (cfg: {
    id: string;
    label: string;
    zone: LocationId;
    pos: Vec3Tuple;
    rotY: number;
    lookAt: Vec3Tuple;
    width?: number;
  }) => {
    const w = cfg.width ?? 3.6;
    const benchGroup = new THREE.Group();
    benchGroup.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    benchGroup.rotation.y = cfg.rotY;

    // Rounded concrete plinth base
    const baseShape = createRoundedRectShape(w, 1.38, 0.38);
    const baseGeo = trackGeo(
      new THREE.ExtrudeGeometry(baseShape, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      }),
    );
    baseGeo.rotateX(-Math.PI / 2);
    const baseMesh = new THREE.Mesh(baseGeo, precastMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    benchGroup.add(baseMesh);

    // Warm slatted teak seating surface along front half (local +Z side)
    for (let s = 0; s < 5; s++) {
      const slat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.28, 0.045, 0.11)),
        benchTeakMat,
      );
      slat.position.set(0, 0.47, 0.10 + s * 0.13);
      slat.castShadow = true;
      slat.receiveShadow = true;
      benchGroup.add(slat);
    }

    // Integrated raised planter trough along back half (local -Z side)
    const planterRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.24, 0.26, 0.56)),
      precastMat,
    );
    planterRim.position.set(0, 0.56, -0.34);
    planterRim.castShadow = true;
    planterRim.receiveShadow = true;
    benchGroup.add(planterRim);

    const soil = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.38, 0.06, 0.42)),
      soilMat,
    );
    soil.position.set(0, 0.67, -0.34);
    benchGroup.add(soil);

    // Decorative low California sage/ornamental tuft inside planter back
    const tufts = Math.max(3, Math.floor(w * 1.1));
    for (let t = 0; t < tufts; t++) {
      const tx = -w * 0.34 + (t / Math.max(1, tufts - 1)) * (w * 0.68);
      const bush = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.24 + (t % 2) * 0.06, 1)),
        shrubMat,
      );
      bush.scale.set(1.1, 0.72, 0.9);
      bush.position.set(tx, 0.80, -0.34 + ((t % 3) - 1) * 0.05);
      bush.castShadow = true;
      benchGroup.add(bush);
    }

    bakeGroupByMaterial(benchGroup, trackGeo);
    group.add(benchGroup);

    // Compute world seat & stand positions on the local +Z front seating edge
    const forwardX = Math.sin(cfg.rotY);
    const forwardZ = Math.cos(cfg.rotY);
    const seatPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 0.36,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 0.36,
    ];
    const standPos: Vec3Tuple = [
      cfg.pos[0] + forwardX * 1.35,
      cfg.pos[1],
      cfg.pos[2] + forwardZ * 1.35,
    ];

    const halfX = Math.abs(Math.cos(cfg.rotY)) * (w * 0.5) + Math.abs(Math.sin(cfg.rotY)) * 0.72;
    const halfZ = Math.abs(Math.sin(cfg.rotY)) * (w * 0.5) + Math.abs(Math.cos(cfg.rotY)) * 0.72;
    colliders.push({
      type: 'aabb',
      id: `${cfg.id}-col`,
      minX: cfg.pos[0] - halfX,
      maxX: cfg.pos[0] + halfX,
      minY: 0,
      maxY: 1.0,
      minZ: cfg.pos[2] - halfZ,
      maxZ: cfg.pos[2] + halfZ,
      tag: 'bench',
    });

    seats.push({
      id: cfg.id,
      label: cfg.label,
      zone: cfg.zone,
      position: seatPos,
      lookAt: cfg.lookAt,
      standPosition: standPos,
      seatHeight: 0.52,
    });

    interactables.push({
      id: `interact-${cfg.id}`,
      kind: 'seat',
      label: cfg.label,
      promptText: `Sit at ${cfg.label}`,
      zone: cfg.zone,
      position: [seatPos[0], 0.52, seatPos[2]],
      mesh: benchGroup,
      radius: 8.5,
      seatId: cfg.id,
    });
  };

  /** Builds a sleek teak-and-bronze outdoor lounge bench and registers SeatSpot */
  const addLoungeBench = (cfg: {
    id: string;
    label: string;
    zone: LocationId;
    pos: Vec3Tuple;
    rotY: number;
    lookAt: Vec3Tuple;
    width?: number;
  }) => {
    const w = cfg.width ?? 2.6;
    const bench = new THREE.Group();
    bench.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    bench.rotation.y = cfg.rotY;

    // Sculpted bronze-steel leg frames
    for (const lx of [-w * 0.38, w * 0.38]) {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.64)),
        benchFrameMat,
      );
      leg.position.set(lx, 0.22, 0);
      leg.castShadow = true;
      bench.add(leg);

      // Angled backrest support
      const post = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.46, 0.06)),
        benchFrameMat,
      );
      post.position.set(lx, 0.62, -0.32);
      post.rotation.x = -0.22;
      post.castShadow = true;
      bench.add(post);
    }

    // Seat slats
    for (let s = 0; s < 4; s++) {
      const slat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, 0.045, 0.13)),
        benchTeakMat,
      );
      slat.position.set(0, 0.46, -0.22 + s * 0.15);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
    }

    // Backrest slats
    for (let b = 0; b < 3; b++) {
      const slat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, 0.095, 0.038)),
        benchTeakMat,
      );
      slat.position.set(0, 0.64 + b * 0.115, -0.31 - b * 0.025);
      slat.rotation.x = -0.22;
      slat.castShadow = true;
      bench.add(slat);
    }

    bakeGroupByMaterial(bench, trackGeo);
    group.add(bench);

    const forwardX = Math.sin(cfg.rotY);
    const forwardZ = Math.cos(cfg.rotY);
    const seatPos: Vec3Tuple = [cfg.pos[0] + forwardX * 0.08, cfg.pos[1], cfg.pos[2] + forwardZ * 0.08];
    const standPos: Vec3Tuple = [cfg.pos[0] + forwardX * 1.15, cfg.pos[1], cfg.pos[2] + forwardZ * 1.15];

    const halfX = Math.abs(Math.cos(cfg.rotY)) * (w * 0.5) + Math.abs(Math.sin(cfg.rotY)) * 0.42;
    const halfZ = Math.abs(Math.sin(cfg.rotY)) * (w * 0.5) + Math.abs(Math.cos(cfg.rotY)) * 0.42;
    colliders.push({
      type: 'aabb',
      id: `${cfg.id}-col`,
      minX: cfg.pos[0] - halfX,
      maxX: cfg.pos[0] + halfX,
      minY: 0,
      maxY: 0.9,
      minZ: cfg.pos[2] - halfZ,
      maxZ: cfg.pos[2] + halfZ,
      tag: 'bench',
    });

    seats.push({
      id: cfg.id,
      label: cfg.label,
      zone: cfg.zone,
      position: seatPos,
      lookAt: cfg.lookAt,
      standPosition: standPos,
      seatHeight: 0.50,
    });

    interactables.push({
      id: `interact-${cfg.id}`,
      kind: 'seat',
      label: cfg.label,
      promptText: `Sit at ${cfg.label}`,
      zone: cfg.zone,
      position: [seatPos[0], 0.5, seatPos[2]],
      mesh: bench,
      radius: 8.5,
      seatId: cfg.id,
    });
  };

  // 5 Sculpted Organic Planter Benches around Plaza & Public Art
  addPlanterBench({
    id: 'seat-plaza-orb-west',
    label: 'The Orb West Planter Bench',
    zone: 'plaza',
    pos: [-8.8, 0, 29.5],
    rotY: Math.PI * 0.5,
    lookAt: [2, 4.5, 30],
    width: 4.0,
  });
  addPlanterBench({
    id: 'seat-plaza-orb-east',
    label: 'The Orb East Planter Bench',
    zone: 'plaza',
    pos: [13.8, 0, 29.5],
    rotY: -Math.PI * 0.5,
    lookAt: [2, 4.5, 30],
    width: 4.0,
  });
  addPlanterBench({
    id: 'seat-plaza-orb-south',
    label: 'Central Plaza Canopy Bench',
    zone: 'plaza',
    pos: [2.0, 0, 41.2],
    rotY: Math.PI,
    lookAt: [2, 7.5, 10],
    width: 4.2,
  });
  addPlanterBench({
    id: 'seat-plaza-curious',
    label: 'Curious Grizzly Overlook Bench',
    zone: 'art-walk',
    pos: [-22.4, 0, 24.0],
    rotY: -Math.PI * 0.42,
    lookAt: [-30, 1.8, 22],
    width: 3.4,
  });
  addPlanterBench({
    id: 'seat-plaza-rockspinner',
    label: 'Rockspinner Plaza Bench',
    zone: 'art-walk',
    pos: [-28.8, 0, 38.2],
    rotY: -Math.PI * 0.5,
    lookAt: [-36, 1.6, 38],
    width: 3.4,
  });

  // 4 Architectural Lounge Benches overlooking Quantum Meditation II, Go, Halo & Arrival Court
  addLoungeBench({
    id: 'seat-plaza-quantum',
    label: 'Quantum Meditation Axis Bench',
    zone: 'art-walk',
    pos: [16.0, 0, 36.2],
    rotY: 0, // faces +Z straight down Quantum Meditation II's vanishing axis!
    lookAt: [16, 1.8, 44],
    width: 2.8,
  });
  addLoungeBench({
    id: 'seat-plaza-go',
    label: 'Go Art Wall Bench',
    zone: 'art-walk',
    pos: [26.2, 0, 21.8],
    rotY: Math.PI * 0.5,
    lookAt: [34, 1.8, 22],
    width: 2.8,
  });
  addLoungeBench({
    id: 'seat-garden-halo',
    label: 'Halo Oak Grove Bench',
    zone: 'art-walk',
    pos: [30.2, 0, 46.5],
    rotY: Math.PI * 0.62,
    lookAt: [38, 2.8, 44],
    width: 2.8,
  });
  addLoungeBench({
    id: 'seat-arrival-court',
    label: 'Shoreline Arrival Bench',
    zone: 'entrance',
    pos: [-42.2, 0, 14.5],
    rotY: 0.45,
    lookAt: [-24, 4.5, 4],
    width: 2.8,
  });

  // Low Architectural Amphitheater Seating Steps (3 stepped warm-teak & travertine tiers)
  // Positioned along South Plaza at X:[-14,-4], Z:[45.5,49.5] overlooking The Orb & Gradient Canopy!
  const amphiGroup = new THREE.Group();
  amphiGroup.position.set(-9.0, 0, 47.4);
  amphiGroup.rotation.y = 0.22; // gently angled toward The Orb & Canopy peak

  const tierWidths = [9.2, 9.8, 10.4];
  for (let t = 0; t < 3; t++) {
    const h = 0.36 * (t + 1);
    const zOff = -1.1 + t * 1.05;
    const concreteStep = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tierWidths[t], h, 1.02)),
      precastMat,
    );
    concreteStep.position.set(0, h * 0.5, zOff);
    concreteStep.castShadow = true;
    concreteStep.receiveShadow = true;
    amphiGroup.add(concreteStep);

    // Teak seating cap atop each tier
    const teakCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(tierWidths[t] - 0.16, 0.055, 0.78)),
      benchTeakMat,
    );
    teakCap.position.set(0, h + 0.025, zOff - 0.06);
    teakCap.castShadow = true;
    teakCap.receiveShadow = true;
    amphiGroup.add(teakCap);
  }
  bakeGroupByMaterial(amphiGroup, trackGeo);
  group.add(amphiGroup);

  colliders.push({
    type: 'aabb',
    id: 'amphitheater-steps-col',
    minX: -14.2,
    maxX: -3.8,
    minY: 0,
    maxY: 1.2,
    minZ: 45.6,
    maxZ: 49.4,
    tag: 'amphitheater',
  });

  // Register 2 SeatSpots on the Amphitheater tiers
  const amphiSeats: Array<{
    id: string;
    label: string;
    pos: Vec3Tuple;
    stand: Vec3Tuple;
    seatHeight: number;
  }> = [
    {
      id: 'seat-amphitheater-lower',
      label: 'Plaza Amphitheater Lower Step',
      pos: [-10.8, 0, 46.2],
      stand: [-11.2, 0, 44.6],
      seatHeight: 0.42,
    },
    {
      id: 'seat-amphitheater-upper',
      label: 'Plaza Amphitheater Upper Step',
      pos: [-6.4, 0, 48.0],
      stand: [-6.0, 0, 44.6],
      seatHeight: 0.78,
    },
  ];

  for (const aSeat of amphiSeats) {
    seats.push({
      id: aSeat.id,
      label: aSeat.label,
      zone: 'plaza',
      position: aSeat.pos,
      lookAt: [0, 7.2, 12],
      standPosition: aSeat.stand,
      seatHeight: aSeat.seatHeight,
    });

    // Dedicated subtle clickable cushion hitbox on each step
    const hitPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.18, 0.85)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    hitPad.position.set(aSeat.pos[0], aSeat.seatHeight, aSeat.pos[2]);
    group.add(hitPad);

    interactables.push({
      id: `interact-${aSeat.id}`,
      kind: 'seat',
      label: aSeat.label,
      promptText: `Sit at ${aSeat.label}`,
      zone: 'plaza',
      position: [aSeat.pos[0], aSeat.seatHeight, aSeat.pos[2]],
      mesh: hitPad,
      radius: 9,
      seatId: aSeat.id,
    });
  }

  // ============================================================================
  // 8. ARCHITECTURAL BOLLARD PATH LIGHTS (28 INSTANCED BOLLARDS + DUSK/NIGHT POOLS)
  // ============================================================================
  const bollardCoords: Array<[number, number]> = [
    // Arrival & Shoreline approach
    [-52, 4],
    [-52, 18],
    [-46, 20],
    [-42, 32],
    [-42, 45],
    // Central Plaza & The Orb loop
    [-16, 21],
    [-16, 35],
    [-16, 48],
    [-2, 51],
    [6, 51],
    [16, 22],
    [16, 32],
    // South art-walk & Charleston Park transition
    [-28, 51],
    [-38, 51],
    [12, 50],
    [22, 50],
    [32, 51],
    [43, 51],
    // East garden & Halo / Go border
    [28, 16],
    [41, 16],
    [47, 24],
    [49, 34],
    [47, 44],
    [48, 4],
    // West ADA bay perimeter safety bollards
    [-52.6, -8.5],
    [-52.6, -5.5],
    [-52.6, -2.5],
    [-52.6, 0.5],
  ];

  const bollardBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c3036',
      metalness: 0.76,
      roughness: 0.34,
    }),
  );
  const bollardLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff4dc',
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.08,
      roughness: 0.25,
      metalness: 0.05,
    }),
  );

  // Body stops below the lens so the glowing lens band is fully exposed (y: 0..0.65)
  const bBodyGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.65, 12));
  const bLensGeo = trackGeo(new THREE.CylinderGeometry(0.084, 0.084, 0.14, 12));
  const bCapGeo = trackGeo(new THREE.CylinderGeometry(0.092, 0.092, 0.05, 12));

  const bodyInst = new THREE.InstancedMesh(bBodyGeo, bollardBodyMat, bollardCoords.length);
  const lensInst = new THREE.InstancedMesh(bLensGeo, bollardLensMat, bollardCoords.length);
  const capInst = new THREE.InstancedMesh(bCapGeo, bollardBodyMat, bollardCoords.length);
  bodyInst.castShadow = true;
  bodyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  bollardCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 0.325, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 0.72, z);
    dummy.updateMatrix();
    lensInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 0.815, z);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  });
  bodyInst.instanceMatrix.needsUpdate = true;
  lensInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(bodyInst, lensInst, capInst);

  // 6 strategic warm evening PointLight pools across plaza & pathways
  const poolCoords: Array<[number, number]> = [
    [-46, 20],
    [-28, 34],
    [-10, 44],
    [16, 36],
    [32, 26],
    [44, 42],
  ];
  const pathLights: THREE.PointLight[] = [];
  for (const [lx, lz] of poolCoords) {
    const pt = new THREE.PointLight('#ffbe73', 0, 14, 1.8);
    pt.position.set(lx, 1.35, lz);
    pt.castShadow = false;
    group.add(pt);
    pathLights.push(pt);
  }

  let currentGlow = 0;
  let graphicsQuality: GraphicsQuality = ctx.getGraphicsQuality();

  const targetGlowForTime = (t: TimeOfDay): number => {
    switch (t) {
      case 'morning':
        return 0.12;
      case 'afternoon':
        return 0.0;
      case 'golden-hour':
        return 0.42;
      case 'sunset':
        return 0.78;
      case 'night':
        return 1.0;
    }
  };

  const update = (dt: number, _elapsed: number, timeOfDay: TimeOfDay) => {
    const target = targetGlowForTime(timeOfDay);
    currentGlow += (target - currentGlow) * Math.min(1, dt * 3.5);

    bollardLensMat.emissiveIntensity = 0.08 + currentGlow * 3.8;
    const enablePools = graphicsQuality !== 'low';
    const lightIntensity = enablePools ? currentGlow * 5.2 : 0;
    for (let i = 0; i < pathLights.length; i++) {
      pathLights[i].intensity = lightIntensity;
    }
  };

  const setGraphicsQuality = (quality: GraphicsQuality) => {
    graphicsQuality = quality;
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    group.clear();
  };

  return {
    group,
    colliders,
    interactables,
    seats,
    update,
    setGraphicsQuality,
    dispose,
  };
}
