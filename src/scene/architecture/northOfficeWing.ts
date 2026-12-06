import * as THREE from 'three';
import type { SceneModuleContext, TimeOfDay } from '../../types/world';
import {
  BUILDING_BOUNDS,
  CONCOURSE_CEILING_Y,
  NORTH_OFFICE_WING,
  STANDARD_CEILING_Y,
} from '../siteLayout';

export interface NorthOfficeWingResult {
  group: THREE.Group;
  updateLighting: (timeOfDay: TimeOfDay, dt: number) => void;
  dispose: () => void;
}

interface BoxTransform {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}

function createInstancedBoxes(
  name: string,
  transforms: BoxTransform[],
  material: THREE.Material,
  castShadow = false,
  receiveShadow = false,
): { mesh: THREE.InstancedMesh; geo: THREE.BoxGeometry } {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const inst = new THREE.InstancedMesh(geo, material, Math.max(1, transforms.length));
  inst.name = name;
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;

  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  for (let i = 0; i < transforms.length; i++) {
    const t = transforms[i];
    pos.set(t.x, t.y, t.z);
    scale.set(t.sx, t.sy, t.sz);
    mat.compose(pos, quat, scale);
    inst.setMatrixAt(i, mat);
  }
  inst.instanceMatrix.needsUpdate = true;
  return { mesh: inst, geo };
}

/**
 * Builds the refined, multi-tier glazed & warm mass-timber North Office Wing
 * tucked cleanly beneath the sweeping dragonscale canopy, plus the finished
 * architectural roof decks above the public ground-floor Visitor Experience rooms.
 */
