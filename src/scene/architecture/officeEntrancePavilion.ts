import * as THREE from 'three';
import type { Interactable } from '../../types/world';
import { OFFICE_VESTIBULE_BOUNDS, TERRACE_Y } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';

export interface OfficeEntranceMaterials {
  lowIronGlassMat: THREE.MeshPhysicalMaterial;
  darkAluminumMat: THREE.MeshStandardMaterial;
  stainlessMat: THREE.MeshStandardMaterial;
  cedarCladdingMat: THREE.MeshStandardMaterial;
  darkCedarSlatMat: THREE.MeshStandardMaterial;
  oakInteriorWallMat: THREE.MeshStandardMaterial;
}

export interface OfficeEntrancePavilionResult {
  group: THREE.Group;
  interactables: Interactable[];
  updateLighting: (glowLevel: number) => void;
  dispose: () => void;
}

interface BoxSpec {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}

function makeInstancedBoxes(
  name: string,
  specs: BoxSpec[],
  mat: THREE.Material,
  castShadow = false,
  receiveShadow = false,
): { mesh: THREE.InstancedMesh; geo: THREE.BoxGeometry } {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, specs.length));
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    pos.set(s.x, s.y, s.z);
    scl.set(s.sx, s.sy, s.sz);
    m4.compose(pos, quat, scl);
    mesh.setMatrixAt(i, m4);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return { mesh, geo };
}

/**
 * Renders minimal pure-white direct-on-glass address lettering for the
 * protruding cedar Office Entrance transom (`2000 N. Shoreline Blvd · Office Entrance`).
 */
