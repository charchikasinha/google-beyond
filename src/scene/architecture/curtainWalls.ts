import * as THREE from 'three';
import type { SceneModuleContext, TimeOfDay } from '../../types/world';
import {
  BUILDING_BOUNDS,
  CONCOURSE_CEILING_Y,
  INTERIOR_FLOOR_Y,
  STANDARD_CEILING_Y,
  WALL_SPECS,
  splitWallSegments,
  type DoorwayOpening,
  type WallSpec,
} from '../siteLayout';

export interface CurtainWallsResult {
  group: THREE.Group;
  updateLighting: (timeOfDay: TimeOfDay, dt: number) => void;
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
 * Helper to place a wall-aligned box in world coordinates regardless of wall axis ('x' or 'z').
 * spanCenter/spanLen run along the wall's running axis;
 * depthOffset/depthThick run perpendicular to the wall's running axis.
 */
function wallBox(
  axis: 'x' | 'z',
  fixedCoord: number,
  spanCenter: number,
  spanLen: number,
  yCenter: number,
  yHeight: number,
  depthOffset: number,
  depthThick: number,
): BoxSpec {
  if (axis === 'x') {
    return {
      x: spanCenter,
      y: yCenter,
      z: fixedCoord + depthOffset,
      sx: spanLen,
      sy: yHeight,
      sz: depthThick,
    };
  }
  return {
    x: fixedCoord + depthOffset,
    y: yCenter,
    z: spanCenter,
    sx: depthThick,
    sy: yHeight,
    sz: spanLen,
  };
}

/**
 * Constructs all ground-floor Visitor Experience enclosures strictly from
 * `WALL_SPECS` and `splitWallSegments()` in `siteLayout.ts`:
 * - Ultra-clear bird-safe low-iron glass curtain walls with dark bronze mullions & transoms
 * - 100% unobstructed open doorway portals with pocketed open sliding glass door panels
 * - Double-height Gradient Canvas Concourse clerestory glazing
 * - Warm acoustic timber & glazed interior partitions
 * - Minimalist Google architectural entrance signage blades with warm evening halo wash
 */
export function buildCurtainWallsAndSignage(ctx: SceneModuleContext): CurtainWallsResult {
  const group = new THREE.Group();
  group.name = 'ground-floor-curtain-walls-and-signage';
  const disposables: Array<{ dispose: () => void }> = [];

  // Cloned acoustic timber texture for interior partitions & concourse frieze
  const acousticSrc = ctx.textures.getAcousticTimber();
  const acousticMap = acousticSrc.map.clone();
  const acousticRough = acousticSrc.roughnessMap.clone();
  const acousticBump = acousticSrc.bumpMap.clone();
  for (const t of [acousticMap, acousticRough, acousticBump]) {
    t.repeat.set(6, 2);
    t.needsUpdate = true;
    disposables.push(t);
  }

  // Materials
  const lowIronGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d8eaef'),
    metalness: 0.14,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.92,
    transparent: true,
    opacity: 0.23,
    envMapIntensity: 1.85,
    depthWrite: false,
  });

  const interiorGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e2eef2'),
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.2,
    envMapIntensity: 1.35,
    depthWrite: false,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2a2825'),
    metalness: 0.8,
    roughness: 0.32,
    envMapIntensity: 1.15,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfd4da'),
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.4,
  });

  const oakTrimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfa374'),
    map: acousticMap,
    roughnessMap: acousticRough,
    bumpMap: acousticBump,
    bumpScale: 0.035,
    roughness: 0.65,
    metalness: 0.04,
  });

  const limestoneBackdropMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eae5dc'),
    roughness: 0.82,
    metalness: 0.02,
  });

  const signBacklightMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff4df'),
    emissive: new THREE.Color('#ffca80'),
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });

  disposables.push(
    lowIronGlassMat,
    interiorGlassMat,
    bronzeMat,
    stainlessMat,
    oakTrimMat,
    limestoneBackdropMat,
    signBacklightMat,
  );

  // Batch collectors so all curtain walls, frames, glass panes, and handles stay ultra-low draw calls!
  const exteriorGlassBoxes: BoxSpec[] = [];
  const interiorGlassBoxes: BoxSpec[] = [];
  const bronzeFrameBoxes: BoxSpec[] = [];
  const stainlessBoxes: BoxSpec[] = [];
  const oakPanelBoxes: BoxSpec[] = [];
  const limestoneBoxes: BoxSpec[] = [];

  // ============================================================================
  // 1. PROCESS EVERY WALL SPEC USING EXACT `splitWallSegments()`
  // ============================================================================
  for (const wall of WALL_SPECS) {
    if (wall.kind === 'exterior-glass') {
      buildExteriorGlassWall(
        wall,
        exteriorGlassBoxes,
        bronzeFrameBoxes,
        stainlessBoxes,
        oakPanelBoxes,
      );
    } else if (wall.kind === 'exterior-solid') {
      buildNorthBackdropWall(wall, limestoneBoxes, oakPanelBoxes, bronzeFrameBoxes);
    } else {
      buildInteriorPartitionWall(
        wall,
        interiorGlassBoxes,
        oakPanelBoxes,
        bronzeFrameBoxes,
      );
    }
  }

  // ============================================================================
  // 2. DOUBLE-HEIGHT CONCOURSE CLERESTORY GLAZING (Y: 6.2 -> 9.2m)
  // ============================================================================
  // West & East Concourse ends (Z: [-20, -14], Y: [6.2, 9.2])
  const concClerestoryH = CONCOURSE_CEILING_Y - STANDARD_CEILING_Y; // 3.0m
  const concClerestoryY = STANDARD_CEILING_Y + concClerestoryH * 0.5; // 7.7m
  for (const fixedX of [BUILDING_BOUNDS.minX, BUILDING_BOUNDS.maxX]) {
    exteriorGlassBoxes.push(wallBox('z', fixedX, -17, 6.0, concClerestoryY, concClerestoryH, 0, 0.06));
    bronzeFrameBoxes.push(
      wallBox('z', fixedX, -17, 6.1, STANDARD_CEILING_Y + 0.08, 0.16, 0, 0.26),
      wallBox('z', fixedX, -17, 6.1, CONCOURSE_CEILING_Y - 0.08, 0.16, 0, 0.26),
    );
    for (const mz of [-20, -18, -16, -14]) {
      bronzeFrameBoxes.push(wallBox('z', fixedX, mz, 0.11, concClerestoryY, concClerestoryH, 0, 0.24));
    }
  }

  // South Concourse Clerestory Spine above public rooms roof deck (Z = -14, X: [-48, 42], Y: [6.86, 9.24])
  const spineClerestoryBase = STANDARD_CEILING_Y + 0.66; // 6.86m (sits neatly atop rooms roof deck)
  const spineClerestoryH = CONCOURSE_CEILING_Y - spineClerestoryBase; // 2.34m
  const spineClerestoryY = spineClerestoryBase + spineClerestoryH * 0.5;
  const pubSpan = BUILDING_BOUNDS.maxX - BUILDING_BOUNDS.minX; // 90m
  const pubCenter = (BUILDING_BOUNDS.minX + BUILDING_BOUNDS.maxX) * 0.5; // -3
  exteriorGlassBoxes.push(
    wallBox('x', -14, pubCenter, pubSpan, spineClerestoryY, spineClerestoryH, 0, 0.06),
  );
  bronzeFrameBoxes.push(
    wallBox('x', -14, pubCenter, pubSpan, spineClerestoryBase + 0.07, 0.14, 0, 0.22),
    wallBox('x', -14, pubCenter, pubSpan, CONCOURSE_CEILING_Y - 0.07, 0.14, 0, 0.22),
  );
  for (let x = BUILDING_BOUNDS.minX; x <= BUILDING_BOUNDS.maxX + 0.05; x += 3.0) {
    bronzeFrameBoxes.push(
      wallBox('x', -14, Math.min(x, BUILDING_BOUNDS.maxX), 0.1, spineClerestoryY, spineClerestoryH, 0, 0.2),
    );
  }

  // Instantiate all batched architectural geometries (only 6 draw calls for the ENTIRE wall system!)
  const extGlassInst = makeInstancedBoxes('curtain-wall-exterior-glass', exteriorGlassBoxes, lowIronGlassMat, false, false);
  const intGlassInst = makeInstancedBoxes('partition-interior-glass', interiorGlassBoxes, interiorGlassMat, false, false);
  const bronzeInst = makeInstancedBoxes('curtain-wall-bronze-mullions', bronzeFrameBoxes, bronzeMat, true, true);
  const stainlessInst = makeInstancedBoxes('portal-stainless-hardware', stainlessBoxes, stainlessMat, false, true);
  const oakInst = makeInstancedBoxes('partition-oak-panels', oakPanelBoxes, oakTrimMat, true, true);
  const limestoneInst = makeInstancedBoxes('north-backdrop-limestone', limestoneBoxes, limestoneBackdropMat, true, true);

  disposables.push(
    extGlassInst.geo,
    intGlassInst.geo,
    bronzeInst.geo,
    stainlessInst.geo,
    oakInst.geo,
    limestoneInst.geo,
  );
  group.add(
    bronzeInst.mesh,
    stainlessInst.mesh,
    oakInst.mesh,
    limestoneInst.mesh,
    extGlassInst.mesh,
    intGlassInst.mesh,
  );

  // ============================================================================
  // 3. MINIMALIST GOOGLE ARCHITECTURAL ENTRANCE SIGNAGE BLADES
  // ============================================================================
  interface SignMount {
    title: string;
    subtitle: string;
    badge?: string;
    bgColor: string;
    textColor: string;
    accentColor: string;
    googleDots?: boolean;
    position: [number, number, number];
    rotationY: number;
    width: number;
    height: number;
  }

  const signMounts: SignMount[] = [
    // Prominent main Visitor Experience blade centered above the central South arrival threshold
    {
      title: 'Google Visitor Experience',
      subtitle: 'Gradient Canopy · 2000 N. Shoreline Blvd',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#4285F4',
      googleDots: true,
      position: [-13, 5.56, 4.44],
      rotationY: 0,
      width: 5.8,
      height: 1.05,
    },
    // Google Store — South Plaza Portal
    {
      title: 'Google Store',
      subtitle: 'Mountain View · Pixel · Watch · Nest',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#4285F4',
      googleDots: true,
      position: [-34, 4.66, 4.34],
      rotationY: 0,
      width: 4.4,
      height: 0.88,
    },
    // Google Store — West Shoreline Arrival Portal
    {
      title: 'Google Store',
      subtitle: 'West Arrival · Open to Public',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#4285F4',
      googleDots: true,
      position: [-48.34, 4.66, -5],
      rotationY: -Math.PI * 0.5,
      width: 4.4,
      height: 0.88,
    },
    // West Concourse Main Arrival Header (facing N. Shoreline Blvd & Googleplex)
    {
      title: 'Google Visitor Experience',
      subtitle: 'Gradient Canvas Concourse',
      bgColor: '#222426',
      textColor: '#f5f4f0',
      accentColor: '#4285F4',
      googleDots: true,
      position: [-48.34, 4.86, -17],
      rotationY: -Math.PI * 0.5,
      width: 4.1,
      height: 0.86,
    },
    // Pop-Up Shop — South Promenade Portal
    {
      title: 'Pop-Up Shop',
      subtitle: 'Local Bay Area Makers',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#c46a4d',
      googleDots: false,
      position: [-13, 4.68, 4.34],
      rotationY: 0,
      width: 3.9,
      height: 0.82,
    },
    // Café @ Mountain View — Centered between twin South Café Patio Portals
    {
      title: 'Café @ Mountain View',
      subtitle: 'All-Electric · Locally Sourced',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#4b7857',
      googleDots: false,
      position: [7.5, 4.76, 4.34],
      rotationY: 0,
      width: 5.2,
      height: 0.94,
    },
    // The Huddle — South Plaza Portal
    {
      title: 'The Huddle',
      subtitle: 'Community Workshops & Gatherings',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#4285F4',
      googleDots: false,
      position: [31, 4.66, 4.34],
      rotationY: 0,
      width: 4.2,
      height: 0.86,
    },
    // The Huddle — East Native Oak Garden Portal
    {
      title: 'The Huddle',
      subtitle: 'Garden Terrace Entrance',
      bgColor: '#1f2124',
      textColor: '#f4f1ea',
      accentColor: '#34A853',
      googleDots: false,
      position: [42.34, 4.66, -5],
      rotationY: Math.PI * 0.5,
      width: 4.0,
      height: 0.84,
    },
  ];

  const signFaceMaterials: THREE.MeshStandardMaterial[] = [];

  for (const sm of signMounts) {
    const signGroup = new THREE.Group();
    signGroup.position.set(sm.position[0], sm.position[1], sm.position[2]);
    signGroup.rotation.y = sm.rotationY;

    const tex = ctx.textures.createSignageTexture({
      title: sm.title,
      subtitle: sm.subtitle,
      badge: sm.badge,
      bgColor: sm.bgColor,
      textColor: sm.textColor,
      accentColor: sm.accentColor,
      googleDots: sm.googleDots,
      width: 1024,
      height: 256,
      align: 'center',
    });

    // Matte charcoal architectural face: high ink contrast in direct sun, text halo-glows at night
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.62,
      metalness: 0.0,
      envMapIntensity: 0.35,
      emissiveMap: tex,
      emissive: new THREE.Color('#fff5e6'),
      emissiveIntensity: 0.04,
    });
    signFaceMaterials.push(faceMat);
    disposables.push(faceMat);

    // Slim anodized dark-bronze sign housing with solid rear backing & structural standoffs
    const frameGeo = new THREE.BoxGeometry(sm.width + 0.16, sm.height + 0.14, 0.14);
    const faceGeo = new THREE.PlaneGeometry(sm.width, sm.height);
    const haloGeo = new THREE.BoxGeometry(sm.width - 0.1, 0.04, 0.04);
    const standoffGeo = new THREE.BoxGeometry(0.08, 0.08, 0.34);
    disposables.push(frameGeo, faceGeo, haloGeo, standoffGeo);

    // Dark-bronze standoff brackets tying each blade solidly back to the curtain-wall frame
    for (const sx of [-sm.width * 0.34, sm.width * 0.34]) {
      const standoff = new THREE.Mesh(standoffGeo, bronzeMat);
      standoff.position.set(sx, 0, -0.22);
      signGroup.add(standoff);
    }

    const frame = new THREE.Mesh(frameGeo, bronzeMat);
    frame.castShadow = true;
    frame.receiveShadow = true;
    signGroup.add(frame);

    const face = new THREE.Mesh(faceGeo, faceMat);
    face.position.z = 0.077;
    signGroup.add(face);

    // Subtle warm linear halo light bar tucked below sign blade
    const halo = new THREE.Mesh(haloGeo, signBacklightMat);
    halo.position.set(0, -(sm.height * 0.5 + 0.07), -0.01);
    signGroup.add(halo);

    group.add(signGroup);
  }

  // ============================================================================
  // 4. DYNAMIC DAY / NIGHT SIGNAGE & GLASS RESPONSE
  // ============================================================================
  let curSignGlow = 0.05;

  function resolveSignTarget(time: TimeOfDay): number {
    switch (time) {
      case 'morning':
        return 0.08;
      case 'afternoon':
        return 0.04;
      case 'golden-hour':
        return 0.35;
      case 'sunset':
        return 0.58;
      case 'night':
        return 0.82;
    }
  }

  function updateLighting(timeOfDay: TimeOfDay, dt: number): void {
    const target = resolveSignTarget(timeOfDay);
    const alpha = Math.min(1, 1 - Math.exp(-Math.max(0.001, dt) * 3.8));
    curSignGlow += (target - curSignGlow) * alpha;

    for (let i = 0; i < signFaceMaterials.length; i++) {
      signFaceMaterials[i].emissiveIntensity = curSignGlow * 0.65;
    }
    signBacklightMat.emissiveIntensity = 0.1 + curSignGlow * 1.9;
    // Slightly reduce glass opacity at night so warm glowing interiors shine crisply out onto the plaza
    lowIronGlassMat.opacity = 0.25 - curSignGlow * 0.08;
    lowIronGlassMat.envMapIntensity = 1.9 - curSignGlow * 0.65;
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

/**
 * Builds an exterior bird-safe glass curtain wall from `WallSpec`:
 * - Solid segments get full-height low-iron glass, bronze mullions, base curb, transom & top header
 * - Every opening stays 100% open air from y=0 to opening.height, framed with jambs,
 *   transom glass strictly ABOVE opening.height, and wide-open pocketed sliding glass doors!
 */
function buildExteriorGlassWall(
  wall: WallSpec,
  glassOut: BoxSpec[],
  bronzeOut: BoxSpec[],
  stainlessOut: BoxSpec[],
  oakOut: BoxSpec[],
): void {
  const segments = splitWallSegments(wall.start, wall.end, wall.openings);
  const baseCurbH = 0.14;
  const topHeaderH = 0.2;
  const transomY = 4.02;
  const mullionStep = 2.6;

  // 1. Solid curtain-wall segments (guaranteed never to enter any opening span)
  for (const seg of segments) {
    const len = seg.end - seg.start;
    if (len < 0.05) continue;
    const mid = (seg.start + seg.end) * 0.5;
    const glassH = wall.height - baseCurbH - topHeaderH;
    const glassY = wall.baseY + baseCurbH + glassH * 0.5;

    // Low-iron glass sheet
    glassOut.push(wallBox(wall.axis, wall.fixedCoord, mid, len, glassY, glassH, 0, 0.055));

    // Base dark-bronze shoe curb & top fascia header
    bronzeOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + baseCurbH * 0.5, baseCurbH, 0, wall.thickness * 0.82),
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wall.height - topHeaderH * 0.5, topHeaderH, 0, wall.thickness * 0.9),
      // Horizontal architectural transom at doorway lintel height
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + transomY, 0.11, 0, wall.thickness * 0.72),
    );

    // Interior warm oak reveal trim along top header
    const inwardSign = wall.fixedCoord > 0 ? -1 : 1;
    oakOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wall.height - 0.16, 0.24, inwardSign * 0.14, 0.06),
    );

    // Rhythmic vertical dark-bronze mullions along the solid segment
    const count = Math.max(1, Math.round(len / mullionStep));
    for (let i = 0; i <= count; i++) {
      const p = seg.start + (len * i) / count;
      // Keep end mullions slightly inset inside the solid segment so doorways stay 100% clear
      const insetP =
        i === 0 ? seg.start + 0.05 : i === count ? seg.end - 0.05 : p;
      bronzeOut.push(
        wallBox(wall.axis, wall.fixedCoord, insetP, 0.1, glassY, glassH, 0, wall.thickness * 0.76),
      );
    }
  }

  // 2. Open Doorway Portals (100% unobstructed from y=0 to opening.height!)
  for (const op of wall.openings) {
    buildOpenExteriorPortal(wall, op, glassOut, bronzeOut, stainlessOut);
  }
}