export function buildNorthOfficeWing(ctx: SceneModuleContext): NorthOfficeWingResult {
  const group = new THREE.Group();
  group.name = 'north-office-wing-and-roof-decks';
  const disposables: Array<{ dispose: () => void }> = [];

  // Cloned textures with tuned tiling
  const timberSrc = ctx.textures.getMassTimberSlats();
  const timberMap = timberSrc.map.clone();
  const timberRough = timberSrc.roughnessMap.clone();
  const timberBump = timberSrc.bumpMap.clone();
  for (const t of [timberMap, timberRough, timberBump]) {
    t.repeat.set(12, 2);
    t.needsUpdate = true;
    disposables.push(t);
  }

  const concreteSrc = ctx.textures.getPlazaConcrete();
  const roofBallastMap = concreteSrc.map.clone();
  const roofBallastRough = concreteSrc.roughnessMap.clone();
  for (const t of [roofBallastMap, roofBallastRough]) {
    t.repeat.set(14, 6);
    t.needsUpdate = true;
    disposables.push(t);
  }

  // Materials
  const architecturalConcreteMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2cdc4'),
    map: roofBallastMap,
    roughnessMap: roofBallastRough,
    roughness: 0.85,
    metalness: 0.04,
  });
  const warmTimberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfa373'),
    map: timberMap,
    roughnessMap: timberRough,
    bumpMap: timberBump,
    bumpScale: 0.04,
    roughness: 0.66,
    metalness: 0.05,
  });
  const bronzeMullionMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2d2b28'),
    metalness: 0.78,
    roughness: 0.34,
  });
  const satinAluminumMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8cdd3'),
    metalness: 0.8,
    roughness: 0.28,
  });
  const officeGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cde0e8'),
    metalness: 0.16,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 1.75,
    depthWrite: false,
  });
  const balustradeGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d7e7ee'),
    metalness: 0.1,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.3,
    envMapIntensity: 1.5,
    depthWrite: false,
  });
  // Warm interior ceiling & workspace glow material that blooms smoothly at dusk/night
  const officeInteriorGlowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ece2d2'),
    emissive: new THREE.Color('#ffbe6e'),
    emissiveIntensity: 0.12,
    roughness: 0.55,
    metalness: 0.05,
  });
  const interiorCoreWallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfd7ca'),
    roughness: 0.78,
    metalness: 0.02,
    emissive: new THREE.Color('#f7b96b'),
    emissiveIntensity: 0.04,
  });
  const sedumGreenRoofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#647e4c'),
    roughness: 0.92,
    metalness: 0.0,
  });
  const planterSoilMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a4b3c'),
    roughness: 0.95,
  });
  const skylightRoofWellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6e8f2'),
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
    emissive: new THREE.Color('#ffca7a'),
    emissiveIntensity: 0.08,
  });

  disposables.push(
    architecturalConcreteMat,
    warmTimberMat,
    bronzeMullionMat,
    satinAluminumMat,
    officeGlassMat,
    balustradeGlassMat,
    officeInteriorGlowMat,
    interiorCoreWallMat,
    sedumGreenRoofMat,
    planterSoilMat,
    skylightRoofWellMat,
  );

  // ============================================================================
  // 1. NORTH OFFICE WING — LEVEL 1 (X:[-51.6, 47.6], Z:[-53.6, -20.25], Y:0..7.2m)
  // ============================================================================
  const l1MinX = NORTH_OFFICE_WING.minX + 0.4;
  const l1MaxX = NORTH_OFFICE_WING.maxX - 0.4;
  const l1MinZ = NORTH_OFFICE_WING.minZ + 0.4;
  const l1MaxZ = NORTH_OFFICE_WING.maxZ - 0.25;
  const l1W = l1MaxX - l1MinX; // 99.2m
  const l1D = l1MaxZ - l1MinZ; // 33.35m
  const l1CX = (l1MinX + l1MaxX) * 0.5;
  const l1CZ = (l1MinZ + l1MaxZ) * 0.5;

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    cast = true,
    receive = true,
  ): THREE.Mesh => {
    const geo = new THREE.BoxGeometry(w, h, d);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    group.add(m);
    return m;
  };

  // Level 1 Ground Plinth & Floor Slab
  addBox(l1W + 0.6, 0.42, l1D + 0.4, l1CX, 0.21, l1CZ, architecturalConcreteMat, false, true);

  // Level 1 Interior Architectural Depth (recessed warm workspace core + sculptural timber stairwell drums)
  addBox(l1W - 9.0, 6.2, l1D - 8.0, l1CX, 3.5, l1CZ, interiorCoreWallMat, false, false);
  // Warm illuminated L1 ceiling slab visible through the perimeter glazing
  addBox(l1W - 1.4, 0.22, l1D - 1.4, l1CX, 6.45, l1CZ, officeInteriorGlowMat, false, false);

  // Two sculptural cylindrical timber atrium stair drums inside Level 1 & Level 2
  const drumGeo = new THREE.CylinderGeometry(4.2, 4.2, 12.8, 28);
  disposables.push(drumGeo);
  for (const dx of [-26, 24]) {
    const drum = new THREE.Mesh(drumGeo, warmTimberMat);
    drum.position.set(dx, 6.6, -35.5);
    group.add(drum);
  }

  // Level 1 Glass Curtain Wall Envelopes (West, North, East faces)
  const l1GlassH = 6.2;
  const l1GlassY = 0.42 + l1GlassH * 0.5;
  addBox(0.08, l1GlassH, l1D, l1MinX, l1GlassY, l1CZ, officeGlassMat, false, false); // West
  addBox(0.08, l1GlassH, l1D, l1MaxX, l1GlassY, l1CZ, officeGlassMat, false, false); // East
  addBox(l1W, l1GlassH, 0.08, l1CX, l1GlassY, l1MinZ, officeGlassMat, false, false); // North

  // Cantilevered Level 2 Terrace Deck & Warm Mass-Timber Spandrel Band (Y: 6.62 -> 7.28m)
  const deckW = l1W + 1.2;
  const deckD = l1D + 0.8;
  addBox(deckW, 0.52, deckD, l1CX, 6.88, l1CZ - 0.15, warmTimberMat, true, true);
  // Crisp satin aluminum drip fascia around the terrace slab
  addBox(deckW + 0.14, 0.14, deckD + 0.14, l1CX, 7.21, l1CZ - 0.15, satinAluminumMat, false, true);

  // ============================================================================
  // 2. STEPPED-BACK LEVEL 2 GLAZED OFFICE PAVILION (Y: 7.28 -> 13.45m)
  // ============================================================================
  const l2MinX = -44.2;
  const l2MaxX = 40.2;
  const l2MinZ = -46.2;
  const l2MaxZ = -22.2;
  const l2W = l2MaxX - l2MinX; // 88m
  const l2D = l2MaxZ - l2MinZ; // 26m
  const l2CX = (l2MinX + l2MaxX) * 0.5; // -2
  const l2CZ = (l2MinZ + l2MaxZ) * 0.5; // -35.2
  const l2BaseY = 7.28;
  const l2H = 6.0;
  const l2MidY = l2BaseY + l2H * 0.5;

  // Level 2 Recessed Interior Workspace Core & Glowing Ceiling Plane
  addBox(l2W - 8.5, l2H - 0.5, l2D - 7.5, l2CX, l2MidY, l2CZ, interiorCoreWallMat, false, false);
  addBox(l2W - 1.2, 0.24, l2D - 1.2, l2CX, l2BaseY + l2H - 0.22, l2CZ, officeInteriorGlowMat, false, false);

  // Level 2 Glass Curtain Wall Envelopes (All 4 sides: South overlooks Concourse roof!)
  addBox(0.08, l2H, l2D, l2MinX, l2MidY, l2CZ, officeGlassMat, false, false); // West
  addBox(0.08, l2H, l2D, l2MaxX, l2MidY, l2CZ, officeGlassMat, false, false); // East
  addBox(l2W, l2H, 0.08, l2CX, l2MidY, l2MinZ, officeGlassMat, false, false); // North
  addBox(l2W, l2H, 0.08, l2CX, l2MidY, l2MaxZ, officeGlassMat, false, false); // South

  // Level 2 Roof Slab, Fascia, and Green-Roof / Ballast Finish (Y: 13.28 -> 13.78m)
  addBox(l2W + 1.4, 0.44, l2D + 1.4, l2CX, 13.5, l2CZ, warmTimberMat, true, true);
  addBox(l2W + 1.5, 0.12, l2D + 1.5, l2CX, 13.78, l2CZ, satinAluminumMat, false, true);
  addBox(l2W - 1.0, 0.14, l2D - 1.0, l2CX, 13.82, l2CZ, architecturalConcreteMat, false, true);

  // Recessed central rooftop acoustic-timber mechanical penthouse screens (well under 26.5m canopy crest!)
  addBox(22, 1.8, 9.5, -18, 14.75, -35, warmTimberMat, true, true);
  addBox(22, 1.8, 9.5, 16, 14.75, -35, warmTimberMat, true, true);

  // ============================================================================
  // 3. INSTANCED MULLIONS, TRANSOMS & VERTICAL TIMBER SUN-SHADING LOUVERS
  // ============================================================================
  const mullionBoxes: BoxTransform[] = [];
  const timberLouverBoxes: BoxTransform[] = [];

  // Level 1 perimeter mullions (spaced every 3.1m)
  for (let x = l1MinX; x <= l1MaxX + 0.1; x += 3.1) {
    const cx = Math.min(x, l1MaxX);
    mullionBoxes.push({ x: cx, y: l1GlassY, z: l1MinZ, sx: 0.11, sy: l1GlassH, sz: 0.2 });
  }
  for (let z = l1MinZ; z <= l1MaxZ + 0.1; z += 3.1) {
    const cz = Math.min(z, l1MaxZ);
    mullionBoxes.push({ x: l1MinX, y: l1GlassY, z: cz, sx: 0.2, sy: l1GlassH, sz: 0.11 });
    mullionBoxes.push({ x: l1MaxX, y: l1GlassY, z: cz, sx: 0.2, sy: l1GlassH, sz: 0.11 });
  }
  // Level 1 horizontal transoms
  mullionBoxes.push(
    { x: l1CX, y: 3.7, z: l1MinZ, sx: l1W, sy: 0.12, sz: 0.18 },
    { x: l1MinX, y: 3.7, z: l1CZ, sx: 0.18, sy: 0.12, sz: l1D },
    { x: l1MaxX, y: 3.7, z: l1CZ, sx: 0.18, sy: 0.12, sz: l1D },
  );

  // Level 2 perimeter mullions + architectural vertical timber solar louver fins
  for (let x = l2MinX; x <= l2MaxX + 0.1; x += 2.75) {
    const cx = Math.min(x, l2MaxX);
    mullionBoxes.push({ x: cx, y: l2MidY, z: l2MinZ, sx: 0.1, sy: l2H, sz: 0.18 });
    mullionBoxes.push({ x: cx, y: l2MidY, z: l2MaxZ, sx: 0.1, sy: l2H, sz: 0.18 });
  }
  for (let z = l2MinZ; z <= l2MaxZ + 0.1; z += 2.6) {
    const cz = Math.min(z, l2MaxZ);
    mullionBoxes.push({ x: l2MinX, y: l2MidY, z: cz, sx: 0.18, sy: l2H, sz: 0.1 });
    mullionBoxes.push({ x: l2MaxX, y: l2MidY, z: cz, sx: 0.18, sy: l2H, sz: 0.1 });
  }
  // Level 2 horizontal transoms
  mullionBoxes.push(
    { x: l2CX, y: l2BaseY + 3.1, z: l2MinZ, sx: l2W, sy: 0.11, sz: 0.16 },
    { x: l2CX, y: l2BaseY + 3.1, z: l2MaxZ, sx: l2W, sy: 0.11, sz: 0.16 },
    { x: l2MinX, y: l2BaseY + 3.1, z: l2CZ, sx: 0.16, sy: 0.11, sz: l2D },
    { x: l2MaxX, y: l2BaseY + 3.1, z: l2CZ, sx: 0.16, sy: 0.11, sz: l2D },
  );

  // Vertical mass-timber sun-shading louver fins on East/West solar facades & South terrace accents
  for (let z = l2MinZ + 1.2; z <= l2MaxZ - 1.2; z += 1.3) {
    timberLouverBoxes.push({ x: l2MinX - 0.28, y: l2MidY, z, sx: 0.42, sy: l2H - 0.15, sz: 0.08 });
    timberLouverBoxes.push({ x: l2MaxX + 0.28, y: l2MidY, z, sx: 0.42, sy: l2H - 0.15, sz: 0.08 });
  }
  for (let x = l2MinX + 2.0; x <= l2MaxX - 2.0; x += 2.75) {
    timberLouverBoxes.push({ x, y: l2MidY, z: l2MaxZ + 0.24, sx: 0.08, sy: l2H - 0.15, sz: 0.36 });
  }

  const mullionsInst = createInstancedBoxes('office-wing-mullions', mullionBoxes, bronzeMullionMat, false, false);
  const louversInst = createInstancedBoxes('office-wing-timber-louvers', timberLouverBoxes, warmTimberMat, true, false);
  disposables.push(mullionsInst.geo, louversInst.geo);
  group.add(mullionsInst.mesh, louversInst.mesh);

  // ============================================================================
  // 4. LEVEL 2 WRAPAROUND TERRACE BALUSTRADES & BIOPHILIC PLANTERS (Y = 7.28m)
  // ============================================================================
  const railH = 1.1;
  const railY = l2BaseY + railH * 0.5;
  const deckMinX = l1CX - deckW * 0.5 + 0.18;
  const deckMaxX = l1CX + deckW * 0.5 - 0.18;
  const deckMinZ = l1CZ - 0.15 - deckD * 0.5 + 0.18;

  // Low-iron glass terrace railings on West, North, and East deck edges
  addBox(0.05, railH, deckD - 0.36, deckMinX, railY, l1CZ - 0.15, balustradeGlassMat, false, false);
  addBox(0.05, railH, deckD - 0.36, deckMaxX, railY, l1CZ - 0.15, balustradeGlassMat, false, false);
  addBox(deckW - 0.36, railH, 0.05, l1CX, railY, deckMinZ, balustradeGlassMat, false, false);
  // Top bronze handrail caps
  addBox(0.09, 0.06, deckD - 0.32, deckMinX, l2BaseY + railH, l1CZ - 0.15, bronzeMullionMat, false, false);
  addBox(0.09, 0.06, deckD - 0.32, deckMaxX, l2BaseY + railH, l1CZ - 0.15, bronzeMullionMat, false, false);
  addBox(deckW - 0.32, 0.06, 0.09, l1CX, l2BaseY + railH, deckMinZ, bronzeMullionMat, false, false);

  // Terrace raised cedar planters with lush California sedum/sage hedges
  const planterSpecs: Array<[number, number, number, number]> = [
    [-49.2, -35.5, 1.8, 22],
    [45.2, -35.5, 1.8, 22],
    [-25, -51.4, 24, 1.9],
    [22, -51.4, 24, 1.9],
  ];
  for (const [px, pz, pw, pd] of planterSpecs) {
    addBox(pw, 0.62, pd, px, l2BaseY + 0.31, pz, warmTimberMat, true, true);
    addBox(pw - 0.25, 0.14, pd - 0.25, px, l2BaseY + 0.6, pz, planterSoilMat, false, true);
    addBox(pw - 0.32, 0.42, pd - 0.32, px, l2BaseY + 0.84, pz, sedumGreenRoofMat, false, true);
  }

  // ============================================================================
  // 5. PUBLIC VISITOR EXPERIENCE ROOF DECKS (STRICTLY ABOVE CEILINGS -> ZERO Z-FIGHT)
  // ============================================================================
  const pubW = BUILDING_BOUNDS.maxX - BUILDING_BOUNDS.minX; // 90m
  const pubCX = (BUILDING_BOUNDS.minX + BUILDING_BOUNDS.maxX) * 0.5; // -3

  // 5A. Ground-Floor Public Rooms Roof Slab (Z:[-14, +4], Y: 6.24 -> 6.84m)
  const roomsD = 18.0; // -14 to +4
  const roomsCZ = -5.0;
  const roomsRoofBaseY = STANDARD_CEILING_Y + 0.04; // 6.24m (clean clearance above interiors ceiling!)
  const roomsRoofH = 0.6;
  const roomsRoofTopY = roomsRoofBaseY + roomsRoofH; // 6.84m

  // Structural slab & cantilevered warm timber soffit overhang trim (extends +0.6m outward)
  addBox(pubW + 1.1, roomsRoofH, roomsD + 0.9, pubCX, roomsRoofBaseY + roomsRoofH * 0.5, roomsCZ + 0.35, warmTimberMat, true, true);
  // Crisp anodized aluminum coping edge wrapping public pavilion roofline
  addBox(pubW + 1.24, 0.14, roomsD + 1.04, pubCX, roomsRoofTopY + 0.05, roomsCZ + 0.35, satinAluminumMat, false, true);
  // Ballast roof finish
  addBox(pubW - 0.6, 0.08, roomsD - 0.6, pubCX, roomsRoofTopY + 0.06, roomsCZ, architecturalConcreteMat, false, true);

  // Biophilic sedum green-roof trays & crisp recessed architectural skylights on the public roof deck
  const greenTrays: Array<[number, number, number, number]> = [
    [-34, -5.0, 22, 11.5], // Above Google Store
    [-13, -5.0, 9.5, 11.5], // Above Pop-Up Shop
    [7, -5.0, 20, 11.5], // Above Café @ Mountain View
    [31, -5.0, 17, 11.5], // Above The Huddle
  ];
  for (const [gx, gz, gw, gd] of greenTrays) {
    addBox(gw + 0.4, 0.24, gd + 0.4, gx, roomsRoofTopY + 0.16, gz, bronzeMullionMat, false, true);
    addBox(gw, 0.2, gd, gx, roomsRoofTopY + 0.2, gz, sedumGreenRoofMat, false, true);
    // Architectural skylight curb nestled in each green-roof tray
    addBox(gw * 0.42, 0.32, 3.2, gx, roomsRoofTopY + 0.34, gz, bronzeMullionMat, false, true);
    addBox(gw * 0.42 - 0.24, 0.12, 2.96, gx, roomsRoofTopY + 0.52, gz, skylightRoofWellMat, false, false);
  }

  // Frameless glass terrace parapet along South, West, East public roofline (polished aerial look)
  const pubRailY = roomsRoofTopY + 0.55;
  addBox(pubW + 0.8, 0.9, 0.05, pubCX, pubRailY, 4.45, balustradeGlassMat, false, false);
  addBox(0.05, 0.9, roomsD + 0.5, -48.35, pubRailY, roomsCZ + 0.2, balustradeGlassMat, false, false);
  addBox(0.05, 0.9, roomsD + 0.5, 42.35, pubRailY, roomsCZ + 0.2, balustradeGlassMat, false, false);

  // 5B. Double-Height Gradient Canvas Concourse Roof Deck (Z:[-20, -14], Y: 9.24 -> 9.84m)
  const concD = 6.2;
  const concCZ = -17.0;
  const concBaseY = CONCOURSE_CEILING_Y + 0.04; // 9.24m
  const concH = 0.6;
  const concTopY = concBaseY + concH; // 9.84m

  addBox(pubW + 1.0, concH, concD + 0.4, pubCX, concBaseY + concH * 0.5, concCZ, warmTimberMat, true, true);
  addBox(pubW + 1.14, 0.14, concD + 0.54, pubCX, concTopY + 0.05, concCZ, satinAluminumMat, false, true);
  addBox(pubW - 0.6, 0.08, concD - 0.6, pubCX, concTopY + 0.06, concCZ, architecturalConcreteMat, false, true);

  // Continuous glowing skylight spine running along the Concourse roof deck
  addBox(pubW - 14, 0.32, 2.4, pubCX, concTopY + 0.22, concCZ, bronzeMullionMat, false, true);
  addBox(pubW - 14.3, 0.12, 2.1, pubCX, concTopY + 0.4, concCZ, skylightRoofWellMat, false, false);

  // ============================================================================
  // 6. DYNAMIC DAY / NIGHT RESPONSE FOR OFFICE WING INTERIOR GLOW
  // ============================================================================
  let curGlow = 0.12;
  let targetGlow = 0.12;

  function resolveTargetGlow(time: TimeOfDay): number {
    switch (time) {
      case 'morning':
        return 0.16;
      case 'afternoon':
        return 0.08;
      case 'golden-hour':
        return 0.52;
      case 'sunset':
        return 0.85;
      case 'night':
        return 1.25;
    }
  }

  function updateLighting(timeOfDay: TimeOfDay, dt: number): void {
    targetGlow = resolveTargetGlow(timeOfDay);
    const alpha = Math.min(1, 1 - Math.exp(-Math.max(0.001, dt) * 3.5));
    curGlow += (targetGlow - curGlow) * alpha;

    officeInteriorGlowMat.emissiveIntensity = curGlow;
    interiorCoreWallMat.emissiveIntensity = curGlow * 0.28;
    skylightRoofWellMat.emissiveIntensity = 0.06 + curGlow * 0.72;
    officeGlassMat.opacity = 0.44 - Math.min(0.14, curGlow * 0.1);
  }

  updateLighting(ctx.getTimeOfDay(), 1);

  return {
    group,
    updateLighting,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      group.clear();
    },
  };
}