function createOfficeAddressTexture(): THREE.CanvasTexture {
  const w = 1280;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowColor = 'rgba(14, 22, 34, 0.34)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = '#ffffff';
    ctx.font = '500 84px "Google Sans", "Product Sans", "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText('2000 N. Shoreline Blvd', w * 0.5, h * 0.36);

    ctx.fillStyle = 'rgba(248, 251, 255, 0.92)';
    ctx.font = '500 58px "Google Sans", "Product Sans", "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText('·  Office Entrance  ·', w * 0.5, h * 0.72);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Subtle understated frosted-white badge-access notice decal for the closed office doors.
 */
function createBadgeOnlyDoorNoticeTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.20);
    ctx.lineTo(w * 0.84, h * 0.20);
    ctx.moveTo(w * 0.16, h * 0.80);
    ctx.lineTo(w * 0.84, h * 0.80);
    ctx.stroke();

    ctx.shadowColor = 'rgba(12, 18, 28, 0.35)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '600 32px "Google Sans", Inter, system-ui, sans-serif';
    ctx.fillText('GOOGLERS & GUESTS', w * 0.5, h * 0.42);
    ctx.font = '500 24px "Google Sans", Inter, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(235, 244, 255, 0.85)';
    ctx.fillText('BADGE ACCESS REQUIRED', w * 0.5, h * 0.64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the protruding warm vertical-cedar clad Glass Office Entrance Pavilion
 * immediately west of Google Store (`OFFICE_VESTIBULE_BOUNDS`: X:[-48,-36], Z:[4.0,6.6], y:0.96..5.70m),
 * matching `media_1796808359789_519ea077.jpg`:
 * - Cantilevered horizontal warm vertical-cedar fascia canopy (`y = 4.90..5.70m`) with silver roof coping & recessed warm soffit downlights
 * - Dense vertical cedar wood-slat return cladding wrapping both East (`X = -36`) & West (`X = -48`) sides with dark shadow reveals
 * - Clear full-height architectural glass front (`Z = 6.6`) with slim dark mullions, brushed stainless-steel closed double doors centered at `X = -41.5`, vertical pulls, badge reader bollard, & minimal white glass address lettering
 * - Authentic corner details beside the East cedar return (`X ≈ -35.6, Z ≈ 6.2`): folded Google-blue patio umbrella in matte-black stand, sleek black campus waste bin, and tiny bright orange campus safety cone
 * - Clickable `Interactable` (`id: 'office-entrance-lobby'`) firing the friendly visitor toast
 */
export function buildOfficeEntrancePavilion(
  mats: OfficeEntranceMaterials,
): OfficeEntrancePavilionResult {
  const group = new THREE.Group();
  group.name = 'office-entrance-cedar-pavilion';
  const disposables: Array<{ dispose: () => void }> = [];
  const interactables: Interactable[] = [];

  const minX = OFFICE_VESTIBULE_BOUNDS.minX; // -48
  const maxX = OFFICE_VESTIBULE_BOUNDS.maxX; // -36
  const minZ = OFFICE_VESTIBULE_BOUNDS.minZ; // 4.0
  const maxZ = OFFICE_VESTIBULE_BOUNDS.maxZ; // 6.6
  const width = maxX - minX; // 12.0m
  const depth = maxZ - minZ; // 2.6m
  const centerX = (minX + maxX) * 0.5; // -42.0
  const centerZ = (minZ + maxZ) * 0.5; // 5.3

  const baseY = TERRACE_Y; // 0.96m
  const soffitY = 4.90;
  const fasciaTopY = 5.66;
  const copingTopY = 5.72;
  const clearH = soffitY - baseY; // 3.94m
  const clearMidY = baseY + clearH * 0.5;
  const fasciaH = fasciaTopY - soffitY; // 0.76m
  const fasciaMidY = soffitY + fasciaH * 0.5;
  const copingH = copingTopY - fasciaTopY; // 0.06m
  const copingMidY = fasciaTopY + copingH * 0.5;

  // Dedicated rich accent materials for the pavilion & corner details
  const warmCedarSlatAltMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#96633d'),
    roughness: 0.68,
    metalness: 0.03,
  });
  const shadowBackingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d1c1b'),
    roughness: 0.76,
    metalness: 0.22,
  });
  const roofMembraneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b3f45'),
    roughness: 0.88,
    metalness: 0.06,
  });
  const downlightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff9ee'),
    emissive: new THREE.Color('#ffcf86'),
    emissiveIntensity: 0.32,
    roughness: 0.22,
    metalness: 0.05,
  });
  const badgeLedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#6ee7b7'),
    emissive: new THREE.Color('#34d399'),
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const matteBlackPropMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1f2226'),
    roughness: 0.52,
    metalness: 0.42,
  });
  const googleBlueFabricMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c58df'),
    roughness: 0.78,
    metalness: 0.04,
  });
  const safetyOrangeConeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ff5a1f'),
    roughness: 0.42,
    metalness: 0.06,
  });
  const reflectiveWhiteMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f8fafc'),
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.16,
    roughness: 0.28,
    metalness: 0.12,
  });
  const hitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  disposables.push(
    warmCedarSlatAltMat,
    shadowBackingMat,
    roofMembraneMat,
    downlightMat,
    badgeLedMat,
    matteBlackPropMat,
    googleBlueFabricMat,
    safetyOrangeConeMat,
    reflectiveWhiteMat,
    hitMat,
  );

  const cedarBoxes: BoxSpec[] = [];
  const slatDarkBoxes: BoxSpec[] = [];
  const slatWarmBoxes: BoxSpec[] = [];
  const shadowBoxes: BoxSpec[] = [];
  const darkBoxes: BoxSpec[] = [];
  const stainlessBoxes: BoxSpec[] = [];
  const glassBoxes: BoxSpec[] = [];
  const interiorOakBoxes: BoxSpec[] = [];

  // ============================================================================
  // 1. CANTILEVERED HORIZONTAL VERTICAL-CEDAR FASCIA CANOPY & ROOF (y: 4.90..5.72m)
  // ============================================================================
  // Front, East, & West outer fascia boards wrapped in vertical cedar planks
  cedarBoxes.push(
    // Front projecting cedar fascia band (Z = 6.50..6.64)
    { x: centerX, y: fasciaMidY, z: maxZ - 0.03, sx: width + 0.08, sy: fasciaH, sz: 0.14 },
    // East projecting cedar fascia return (X = -36.02)
    { x: maxX - 0.03, y: fasciaMidY, z: centerZ, sx: 0.14, sy: fasciaH, sz: depth + 0.04 },
    // West projecting cedar fascia return (X = -47.98)
    { x: minX + 0.03, y: fasciaMidY, z: centerZ, sx: 0.14, sy: fasciaH, sz: depth + 0.04 },
    // Warm cedar soffit ceiling underside sealing the cantilevered canopy (y = 4.90..4.98)
    { x: centerX, y: soffitY + 0.04, z: centerZ, sx: width - 0.16, sy: 0.08, sz: depth - 0.06 },
  );

  // Solid rear architectural bulkhead closing the fascia cavity cleanly against the Z = 4.0 curtain wall
  interiorOakBoxes.push({
    x: centerX,
    y: fasciaMidY,
    z: minZ + 0.04,
    sx: width - 0.12,
    sy: fasciaH + 0.04,
    sz: 0.14,
  });
  darkBoxes.push({
    x: centerX,
    y: copingMidY,
    z: minZ + 0.04,
    sx: width + 0.04,
    sy: copingH,
    sz: 0.16,
  });

  // Crisp satin brushed-silver perimeter drip-edge coping crowning the cedar fascia (matching photo!)
  stainlessBoxes.push(
    { x: centerX, y: copingMidY, z: maxZ - 0.02, sx: width + 0.12, sy: copingH, sz: 0.18 },
    { x: maxX - 0.02, y: copingMidY, z: centerZ, sx: 0.18, sy: copingH, sz: depth + 0.08 },
    { x: minX + 0.02, y: copingMidY, z: centerZ, sx: 0.18, sy: copingH, sz: depth + 0.08 },
  );

  // Recessed flat dark-slate architectural roof deck capping the box cleanly for drone/overlook views
  const roofDeckGeo = new THREE.BoxGeometry(width - 0.24, 0.12, depth - 0.16);
  disposables.push(roofDeckGeo);
  const roofDeckMesh = new THREE.Mesh(roofDeckGeo, roofMembraneMat);
  roofDeckMesh.name = 'office-pavilion-roof-deck';
  roofDeckMesh.position.set(centerX, fasciaTopY - 0.06, centerZ - 0.04);
  roofDeckMesh.receiveShadow = true;
  roofDeckMesh.castShadow = true;
  group.add(roofDeckMesh);

  // Crisp slim dark-aluminum drip reveal tucking neatly along the soffit front & return edges
  darkBoxes.push(
    { x: centerX, y: soffitY - 0.015, z: maxZ - 0.02, sx: width + 0.06, sy: 0.03, sz: 0.05 },
    { x: maxX - 0.01, y: soffitY - 0.015, z: centerZ, sx: 0.05, sy: 0.03, sz: depth },
    { x: minX + 0.01, y: soffitY - 0.015, z: centerZ, sx: 0.05, sy: 0.03, sz: depth },
  );

  // Recessed circular warm architectural downlights embedded in the cedar soffit (y = 4.89m)
  const dlCoords: Array<[number, number]> = [
    // Front overhang soffit lights
    [-46.6, 6.26],
    [-44.5, 6.26],
    [-42.5, 6.26],
    [-40.5, 6.26],
    [-38.5, 6.26],
    [-36.9, 6.26],
    // Interior vestibule soffit lights illuminating the lobby entry cleanly through glass
    [-45.5, 5.15],
    [-43.0, 5.15],
    [-40.2, 5.15],
    [-37.8, 5.15],
  ];
  const dlGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.025, 16);
  const dlTrimGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16);
  disposables.push(dlGeo, dlTrimGeo);

  const dlInst = new THREE.InstancedMesh(dlGeo, downlightMat, dlCoords.length);
  dlInst.name = 'office-pavilion-soffit-downlights';
  const dlTrimInst = new THREE.InstancedMesh(dlTrimGeo, mats.darkAluminumMat, dlCoords.length);
  dlTrimInst.name = 'office-pavilion-soffit-downlight-trims';
  const m4 = new THREE.Matrix4();
  dlCoords.forEach(([dx, dz], idx) => {
    m4.makeTranslation(dx, soffitY - 0.012, dz);
    dlInst.setMatrixAt(idx, m4);
    m4.makeTranslation(dx, soffitY - 0.006, dz);
    dlTrimInst.setMatrixAt(idx, m4);
  });
  dlInst.instanceMatrix.needsUpdate = true;
  dlTrimInst.instanceMatrix.needsUpdate = true;
  group.add(dlInst, dlTrimInst);

  // ============================================================================
  // 2. DENSE VERTICAL CEDAR WOOD-SLAT RETURN CLADDING — EAST (X=-36) & WEST (X=-48)
  //    Matching the rich slatted wooden side wall in media_1796808359789_519ea077.jpg!
  // ============================================================================
  const slatBottomY = baseY + 0.08; // 1.04m (above slim dark base channel)
  const slatTopY = soffitY - 0.04; // 4.86m
  const slatH = slatTopY - slatBottomY; // 3.82m
  const slatMidY = slatBottomY + slatH * 0.5;

  for (const side of ['east', 'west'] as const) {
    const isEast = side === 'east';
    const outerX = isEast ? maxX : minX;
    const inward = isEast ? -1 : 1;

    // Recessed dark shadow-box backing behind the vertical cedar slats (creates rich deep groove contrast!)
    shadowBoxes.push({
      x: outerX + inward * 0.14,
      y: clearMidY,
      z: centerZ,
      sx: 0.07,
      sy: clearH,
      sz: depth - 0.06,
    });

    // Clean warm pale-oak interior vestibule side return lining (visible inside when peering through front glass)
    interiorOakBoxes.push({
      x: outerX + inward * 0.20,
      y: clearMidY,
      z: centerZ,
      sx: 0.05,
      sy: clearH - 0.04,
      sz: depth - 0.10,
    });

    // Horizontal intermediate dark-steel tie rails softly peeking behind the vertical slats (photo detail!)
    darkBoxes.push(
      { x: outerX + inward * 0.085, y: baseY + 1.42, z: centerZ, sx: 0.035, sy: 0.045, sz: depth - 0.10 },
      { x: outerX + inward * 0.085, y: baseY + 2.76, z: centerZ, sx: 0.035, sy: 0.045, sz: depth - 0.10 },
      // Slim dark bottom base curb & top shadow channel
      { x: outerX + inward * 0.06, y: baseY + 0.04, z: centerZ, sx: 0.16, sy: 0.08, sz: depth },
      { x: outerX + inward * 0.06, y: soffitY - 0.02, z: centerZ, sx: 0.16, sy: 0.04, sz: depth },
      // Crisp dark-bronze vertical corner angle framing the front & back return edges
      { x: outerX + inward * 0.03, y: clearMidY, z: maxZ - 0.03, sx: 0.09, sy: clearH, sz: 0.09 },
      { x: outerX + inward * 0.03, y: clearMidY, z: minZ + 0.04, sx: 0.09, sy: clearH, sz: 0.09 },
    );

    // 23 dense vertical cedar timber slats spaced every 0.108m across Z:[4.10..6.50]
    let slatIdx = 0;
    for (let sz = minZ + 0.10; sz <= maxZ - 0.10; sz += 0.108) {
      const target = slatIdx % 3 === 0 ? slatWarmBoxes : slatDarkBoxes;
      target.push({
        x: outerX + inward * 0.035,
        y: slatMidY,
        z: sz,
        sx: 0.095,
        sy: slatH,
        sz: 0.056,
      });
      slatIdx++;
    }

    // Crisp narrow front corner cedar return pier wrapping smoothly into front glazing (0.18m wide)
    cedarBoxes.push({
      x: outerX + inward * 0.10,
      y: clearMidY,
      z: maxZ - 0.05,
      sx: 0.20,
      sy: clearH,
      sz: 0.16,
    });
  }

  // ============================================================================
  // 3. FRONT GLAZED WALL AT Z = 6.6 (X: [-47.8, -36.2], y: 0.96..4.90m)
  //    + BRUSHED STAINLESS-STEEL CLOSED DOUBLE DOORS CENTERED AT X = -41.5
  // ============================================================================
  const frontZ = maxZ - 0.02; // 6.58m
  const glassLeftEdge = minX + 0.20; // -47.80
  const glassRightEdge = maxX - 0.20; // -36.20
  const doorCenterX = -41.50;
  const doorOuterHalfW = 1.32; // Portal casing spans [-42.82, -40.18] (2.64m outer width)
  const doorLeftX = doorCenterX - doorOuterHalfW; // -42.82
  const doorRightX = doorCenterX + doorOuterHalfW; // -40.18
  const doorHeaderY = baseY + 2.76; // 3.72m (grand 2.76m tall stainless entrance doors)
  const transomBaseY = doorHeaderY + 0.08; // 3.80m
  const transomTopY = soffitY - 0.08; // 4.82m
  const transomH = transomTopY - transomBaseY; // 1.02m
  const transomMidY = transomBaseY + transomH * 0.5;

  // 3A. Left & Right clear full-height glass storefront sidelights flanking the doors
  const sidePanels: Array<[number, number, number]> = [
    [glassLeftEdge, -45.32, 0], // Far-west bay (~2.48m)
    [-45.32, doorLeftX, 0], // Mid-west bay (~2.50m)
    [doorRightX, -38.20, 0], // Mid-east bay (~1.98m)
    [-38.20, glassRightEdge, 0], // Far-east bay (~2.00m)
  ];

  const fullGlassBottomY = baseY + 0.09; // 1.05m
  const fullGlassH = transomTopY - fullGlassBottomY; // 3.77m
  const fullGlassMidY = fullGlassBottomY + fullGlassH * 0.5;

  for (const [x0, x1] of sidePanels) {
    const pw = x1 - x0;
    const pm = (x0 + x1) * 0.5;
    // Clear architectural glass pane
    glassBoxes.push({ x: pm, y: fullGlassMidY, z: frontZ, sx: pw - 0.04, sy: fullGlassH, sz: 0.045 });
    // Slim dark aluminum base shoe & intermediate horizontal transom bar aligning with door header
    darkBoxes.push(
      { x: pm, y: baseY + 0.045, z: frontZ, sx: pw, sy: 0.09, sz: 0.16 },
      { x: pm, y: doorHeaderY, z: frontZ, sx: pw, sy: 0.075, sz: 0.14 },
    );
  }

  // Continuous slim dark-aluminum top head channel across the entire glazed front
  darkBoxes.push({
    x: centerX,
    y: soffitY - 0.04,
    z: frontZ,
    sx: glassRightEdge - glassLeftEdge,
    sy: 0.08,
    sz: 0.18,
  });

  // Slim vertical dark-aluminum curtain-wall mullions framing each bay cleanly
  for (const mx of [glassLeftEdge + 0.04, -45.32, doorLeftX, doorRightX, -38.20, glassRightEdge - 0.04]) {
    darkBoxes.push({
      x: mx,
      y: clearMidY,
      z: frontZ,
      sx: 0.085,
      sy: clearH - 0.06,
      sz: 0.17,
    });
  }

  // Upper clear transom glass bay directly above the brushed-stainless double doors (unbroken!)
  glassBoxes.push({
    x: doorCenterX,
    y: transomMidY,
    z: frontZ,
    sx: doorOuterHalfW * 2 - 0.10,
    sy: transomH,
    sz: 0.045,
  });

  // 3B. Brushed Stainless-Steel Portal Casing & Closed Badge-Only Double Glass Doors (centered X = -41.5)
  const casingW = 0.14;
  const doorClearH = doorHeaderY - baseY - 0.08; // 2.68m
  const doorClearMidY = baseY + doorClearH * 0.5;

  // Heavy brushed-stainless portal jambs & transom header surround (matching photo!)
  stainlessBoxes.push(
    { x: doorLeftX + casingW * 0.5 + 0.03, y: doorClearMidY + 0.04, z: frontZ, sx: casingW, sy: doorClearH + 0.08, sz: 0.21 },
    { x: doorRightX - casingW * 0.5 - 0.03, y: doorClearMidY + 0.04, z: frontZ, sx: casingW, sy: doorClearH + 0.08, sz: 0.21 },
    { x: doorCenterX, y: doorHeaderY, z: frontZ, sx: doorOuterHalfW * 2 - 0.06, sy: 0.15, sz: 0.21 },
    // Flush brushed-stainless threshold plate
    { x: doorCenterX, y: baseY + 0.008, z: frontZ + 0.02, sx: doorOuterHalfW * 2 - 0.08, sy: 0.016, sz: 0.28 },
  );

  // Twin CLOSED glass entrance door leaves (left leaf [-42.63, -41.52], right leaf [-41.48, -40.37])
  const leafSpan = 1.11;
  const leafH = doorClearH - 0.06; // 2.62m
  const leafBottomY = baseY + 0.02;
  const leafMidY = leafBottomY + leafH * 0.5;

  for (const side of [-1, 1] as const) {
    const leafCX = doorCenterX + side * (leafSpan * 0.5 + 0.02);
    // Clear glass inside the door leaf
    glassBoxes.push({
      x: leafCX,
      y: leafBottomY + 0.24 + (leafH - 0.35) * 0.5,
      z: frontZ,
      sx: leafSpan - 0.18,
      sy: leafH - 0.35,
      sz: 0.035,
    });
    // Brushed stainless wide bottom kickplate (0.24m), top rail (0.11m), and outer/center stiles (0.095m)
    stainlessBoxes.push(
      { x: leafCX, y: leafBottomY + 0.12, z: frontZ, sx: leafSpan, sy: 0.24, sz: 0.075 },
      { x: leafCX, y: leafBottomY + leafH - 0.055, z: frontZ, sx: leafSpan, sy: 0.11, sz: 0.075 },
      { x: leafCX - leafSpan * 0.5 + 0.0475, y: leafMidY, z: frontZ, sx: 0.095, sy: leafH, sz: 0.075 },
      { x: leafCX + leafSpan * 0.5 - 0.0475, y: leafMidY, z: frontZ, sx: 0.095, sy: leafH, sz: 0.075 },
      // Subtle interior panic push bar visible softly behind the glass
      { x: leafCX, y: baseY + 1.02, z: frontZ - 0.075, sx: leafSpan - 0.24, sy: 0.055, sz: 0.045 },
    );
  }

  // Crisp 4cm center weatherstrip seal between closed double leaves
  darkBoxes.push({ x: doorCenterX, y: leafMidY, z: frontZ, sx: 0.03, sy: leafH, sz: 0.05 });

  // Vertical architectural brushed-stainless tubular door pull handles + standoff pins
  const handleGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.86, 12);
  const standoffGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.075, 10);
  standoffGeo.rotateX(Math.PI * 0.5);
  disposables.push(handleGeo, standoffGeo);

  for (const hx of [doorCenterX - 0.16, doorCenterX + 0.16]) {
    const pull = new THREE.Mesh(handleGeo, mats.stainlessMat);
    pull.position.set(hx, baseY + 1.18, frontZ + 0.095);
    pull.castShadow = true;
    group.add(pull);

    for (const sy of [baseY + 0.86, baseY + 1.50]) {
      const pin = new THREE.Mesh(standoffGeo, mats.stainlessMat);
      pin.position.set(hx, sy, frontZ + 0.055);
      group.add(pin);
    }
  }

  // ============================================================================
  // 4. DIRECT-ON-GLASS WHITE ADDRESS LETTERING & BADGE-ACCESS NOTICE
  // ============================================================================
  const addressTex = createOfficeAddressTexture();
  const addressMat = new THREE.MeshStandardMaterial({
    map: addressTex,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.34,
    metalness: 0.0,
    emissiveMap: addressTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.28,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const addressGeo = new THREE.PlaneGeometry(2.38, 0.67);
  disposables.push(addressTex, addressMat, addressGeo);

  const addressMesh = new THREE.Mesh(addressGeo, addressMat);
  addressMesh.name = 'glass-sign-office-entrance-address';
  addressMesh.position.set(doorCenterX, transomMidY, frontZ + 0.055);
  addressMesh.renderOrder = 3;
  group.add(addressMesh);

  // Subtle understated badge-access decal on right closed glass door leaf
  const noticeTex = createBadgeOnlyDoorNoticeTexture();
  const noticeMat = new THREE.MeshStandardMaterial({
    map: noticeTex,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.35,
    emissiveMap: noticeTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.18,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const noticeGeo = new THREE.PlaneGeometry(0.68, 0.255);
  disposables.push(noticeTex, noticeMat, noticeGeo);

  const noticeMesh = new THREE.Mesh(noticeGeo, noticeMat);
  noticeMesh.name = 'office-entrance-badge-notice';
  noticeMesh.position.set(doorCenterX + 0.58, baseY + 1.54, frontZ + 0.045);
  noticeMesh.renderOrder = 4;
  group.add(noticeMesh);

  // ============================================================================
  // 5. ARCHITECTURAL BADGE READER BOLLARD BESIDE THE DOUBLE DOORS (Photo Detail!)
  // ============================================================================
  const bollardX = doorLeftX - 0.34; // -43.16 (cleanly right beside left door jamb, clear of NPCs!)
  const bollardZ = maxZ + 0.24; // 6.84
  const bollardH = 1.12;

  const bollardGroup = new THREE.Group();
  bollardGroup.name = 'office-entrance-badge-bollard';
  bollardGroup.position.set(bollardX, baseY, bollardZ);

  const bollardBaseGeo = new THREE.BoxGeometry(0.22, 0.03, 0.18);
  const bollardPostGeo = new THREE.BoxGeometry(0.135, bollardH, 0.105);
  const bollardCapGeo = new THREE.BoxGeometry(0.145, 0.025, 0.115);
  const readerPadGeo = new THREE.BoxGeometry(0.095, 0.15, 0.032);
  const readerLedGeo = new THREE.BoxGeometry(0.052, 0.012, 0.008);
  disposables.push(bollardBaseGeo, bollardPostGeo, bollardCapGeo, readerPadGeo, readerLedGeo);

  const bBase = new THREE.Mesh(bollardBaseGeo, mats.darkAluminumMat);
  bBase.position.y = 0.015;
  bBase.receiveShadow = true;

  const bPost = new THREE.Mesh(bollardPostGeo, mats.stainlessMat);
  bPost.position.y = bollardH * 0.5;
  bPost.castShadow = true;
  bPost.receiveShadow = true;

  const bCap = new THREE.Mesh(bollardCapGeo, mats.darkAluminumMat);
  bCap.position.y = bollardH + 0.012;

  const bReader = new THREE.Mesh(readerPadGeo, matteBlackPropMat);
  bReader.position.set(0, 0.93, 0.062);

  const bLed = new THREE.Mesh(readerLedGeo, badgeLedMat);
  bLed.position.set(0, 0.985, 0.079);

  bollardGroup.add(bBase, bPost, bCap, bReader, bLed);
  group.add(bollardGroup);

  // ============================================================================
  // 6. AUTHENTIC CORNER PROPS BESIDE EAST CEDAR RETURN (X ≈ -35.6, Z ≈ 6.2, y=0.96)
  //    Directly matching media_1796808359789_519ea077.jpg:
  //    - Folded Google-blue patio umbrella in a matte-black stand
  //    - Sleek matte-black campus waste bin tucked right behind it
  //    - Tiny bright orange campus safety cone at the front corner
  // ============================================================================
  const cornerProps = new THREE.Group();
  cornerProps.name = 'office-entrance-east-corner-props';

  // 6A. Folded Google-Blue Patio Umbrella in Matte-Black Weighted Stand (X = -35.56, Z = 6.20)
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.name = 'office-corner-folded-blue-umbrella';
  umbrellaGroup.position.set(-35.56, baseY, 6.20);

  const umbBaseGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.075, 22);
  const umbCollarGeo = new THREE.CylinderGeometry(0.038, 0.048, 0.24, 14);
  const umbPoleGeo = new THREE.CylinderGeometry(0.022, 0.022, 2.38, 12);
  const umbPleatGeo = new THREE.CylinderGeometry(0.024, 0.088, 1.54, 10);
  const umbLowerFluffGeo = new THREE.CylinderGeometry(0.115, 0.078, 0.24, 14);
  const umbStrapGeo = new THREE.TorusGeometry(0.095, 0.014, 8, 20);
  umbStrapGeo.rotateX(Math.PI * 0.5);
  const umbFinialGeo = new THREE.SphereGeometry(0.036, 12, 10);
  disposables.push(
    umbBaseGeo,
    umbCollarGeo,
    umbPoleGeo,
    umbPleatGeo,
    umbLowerFluffGeo,
    umbStrapGeo,
    umbFinialGeo,
  );

  const umbBase = new THREE.Mesh(umbBaseGeo, matteBlackPropMat);
  umbBase.position.y = 0.038;
  umbBase.castShadow = true;
  umbBase.receiveShadow = true;

  const umbCollar = new THREE.Mesh(umbCollarGeo, matteBlackPropMat);
  umbCollar.position.y = 0.16;
  umbCollar.castShadow = true;

  const umbPole = new THREE.Mesh(umbPoleGeo, matteBlackPropMat);
  umbPole.position.y = 1.24;
  umbPole.castShadow = true;

  // 6 sculpted radial fabric pleats creating a realistic gathered/folded Google-blue umbrella silhouette
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const pleat = new THREE.Mesh(umbPleatGeo, googleBlueFabricMat);
    pleat.position.set(Math.cos(a) * 0.042, 1.68, Math.sin(a) * 0.042);
    pleat.rotation.z = Math.cos(a) * 0.028;
    pleat.rotation.x = -Math.sin(a) * 0.028;
    pleat.castShadow = true;
    pleat.receiveShadow = true;
    umbrellaGroup.add(pleat);
  }

  const umbLower = new THREE.Mesh(umbLowerFluffGeo, googleBlueFabricMat);
  umbLower.position.y = 0.96;
  umbLower.castShadow = true;

  const umbStrap = new THREE.Mesh(umbStrapGeo, matteBlackPropMat);
  umbStrap.position.y = 1.48;

  const umbFinial = new THREE.Mesh(umbFinialGeo, mats.stainlessMat);
  umbFinial.position.y = 2.46;

  umbrellaGroup.add(umbBase, umbCollar, umbPole, umbLower, umbStrap, umbFinial);
  cornerProps.add(umbrellaGroup);

  // 6B. Sleek Matte-Black Campus Waste Bin (X = -35.62, Z = 5.38)
  const binGroup = new THREE.Group();
  binGroup.name = 'office-corner-waste-bin';
  binGroup.position.set(-35.62, baseY, 5.38);

  const binBodyGeo = new THREE.BoxGeometry(0.42, 0.86, 0.42);
  const binRimGeo = new THREE.BoxGeometry(0.44, 0.045, 0.44);
  const binSlotGeo = new THREE.BoxGeometry(0.24, 0.02, 0.16);
  const binBadgeGeo = new THREE.BoxGeometry(0.01, 0.10, 0.24);
  disposables.push(binBodyGeo, binRimGeo, binSlotGeo, binBadgeGeo);

  const binBody = new THREE.Mesh(binBodyGeo, matteBlackPropMat);
  binBody.position.y = 0.43;
  binBody.castShadow = true;
  binBody.receiveShadow = true;

  const binRim = new THREE.Mesh(binRimGeo, mats.stainlessMat);
  binRim.position.y = 0.882;
  binRim.castShadow = true;

  const binSlot = new THREE.Mesh(binSlotGeo, shadowBackingMat);
  binSlot.position.y = 0.902;

  const binBadge = new THREE.Mesh(binBadgeGeo, mats.stainlessMat);
  binBadge.position.set(0.212, 0.64, 0);

  binGroup.add(binBody, binRim, binSlot, binBadge);
  cornerProps.add(binGroup);

  // 6C. Tiny Bright Orange Campus Safety Cone at the East Corner (X = -35.86, Z = 6.68)
  const coneGroup = new THREE.Group();
  coneGroup.name = 'office-corner-orange-cone';
  coneGroup.position.set(-35.86, baseY, 6.68);
  coneGroup.rotation.y = 0.24;

  const coneBaseGeo = new THREE.BoxGeometry(0.26, 0.032, 0.26);
  const coneBodyGeo = new THREE.CylinderGeometry(0.024, 0.092, 0.46, 16);
  const coneCollarGeo = new THREE.CylinderGeometry(0.044, 0.058, 0.095, 16);
  disposables.push(coneBaseGeo, coneBodyGeo, coneCollarGeo);

  const coneBase = new THREE.Mesh(coneBaseGeo, matteBlackPropMat);
  coneBase.position.y = 0.016;
  coneBase.castShadow = true;
  coneBase.receiveShadow = true;

  const coneBody = new THREE.Mesh(coneBodyGeo, safetyOrangeConeMat);
  coneBody.position.y = 0.258;
  coneBody.castShadow = true;
  coneBody.receiveShadow = true;

  const coneCollar = new THREE.Mesh(coneCollarGeo, reflectiveWhiteMat);
  coneCollar.position.y = 0.345;

  coneGroup.add(coneBase, coneBody, coneCollar);
  cornerProps.add(coneGroup);

  group.add(cornerProps);

  // ============================================================================
  // 7. INSTANTIATE BATCHED ARCHITECTURAL PAVILION GEOMETRIES
  // ============================================================================
  const cedarInst = makeInstancedBoxes('office-pavilion-cedar-fascia', cedarBoxes, mats.cedarCladdingMat, true, true);
  const slatDarkInst = makeInstancedBoxes('office-pavilion-cedar-slats-dark', slatDarkBoxes, mats.darkCedarSlatMat, true, true);
  const slatWarmInst = makeInstancedBoxes('office-pavilion-cedar-slats-warm', slatWarmBoxes, warmCedarSlatAltMat, true, true);
  const shadowInst = makeInstancedBoxes('office-pavilion-slat-backing', shadowBoxes, shadowBackingMat, true, true);
  const darkInst = makeInstancedBoxes('office-pavilion-dark-mullions', darkBoxes, mats.darkAluminumMat, true, true);
  const stainlessInst = makeInstancedBoxes('office-pavilion-stainless-doors', stainlessBoxes, mats.stainlessMat, true, true);
  const oakInst = makeInstancedBoxes('office-pavilion-interior-returns', interiorOakBoxes, mats.oakInteriorWallMat, false, true);
  const glassInst = makeInstancedBoxes('office-pavilion-front-glass', glassBoxes, mats.lowIronGlassMat, false, false);

  disposables.push(
    cedarInst.geo,
    slatDarkInst.geo,
    slatWarmInst.geo,
    shadowInst.geo,
    darkInst.geo,
    stainlessInst.geo,
    oakInst.geo,
    glassInst.geo,
  );
  group.add(
    cedarInst.mesh,
    slatDarkInst.mesh,
    slatWarmInst.mesh,
    shadowInst.mesh,
    darkInst.mesh,
    stainlessInst.mesh,
    oakInst.mesh,
    glassInst.mesh,
  );

  // ============================================================================
  // 8. CLICKABLE `office-entrance-lobby` INTERACTABLE & FRIENDLY VISITOR TOAST
  // ============================================================================
  const interactTargetGroup = new THREE.Group();
  interactTargetGroup.name = 'office-entrance-lobby-interact-target';
  const hitGeo = new THREE.BoxGeometry(6.0, 3.8, 1.0);
  disposables.push(hitGeo);
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.set(doorCenterX, baseY + 1.9, maxZ + 0.08);
  interactTargetGroup.add(hitMesh);
  group.add(interactTargetGroup);

  interactables.push({
    id: 'office-entrance-lobby',
    kind: 'info-kiosk',
    label: 'Gradient Canopy Office Lobby',
    subtitle: 'Googlers & Guests Only · 2000 N. Shoreline Blvd',
    promptText: 'Inspect Office Entrance',
    zone: 'office-entrance',
    position: [doorCenterX, baseY + 1.8, maxZ + 0.15],
    mesh: interactTargetGroup,
    radius: 18,
    onInteract: () => {
      useWorldStore.getState().showToast(
        'Gradient Canopy Office Lobby',
        'Gradient Canopy Office Lobby (Googlers & Guests Only) — Public spaces continue right into Google Store, Café & The Huddle!',
      );
    },
  });

  function updateLighting(glowLevel: number): void {
    downlightMat.emissiveIntensity = 0.25 + glowLevel * 1.95;
    addressMat.emissiveIntensity = 0.22 + glowLevel * 0.68;
    noticeMat.emissiveIntensity = 0.16 + glowLevel * 0.50;
    badgeLedMat.emissiveIntensity = 0.95 + glowLevel * 0.85;
  }

  return {
    group,
    interactables,
    updateLighting,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      group.clear();
    },
  };
}
