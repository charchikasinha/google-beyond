import * as THREE from 'three';
import type { SceneModuleContext, TimeOfDay } from '../../types/world';
import {
  BUILDING_BOUNDS,
  CONCOURSE_CEILING_Y,
  NORTH_OFFICE_WING,
  STANDARD_CEILING_Y,
} from '../siteLayout';
import { evaluateCanopyBottomY } from './canopyMath';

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
 * Builds:
 * 1. The soaring 2-story continuous blue-tinted architectural glass office curtain wall
 *    directly above Office Entrance, Google Store, Café & The Huddle (y = 7.16m cleanly up to
 *    the curving white space-frame canopy soffit across X:[-48, 42], Z ≈ 3.65), complete with
 *    dark aluminum mullions, two visible horizontal office floor spandrel slabs (y ≈ 7.2m & 10.6m),
 *    glowing linear office ceiling lights, glass terrace guardrails, and interior workspace
 *    silhouettes visible through the reflective sky-blue glass (Photos 4 & 8).
 * 2. The seamlessly integrated rear multi-tier North Office Wing tucked strictly beneath
 *    Gradient Canopy's dragonscale roof envelope.
 */
export function buildNorthOfficeWing(ctx: SceneModuleContext): NorthOfficeWingResult {
  const group = new THREE.Group();
  group.name = 'two-story-glass-offices-and-north-wing';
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
    color: new THREE.Color('#cfd3d7'),
    map: roofBallastMap,
    roughnessMap: roofBallastRough,
    roughness: 0.84,
    metalness: 0.04,
  });
  const warmTimberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c89968'),
    map: timberMap,
    roughnessMap: timberRough,
    bumpMap: timberBump,
    bumpScale: 0.04,
    roughness: 0.66,
    metalness: 0.05,
  });
  const darkAluminumMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#25282e'),
    metalness: 0.78,
    roughness: 0.32,
  });
  const spandrelMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c333d'),
    metalness: 0.68,
    roughness: 0.36,
  });
  const satinAluminumMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8cdd3'),
    metalness: 0.8,
    roughness: 0.28,
  });
  // Iconic reflective sky-blue architectural curtain-wall glass (Photos 4 & 8)
  const blueOfficeGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#7db5e0'),
    metalness: 0.22,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.96,
    transparent: true,
    opacity: 0.44,
    envMapIntensity: 2.15,
    depthWrite: false,
  });
  const balustradeGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c6e0f0'),
    metalness: 0.12,
    roughness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.32,
    envMapIntensity: 1.65,
    depthWrite: false,
  });
  // Crisp architectural linear LED office ceiling strip lights visible through blue glass
  const linearOfficeLightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f7f9fc'),
    emissive: new THREE.Color('#fff1d6'),
    emissiveIntensity: 0.68,
    roughness: 0.25,
    metalness: 0.05,
  });
  // Warm illuminated interior ceiling & workspace bounce
  const officeCeilingSoffitMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e9ed'),
    emissive: new THREE.Color('#ffdaaa'),
    emissiveIntensity: 0.14,
    roughness: 0.6,
    metalness: 0.04,
  });
  const interiorCoreWallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8dce0'),
    roughness: 0.78,
    metalness: 0.03,
    emissive: new THREE.Color('#f7c688'),
    emissiveIntensity: 0.05,
  });
  // Subtle interior workspace desks, monitors, chairs & structural columns behind the glass
  const workspaceSilhouetteMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3a4350'),
    roughness: 0.68,
    metalness: 0.18,
  });
  const workspaceDeskOakMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8aa86'),
    roughness: 0.62,
    metalness: 0.05,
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

  disposables.push(
    architecturalConcreteMat,
    warmTimberMat,
    darkAluminumMat,
    spandrelMetalMat,
    satinAluminumMat,
    blueOfficeGlassMat,
    balustradeGlassMat,
    linearOfficeLightMat,
    officeCeilingSoffitMat,
    interiorCoreWallMat,
    workspaceSilhouetteMat,
    workspaceDeskOakMat,
    sedumGreenRoofMat,
    planterSoilMat,
  );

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

  // Batch collectors for instanced architectural geometry across both the 2-story front offices & north wing
  const glassBoxes: BoxTransform[] = [];
  const mullionBoxes: BoxTransform[] = [];
  const linearLightBoxes: BoxTransform[] = [];
  const deskBoxes: BoxTransform[] = [];
  const silhouetteBoxes: BoxTransform[] = [];
  const timberLouverBoxes: BoxTransform[] = [];

  // ============================================================================
  // 1. SOARING 2-STORY BLUE-TINTED GLASS OFFICE CURTAIN WALL DIRECTLY ABOVE
  //    OFFICE ENTRANCE, GOOGLE STORE, CAFÉ & THE HUDDLE (Photos 4 & 8!)
  //    X: [-48, 42], Z: [-14 -> +3.65], Y: 7.20m cleanly up to Canopy Soffit!
  // ============================================================================
  const pubMinX = BUILDING_BOUNDS.minX; // -48
  const pubMaxX = BUILDING_BOUNDS.maxX; // +42
  const pubW = pubMaxX - pubMinX; // 90m
  const pubCX = (pubMinX + pubMaxX) * 0.5; // -3
  const southGlassZ = 3.65; // Cleanly steps right above the Z=4 ground-floor storefronts

  // Elevation datums strictly clear above ground ceilings (7.16m) & Concourse ceiling (10.16m)
  const floor2BaseY = STANDARD_CEILING_Y + 0.04; // 7.20m (Office Floor 1 / Building Level 2)
  const floor2SlabH = 0.42;
  const floor2DeckY = floor2BaseY + floor2SlabH; // 7.62m

  const floor3BaseY = 10.56; // Strictly above CONCOURSE_CEILING_Y (10.16m)
  const floor3SlabH = 0.40;
  const floor3DeckY = floor3BaseY + floor3SlabH; // 10.96m

  // 1A. Level 2 Office Floor Slab (Z:[-13.8, +3.72], Y: 7.20 -> 7.62m) — clear of Concourse (Z:-20..-14)!
  const f2Depth = 17.52;
  const f2CZ = (-13.8 + 3.72) * 0.5; // -5.04
  addBox(pubW + 0.2, floor2SlabH, f2Depth, pubCX, floor2BaseY + floor2SlabH * 0.5, f2CZ, architecturalConcreteMat, true, true);
  // Crisp dark charcoal-aluminum exterior spandrel face along Level 2 floor slab edge
  addBox(pubW + 0.32, floor2SlabH + 0.06, 0.24, pubCX, floor2BaseY + floor2SlabH * 0.5, southGlassZ + 0.06, spandrelMetalMat, false, true);

  // Subtle recessed ceiling soffit above Level 2 offices
  addBox(pubW - 1.2, 0.14, f2Depth - 1.2, pubCX, floor3BaseY - 0.08, f2CZ, officeCeilingSoffitMat, false, false);

  // 1B. Level 3 Office Floor Slab (Z:[-22.2, +3.62], Y: 10.56 -> 10.96m) — bridges seamlessly into North Office Wing!
  const f3Depth = 25.82;
  const f3CZ = (-22.2 + 3.62) * 0.5; // -9.29
  addBox(pubW - 0.1, floor3SlabH, f3Depth, pubCX, floor3BaseY + floor3SlabH * 0.5, f3CZ, architecturalConcreteMat, true, true);
  // Crisp dark charcoal-aluminum exterior spandrel face along Level 3 floor slab edge (visible in Photo 4!)
  addBox(pubW + 0.28, floor3SlabH + 0.08, 0.24, pubCX, floor3BaseY + floor3SlabH * 0.5, southGlassZ + 0.06, spandrelMetalMat, false, true);
  // Structural acoustic roof slab crowning the rear Concourse Discovery Gallery (Y: 10.20 -> 10.56m)
  addBox(pubW, 0.36, 6.2, pubCX, CONCOURSE_CEILING_Y + 0.22, -17.0, architecturalConcreteMat, true, true);

  // 1C. Interior Recessed Architectural Core Walls & Open-Plan Workspace Depth (visible through blue glass)
  // Level 2 recessed rear acoustic timber/plaster core wall along Z = -12.6 (leaves spacious 16m visible office bay!)
  addBox(pubW - 8.0, 2.86, 0.5, pubCX, floor2DeckY + 1.43, -12.6, interiorCoreWallMat, false, false);
  // Level 3 recessed warm core wall along Z = -18.0
  addBox(pubW - 10.0, 3.1, 0.5, pubCX, floor3DeckY + 1.55, -18.0, interiorCoreWallMat, false, false);

  // 1D. Continuous 2-Story Blue-Tinted Glass Curtain Wall Hugging the Curving White Space-Frame Soffit!
  //     (South facade Z = 3.65, plus West X = -47.9 and East X = 41.9 return walls)
  const bayWidth = 2.5;
  const southBayCount = Math.round(pubW / bayWidth); // 36 bays across 90m
  const actualBayW = pubW / southBayCount;

  for (let i = 0; i < southBayCount; i++) {
    const x0 = pubMinX + i * actualBayW;
    const x1 = x0 + actualBayW;
    const xMid = (x0 + x1) * 0.5;
    // Match the exact sweeping canopy soffit curve overhead so zero gap & zero roof poke-through!
    const bayTopY = evaluateCanopyBottomY(xMid, southGlassZ) - 0.14;
    const bayH = Math.max(6.4, bayTopY - floor2BaseY);
    const bayMidY = floor2BaseY + bayH * 0.5;

    // Blue-tinted architectural glass bay
    glassBoxes.push({ x: xMid, y: bayMidY, z: southGlassZ, sx: actualBayW - 0.08, sy: bayH - 0.08, sz: 0.07 });

    // Top head channel sealing cleanly under the white space-frame soffit
    mullionBoxes.push({ x: xMid, y: bayTopY, z: southGlassZ, sx: actualBayW + 0.04, sy: 0.16, sz: 0.24 });

    // Intermediate horizontal architectural transoms per office story (matching Photo 4 & Photo 8 mullion rhythm)
    mullionBoxes.push(
      { x: xMid, y: floor2DeckY + 1.48, z: southGlassZ, sx: actualBayW, sy: 0.09, sz: 0.18 },
      { x: xMid, y: floor3DeckY + 1.58, z: southGlassZ, sx: actualBayW, sy: 0.09, sz: 0.18 },
    );
    if (bayTopY > floor3DeckY + 3.65) {
      mullionBoxes.push({ x: xMid, y: floor3DeckY + 3.25, z: southGlassZ, sx: actualBayW, sy: 0.09, sz: 0.18 });
    }

    // Vertical dark-aluminum curtain-wall mullion at left edge of bay (and right edge on final bay)
    const mTopLeft = evaluateCanopyBottomY(x0, southGlassZ) - 0.12;
    const mHLeft = Math.max(6.4, mTopLeft - floor2BaseY);
    mullionBoxes.push({ x: x0, y: floor2BaseY + mHLeft * 0.5, z: southGlassZ, sx: 0.11, sy: mHLeft, sz: 0.22 });

    if (i === southBayCount - 1) {
      const mTopRight = evaluateCanopyBottomY(x1, southGlassZ) - 0.12;
      const mHRight = Math.max(6.4, mTopRight - floor2BaseY);
      mullionBoxes.push({ x: x1, y: floor2BaseY + mHRight * 0.5, z: southGlassZ, sx: 0.11, sy: mHRight, sz: 0.22 });
    }
  }

  // West (X = -47.9) & East (X = 41.9) 2-story blue glass return walls back to North Office Wing (Z = -20.2)
  const sideMinZ = -20.2;
  const sideMaxZ = southGlassZ;
  const sideLen = sideMaxZ - sideMinZ; // 23.85m
  const sideBayCount = 9;
  const sideBayLen = sideLen / sideBayCount;

  for (const sideX of [pubMinX + 0.1, pubMaxX - 0.1]) {
    for (let i = 0; i < sideBayCount; i++) {
      const z0 = sideMinZ + i * sideBayLen;
      const z1 = z0 + sideBayLen;
      const zMid = (z0 + z1) * 0.5;
      // Behind Z = -14 sits the double-height Concourse (ceiling 10.16m), so start return glass at floor3BaseY there
      const baseHere = zMid < -14.0 ? CONCOURSE_CEILING_Y + 0.06 : floor2BaseY;
      const topHere = evaluateCanopyBottomY(sideX, zMid) - 0.16;
      const hHere = Math.max(3.2, topHere - baseHere);
      const midY = baseHere + hHere * 0.5;

      glassBoxes.push({ x: sideX, y: midY, z: zMid, sx: 0.07, sy: hHere - 0.08, sz: sideBayLen - 0.08 });
      mullionBoxes.push(
        { x: sideX, y: topHere, z: zMid, sx: 0.22, sy: 0.16, sz: sideBayLen + 0.04 },
        { x: sideX, y: floor3BaseY + floor3SlabH * 0.5, z: zMid, sx: 0.22, sy: floor3SlabH + 0.04, sz: sideBayLen },
        { x: sideX, y: midY, z: z0, sx: 0.22, sy: hHere, sz: 0.11 },
      );
      if (zMid >= -14.0) {
        mullionBoxes.push({ x: sideX, y: floor2BaseY + floor2SlabH * 0.5, z: zMid, sx: 0.22, sy: floor2SlabH + 0.04, sz: sideBayLen });
      }
    }
  }

  // 1E. Glowing Linear Office Ceiling Lights & Interior Workspace Silhouettes (Visible Through Blue Glass!)
  for (let x = pubMinX + 4.5; x <= pubMaxX - 4.5; x += 6.2) {
    // Level 2 linear ceiling LED strips (running N-S & E-W near the glazed front)
    linearLightBoxes.push(
      { x, y: floor3BaseY - 0.22, z: 0.6, sx: 4.2, sy: 0.08, sz: 0.18 },
      { x, y: floor3BaseY - 0.22, z: -4.2, sx: 4.2, sy: 0.08, sz: 0.18 },
    );

    // Level 3 linear ceiling LED strips suspended cleanly below the white space-frame soffit
    const l3LightY = Math.min(floor3DeckY + 2.85, evaluateCanopyBottomY(x, 0.4) - 1.25);
    linearLightBoxes.push(
      { x, y: l3LightY, z: 0.5, sx: 4.4, sy: 0.09, sz: 0.2 },
      { x, y: l3LightY, z: -4.8, sx: 4.4, sy: 0.09, sz: 0.2 },
    );

    // Subtle interior office worktables, dual monitors, chairs & structural columns (Level 2 & Level 3)
    for (const floorY of [floor2DeckY, floor3DeckY]) {
      // Collaborative oak worktable parallel to south glazing
      deskBoxes.push({ x, y: floorY + 0.74, z: 0.35, sx: 3.4, sy: 0.07, sz: 1.15 });
      // Table legs & chair/monitor silhouettes
      silhouetteBoxes.push(
        { x: x - 1.4, y: floorY + 0.37, z: 0.35, sx: 0.08, sy: 0.72, sz: 0.95 },
        { x: x + 1.4, y: floorY + 0.37, z: 0.35, sx: 0.08, sy: 0.72, sz: 0.95 },
        // Dual desktop monitors catching ambient reflections
        { x: x - 0.85, y: floorY + 1.05, z: 0.35, sx: 0.68, sy: 0.42, sz: 0.06 },
        { x: x + 0.85, y: floorY + 1.05, z: 0.35, sx: 0.68, sy: 0.42, sz: 0.06 },
        // Acoustic desk privacy divider + ergonomic chair silhouettes
        { x, y: floorY + 0.96, z: -0.02, sx: 3.1, sy: 0.38, sz: 0.05 },
        { x: x - 0.85, y: floorY + 0.56, z: 1.28, sx: 0.52, sy: 0.92, sz: 0.46 },
        { x: x + 0.85, y: floorY + 0.56, z: 1.28, sx: 0.52, sy: 0.92, sz: 0.46 },
      );

      // Second row of collaborative conference/studio tables deeper inside
      deskBoxes.push({ x, y: floorY + 0.74, z: -5.4, sx: 3.6, sy: 0.07, sz: 1.4 });
      silhouetteBoxes.push(
        { x: x - 1.1, y: floorY + 0.54, z: -4.4, sx: 0.5, sy: 0.88, sz: 0.45 },
        { x: x + 1.1, y: floorY + 0.54, z: -4.4, sx: 0.5, sy: 0.88, sz: 0.45 },
      );
    }
  }

  // Interior structural office steel columns stepping cleanly behind the south glazing (Photo 8)
  for (let cx = -42; cx <= 38; cx += 10) {
    const colTop = evaluateCanopyBottomY(cx, 2.2) - 0.3;
    const colH = Math.max(6.2, colTop - floor2BaseY);
    silhouetteBoxes.push({ x: cx, y: floor2BaseY + colH * 0.5, z: 2.25, sx: 0.32, sy: colH, sz: 0.32 });
  }

  // 1F. Frameless Glass Balcony Guardrails Along the Stepped Terrace Ledge Above Storefronts (Photo 4 right!)
  //     Runs cleanly atop the projecting cedar-clad Café & Huddle pavilions (X: [-8, 42], Z = 4.28)
  const terraceLedgeMinX = -8.0;
  const terraceLedgeMaxX = 42.0;
  const terraceLedgeW = terraceLedgeMaxX - terraceLedgeMinX;
  const terraceLedgeCX = (terraceLedgeMinX + terraceLedgeMaxX) * 0.5;
  const terraceRailBaseY = floor2BaseY + 0.04; // 7.24m
  const terraceRailH = 1.05;
  addBox(terraceLedgeW, terraceRailH, 0.05, terraceLedgeCX, terraceRailBaseY + terraceRailH * 0.5, 4.28, balustradeGlassMat, false, false);
  addBox(terraceLedgeW + 0.08, 0.06, 0.09, terraceLedgeCX, terraceRailBaseY + terraceRailH, 4.28, darkAluminumMat, false, false);
  // Subtle return rails on West/East ends of the terrace ledge
  addBox(0.05, terraceRailH, 0.65, terraceLedgeMinX, terraceRailBaseY + terraceRailH * 0.5, 3.96, balustradeGlassMat, false, false);
  addBox(0.05, terraceRailH, 0.65, terraceLedgeMaxX, terraceRailBaseY + terraceRailH * 0.5, 3.96, balustradeGlassMat, false, false);

  // Clean architectural coping trim over Office Entrance + Google Store front roof line (Z = 3.92, X: [-48, -8])
  addBox(40.0, 0.14, 0.52, -28.0, floor2BaseY + 0.07, 3.92, darkAluminumMat, false, true);

  // ============================================================================
  // 2. REAR NORTH OFFICE WING — LEVEL 1 (X:[-51.6, 47.6], Z:[-53.6, -20.25], Y:0..7.2m)
  // ============================================================================
  const l1MinX = NORTH_OFFICE_WING.minX + 0.4;
  const l1MaxX = NORTH_OFFICE_WING.maxX - 0.4;
  const l1MinZ = NORTH_OFFICE_WING.minZ + 0.4;
  const l1MaxZ = NORTH_OFFICE_WING.maxZ - 0.25;
  const l1W = l1MaxX - l1MinX; // 99.2m
  const l1D = l1MaxZ - l1MinZ; // 33.35m
  const l1CX = (l1MinX + l1MaxX) * 0.5;
  const l1CZ = (l1MinZ + l1MaxZ) * 0.5;

  // Level 1 Ground Plinth, Recessed Core & Glowing Ceiling Plane
  addBox(l1W + 0.6, 0.42, l1D + 0.4, l1CX, 0.21, l1CZ, architecturalConcreteMat, false, true);
  addBox(l1W - 9.0, 6.2, l1D - 8.0, l1CX, 3.5, l1CZ, interiorCoreWallMat, false, false);
  addBox(l1W - 1.4, 0.22, l1D - 1.4, l1CX, 6.45, l1CZ, officeCeilingSoffitMat, false, false);

  // Two sculptural cylindrical warm-timber atrium stair drums inside North Office Wing
  const drumGeo = new THREE.CylinderGeometry(4.2, 4.2, 13.4, 24);
  disposables.push(drumGeo);
  for (const dx of [-26, 24]) {
    const drum = new THREE.Mesh(drumGeo, warmTimberMat);
    drum.position.set(dx, 6.9, -35.5);
    group.add(drum);
  }

  // Level 1 Blue-Tinted Glass Curtain Wall Envelopes (West, North, East faces)
  const l1GlassH = 6.2;
  const l1GlassY = 0.42 + l1GlassH * 0.5;
  glassBoxes.push(
    { x: l1MinX, y: l1GlassY, z: l1CZ, sx: 0.08, sy: l1GlassH, sz: l1D },
    { x: l1MaxX, y: l1GlassY, z: l1CZ, sx: 0.08, sy: l1GlassH, sz: l1D },
    { x: l1CX, y: l1GlassY, z: l1MinZ, sx: l1W, sy: l1GlassH, sz: 0.08 },
  );

  // Cantilevered Level 2 Terrace Deck & Warm Mass-Timber Spandrel Band (Y: 6.62 -> 7.28m)
  const deckW = l1W + 1.2;
  const deckD = l1D + 0.8;
  addBox(deckW, 0.52, deckD, l1CX, 6.88, l1CZ - 0.15, warmTimberMat, true, true);
  addBox(deckW + 0.14, 0.14, deckD + 0.14, l1CX, 7.21, l1CZ - 0.15, satinAluminumMat, false, true);

  // ============================================================================
  // 3. STEPPED-BACK LEVEL 2/3 NORTH OFFICE PAVILION (Y: 7.28 -> 14.1m, STRICTLY < CANOPY!)
  // ============================================================================
  const l2MinX = -44.2;
  const l2MaxX = 40.2;
  const l2MinZ = -46.2;
  const l2MaxZ = -22.2;
  const l2W = l2MaxX - l2MinX;
  const l2D = l2MaxZ - l2MinZ;
  const l2CX = (l2MinX + l2MaxX) * 0.5;
  const l2CZ = (l2MinZ + l2MaxZ) * 0.5;
  const l2BaseY = 7.28;
  const l2H = 6.6;
  const l2MidY = l2BaseY + l2H * 0.5;

  addBox(l2W - 8.5, l2H - 0.5, l2D - 7.5, l2CX, l2MidY, l2CZ, interiorCoreWallMat, false, false);
  addBox(l2W - 1.2, 0.24, l2D - 1.2, l2CX, l2BaseY + l2H - 0.22, l2CZ, officeCeilingSoffitMat, false, false);

  glassBoxes.push(
    { x: l2MinX, y: l2MidY, z: l2CZ, sx: 0.08, sy: l2H, sz: l2D },
    { x: l2MaxX, y: l2MidY, z: l2CZ, sx: 0.08, sy: l2H, sz: l2D },
    { x: l2CX, y: l2MidY, z: l2MinZ, sx: l2W, sy: l2H, sz: 0.08 },
    { x: l2CX, y: l2MidY, z: l2MaxZ, sx: l2W, sy: l2H, sz: 0.08 },
  );

  // Level 2/3 North Roof Slab, Fascia & Mechanical Screens (verified cleanly below 27.5m canopy crest!)
  const l2TopY = l2BaseY + l2H; // 13.88m
  addBox(l2W + 1.4, 0.42, l2D + 1.4, l2CX, l2TopY + 0.21, l2CZ, warmTimberMat, true, true);
  addBox(l2W + 1.5, 0.12, l2D + 1.5, l2CX, l2TopY + 0.46, l2CZ, satinAluminumMat, false, true);
  addBox(l2W - 1.0, 0.14, l2D - 1.0, l2CX, l2TopY + 0.50, l2CZ, architecturalConcreteMat, false, true);
  addBox(22, 1.5, 9.5, -18, l2TopY + 1.25, -35, warmTimberMat, true, true);
  addBox(22, 1.5, 9.5, 16, l2TopY + 1.25, -35, warmTimberMat, true, true);

  // North wing perimeter mullions & vertical mass-timber solar louvers
  for (let x = l1MinX; x <= l1MaxX + 0.1; x += 3.1) {
    const cx = Math.min(x, l1MaxX);
    mullionBoxes.push({ x: cx, y: l1GlassY, z: l1MinZ, sx: 0.11, sy: l1GlassH, sz: 0.2 });
  }
  for (let z = l1MinZ; z <= l1MaxZ + 0.1; z += 3.1) {
    const cz = Math.min(z, l1MaxZ);
    mullionBoxes.push(
      { x: l1MinX, y: l1GlassY, z: cz, sx: 0.2, sy: l1GlassH, sz: 0.11 },
      { x: l1MaxX, y: l1GlassY, z: cz, sx: 0.2, sy: l1GlassH, sz: 0.11 },
    );
  }
  mullionBoxes.push(
    { x: l1CX, y: 3.7, z: l1MinZ, sx: l1W, sy: 0.12, sz: 0.18 },
    { x: l1MinX, y: 3.7, z: l1CZ, sx: 0.18, sy: 0.12, sz: l1D },
    { x: l1MaxX, y: 3.7, z: l1CZ, sx: 0.18, sy: 0.12, sz: l1D },
  );

  for (let x = l2MinX; x <= l2MaxX + 0.1; x += 2.75) {
    const cx = Math.min(x, l2MaxX);
    mullionBoxes.push(
      { x: cx, y: l2MidY, z: l2MinZ, sx: 0.1, sy: l2H, sz: 0.18 },
      { x: cx, y: l2MidY, z: l2MaxZ, sx: 0.1, sy: l2H, sz: 0.18 },
    );
  }
  for (let z = l2MinZ; z <= l2MaxZ + 0.1; z += 2.6) {
    const cz = Math.min(z, l2MaxZ);
    mullionBoxes.push(
      { x: l2MinX, y: l2MidY, z: cz, sx: 0.18, sy: l2H, sz: 0.1 },
      { x: l2MaxX, y: l2MidY, z: cz, sx: 0.18, sy: l2H, sz: 0.1 },
    );
  }
  mullionBoxes.push(
    { x: l2CX, y: l2BaseY + 3.3, z: l2MinZ, sx: l2W, sy: 0.14, sz: 0.18 },
    { x: l2MinX, y: l2BaseY + 3.3, z: l2CZ, sx: 0.18, sy: 0.14, sz: l2D },
    { x: l2MaxX, y: l2BaseY + 3.3, z: l2CZ, sx: 0.18, sy: 0.14, sz: l2D },
  );

  for (let z = l2MinZ + 1.2; z <= l2MaxZ - 1.2; z += 1.4) {
    timberLouverBoxes.push(
      { x: l2MinX - 0.28, y: l2MidY, z, sx: 0.40, sy: l2H - 0.15, sz: 0.08 },
      { x: l2MaxX + 0.28, y: l2MidY, z, sx: 0.40, sy: l2H - 0.15, sz: 0.08 },
    );
  }

  // North Wing Wraparound Terrace Balustrades & Biophilic Planters (Y = 7.28m)
  const railH = 1.1;
  const railY = l2BaseY + railH * 0.5;
  const deckMinX = l1CX - deckW * 0.5 + 0.18;
  const deckMaxX = l1CX + deckW * 0.5 - 0.18;
  const deckMinZ = l1CZ - 0.15 - deckD * 0.5 + 0.18;

  addBox(0.05, railH, deckD - 0.36, deckMinX, railY, l1CZ - 0.15, balustradeGlassMat, false, false);
  addBox(0.05, railH, deckD - 0.36, deckMaxX, railY, l1CZ - 0.15, balustradeGlassMat, false, false);
  addBox(deckW - 0.36, railH, 0.05, l1CX, railY, deckMinZ, balustradeGlassMat, false, false);
  addBox(0.09, 0.06, deckD - 0.32, deckMinX, l2BaseY + railH, l1CZ - 0.15, darkAluminumMat, false, false);
  addBox(0.09, 0.06, deckD - 0.32, deckMaxX, l2BaseY + railH, l1CZ - 0.15, darkAluminumMat, false, false);
  addBox(deckW - 0.32, 0.06, 0.09, l1CX, l2BaseY + railH, deckMinZ, darkAluminumMat, false, false);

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
  // 4. INSTANTIATE ALL BATCHED GEOMETRIES (ONLY 6 DRAW CALLS FOR THE ENTIRE FACADE!)
  // ============================================================================
  const mullionsInst = createInstancedBoxes('office-facade-mullions', mullionBoxes, darkAluminumMat, false, false);
  const lightsInst = createInstancedBoxes('office-linear-ceiling-lights', linearLightBoxes, linearOfficeLightMat, false, false);
  const desksInst = createInstancedBoxes('office-interior-desks', deskBoxes, workspaceDeskOakMat, false, false);
  const silInst = createInstancedBoxes('office-interior-silhouettes', silhouetteBoxes, workspaceSilhouetteMat, false, false);
  const louversInst = createInstancedBoxes('north-wing-timber-louvers', timberLouverBoxes, warmTimberMat, true, false);
  const glassInst = createInstancedBoxes('office-blue-curtain-glass', glassBoxes, blueOfficeGlassMat, false, false);

  disposables.push(
    mullionsInst.geo,
    lightsInst.geo,
    desksInst.geo,
    silInst.geo,
    louversInst.geo,
    glassInst.geo,
  );
  group.add(
    mullionsInst.mesh,
    lightsInst.mesh,
    desksInst.mesh,
    silInst.mesh,
    louversInst.mesh,
    glassInst.mesh,
  );

  // ============================================================================
  // 5. DYNAMIC DAY / NIGHT RESPONSE FOR 2-STORY GLASS OFFICES
  // ============================================================================
  let curGlow = 0.22;
  let targetGlow = 0.22;
  const targetGlassTint = new THREE.Color('#7db5e0');
  const currentGlassTint = new THREE.Color('#7db5e0');

  function resolveTargetLighting(time: TimeOfDay): { glow: number; glassHex: string } {
    switch (time) {
      case 'morning':
        return { glow: 0.28, glassHex: '#84bce6' };
      case 'afternoon':
        return { glow: 0.16, glassHex: '#73b0e2' };
      case 'golden-hour':
        return { glow: 0.65, glassHex: '#92b4d4' };
      case 'sunset':
        return { glow: 0.96, glassHex: '#6c8ab5' };
      case 'night':
        return { glow: 1.45, glassHex: '#4b688d' };
      default:
        return { glow: 0.16, glassHex: '#73b0e2' };
    }
  }

  function updateLighting(timeOfDay: TimeOfDay, dt: number): void {
    const t = resolveTargetLighting(timeOfDay);
    targetGlow = t.glow;
    targetGlassTint.set(t.glassHex);

    const alpha = Math.min(1, 1 - Math.exp(-Math.max(0.001, dt) * 3.5));
    curGlow += (targetGlow - curGlow) * alpha;
    currentGlassTint.lerp(targetGlassTint, alpha);

    linearOfficeLightMat.emissiveIntensity = 0.45 + curGlow * 1.15;
    officeCeilingSoffitMat.emissiveIntensity = 0.08 + curGlow * 0.55;
    interiorCoreWallMat.emissiveIntensity = curGlow * 0.24;
    blueOfficeGlassMat.color.copy(currentGlassTint);
    // Crisp sky-blue reflection by day; clearer view into warmly lit linear office ceilings at night
    blueOfficeGlassMat.opacity = Math.max(0.28, 0.48 - curGlow * 0.13);
    blueOfficeGlassMat.envMapIntensity = Math.max(1.0, 2.25 - curGlow * 0.72);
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