function buildOpenExteriorPortal(
  wall: WallSpec,
  op: DoorwayOpening,
  glassOut: BoxSpec[],
  bronzeOut: BoxSpec[],
  stainlessOut: BoxSpec[],
): void {
  const span = op.maxSpan - op.minSpan;
  const mid = (op.minSpan + op.maxSpan) * 0.5;
  const headerY = wall.baseY + op.height;
  const aboveH = wall.height - op.height;

  // Sleek horizontal bronze portal header beam strictly AT/ABOVE op.height
  bronzeOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, span + 0.16, headerY + 0.08, 0.16, 0, wall.thickness * 0.92),
    // Top fascia continuing over the doorway, abutting (not overlapping) the segment headers
    wallBox(wall.axis, wall.fixedCoord, mid, span, wall.baseY + wall.height - 0.1, 0.2, 0, wall.thickness * 0.89),
  );

  // Transom glass + mullions STRICTLY ABOVE op.height
  if (aboveH > 0.35) {
    const tGlassH = aboveH - 0.34;
    const tGlassY = headerY + 0.16 + tGlassH * 0.5;
    glassOut.push(wallBox(wall.axis, wall.fixedCoord, mid, span, tGlassY, tGlassH, 0, 0.05));
    // Central transom mullion above the opening (never drops below op.height!)
    bronzeOut.push(wallBox(wall.axis, wall.fixedCoord, mid, 0.09, tGlassY, tGlassH, 0, wall.thickness * 0.72));
  }

  // Pocketed wide-open automatic sliding glass door panels parked neatly OUTSIDE [minSpan, maxSpan]
  const leafW = Math.min(1.45, span * 0.3);
  const leafH = op.height - 0.12;
  const leafY = wall.baseY + 0.04 + leafH * 0.5;
  const trackOffset = wall.fixedCoord > 0 ? 0.11 : -0.11;

  for (const side of [-1, 1] as const) {
    const edgePos = side === -1 ? op.minSpan : op.maxSpan;
    // Parked entirely outside the clear opening so walking span is 100% clear!
    const leafCenter = edgePos + side * (leafW * 0.5 + 0.08);
    // Only add pocketed door leaf if within the wall's bounds
    if (leafCenter - leafW * 0.5 >= wall.start && leafCenter + leafW * 0.5 <= wall.end) {
      glassOut.push(wallBox(wall.axis, wall.fixedCoord, leafCenter, leafW - 0.12, leafY, leafH - 0.14, trackOffset, 0.035));
      // Slim door leaf perimeter frame
      bronzeOut.push(
        wallBox(wall.axis, wall.fixedCoord, leafCenter, leafW, wall.baseY + 0.09, 0.1, trackOffset, 0.065),
        wallBox(wall.axis, wall.fixedCoord, leafCenter, leafW, headerY - 0.09, 0.1, trackOffset, 0.065),
        wallBox(wall.axis, wall.fixedCoord, edgePos + side * 0.08, 0.07, leafY, leafH, trackOffset, 0.065),
      );
      // Minimalist brushed stainless vertical door pull handle right by the portal edge
      stainlessOut.push(
        wallBox(wall.axis, wall.fixedCoord, edgePos + side * 0.2, 0.035, 1.32, 0.85, trackOffset + (trackOffset > 0 ? 0.055 : -0.055), 0.035),
      );
    }
  }

  // Paper-thin flush stainless steel architectural threshold track strip (zero bump)
  stainlessOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, span, INTERIOR_FLOOR_Y + 0.004, 0.008, 0, 0.24),
  );
}

