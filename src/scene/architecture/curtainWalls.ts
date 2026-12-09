import * as THREE from 'three';
import type { Interactable, SceneModuleContext, TimeOfDay } from '../../types/world';
import {
  BUILDING_BOUNDS,
  CONCOURSE_CEILING_Y,
  INTERIOR_FLOOR_Y,
  OFFICE_VESTIBULE_BOUNDS,
  STANDARD_CEILING_Y,
  TERRACE_Y,
  WALL_SPECS,
  splitWallSegments,
  type DoorwayOpening,
  type WallSpec,
} from '../siteLayout';
import { buildOfficeEntrancePavilion } from './officeEntrancePavilion';

export interface CurtainWallsResult {
  group: THREE.Group;
  interactables: Interactable[];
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
 * Generates procedural warm vertical Western Red Cedar plank cladding textures
 * matching the standalone Café entrance and exterior slatted pavilion trim (Photos 8 & 10).
 */
function createVerticalCedarTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const dCanvas = document.createElement('canvas');
  dCanvas.width = size;
  dCanvas.height = size;
  const dCtx = dCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (dCtx && rCtx && bCtx) {
    dCtx.fillStyle = '#92603b';
    dCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#a8a8a8';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, size, size);

    const planks = 16;
    const pw = size / planks;
    const tones = ['#9d6a43', '#8c5a37', '#a6744c', '#825232', '#976640', '#7e4e2e'];

    for (let i = 0; i < planks; i++) {
      const x = i * pw;
      const tone = tones[(i * 7 + 3) % tones.length];
      dCtx.fillStyle = tone;
      dCtx.fillRect(x + 1, 0, pw - 2, size);

      // Fine vertical cedar wood grain streaks
      for (let g = 0; g < 6; g++) {
        const gx = x + 3 + ((g * 5.3 + i * 2.1) % (pw - 6));
        dCtx.fillStyle = g % 2 === 0 ? 'rgba(54, 30, 14, 0.16)' : 'rgba(220, 178, 136, 0.10)';
        dCtx.fillRect(gx, 0, 1.5, size);
      }

      // Crisp dark vertical shadow groove between vertical cedar boards
      dCtx.fillStyle = '#3a2212';
      dCtx.fillRect(x, 0, 2.2, size);

      bCtx.fillStyle = '#bcbcbc';
      bCtx.fillRect(x + 2, 0, pw - 3, size);
      bCtx.fillStyle = '#242424';
      bCtx.fillRect(x, 0, 2.5, size);

      rCtx.fillStyle = i % 2 === 0 ? '#a2a2a2' : '#b2b2b2';
      rCtx.fillRect(x + 1, 0, pw - 2, size);
    }
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1.4);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: wrap(dCanvas, true),
    roughnessMap: wrap(rCanvas, false),
    bumpMap: wrap(bCanvas, false),
  };
}

/**
 * Renders pure transparent-background direct-on-glass white Google Sans vinyl lettering
 * (zero dark box behind it — exact match to Photos 7, 8 & 10!).
 */