/**
 * Builds the solid architectural north concourse separation wall (Z = -20, H = 9.2m).
 * Keeps the central Gradient Canvas wall faces clean for interior exhibitions.
 */
function buildNorthBackdropWall(
  wall: WallSpec,
  limestoneOut: BoxSpec[],
  oakOut: BoxSpec[],
  bronzeOut: BoxSpec[],
): void {
  const len = wall.end - wall.start;
  const mid = (wall.start + wall.end) * 0.5;
  const lowerH = 5.8;
  const upperH = wall.height - lowerH;

  // Lower smooth honed architectural limestone wall (clean backdrop for Gradient Canvas, History & Doodles)
  limestoneOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + lowerH * 0.5, lowerH, 0, wall.thickness),
  );

  // Upper warm acoustic mass-timber frieze band (Y: 5.8 -> 9.2m)
  oakOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + lowerH + upperH * 0.5, upperH, 0, wall.thickness),
  );

  // Crisp dark bronze baseboard, shadow-gap reveal at Y = 5.8m, and top crown trim
  bronzeOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, len, 0.08, 0.16, 0.2, 0.06),
    wallBox(wall.axis, wall.fixedCoord, mid, len, lowerH, 0.1, 0.21, 0.08),
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.height - 0.08, 0.16, 0.2, 0.08),
  );

  // Architectural vertical timber pilasters at room structural bays (clear of History X=-2 & Doodles X=22!)
  const pilasterXs = [-47.8, -34, -20, -12, 8, 34, 41.8];
  for (const px of pilasterXs) {
    oakOut.push(wallBox(wall.axis, wall.fixedCoord, px, 0.36, wall.height * 0.5, wall.height, 0.21, 0.08));
  }
}

/**
 * Builds the warm oak-and-glass interior partition walls between rooms and along the Concourse spine,
 * strictly leaving every interior archway 100% wide open and framed in warm timber!
 */
function buildInteriorPartitionWall(
  wall: WallSpec,
  glassOut: BoxSpec[],
  oakOut: BoxSpec[],
  bronzeOut: BoxSpec[],
): void {
  const segments = splitWallSegments(wall.start, wall.end, wall.openings);
  const wainscotH = 3.15;
  const upperGlassH = wall.height - wainscotH - 0.18;
  const upperGlassY = wainscotH + upperGlassH * 0.5;

  for (const rawSeg of segments) {
    const startsAtOpening = wall.openings.some((op) => Math.abs(op.maxSpan - rawSeg.start) < 0.02);
    const endsAtOpening = wall.openings.some((op) => Math.abs(op.minSpan - rawSeg.end) < 0.02);
    // Trim panel ends 12mm back inside the oak jambs so no end faces are coplanar with jamb faces
    const seg = {
      start: rawSeg.start + (startsAtOpening ? 0.012 : 0),
      end: rawSeg.end - (endsAtOpening ? 0.012 : 0),
    };
    const len = seg.end - seg.start;
    if (len < 0.05) continue;
    const mid = (seg.start + seg.end) * 0.5;

    // Warm FSC oak acoustic lower partition wall
    oakOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wainscotH * 0.5, wainscotH, 0, wall.thickness * 0.9),
    );
    // Crisp bronze shadow baseboard & horizontal transom rail
    bronzeOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, 0.07, 0.14, 0, wall.thickness * 0.96),
      wallBox(wall.axis, wall.fixedCoord, mid, len, wainscotH, 0.1, 0, wall.thickness * 0.96),
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.height - 0.09, 0.18, 0, wall.thickness * 0.96),
    );

    // Upper acoustic interior glazing keeping spaces airy and daylight-connected
    glassOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, upperGlassY, upperGlassH, 0, 0.045),
    );

    const mCount = Math.max(1, Math.round(len / 2.8));
    for (let i = 0; i <= mCount; i++) {
      // Skip edge mullions that abut a portal: the oak jamb frames that edge (no coplanar faces)
      if (i === 0 && startsAtOpening) continue;
      if (i === mCount && endsAtOpening) continue;
      const p = seg.start + (len * i) / mCount;
      const insetP = i === 0 ? seg.start + 0.04 : i === mCount ? seg.end - 0.04 : p;
      bronzeOut.push(wallBox(wall.axis, wall.fixedCoord, insetP, 0.08, upperGlassY, upperGlassH, 0, wall.thickness * 0.78));
    }
  }

  // Interior portal archways: 100% open air up to opening.height, framed cleanly in oak & transom glass above
  for (const op of wall.openings) {
    const span = op.maxSpan - op.minSpan;
    const mid = (op.minSpan + op.maxSpan) * 0.5;
    const headerY = wall.baseY + op.height;
    const aboveH = wall.height - op.height;

    // Warm timber lintel casing strictly AT/ABOVE op.height, flush with outer oak jamb edges
    oakOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, span + 0.24, headerY + 0.12, 0.24, 0, wall.thickness * 1.04),
    );
    // Vertical oak jamb trims tucked flush into the adjacent wall edges (never narrowing the opening!)
    oakOut.push(
      wallBox(wall.axis, wall.fixedCoord, op.minSpan - 0.06, 0.12, op.height * 0.5, op.height, 0, wall.thickness * 1.04),
      wallBox(wall.axis, wall.fixedCoord, op.maxSpan + 0.06, 0.12, op.height * 0.5, op.height, 0, wall.thickness * 1.04),
    );

    // Clear acoustic transom glass strictly ABOVE the portal lintel
    if (aboveH > 0.4) {
      const tH = aboveH - 0.38;
      const tY = headerY + 0.24 + tH * 0.5;
      glassOut.push(wallBox(wall.axis, wall.fixedCoord, mid, span, tY, tH, 0, 0.045));
      bronzeOut.push(
        // Top rail spans exactly the opening so it abuts (never overlaps) the segment top rails
        wallBox(wall.axis, wall.fixedCoord, mid, span, wall.height - 0.09, 0.18, 0, wall.thickness * 0.95),
        wallBox(wall.axis, wall.fixedCoord, mid, 0.08, tY, tH, 0, wall.thickness * 0.75),
      );
    }
  }
}