function createDirectOnGlassLetteringTexture(
  text: string,
  fontPx = 152,
  canvasW = 1024,
  canvasH = 256,
  weight = 500,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${weight} ${fontPx}px "Google Sans", "Product Sans", "Plus Jakarta Sans", Inter, system-ui, sans-serif`;

    // Subtle crisp optical separation shadow so pure white vinyl letters pop cleanly on sunlit glass
    ctx.shadowColor = 'rgba(15, 24, 38, 0.28)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, canvasW * 0.5, canvasH * 0.52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Renders the iconic full-height vibrant Google Blue `Google Pixel 10` architectural graphic
 * display wall immediately left of the Google Store entrance (Photo 7!).
 */
function createPixel10DisplayWallTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, w, h);

    // Clip to Photo 7's unmistakable dramatic diagonal architectural silhouette on the right edge
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.64, 0);
    ctx.lineTo(w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();

    // Base vibrant Google Blue gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0.0, '#1d53e2');
    bgGrad.addColorStop(0.5, '#2b67f4');
    bgGrad.addColorStop(1.0, '#1e57e8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Crisp parallel diagonal royal-blue tonal bands matching Photo 7's geometric graphic!
    const stripes = [
      { x0: -180, w: 220, color: 'rgba(66, 133, 244, 0.52)' },
      { x0: 140, w: 190, color: 'rgba(18, 62, 198, 0.36)' },
      { x0: 410, w: 210, color: 'rgba(84, 148, 255, 0.42)' },
      { x0: 690, w: 200, color: 'rgba(20, 66, 206, 0.34)' },
    ];
    for (const s of stripes) {
      ctx.beginPath();
      ctx.moveTo(s.x0, 0);
      ctx.lineTo(s.x0 + s.w, 0);
      ctx.lineTo(s.x0 + s.w + 360, h);
      ctx.lineTo(s.x0 + 360, h);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
    }

    // Crisp white stacked "Google" / "Pixel 10" typography
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fbff';
    ctx.font = '500 104px "Google Sans", "Product Sans", "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText('Google', w * 0.43, h * 0.48);
    ctx.font = '500 112px "Google Sans", "Product Sans", "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText('Pixel 10', w * 0.43, h * 0.58);

    // Illuminated warm-ivory rounded-pill showcase niche below the headline (Photo 7!)
    const pillX = w * 0.31;
    const pillY = h * 0.665;
    const pillW = w * 0.24;
    const pillH = h * 0.068;
    const pillR = pillH * 0.5;

    ctx.beginPath();
    ctx.moveTo(pillX + pillR, pillY);
    ctx.lineTo(pillX + pillW - pillR, pillY);
    ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + pillR);
    ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - pillR, pillY + pillH);
    ctx.lineTo(pillX + pillR, pillY + pillH);
    ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillR);
    ctx.quadraticCurveTo(pillX, pillY, pillX + pillR, pillY);
    ctx.closePath();

    const nicheGrad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + pillH);
    nicheGrad.addColorStop(0, '#fcf8ee');
    nicheGrad.addColorStop(1, '#e8e0cf');
    ctx.fillStyle = nicheGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Miniature Pixel 10 handset silhouettes displayed inside the illuminated pill niche
    const phones = [
      { cx: pillX + pillW * 0.36, color: '#ea4335' },
      { cx: pillX + pillW * 0.52, color: '#2b2e33' },
      { cx: pillX + pillW * 0.68, color: '#7ea6e0' },
    ];
    for (const ph of phones) {
      ctx.fillStyle = ph.color;
      ctx.fillRect(ph.cx - 12, pillY + 14, 24, pillH - 22);
      ctx.fillStyle = '#1f2328';
      ctx.fillRect(ph.cx - 10, pillY + 21, 20, 6);
    }

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Renders playful translucent colorful Google-palette floral decals applied directly onto
 * the Google Store glass panes (Photo 8!).
 */
function createFloralGlassDecalsTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, w, h);

    const drawFlower = (
      cx: number,
      cy: number,
      radius: number,
      petals: number,
      colorA: string,
      colorB: string,
      rot: number,
      alpha = 0.86,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(0, -radius * 0.2, radius * 0.1, 0, 0, radius * 1.25);
      grad.addColorStop(0, colorA);
      grad.addColorStop(1, colorB);
      ctx.fillStyle = grad;

      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -radius * 0.55, radius * 0.38, radius * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soft bright center eyelet
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawTulip = (cx: number, cy: number, r: number, colorA: string, colorB: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.88;
      const grad = ctx.createLinearGradient(0, -r, 0, r);
      grad.addColorStop(0, colorA);
      grad.addColorStop(1, colorB);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.bezierCurveTo(-r * 0.95, r * 0.55, -r * 0.88, -r * 0.65, -r * 0.42, -r * 0.92);
      ctx.lineTo(-r * 0.14, -r * 0.35);
      ctx.lineTo(0, -r * 0.96);
      ctx.lineTo(r * 0.16, -r * 0.35);
      ctx.lineTo(r * 0.45, -r * 0.88);
      ctx.bezierCurveTo(r * 0.9, -r * 0.62, r * 0.95, r * 0.55, 0, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Composition matching Photo 8's joyous Google-palette floral glass window strip!
    drawFlower(145, 250, 96, 5, '#ea6c3c', '#e5482e', 0.25, 0.88); // Coral-orange large blossom
    drawFlower(280, 175, 44, 5, '#ea4335', '#f25c4d', 0.6, 0.85); // Bright red accent flower
    drawTulip(415, 240, 88, '#fdd635', '#f59e0b'); // Golden-yellow tulip
    drawFlower(535, 315, 40, 5, '#84cc16', '#34a853', 0.4, 0.84); // Lime-emerald mini flower
    drawFlower(625, 205, 62, 5, '#65c445', '#34a853', 0.15, 0.84); // Fresh green blossom
    drawFlower(775, 255, 92, 5, '#4285f4', '#6b4ce6', 0.35, 0.86); // Google Blue -> Violet blossom
    drawFlower(920, 215, 66, 5, '#5b9df9', '#3b6fe8', 0.8, 0.82); // Sky-blue outer blossom
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Renders the crisp small multicolor Google "G" + "Google Store" glass door emblem (Photo 7).
 */
function createGlassDoorGEmblemTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.42;
    const r = 46;
    ctx.lineWidth = 18;
    ctx.lineCap = 'butt';

    // Iconic 4-color Google G ring segments
    const arcs: Array<[number, number, string]> = [
      [-Math.PI * 0.82, -Math.PI * 0.18, '#EA4335'], // Top red
      [Math.PI * 0.72, Math.PI * 1.18, '#FBBC04'], // Left yellow
      [Math.PI * 0.16, Math.PI * 0.72, '#34A853'], // Bottom green
      [-Math.PI * 0.04, Math.PI * 0.22, '#4285F4'], // Right blue
    ];
    for (const [a0, a1, col] of arcs) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.strokeStyle = col;
      ctx.stroke();
    }
    ctx.fillStyle = '#4285F4';
    ctx.fillRect(cx - 2, cy - 9, r + 10, 18);

    ctx.fillStyle = '#ffffff';
    ctx.font = '500 24px "Google Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Google Store', cx, size * 0.78);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Constructs all elevated ground-floor Visitor Experience facades strictly honoring
 * `WALL_SPECS`, `OFFICE_VESTIBULE_BOUNDS`, `baseY = TERRACE_Y (0.96m)`, and `splitWallSegments()` in `siteLayout.ts`:
 * - Protruding warm vertical-cedar clad Glass Office Entrance Pavilion across X:[-48,-36], Z:[4.0,6.6]
 *   with slatted cedar side returns, closed stainless double doors, badge bollard, & corner photo props
 * - Ultra-clear bird-safe low-iron glass curtain walls with dark aluminum mullions
 * - Dividing walls between Office Entrance, Google Store, Café & The Huddle honoring interior openings (Café ↔ Huddle portal)
 * - Open unobstructed standalone double glass entrances framed in brushed stainless (Store/Huddle) & white aluminum (Café)
 * - Direct-on-glass pure white Google Sans typography (ZERO black fascia sign boxes & ZERO Pop-Up Shop signage!)
 * - Vibrant Google Blue `Google Pixel 10` architectural display wall + colorful Google floral glass decals (shifted onto Store X:[-36,-8])
 * - Rich warm vertical cedar-wood cladding headers & vertical wood slat return walls framing expanded Café (X:[-8,20]) & Huddle (X:[20,42])
 */
export function buildCurtainWallsAndSignage(ctx: SceneModuleContext): CurtainWallsResult {
  const group = new THREE.Group();
  group.name = 'ground-floor-curtain-walls-and-signage';
  const disposables: Array<{ dispose: () => void }> = [];

  // Cloned warm interior acoustic timber texture
  const acousticSrc = ctx.textures.getAcousticTimber();
  const acousticMap = acousticSrc.map.clone();
  const acousticRough = acousticSrc.roughnessMap.clone();
  const acousticBump = acousticSrc.bumpMap.clone();
  for (const t of [acousticMap, acousticRough, acousticBump]) {
    t.repeat.set(6, 2);
    t.needsUpdate = true;
    disposables.push(t);
  }

  // Rich exterior vertical Western Red Cedar cladding textures (Photos 8 & 10)
  const cedarTex = createVerticalCedarTextures();
  disposables.push(cedarTex.map, cedarTex.roughnessMap, cedarTex.bumpMap);

  // Materials
  const lowIronGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cbe3f2'),
    metalness: 0.16,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.94,
    transparent: true,
    opacity: 0.25,
    envMapIntensity: 1.95,
    depthWrite: false,
  });

  const darkAluminumMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#24272c'),
    metalness: 0.78,
    roughness: 0.32,
    envMapIntensity: 1.15,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d6dce2'),
    metalness: 0.88,
    roughness: 0.20,
    envMapIntensity: 1.5,
  });

  const whiteAluminumDoorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f2f4f7'),
    metalness: 0.24,
    roughness: 0.34,
    envMapIntensity: 1.05,
  });

  const cedarCladdingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b68156'),
    map: cedarTex.map,
    roughnessMap: cedarTex.roughnessMap,
    bumpMap: cedarTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.68,
    metalness: 0.03,
  });

  const darkCedarSlatMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7a5032'),
    roughness: 0.70,
    metalness: 0.03,
  });

  const oakInteriorWallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dcc3a2'),
    map: acousticMap,
    roughnessMap: acousticRough,
    bumpMap: acousticBump,
    bumpScale: 0.032,
    roughness: 0.66,
    metalness: 0.03,
  });

  const limestoneBackdropMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eae6de'),
    roughness: 0.82,
    metalness: 0.02,
  });

  disposables.push(
    lowIronGlassMat,
    darkAluminumMat,
    stainlessMat,
    whiteAluminumDoorMat,
    cedarCladdingMat,
    darkCedarSlatMat,
    oakInteriorWallMat,
    limestoneBackdropMat,
  );

  // Instanced batch collectors (entire curtain-wall + cedar cladding + partitions in ~8 draw calls!)
  const exteriorGlassBoxes: BoxSpec[] = [];
  const darkFrameBoxes: BoxSpec[] = [];
  const stainlessBoxes: BoxSpec[] = [];
  const whiteDoorBoxes: BoxSpec[] = [];
  const cedarCladdingBoxes: BoxSpec[] = [];
  const cedarSlatBoxes: BoxSpec[] = [];
  const oakWallBoxes: BoxSpec[] = [];
  const limestoneBoxes: BoxSpec[] = [];

  // ============================================================================
  // 1. PROCESS EVERY WALL SPEC FROM `siteLayout.ts` (HONORING `wall.baseY = 0.96`)
  // ============================================================================
  for (const wall of WALL_SPECS) {
    if (wall.kind === 'exterior-glass') {
      buildExteriorGlassWall(
        wall,
        exteriorGlassBoxes,
        darkFrameBoxes,
        stainlessBoxes,
        whiteDoorBoxes,
        oakWallBoxes,
      );
    } else if (wall.kind === 'exterior-solid') {
      buildNorthBackdropWall(wall, limestoneBoxes, oakWallBoxes, darkFrameBoxes);
    } else {
      // Interior dividing walls (solid for Office/Store/Concourse; oak-framed double-door portal for Café ↔ Huddle)
      buildSolidDividingWall(wall, oakWallBoxes, darkFrameBoxes, stainlessBoxes);
    }
  }

  // ============================================================================
  // 2. PROTRUDING CEDAR OFFICE ENTRANCE PAVILION + EXPANDED CAFÉ & HUDDLE CEDAR FRAMES
  // ============================================================================
  const officePavilion = buildOfficeEntrancePavilion({
    lowIronGlassMat,
    darkAluminumMat,
    stainlessMat,
    cedarCladdingMat,
    darkCedarSlatMat,
    oakInteriorWallMat,
  });
  group.add(officePavilion.group);

  const headerBottomY = STANDARD_CEILING_Y - 0.94; // 6.22m
  const headerTopY = STANDARD_CEILING_Y + 0.04; // 7.20m
  const headerH = headerTopY - headerBottomY; // 0.98m
  const headerMidY = (headerBottomY + headerTopY) * 0.5;
  const fullPavilionH = headerTopY - TERRACE_Y; // 6.24m
  const fullPavilionMidY = TERRACE_Y + fullPavilionH * 0.5;

  // 2A. Expanded Standalone Café Vertical Cedar Cladding Canopy Frame (X:[-8.0, 20.0])
  const cafeMinX = -8.0;
  const cafeMaxX = 20.0;
  const cafeW = cafeMaxX - cafeMinX;
  const cafeCX = (cafeMinX + cafeMaxX) * 0.5;
  // Bold projecting vertical-grain cedar header crowning the expanded standalone Café
  cedarCladdingBoxes.push({ x: cafeCX, y: headerMidY, z: 4.20, sx: cafeW + 0.16, sy: headerH, sz: 0.54 });
  // Crisp slim dark-bronze recessed drip lip along the underside & crown edges of the Café cedar overhang
  darkFrameBoxes.push(
    { x: cafeCX, y: headerBottomY - 0.025, z: 4.44, sx: cafeW + 0.18, sy: 0.05, sz: 0.06 },
    { x: cafeCX, y: headerTopY + 0.025, z: 4.20, sx: cafeW + 0.20, sy: 0.05, sz: 0.56 },
  );
  // Vertical cedar-wood slat return pilasters framing left (X=-8) & right (X=20) edges of the Café
  for (const edgeX of [cafeMinX + 0.12, cafeMaxX - 0.12]) {
    cedarCladdingBoxes.push({ x: edgeX, y: fullPavilionMidY, z: 4.18, sx: 0.28, sy: fullPavilionH, sz: 0.52 });
    // Architectural vertical wood fins stepping along the return edge
    for (let f = 0; f < 4; f++) {
      cedarSlatBoxes.push({
        x: edgeX + (edgeX < 0 ? -0.18 : 0.18),
        y: fullPavilionMidY,
        z: 3.98 + f * 0.15,
        sx: 0.07,
        sy: fullPavilionH,
        sz: 0.06,
      });
    }
  }

  // 2B. The Huddle Warm Vertical Cedar Header & Side Trim (X:[20.0, 42.0])
  const huddleW = 22.0;
  const huddleCX = 31.0;
  cedarCladdingBoxes.push({ x: huddleCX, y: headerMidY, z: 4.16, sx: huddleW + 0.12, sy: headerH - 0.04, sz: 0.44 });
  darkFrameBoxes.push({ x: huddleCX, y: headerBottomY, z: 4.36, sx: huddleW + 0.14, sy: 0.05, sz: 0.06 });
  for (const edgeX of [20.18, 41.88]) {
    cedarCladdingBoxes.push({ x: edgeX, y: fullPavilionMidY, z: 4.16, sx: 0.24, sy: fullPavilionH, sz: 0.44 });
  }
  // East elevation cedar header wrapping cleanly over The Huddle's east glass facade (X = 42, Z:[-14, 4])
  cedarCladdingBoxes.push({ x: 42.16, y: headerMidY, z: -5.0, sx: 0.40, sy: headerH - 0.04, sz: 18.2 });

  // ============================================================================
  // 3. DOUBLE-HEIGHT CONCOURSE CLERESTORY GLAZING (Y: 7.16 -> 10.16m)
  // ============================================================================
  const concClerestoryH = CONCOURSE_CEILING_Y - STANDARD_CEILING_Y; // 3.0m
  const concClerestoryY = STANDARD_CEILING_Y + concClerestoryH * 0.5; // 8.66m
  for (const fixedX of [BUILDING_BOUNDS.minX, BUILDING_BOUNDS.maxX]) {
    exteriorGlassBoxes.push(wallBox('z', fixedX, -17, 6.0, concClerestoryY, concClerestoryH, 0, 0.06));
    darkFrameBoxes.push(
      wallBox('z', fixedX, -17, 6.1, STANDARD_CEILING_Y + 0.08, 0.16, 0, 0.26),
      wallBox('z', fixedX, -17, 6.1, CONCOURSE_CEILING_Y - 0.08, 0.16, 0, 0.26),
    );
    for (const mz of [-20, -18, -16, -14]) {
      darkFrameBoxes.push(wallBox('z', fixedX, mz, 0.11, concClerestoryY, concClerestoryH, 0, 0.24));
    }
  }

  // Internal Concourse Overlook Glazing above Level 2 slab (Z = -14, Y: 7.64 -> 10.16m)
  const spineClerestoryBase = STANDARD_CEILING_Y + 0.48; // 7.64m (strictly above Level 2 floor slab!)
  const spineClerestoryH = CONCOURSE_CEILING_Y - spineClerestoryBase;
  const spineClerestoryY = spineClerestoryBase + spineClerestoryH * 0.5;
  const pubSpan = BUILDING_BOUNDS.maxX - BUILDING_BOUNDS.minX;
  const pubCenter = (BUILDING_BOUNDS.minX + BUILDING_BOUNDS.maxX) * 0.5;
  exteriorGlassBoxes.push(
    wallBox('x', -14, pubCenter, pubSpan, spineClerestoryY, spineClerestoryH, 0, 0.055),
  );
  darkFrameBoxes.push(
    wallBox('x', -14, pubCenter, pubSpan, spineClerestoryBase + 0.07, 0.14, 0, 0.22),
    wallBox('x', -14, pubCenter, pubSpan, CONCOURSE_CEILING_Y - 0.07, 0.14, 0, 0.22),
  );
  for (let x = BUILDING_BOUNDS.minX; x <= BUILDING_BOUNDS.maxX + 0.05; x += 3.0) {
    darkFrameBoxes.push(
      wallBox('x', -14, Math.min(x, BUILDING_BOUNDS.maxX), 0.1, spineClerestoryY, spineClerestoryH, 0, 0.2),
    );
  }

  // Instantiate all batched architectural geometries
  const darkInst = makeInstancedBoxes('curtain-wall-dark-mullions', darkFrameBoxes, darkAluminumMat, true, true);
  const stainlessInst = makeInstancedBoxes('store-stainless-door-frames', stainlessBoxes, stainlessMat, false, true);
  const whiteDoorInst = makeInstancedBoxes('cafe-white-aluminum-doors', whiteDoorBoxes, whiteAluminumDoorMat, false, true);
  const cedarInst = makeInstancedBoxes('pavilion-vertical-cedar-cladding', cedarCladdingBoxes, cedarCladdingMat, true, true);
  const cedarSlatsInst = makeInstancedBoxes('pavilion-cedar-slat-fins', cedarSlatBoxes, darkCedarSlatMat, true, true);
  const oakInst = makeInstancedBoxes('solid-dividing-oak-walls', oakWallBoxes, oakInteriorWallMat, true, true);
  const limestoneInst = makeInstancedBoxes('north-backdrop-limestone', limestoneBoxes, limestoneBackdropMat, true, true);
  const extGlassInst = makeInstancedBoxes('curtain-wall-exterior-glass', exteriorGlassBoxes, lowIronGlassMat, false, false);

  disposables.push(
    darkInst.geo,
    stainlessInst.geo,
    whiteDoorInst.geo,
    cedarInst.geo,
    cedarSlatsInst.geo,
    oakInst.geo,
    limestoneInst.geo,
    extGlassInst.geo,
  );
  group.add(
    darkInst.mesh,
    stainlessInst.mesh,
    whiteDoorInst.mesh,
    cedarInst.mesh,
    cedarSlatsInst.mesh,
    oakInst.mesh,
    limestoneInst.mesh,
    extGlassInst.mesh,
  );

  // ============================================================================
  // 4. DIRECT-ON-GLASS PURE WHITE GOOGLE SANS LETTERING (ZERO BLACK BOXES!)
  //    Mounted cleanly 14mm proud of exterior glass panes (Photos 7, 8 & 10!)
  // ============================================================================
  interface DirectGlassSign {
    text: string;
    fontPx: number;
    canvasW: number;
    canvasH: number;
    position: [number, number, number];
    rotationY: number;
    width: number;
    height: number;
  }

  const glassSigns: DirectGlassSign[] = [
    // Google Store (South) — Exact 200 px/m matched typography centered on door-store-south X:[-25.5,-19.5],
    // split cleanly across the X = -22.5 central transom mullion so ZERO mullions slice any letter!
    {
      text: 'Google',
      fontPx: 148,
      canvasW: 512,
      canvasH: 256,
      position: [-23.98, 5.90, 4.048],
      rotationY: 0,
      width: 2.56,
      height: 1.28,
    },
    {
      text: 'Store',
      fontPx: 148,
      canvasW: 384,
      canvasH: 256,
      position: [-21.32, 5.90, 4.048],
      rotationY: 0,
      width: 1.92,
      height: 1.28,
    },
    // West Discovery Gallery Entrance (unbroken single transom bay Z: [-19, -15])
    {
      text: 'Discovery Gallery',
      fontPx: 102,
      canvasW: 1024,
      canvasH: 256,
      position: [-48.048, 5.82, -17.0],
      rotationY: -Math.PI * 0.5,
      width: 3.6,
      height: 0.92,
    },
    // Expanded Standalone Café — Crisp white "Cafe" unbroken inside BOTH Café transom bays
    // (door-cafe-patio-west X:[-1.5, 3.5] -> center X=1.0; door-cafe-patio-east X:[11.0, 15.5] -> center X=13.25)
    {
      text: 'Cafe',
      fontPx: 162,
      canvasW: 768,
      canvasH: 256,
      position: [1.0, 5.56, 4.048],
      rotationY: 0,
      width: 3.2,
      height: 1.04,
    },
    {
      text: 'Cafe',
      fontPx: 162,
      canvasW: 768,
      canvasH: 256,
      position: [13.25, 5.56, 4.048],
      rotationY: 0,
      width: 3.2,
      height: 1.04,
    },
    // The Huddle — South & East unbroken transom bays
    {
      text: 'The Huddle',
      fontPx: 136,
      canvasW: 1024,
      canvasH: 256,
      position: [31.0, 5.62, 4.048],
      rotationY: 0,
      width: 4.6,
      height: 1.04,
    },
    {
      text: 'The Huddle',
      fontPx: 136,
      canvasW: 1024,
      canvasH: 256,
      position: [42.048, 5.62, -5.0],
      rotationY: Math.PI * 0.5,
      width: 4.5,
      height: 1.02,
    },
    // East Discovery Gallery Entrance (unbroken single transom bay Z: [-19, -15])
    {
      text: 'Discovery Gallery',
      fontPx: 102,
      canvasW: 1024,
      canvasH: 256,
      position: [42.048, 5.82, -17.0],
      rotationY: Math.PI * 0.5,
      width: 3.6,
      height: 0.92,
    },
  ];

  const directGlassLetterMats: THREE.MeshStandardMaterial[] = [];

  for (const gs of glassSigns) {
    const tex = createDirectOnGlassLetteringTexture(gs.text, gs.fontPx, gs.canvasW, gs.canvasH, 500);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.34,
      metalness: 0.0,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.28,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const geo = new THREE.PlaneGeometry(gs.width, gs.height);
    disposables.push(tex, mat, geo);
    directGlassLetterMats.push(mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `glass-sign-${gs.text.toLowerCase().replace(/\s+/g, '-')}`;
    mesh.position.set(gs.position[0], gs.position[1], gs.position[2]);
    mesh.rotation.y = gs.rotationY;
    mesh.renderOrder = 3;
    group.add(mesh);
  }

  // ============================================================================
  // 5. VIBRANT GOOGLE BLUE "GOOGLE PIXEL 10" FULL-HEIGHT DISPLAY WALL (Photo 7!)
  //    Shifted cleanly to X:[-30.2, -25.65] immediately left of door-store-south (X:[-25.5,-19.5]),
  //    unbroken by mullions (mullions frame X=-30.26 & X=-25.55 only) & FrontSide for clean interior!
  // ============================================================================
  const pixelWallTex = createPixel10DisplayWallTexture();
  const pixelWallMat = new THREE.MeshStandardMaterial({
    map: pixelWallTex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.36,
    metalness: 0.04,
    emissiveMap: pixelWallTex,
    emissive: new THREE.Color('#dbe8ff'),
    emissiveIntensity: 0.08,
    side: THREE.FrontSide,
  });
  const pixelWallGeo = new THREE.PlaneGeometry(4.55, 5.96);
  disposables.push(pixelWallTex, pixelWallMat, pixelWallGeo);

  const pixelWallMesh = new THREE.Mesh(pixelWallGeo, pixelWallMat);
  pixelWallMesh.name = 'google-store-pixel10-blue-wall';
  pixelWallMesh.position.set(-27.925, TERRACE_Y + 0.14 + 5.96 * 0.5, 4.055);
  pixelWallMesh.renderOrder = 2;
  group.add(pixelWallMesh);

  // Subtle multicolor "G / Google Store" door decal on the right-side open stainless door leaf (X=-18.58)
  const doorGEmblemTex = createGlassDoorGEmblemTexture();
  const doorGEmblemMat = new THREE.MeshStandardMaterial({
    map: doorGEmblemTex,
    transparent: true,
    alphaTest: 0.03,
    roughness: 0.3,
    emissiveMap: doorGEmblemTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.18,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const doorGGeo = new THREE.PlaneGeometry(0.92, 0.92);
  disposables.push(doorGEmblemTex, doorGEmblemMat, doorGGeo);

  const doorGMesh = new THREE.Mesh(doorGGeo, doorGEmblemMat);
  doorGMesh.name = 'google-store-door-g-decal';
  doorGMesh.position.set(-18.58, TERRACE_Y + 1.80, 3.93);
  doorGMesh.renderOrder = 4;
  group.add(doorGMesh);

  // ============================================================================
  // 6. PLAYFUL TRANSLUCENT COLORFUL GOOGLE FLORAL GLASS DECALS (Photo 8!)
  //    Applied cleanly across Google Store bays X:[-35.5, -30.5] (west) & X:[-19.3, -8.5] (east)
  // ============================================================================
  const floralTex = createFloralGlassDecalsTexture();
  const floralMat = new THREE.MeshStandardMaterial({
    map: floralTex,
    transparent: true,
    roughness: 0.25,
    metalness: 0.02,
    emissiveMap: floralTex,
    emissive: new THREE.Color('#fff6e8'),
    emissiveIntensity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const floralRightGeo = new THREE.PlaneGeometry(10.2, 3.8);
  const floralWestGeo = new THREE.PlaneGeometry(4.8, 2.7);
  disposables.push(floralTex, floralMat, floralRightGeo, floralWestGeo);

  const floralRightMesh = new THREE.Mesh(floralRightGeo, floralMat);
  floralRightMesh.name = 'google-store-floral-decals-east';
  floralRightMesh.position.set(-13.9, TERRACE_Y + 3.45, 4.044);
  floralRightMesh.renderOrder = 3;
  group.add(floralRightMesh);

  const floralWestMesh = new THREE.Mesh(floralWestGeo, floralMat);
  floralWestMesh.name = 'google-store-floral-decals-west';
  floralWestMesh.position.set(-33.0, TERRACE_Y + 3.2, 4.044);
  floralWestMesh.renderOrder = 3;
  group.add(floralWestMesh);

  // ============================================================================
  // 7. DYNAMIC DAY / NIGHT RESPONSE FOR DIRECT-ON-GLASS SIGNAGE & STOREFRONT GLASS
  // ============================================================================
  let curGlow = 0.14;

  function resolveGlowTarget(time: TimeOfDay): number {
    switch (time) {
      case 'morning':
        return 0.18;
      case 'afternoon':
        return 0.12;
      case 'golden-hour':
        return 0.42;
      case 'sunset':
        return 0.68;
      case 'night':
        return 0.96;
      default:
        return 0.12;
    }
  }

  function updateLighting(timeOfDay: TimeOfDay, dt: number): void {
    const target = resolveGlowTarget(timeOfDay);
    const alpha = Math.min(1, 1 - Math.exp(-Math.max(0.001, dt) * 3.8));
    curGlow += (target - curGlow) * alpha;

    for (let i = 0; i < directGlassLetterMats.length; i++) {
      directGlassLetterMats[i].emissiveIntensity = 0.22 + curGlow * 0.68;
    }
    pixelWallMat.emissiveIntensity = 0.06 + curGlow * 0.42;
    floralMat.emissiveIntensity = 0.10 + curGlow * 0.40;
    doorGEmblemMat.emissiveIntensity = 0.16 + curGlow * 0.55;

    lowIronGlassMat.opacity = 0.26 - curGlow * 0.09;
    lowIronGlassMat.envMapIntensity = 2.0 - curGlow * 0.72;
    officePavilion.updateLighting(curGlow);
  }

  updateLighting(ctx.getTimeOfDay(), 1);

  return {
    group,
    interactables: officePavilion.interactables,
    updateLighting,
    dispose: () => {
      officePavilion.dispose();
      for (const d of disposables) {
        d.dispose();
      }
      group.clear();
    },
  };
}

/**
 * Builds an exterior bird-safe glass curtain wall from `WallSpec`, strictly honoring `wall.baseY`:
 * - Solid segments get full-height low-iron glass, dark aluminum mullions, base shoe & top header
 * - Every doorway opening stays 100% unobstructed from wall.baseY to wall.baseY + opening.height,
 *   framed in authentic brushed stainless steel (Store/Huddle/Gallery) or crisp white aluminum (Café)!
 */
function buildExteriorGlassWall(
  wall: WallSpec,
  glassOut: BoxSpec[],
  darkOut: BoxSpec[],
  stainlessOut: BoxSpec[],
  whiteDoorOut: BoxSpec[],
  oakOut: BoxSpec[],
): void {
  const segments = splitWallSegments(wall.start, wall.end, wall.openings);
  const baseCurbH = 0.12;
  const topHeaderH = 0.18;
  const mullionStep = 2.65;

  for (const seg of segments) {
    const len = seg.end - seg.start;
    if (len < 0.05) continue;
    const inwardSign = wall.fixedCoord > 0 ? -1 : 1;

    // Special v5 South facade segment [-48, -25.5]:
    // 1) Behind the protruding cedar Office Entrance vestibule (X:[-48, -36]), keep y: 0.96..5.70m
    //    COMPLETELY OPEN into the office reception lobby so visitors see straight through the front glass!
    //    Above the vestibule roof (y: 5.70..7.16m), continue the main soaring glass curtain wall cleanly up to Level 2.
    // 2) Across Google Store West (X:[-36, -25.5]), keep the vibrant Google Blue `Google Pixel 10`
    //    display wall (X:[-30.2, -25.65]) 100% unbroken by vertical mullions!
    const isOfficeAndStoreWestSeg =
      wall.id === 'wall-south-curtain' &&
      seg.start <= OFFICE_VESTIBULE_BOUNDS.minX + 0.1 &&
      seg.end >= -25.6;

    if (isOfficeAndStoreWestSeg) {
      const splitX = OFFICE_VESTIBULE_BOUNDS.maxX; // -36.0

      // Part A: Upper clerestory glazing strictly ABOVE the cedar Office Entrance pavilion roof (y: 5.70..7.16m)
      const vestLen = splitX - seg.start;
      const vestMid = (seg.start + splitX) * 0.5;
      const clerestoryBaseY = 5.72;
      const clerestoryTopY = wall.baseY + wall.height - topHeaderH; // 6.98m
      const clerestoryH = clerestoryTopY - clerestoryBaseY;
      const clerestoryMidY = clerestoryBaseY + clerestoryH * 0.5;

      glassOut.push(wallBox(wall.axis, wall.fixedCoord, vestMid, vestLen, clerestoryMidY, clerestoryH, 0, 0.055));
      darkOut.push(
        wallBox(wall.axis, wall.fixedCoord, vestMid, vestLen, wall.baseY + wall.height - topHeaderH * 0.5, topHeaderH, 0, wall.thickness * 0.86),
      );
      oakOut.push(
        wallBox(wall.axis, wall.fixedCoord, vestMid, vestLen, wall.baseY + wall.height - 0.16, 0.22, inwardSign * 0.14, 0.06),
      );
      for (const mx of [seg.start + 0.05, -45.32, -42.82, -40.18, -38.20, splitX - 0.05]) {
        darkOut.push(
          wallBox(wall.axis, wall.fixedCoord, mx, 0.095, clerestoryMidY, clerestoryH, 0, wall.thickness * 0.72),
        );
      }

      // Part B: Full-height Google Store West glazing (X: [-36.0, -25.5]) with Pixel 10 panel unbroken!
      const storeLen = seg.end - splitX;
      const storeMid = (splitX + seg.end) * 0.5;
      const glassH = wall.height - baseCurbH - topHeaderH;
      const glassY = wall.baseY + baseCurbH + glassH * 0.5;

      glassOut.push(wallBox(wall.axis, wall.fixedCoord, storeMid, storeLen, glassY, glassH, 0, 0.055));
      darkOut.push(
        wallBox(wall.axis, wall.fixedCoord, storeMid, storeLen, wall.baseY + baseCurbH * 0.5, baseCurbH, 0, wall.thickness * 0.78),
        wallBox(wall.axis, wall.fixedCoord, storeMid, storeLen, wall.baseY + wall.height - topHeaderH * 0.5, topHeaderH, 0, wall.thickness * 0.86),
      );
      oakOut.push(
        wallBox(wall.axis, wall.fixedCoord, storeMid, storeLen, wall.baseY + wall.height - 0.16, 0.22, inwardSign * 0.14, 0.06),
      );
      for (const mx of [splitX + 0.05, -33.10, -30.26, seg.end - 0.05]) {
        if (mx > splitX && mx < seg.end) {
          darkOut.push(
            wallBox(wall.axis, wall.fixedCoord, mx, 0.095, glassY, glassH, 0, wall.thickness * 0.72),
          );
        }
      }
      continue;
    }

    const mid = (seg.start + seg.end) * 0.5;
    const glassH = wall.height - baseCurbH - topHeaderH;
    const glassY = wall.baseY + baseCurbH + glassH * 0.5;

    // Ultra-clear low-iron glass sheet
    glassOut.push(wallBox(wall.axis, wall.fixedCoord, mid, len, glassY, glassH, 0, 0.055));

    // Slim base shoe curb & top aluminum header
    darkOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + baseCurbH * 0.5, baseCurbH, 0, wall.thickness * 0.78),
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wall.height - topHeaderH * 0.5, topHeaderH, 0, wall.thickness * 0.86),
    );

    // Interior warm oak reveal trim along ceiling line
    oakOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wall.height - 0.16, 0.22, inwardSign * 0.14, 0.06),
    );

    // Align structural mullions cleanly onto v5 room dividing walls (Store/Café X=-8, Café/Huddle X=20)
    const isStoreCafeJoinSeg =
      wall.id === 'wall-south-curtain' && seg.start <= -19.4 && seg.end >= -1.6;
    const isCafeHuddleJoinSeg =
      wall.id === 'wall-south-curtain' && seg.start <= 15.6 && seg.end >= 27.9;

    if (isStoreCafeJoinSeg) {
      for (const mx of [seg.start + 0.05, -16.625, -13.75, -10.875, -8.0, -5.83, -3.67, seg.end - 0.05]) {
        if (mx > seg.start && mx < seg.end) {
          darkOut.push(
            wallBox(wall.axis, wall.fixedCoord, mx, 0.095, glassY, glassH, 0, wall.thickness * 0.72),
          );
        }
      }
    } else if (isCafeHuddleJoinSeg) {
      for (const mx of [seg.start + 0.05, 17.75, 20.0, 22.65, 25.30, seg.end - 0.05]) {
        if (mx > seg.start && mx < seg.end) {
          darkOut.push(
            wallBox(wall.axis, wall.fixedCoord, mx, 0.095, glassY, glassH, 0, wall.thickness * 0.72),
          );
        }
      }
    } else {
      const count = Math.max(1, Math.round(len / mullionStep));
      for (let i = 0; i <= count; i++) {
        const p = seg.start + (len * i) / count;
        const insetP = i === 0 ? seg.start + 0.05 : i === count ? seg.end - 0.05 : p;
        darkOut.push(
          wallBox(wall.axis, wall.fixedCoord, insetP, 0.095, glassY, glassH, 0, wall.thickness * 0.72),
        );
      }
    }
  }

  // Open unobstructed standalone double-door portals
  for (const op of wall.openings) {
    buildOpenExteriorPortal(wall, op, glassOut, darkOut, stainlessOut, whiteDoorOut);
  }
}

function buildOpenExteriorPortal(
  wall: WallSpec,
  op: DoorwayOpening,
  glassOut: BoxSpec[],
  darkOut: BoxSpec[],
  stainlessOut: BoxSpec[],
  whiteDoorOut: BoxSpec[],
): void {
  const span = op.maxSpan - op.minSpan;
  const mid = (op.minSpan + op.maxSpan) * 0.5;
  const headerY = wall.baseY + op.height;
  const aboveH = wall.height - op.height;
  const isCafeDoor = op.id.startsWith('door-cafe-');
  const isStoreDoor = op.id.startsWith('door-store-');
  const portalMatOut = isCafeDoor ? whiteDoorOut : stainlessOut;
  const casingWidth = isStoreDoor ? 0.18 : 0.15;

  // Crisp double-door portal header beam strictly AT/ABOVE op.height (Photo 7 stainless / Photo 10 white!)
  portalMatOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, span + casingWidth * 2, headerY + 0.10, 0.20, 0, wall.thickness * 0.94),
  );
  // Vertical portal jambs tucked strictly OUTSIDE [op.minSpan, op.maxSpan] so walkable span stays 100% open!
  portalMatOut.push(
    wallBox(
      wall.axis,
      wall.fixedCoord,
      op.minSpan - casingWidth * 0.5,
      casingWidth,
      wall.baseY + op.height * 0.5,
      op.height,
      0,
      wall.thickness * 0.94,
    ),
    wallBox(
      wall.axis,
      wall.fixedCoord,
      op.maxSpan + casingWidth * 0.5,
      casingWidth,
      wall.baseY + op.height * 0.5,
      op.height,
      0,
      wall.thickness * 0.94,
    ),
  );

  // Top aluminum header continuing cleanly across the portal span
  darkOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, span, wall.baseY + wall.height - 0.09, 0.18, 0, wall.thickness * 0.85),
  );

  // Large clear upper transom glass directly above the door frame (backing our crisp white direct-on-glass signs!)
  if (aboveH > 0.35) {
    const tGlassH = aboveH - 0.38;
    const tGlassY = headerY + 0.20 + tGlassH * 0.5;
    glassOut.push(wallBox(wall.axis, wall.fixedCoord, mid, span, tGlassY, tGlassH, 0, 0.05));
    if (isStoreDoor) {
      // Photo 7: Twin upper glass panes above Google Store doors — central mullion passes cleanly
      // right through the open space between "Google" (left pane) and "Store" (right pane)!
      darkOut.push(wallBox(wall.axis, wall.fixedCoord, mid, 0.08, tGlassY, tGlassH, 0, wall.thickness * 0.68));
    } else {
      // Photo 10: Single continuous unbroken transom glass bay above Café, Huddle & Gallery doors
      // (vertical mullions frame ONLY the left & right portal edges so lettering is never sliced!)
      darkOut.push(
        wallBox(wall.axis, wall.fixedCoord, op.minSpan + 0.04, 0.08, tGlassY, tGlassH, 0, wall.thickness * 0.68),
        wallBox(wall.axis, wall.fixedCoord, op.maxSpan - 0.04, 0.08, tGlassY, tGlassH, 0, wall.thickness * 0.68),
      );
    }
  }

  // Wide-open double glass door leaves neatly pocketed strictly OUTSIDE [op.minSpan, op.maxSpan]
  // Pocket Google Store South door leaves on the interior track so the exterior blue Pixel 10 wall stays 100% clean!
  const leafW = Math.min(1.42, span * 0.28);
  const leafH = op.height - 0.14;
  const leafY = wall.baseY + 0.05 + leafH * 0.5;
  const trackOffset =
    op.id === 'door-store-south' ? -0.11 : wall.fixedCoord > 0 ? 0.12 : -0.12;

  for (const side of [-1, 1] as const) {
    const edgePos = side === -1 ? op.minSpan : op.maxSpan;
    const leafCenter = edgePos + side * (leafW * 0.5 + casingWidth + 0.03);
    if (leafCenter - leafW * 0.5 >= wall.start && leafCenter + leafW * 0.5 <= wall.end) {
      glassOut.push(wallBox(wall.axis, wall.fixedCoord, leafCenter, leafW - 0.18, leafY, leafH - 0.24, trackOffset, 0.035));
      // Bold stainless-steel (Store) or crisp white-aluminum (Café) door stiles & bottom kick rail
      portalMatOut.push(
        wallBox(wall.axis, wall.fixedCoord, leafCenter, leafW, wall.baseY + 0.14, 0.18, trackOffset, 0.07),
        wallBox(wall.axis, wall.fixedCoord, leafCenter, leafW, headerY - 0.10, 0.12, trackOffset, 0.07),
        wallBox(wall.axis, wall.fixedCoord, leafCenter - leafW * 0.5 + 0.055, 0.11, leafY, leafH, trackOffset, 0.07),
        wallBox(wall.axis, wall.fixedCoord, leafCenter + leafW * 0.5 - 0.055, 0.11, leafY, leafH, trackOffset, 0.07),
      );
      // Vertical architectural door pull handle cleanly offset at wall.baseY + 1.32m!
      const handleOut = isCafeDoor ? darkOut : stainlessOut;
      handleOut.push(
        wallBox(
          wall.axis,
          wall.fixedCoord,
          edgePos + side * (casingWidth + 0.18),
          0.038,
          wall.baseY + 1.32,
          0.92,
          trackOffset + (trackOffset > 0 ? 0.06 : -0.06),
          0.038,
        ),
      );
    }
  }

  // Paper-thin flush stainless steel architectural threshold track strip at elevated floor datum
  stainlessOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, span, INTERIOR_FLOOR_Y + 0.004, 0.008, 0, 0.24),
  );
}

/**
 * Builds the solid architectural north concourse separation wall (Z = -20, baseY = 0.96, H = 9.2m).
 */
function buildNorthBackdropWall(
  wall: WallSpec,
  limestoneOut: BoxSpec[],
  oakOut: BoxSpec[],
  darkOut: BoxSpec[],
): void {
  const len = wall.end - wall.start;
  const mid = (wall.start + wall.end) * 0.5;
  const lowerH = 5.8;
  const upperH = wall.height - lowerH;

  limestoneOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + lowerH * 0.5, lowerH, 0, wall.thickness),
  );

  oakOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + lowerH + upperH * 0.5, upperH, 0, wall.thickness),
  );

  // Baseboard, mid shadow reveal & top crown — all strictly offset by wall.baseY!
  darkOut.push(
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + 0.08, 0.16, 0.2, 0.06),
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + lowerH, 0.1, 0.21, 0.08),
    wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wall.height - 0.08, 0.16, 0.2, 0.08),
  );

  const pilasterXs = [-47.8, -36, -22, -8, 8, 20, 41.8];
  for (const px of pilasterXs) {
    oakOut.push(wallBox(wall.axis, wall.fixedCoord, px, 0.36, wall.baseY + wall.height * 0.5, wall.height, 0.21, 0.08));
  }
}

/**
 * Builds interior dividing walls between Office Entrance, Google Store, Café, The Huddle,
 * and the rear Concourse Discovery Gallery (strictly honoring `wall.baseY = 0.96` & any
 * interior portal openings such as `door-cafe-huddle`, framed with zero-Z-fighting oak jambs & lintels!).
 */
function buildSolidDividingWall(
  wall: WallSpec,
  oakOut: BoxSpec[],
  darkOut: BoxSpec[],
  stainlessOut: BoxSpec[],
): void {
  const segments = splitWallSegments(wall.start, wall.end, wall.openings);

  for (const seg of segments) {
    const len = seg.end - seg.start;
    if (len < 0.05) continue;
    const mid = (seg.start + seg.end) * 0.5;

    // Full-height solid acoustic pale-oak architectural dividing wall (baseY -> baseY + height)
    oakOut.push(
      wallBox(
        wall.axis,
        wall.fixedCoord,
        mid,
        len,
        wall.baseY + wall.height * 0.5,
        wall.height,
        0,
        wall.thickness * 0.94,
      ),
    );

    // Crisp dark-aluminum baseboard reveal & ceiling shadow-gap channel (all offset by wall.baseY!)
    darkOut.push(
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + 0.07, 0.14, 0, wall.thickness * 0.98),
      wallBox(wall.axis, wall.fixedCoord, mid, len, wall.baseY + wall.height - 0.08, 0.16, 0, wall.thickness * 0.98),
    );
  }

  // Interior double-door architectural portals (e.g. Café ↔ The Huddle):
  // Solid oak upper transom wall + deep pale-oak jambs/lintel + recessed dark shadow reveal + flush threshold
  for (const op of wall.openings) {
    const span = op.maxSpan - op.minSpan;
    const mid = (op.minSpan + op.maxSpan) * 0.5;
    const headerY = wall.baseY + op.height;
    const aboveH = wall.height - op.height;

    // 1. Solid upper oak transom wall strictly spanning [op.minSpan, op.maxSpan] above headerY
    if (aboveH > 0.05) {
      oakOut.push(
        wallBox(
          wall.axis,
          wall.fixedCoord,
          mid,
          span,
          headerY + aboveH * 0.5,
          aboveH,
          0,
          wall.thickness * 0.94,
        ),
      );
      darkOut.push(
        wallBox(
          wall.axis,
          wall.fixedCoord,
          mid,
          span,
          wall.baseY + wall.height - 0.08,
          0.16,
          0,
          wall.thickness * 0.98,
        ),
      );
    }

    // 2. Deep architectural oak portal casing bridging cleanly across wall core
    //    (on wall-cafe-huddle, extends +X to X=20.31 to wrap cleanly flush with Huddle Douglas fir slats!)
    const isCafeHuddle = wall.id === 'wall-cafe-huddle';
    const frameDepthOffset = isCafeHuddle ? 0.06 : 0;
    const frameDepthThick = isCafeHuddle ? 0.50 : wall.thickness * 1.18;

    const casingOuter = 0.12;
    const casingInner = 0.025; // 25mm proud of wall cut ends -> 100% zero Z-fighting!
    const jambW = casingOuter + casingInner; // 0.145m
    const lintelBottomY = headerY - casingInner;
    const lintelTopY = headerY + 0.14;
    const lintelH = lintelTopY - lintelBottomY; // 0.165m
    const jambH = lintelBottomY - wall.baseY;

    // Left & right full-depth pale-oak portal jambs (stopping strictly at lintelBottomY)
    oakOut.push(
      wallBox(
        wall.axis,
        wall.fixedCoord,
        op.minSpan - casingOuter + jambW * 0.5,
        jambW,
        wall.baseY + jambH * 0.5,
        jambH,
        frameDepthOffset,
        frameDepthThick,
      ),
      wallBox(
        wall.axis,
        wall.fixedCoord,
        op.maxSpan + casingOuter - jambW * 0.5,
        jambW,
        wall.baseY + jambH * 0.5,
        jambH,
        frameDepthOffset,
        frameDepthThick,
      ),
    );

    // Continuous pale-oak header lintel crowning both jambs cleanly
    oakOut.push(
      wallBox(
        wall.axis,
        wall.fixedCoord,
        mid,
        span + casingOuter * 2,
        lintelBottomY + lintelH * 0.5,
        lintelH,
        frameDepthOffset,
        frameDepthThick,
      ),
    );

    // 3. Slim recessed dark-aluminum inner shadow-reveal liner framing the walkable portal
    const linerT = 0.018;
    const linerDepth = frameDepthThick - 0.08;
    const linerTopY = lintelBottomY - linerT;
    const linerSideH = linerTopY - wall.baseY;
    darkOut.push(
      wallBox(
        wall.axis,
        wall.fixedCoord,
        op.minSpan + casingInner + linerT * 0.5,
        linerT,
        wall.baseY + linerSideH * 0.5,
        linerSideH,
        frameDepthOffset,
        linerDepth,
      ),
      wallBox(
        wall.axis,
        wall.fixedCoord,
        op.maxSpan - casingInner - linerT * 0.5,
        linerT,
        wall.baseY + linerSideH * 0.5,
        linerSideH,
        frameDepthOffset,
        linerDepth,
      ),
      wallBox(
        wall.axis,
        wall.fixedCoord,
        mid,
        span - casingInner * 2,
        linerTopY + linerT * 0.5,
        linerT,
        frameDepthOffset,
        linerDepth,
      ),
    );

    // 4. Flush architectural brushed-stainless floor threshold strip strictly clear of floor inlays
    stainlessOut.push(
      wallBox(
        wall.axis,
        wall.fixedCoord,
        mid,
        span - (casingInner + linerT) * 2,
        INTERIOR_FLOOR_Y + 0.004,
        0.006,
        isCafeHuddle ? 0.03 : 0,
        0.22,
      ),
    );
  }
}
