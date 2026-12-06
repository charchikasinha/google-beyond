import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildOakDisplayTable,
  buildPendantLight,
  createRng,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

function createPixelScreenTexture(
  ctx: InteriorBuildContext,
  variant: 'camera' | 'gemini' | 'maps' | 'home',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 512);
  const grad = c.createLinearGradient(0, 0, 0, 512);
  if (variant === 'camera') {
    grad.addColorStop(0, '#10243d');
    grad.addColorStop(0.55, '#2b6cb0');
    grad.addColorStop(1, '#e8a86b');
  } else if (variant === 'gemini') {
    grad.addColorStop(0, '#0f1629');
    grad.addColorStop(0.5, '#273a7a');
    grad.addColorStop(1, '#5a3f96');
  } else if (variant === 'maps') {
    grad.addColorStop(0, '#e8f1eb');
    grad.addColorStop(1, '#d2e6da');
  } else {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#3b5998');
    grad.addColorStop(1, '#d9a773');
  }
  c.fillStyle = grad;
  c.fillRect(0, 0, 256, 512);

  // Clock / header pill
  c.fillStyle = variant === 'maps' ? '#1f2937' : '#ffffff';
  c.font = '700 44px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  if (variant === 'maps') {
    // Stylized Mountain View map paths
    c.strokeStyle = '#ffffff';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(40, 0);
    c.lineTo(140, 512);
    c.moveTo(0, 320);
    c.lineTo(256, 260);
    c.stroke();
    c.fillStyle = '#4285F4';
    c.beginPath();
    c.arc(128, 256, 16, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#202124';
    c.font = '700 22px Inter, sans-serif';
    c.fillText('Gradient Canopy', 128, 108);
    c.font = '500 16px Inter, sans-serif';
    c.fillText('2000 N. Shoreline', 128, 134);
  } else if (variant === 'gemini') {
    c.fillText('Gemini', 128, 128);
    // Glowing 4-point spark
    c.fillStyle = '#93c5fd';
    c.beginPath();
    c.moveTo(128, 178);
    c.quadraticCurveTo(136, 240, 198, 248);
    c.quadraticCurveTo(136, 256, 128, 318);
    c.quadraticCurveTo(120, 256, 58, 248);
    c.quadraticCurveTo(120, 240, 128, 178);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.82)';
    c.font = '500 18px Inter, sans-serif';
    c.fillText('Ask anything live', 128, 386);
  } else if (variant === 'camera') {
    c.fillText('10:08', 128, 106);
    c.strokeStyle = 'rgba(255,255,255,0.5)';
    c.lineWidth = 2;
    c.strokeRect(48, 180, 160, 160);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(128, 444, 24, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillText('9:41', 128, 124);
    c.font = '500 18px Inter, sans-serif';
    c.fillText('Mountain View · 72°F', 128, 162);
    c.fillStyle = 'rgba(255,255,255,0.22)';
    c.fillRect(28, 398, 200, 44);
    const cols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
    cols.forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(62 + i * 44, 420, 12, 0, Math.PI * 2);
      c.fill();
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createWatchFaceTexture(
  ctx: InteriorBuildContext,
  accent: string,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 256);
  c.fillStyle = '#0b0e14';
  c.fillRect(0, 0, 256, 256);

  // Outer fitness ring
  c.strokeStyle = accent;
  c.lineWidth = 14;
  c.beginPath();
  c.arc(128, 128, 96, -Math.PI * 0.5, Math.PI * 1.15);
  c.stroke();

  c.strokeStyle = '#34A853';
  c.lineWidth = 9;
  c.beginPath();
  c.arc(128, 128, 76, -Math.PI * 0.5, Math.PI * 0.85);
  c.stroke();

  c.fillStyle = '#ffffff';
  c.font = '700 48px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('10:09', 128, 122);
  c.font = '500 18px Inter, sans-serif';
  c.fillStyle = '#94a3b8';
  c.fillText('8,420 steps', 128, 162);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createNestDialTexture(
  ctx: InteriorBuildContext,
  tempText: string,
  ringColor: string,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 256);
  c.fillStyle = '#11151c';
  c.fillRect(0, 0, 256, 256);

  c.strokeStyle = ringColor;
  c.lineWidth = 10;
  c.beginPath();
  c.arc(128, 128, 102, Math.PI * 0.72, Math.PI * 2.1);
  c.stroke();

  c.fillStyle = '#ffffff';
  c.font = '700 72px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(tempText, 128, 126);

  c.fillStyle = '#34A853';
  c.font = '600 18px Inter, sans-serif';
  c.fillText('ECO LEAF · SOLAR', 128, 182);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createNestHubTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 320);
  const g = c.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#f8f5ef');
  g.addColorStop(1, '#e8efe9');
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 320);

  c.fillStyle = '#202124';
  c.font = '700 32px "Plus Jakarta Sans", sans-serif';
  c.fillText('Good afternoon, Mountain View', 32, 64);

  // Smart home tiles
  const tiles = [
    { x: 32, y: 100, w: 208, h: 175, bg: '#d9ead3', label: 'Living Room', val: '70° Eco' },
    { x: 262, y: 100, w: 218, h: 80, bg: '#d2e3fc', label: 'Solar Canopy', val: '3.9 MW Live' },
    { x: 262, y: 195, w: 218, h: 80, bg: '#fef0d6', label: 'Patio Lights', val: 'Warm 3000K' },
  ];
  for (const t of tiles) {
    c.fillStyle = t.bg;
    c.fillRect(t.x, t.y, t.w, t.h);
    c.fillStyle = '#202124';
    c.font = '600 19px Inter, sans-serif';
    c.fillText(t.label, t.x + 16, t.y + 34);
    c.font = '700 24px "Plus Jakarta Sans", sans-serif';
    c.fillText(t.val, t.x + 16, t.y + 66);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates evocative monotype print art inspired by Angelica Trimble-Yanu's
 * "Maka Oniye (Breathing Earth)" series at Google Store Mountain View.
 */
function createMakaOniyePanelTexture(
  ctx: InteriorBuildContext,
  panelIndex: number,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 680);
  const rand = createRng(8801 + panelIndex * 137);

  // Warm archival cotton rag paper base
  c.fillStyle = '#f2eadc';
  c.fillRect(0, 0, 512, 680);

  // Soft monotype ink washes (ochre, indigo, sage, terracotta)
  const palettes = [
    ['#b85d3b', '#3a546d', '#7c8f6e', '#d9a45b'],
    ['#2e4960', '#c4714a', '#6d8267', '#e0b36c'],
    ['#8d4b36', '#466173', '#8c9c72', '#cfa052'],
  ];
  const pal = palettes[panelIndex % palettes.length];

  for (let i = 0; i < 18; i++) {
    c.fillStyle = pal[i % pal.length];
    c.globalAlpha = 0.14 + rand() * 0.22;
    c.beginPath();
    c.ellipse(
      80 + rand() * 352,
      100 + rand() * 480,
      55 + rand() * 110,
      35 + rand() * 90,
      rand() * Math.PI,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.globalAlpha = 1;

  // Breathing earth concentric ripples & organic horizon strata
  c.strokeStyle = pal[0];
  c.lineWidth = 3.2;
  for (let k = 0; k < 7; k++) {
    c.globalAlpha = 0.55 - k * 0.05;
    c.beginPath();
    const cy = 260 + panelIndex * 35;
    c.arc(256, cy, 38 + k * 28, 0, Math.PI * 2);
    c.stroke();
  }

  // Lakota-inspired geometric diamond star & botanical stems
  c.globalAlpha = 0.85;
  c.fillStyle = pal[1];
  const cx = 256;
  const cy = 340;
  c.beginPath();
  c.moveTo(cx, cy - 86);
  c.lineTo(cx + 52, cy);
  c.lineTo(cx, cy + 86);
  c.lineTo(cx - 52, cy);
  c.closePath();
  c.fill();

  c.fillStyle = '#f2eadc';
  c.beginPath();
  c.moveTo(cx, cy - 42);
  c.lineTo(cx + 25, cy);
  c.lineTo(cx, cy + 42);
  c.lineTo(cx - 25, cy);
  c.closePath();
  c.fill();

  // Organic botanical ink imprints
  c.strokeStyle = '#364438';
  c.lineWidth = 2.5;
  for (let s = 0; s < 10; s++) {
    const sx = 64 + s * 42;
    c.beginPath();
    c.moveTo(sx, 620);
    c.quadraticCurveTo(sx + (rand() - 0.5) * 40, 480, sx + (rand() - 0.5) * 60, 360 + rand() * 140);
    c.stroke();
  }
  c.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function buildSculptedPixelPhone(
  ctx: InteriorBuildContext,
  bodyHex: string,
  screenTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  // Angled brushed-aluminum showcase cradle
  const standBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 0.014, 0.12)),
    ctx.materials.brushedSteel,
  );
  standBase.position.y = 0.007;
  g.add(standBase);

  const phoneHolder = new THREE.Group();
  phoneHolder.position.set(0, 0.095, 0);
  phoneHolder.rotation.x = -0.32;
  g.add(phoneHolder);

  const bodyMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: bodyHex,
      roughness: 0.28,
      metalness: 0.45,
    }),
  );
  // Phone chassis (scaled slightly larger than life ~1.75x so unmistakably visible in 3D walk!)
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.135, 0.275, 0.017)),
    bodyMat,
  );
  body.castShadow = false;
  phoneHolder.add(body);

  // Glowing OLED screen face
  const screenMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.55,
      roughness: 0.14,
      metalness: 0.05,
    }),
  );
  const screen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.124, 0.258)),
    screenMat,
  );
  screen.position.z = 0.0092;
  phoneHolder.add(screen);

  // Iconic Pixel raised horizontal camera visor bar on back
  const visor = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.118, 0.044, 0.012)),
    ctx.materials.brushedSteel,
  );
  visor.position.set(0, 0.072, -0.012);
  phoneHolder.add(visor);

  for (const lx of [-0.032, 0.0, 0.032]) {
    const lens = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12)),
      ctx.materials.matteBlackMetal,
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, 0.072, -0.019);
    phoneHolder.add(lens);
  }

  return g;
}

function buildSculptedPixelWatch(
  ctx: InteriorBuildContext,
  caseHex: string,
  bandHex: string,
  faceTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  // Minimal oak & steel pedestal
  const ped = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.068, 0.076, 0.11, 18)),
    ctx.materials.blondeOak,
  );
  ped.position.y = 0.055;
  ped.castShadow = false;
  g.add(ped);

  const watchGroup = new THREE.Group();
  watchGroup.position.set(0, 0.145, 0);
  watchGroup.rotation.x = -0.35;
  g.add(watchGroup);

  const bandMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: bandHex, roughness: 0.72 }),
  );
  const band = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.052, 0.22, 0.018)),
    bandMat,
  );
  watchGroup.add(band);

  const caseMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: caseHex, roughness: 0.22, metalness: 0.82 }),
  );
  const bezel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.058, 0.056, 0.026, 20)),
    caseMat,
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.position.z = 0.012;
  watchGroup.add(bezel);

  // Domed Actua 360 watch screen
  const faceMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: faceTex,
      emissiveMap: faceTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.12,
    }),
  );
  const face = new THREE.Mesh(ctx.registry.trackGeo(new THREE.CircleGeometry(0.051, 20)), faceMat);
  face.position.z = 0.026;
  watchGroup.add(face);

  // Tactile side crown
  const crown = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 10)),
    caseMat,
  );
  crown.rotation.z = Math.PI / 2;
  crown.position.set(0.062, 0, 0.012);
  watchGroup.add(crown);

  return g;
}

function buildSculptedPixelBuds(
  ctx: InteriorBuildContext,
  colorHex: string,
  openLid: boolean,
): THREE.Group {
  const g = new THREE.Group();

  const riser = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.08, 0.085, 0.035, 18)),
    ctx.materials.travertine,
  );
  riser.position.y = 0.0175;
  g.add(riser);

  const caseMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.38, metalness: 0.04 }),
  );
  const budMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.15 }),
  );

  // Pebble case lower body
  const lower = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.058, 16, 12)),
    caseMat,
  );
  lower.scale.set(1.05, 1.15, 0.65);
  lower.position.y = 0.085;
  lower.castShadow = false;
  g.add(lower);

  if (openLid) {
    const lid = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.045, 14, 10)),
      caseMat,
    );
    lid.scale.set(1.05, 0.6, 0.62);
    lid.position.set(0, 0.155, -0.028);
    lid.rotation.x = -0.85;
    g.add(lid);

    // Pair of nestled earbuds inside open pebble case
    for (const sx of [-0.024, 0.024]) {
      const bud = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.SphereGeometry(0.02, 12, 10)),
        budMat,
      );
      bud.position.set(sx, 0.132, 0.004);
      g.add(bud);
    }
  }

  return g;
}

function buildNestThermostat(
  ctx: InteriorBuildContext,
  ringHex: string,
  dialTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  const stand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.04)),
    ctx.materials.warmOak,
  );
  stand.position.set(0, 0.13, -0.03);
  stand.rotation.x = -0.25;
  stand.castShadow = false;
  g.add(stand);

  const ringMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.16, metalness: 0.92 }),
  );
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.088, 0.094, 0.044, 24)),
    ringMat,
  );
  body.rotation.x = Math.PI / 2 - 0.25;
  body.position.set(0, 0.145, 0.01);
  body.castShadow = false;
  g.add(body);

  const faceMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: dialTex,
      emissiveMap: dialTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.6,
      roughness: 0.1,
    }),
  );
  const face = new THREE.Mesh(ctx.registry.trackGeo(new THREE.CircleGeometry(0.076, 24)), faceMat);
  face.rotation.x = -0.25;
  face.position.set(0, 0.151, 0.034);
  g.add(face);

  return g;
}

function buildNestHubDisplay(
  ctx: InteriorBuildContext,
  screenTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  // Chalk fabric speaker base
  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.26, 0.09, 0.12)),
    ctx.materials.fabricOatmeal,
  );
  base.position.set(0, 0.045, -0.02);
  base.castShadow = false;
  g.add(base);

  // Floating angled tablet bezel
  const frame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.018)),
    ctx.materials.chalkPlaster,
  );
  frame.position.set(0, 0.155, 0.032);
  frame.rotation.x = -0.22;
  frame.castShadow = false;
  g.add(frame);

  const scrMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.55,
      roughness: 0.15,
    }),
  );
  const scr = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(0.33, 0.21)), scrMat);
  scr.position.set(0, 0.156, 0.042);
  scr.rotation.x = -0.22;
  g.add(scr);

  return g;
}

/**
 * Builds Aidlin Darling Design's signature sinuous curved blonde-wood
 * "Cabinet of Curiosities" sculptural spine along the north side of the Google Store.
 * Arches cleanly overhead (y >= 4.3m) across the North Concourse Portal (X:[-37,-31])
 * so every doorway retains generous >3m clear headroom and width!
 */
function buildCabinetOfCuriosities(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): THREE.Group {
  const spineGroup = new THREE.Group();
  spineGroup.name = 'cabinet-of-curiosities';
  storeGroup.add(spineGroup);

  const ribCount = 54;
  const xStart = -46.8;
  const xEnd = -21.4;

  // Instanced curved sinuous blonde-oak vertical ribs forming the continuous 120-ft undulating sculpture
  const upperRibGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 1.35, 1.3));
  const upperRibs = new THREE.InstancedMesh(upperRibGeo, ctx.materials.blondeOak, ribCount);
  upperRibs.castShadow = true;
  upperRibs.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const t = i / (ribCount - 1);
    const x = xStart + t * (xEnd - xStart);
    const waveZ = -11.35 + Math.sin(t * Math.PI * 3.1) * 0.72;
    // Arch gracefully upward over the North Concourse doorway (X: [-37.6, -30.4])
    const distFromDoor = Math.abs(x - -34.0);
    const archLift = distFromDoor < 4.2 ? Math.cos((distFromDoor / 4.2) * (Math.PI * 0.5)) * 1.15 : 0;
    dummy.position.set(x, 3.82 + archLift, waveZ);
    dummy.rotation.set(0, Math.cos(t * Math.PI * 3.1) * 0.16, 0);
    dummy.scale.set(1, 1 - archLift * 0.25, 1 + Math.sin(t * Math.PI * 2) * 0.14);
    dummy.updateMatrix();
    upperRibs.setMatrixAt(i, dummy.matrix);
  }
  upperRibs.instanceMatrix.needsUpdate = true;
  spineGroup.add(upperRibs);

  // Continuous sinuous sculpted blonde-oak top & bottom horizontal ribbons using ExtrudeGeometry
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const x = xStart + t * (xEnd - xStart);
    const z = -10.85 + Math.sin(t * Math.PI * 3.1) * 0.72;
    curvePts.push(new THREE.Vector3(x, 3.15, z));
  }
  const waveCurve = new THREE.CatmullRomCurve3(curvePts);
  const tubeGeo = ctx.registry.trackGeo(new THREE.TubeGeometry(waveCurve, 48, 0.12, 8, false));
  const topRibbon = new THREE.Mesh(tubeGeo, ctx.materials.warmOak);
  topRibbon.position.y = 1.68;
  spineGroup.add(topRibbon);

  // Carved lower display cabinetry bays on West Wing (X:[-46.6,-38.0]) and East Wing (X:[-30.0,-21.4])
  // Carefully clear of the North Concourse doorway (X:[-37.0,-31.0])!
  const buildCabinetBay = (
    xMin: number,
    xMax: number,
    isMerchWing: boolean,
  ): THREE.Group => {
    const bay = new THREE.Group();
    const w = xMax - xMin;
    const cx = (xMin + xMax) * 0.5;
    const cz = -11.35;

    // Warm oak plinth base
    const base = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.82, 1.15)),
      ctx.materials.blondeOak,
    );
    base.position.set(cx, INTERIOR_FLOOR_Y + 0.41, cz);
    base.castShadow = true;
    base.receiveShadow = true;
    bay.add(base);

    // Cork-lined recessed curio backdrop wall
    const back = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.1, 2.35, 0.18)),
      ctx.materials.corkWall,
    );
    back.position.set(cx, INTERIOR_FLOOR_Y + 1.98, cz - 0.45);
    bay.add(back);

    // Sculpted vertical wooden alcove dividers + backlit glass/oak shelves
    const bays = 4;
    const bayW = w / bays;
    for (let i = 0; i <= bays; i++) {
      const dx = xMin + i * bayW;
      const div = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.1, 2.4, 0.92)),
        ctx.materials.blondeOak,
      );
      div.position.set(dx, INTERIOR_FLOOR_Y + 2.02, cz);
      div.castShadow = false;
      bay.add(div);
    }

    for (const sy of [1.45, 2.15, 2.85]) {
      const shelf = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.16, 0.055, 0.78)),
        ctx.materials.warmOak,
      );
      shelf.position.set(cx, INTERIOR_FLOOR_Y + sy, cz + 0.04);
      shelf.castShadow = false;
      bay.add(shelf);

      // Subtle warm linear cove glow under each shelf
      const glow = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.3, 0.02, 0.04)),
        ctx.materials.coveGlow,
      );
      glow.position.set(cx, INTERIOR_FLOOR_Y + sy - 0.038, cz - 0.25);
      bay.add(glow);
    }

    if (isMerchWing) {
      // Populate East Wing with authentic Google Mountain View exclusive merch!
      // Share materials by colorway so optimizeInteriorDrawCalls collapses merch cleanly
      const hoodieMats = ['#2e3b4e', '#e7e1d5', '#4c6b53', '#3b5998', '#c66a4d', '#24272c'].map((color) =>
        ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.88 })),
      );
      const bottleMats = ['#cdd4dc', '#34A853', '#4285F4', '#FBBC04', '#EA4335', '#f3f0e8'].map((color, idx) =>
        ctx.registry.trackMat(
          new THREE.MeshStandardMaterial({
            color,
            roughness: idx % 2 === 0 ? 0.22 : 0.45,
            metalness: idx % 2 === 0 ? 0.82 : 0.08,
          }),
        ),
      );

      // Folded Mountain View hoodies & Dino tees on lower shelf (y = 1.48)
      for (let b = 0; b < 6; b++) {
        const sx = xMin + 0.72 + b * 1.38;
        for (let stack = 0; stack < 3; stack++) {
          const folded = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.BoxGeometry(0.36, 0.09, 0.28)),
            hoodieMats[(b + stack) % hoodieMats.length],
          );
          folded.position.set(sx, INTERIOR_FLOOR_Y + 1.52 + stack * 0.095, cz + 0.1);
          folded.rotation.y = (stack - 1) * 0.05;
          folded.castShadow = false;
          bay.add(folded);
        }
      }

      // Stainless Android Buoy bottles & Stan Mural mugs on mid shelf (y = 2.18)
      for (let k = 0; k < 10; k++) {
        const bx = xMin + 0.55 + k * 0.82;
        const bottle = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.044, 0.24, 12)),
          bottleMats[k % bottleMats.length],
        );
        bottle.position.set(bx, INTERIOR_FLOOR_Y + 2.31, cz + 0.12);
        bottle.castShadow = false;
        bay.add(bottle);

        const cap = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10)),
          ctx.materials.matteBlackMetal,
        );
        cap.position.set(bx, INTERIOR_FLOOR_Y + 2.45, cz + 0.12);
        bay.add(cap);
      }

      // Campus Bike canvas totes & Mountain View caps on countertop (y = 0.85)
      for (let t = 0; t < 4; t++) {
        const tx = xMin + 1.05 + t * 2.1;
        const tote = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.38, 0.42, 0.12)),
          ctx.materials.fabricOatmeal,
        );
        tote.position.set(tx, INTERIOR_FLOOR_Y + 1.04, cz + 0.16);
        tote.rotation.y = -0.15 + t * 0.1;
        tote.castShadow = false;
        bay.add(tote);

        // Google 4-color mini badge stripe on tote
        const stripe = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.22, 0.03, 0.01)),
          ctx.materials.accentBlueGlow,
        );
        stripe.position.set(tx, INTERIOR_FLOOR_Y + 1.08, cz + 0.225);
        bay.add(stripe);

        // Mountain View cap on wooden stand beside tote
        const capDome = new THREE.Mesh(
          ctx.registry.trackGeo(
            new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          ),
          t % 2 === 0 ? ctx.materials.fabricSlate : ctx.materials.fabricSage,
        );
        capDome.position.set(tx + 0.62, INTERIOR_FLOOR_Y + 0.94, cz + 0.18);
        bay.add(capDome);
        const brim = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 12, 1, false, -0.7, 1.4)),
          t % 2 === 0 ? ctx.materials.fabricSlate : ctx.materials.fabricSage,
        );
        brim.position.set(tx + 0.62, INTERIOR_FLOOR_Y + 0.95, cz + 0.24);
        bay.add(brim);
      }

      // Crisp Mountain View Exclusives signage header
      const merchSignTex = ctx.textures.createSignageTexture({
        title: 'Mountain View Exclusives',
        subtitle: '2000 N. Shoreline Apparel · Totes · Bottles · Collectibles',
        badge: 'Google Store MV',
        bgColor: '#f7f3ec',
        textColor: '#202124',
        accentColor: '#34A853',
        googleDots: true,
        width: 1024,
        height: 256,
      });
      const merchSign = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.PlaneGeometry(3.4, 0.82)),
        ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: merchSignTex, roughness: 0.45 })),
      );
      merchSign.position.set(cx, INTERIOR_FLOOR_Y + 3.45, cz + 0.62);
      bay.add(merchSign);
    } else {
      // West Wing Cabinet of Curiosities: tactile hardware materials, Tensor chip art, camera lenses
      const curioColors = ['#7C8693', '#8DA58F', '#EFECE6', '#3E5BA9', '#C8D67E', '#DF7E9F'];
      for (let i = 0; i < 6; i++) {
        const sx = xMin + 0.72 + i * 1.4;
        // Sculpted material tile & floating hardware curiosity cube
        const swatch = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.06)),
          ctx.registry.trackMat(
            new THREE.MeshStandardMaterial({
              color: curioColors[i],
              roughness: 0.3,
              metalness: 0.25,
            }),
          ),
        );
        swatch.position.set(sx, INTERIOR_FLOOR_Y + 1.72, cz + 0.1);
        swatch.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.18;
        bay.add(swatch);

        const lensOrb = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.SphereGeometry(0.09, 16, 12)),
          i % 2 === 0 ? ctx.materials.glassClear : ctx.materials.brushedSteel,
        );
        lensOrb.position.set(sx, INTERIOR_FLOOR_Y + 2.34, cz + 0.12);
        bay.add(lensOrb);
      }

      const spineSignTex = ctx.textures.createSignageTexture({
        title: 'Cabinet of Curiosities',
        subtitle: 'Aidlin Darling Design · Red List Free FSC Oak & Cork',
        badge: 'Google Store Mountain View',
        bgColor: '#f5efe4',
        textColor: '#202124',
        accentColor: '#4285F4',
        googleDots: true,
        width: 1024,
        height: 256,
      });
      const spineSign = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.PlaneGeometry(3.4, 0.82)),
        ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: spineSignTex, roughness: 0.45 })),
      );
      spineSign.position.set(cx, INTERIOR_FLOOR_Y + 3.45, cz + 0.62);
      bay.add(spineSign);
    }

    return bay;
  };

  const westBay = buildCabinetBay(-46.6, -38.0, false);
  const eastBay = buildCabinetBay(-30.0, -21.4, true);
  spineGroup.add(westBay, eastBay);

  // Colliders for both cabinet bays (doorway X:[-37,-31] stays 100% open!)
  addAABBCollider(ctx, 'store-cabinet-west', -42.3, -11.35, 8.6, 1.35, 3.0, 'store-cabinet');
  addAABBCollider(ctx, 'store-cabinet-east', -25.7, -11.35, 8.6, 1.35, 3.0, 'store-cabinet');

  // Clickable Merch rack interactable on East Cabinet Wing
  ctx.interactables.push({
    id: 'store-merch-rack',
    kind: 'product',
    label: 'Google Mountain View Exclusive Merch',
    subtitle: 'Shoreline hoodies, Campus Bike totes, Android Buoy bottles & caps',
    promptText: 'Inspect Mountain View Exclusive Merch',
    zone: 'google-store',
    position: [-25.7, INTERIOR_FLOOR_Y + 1.4, -10.6],
    mesh: eastBay,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'merch',
  });

  return spineGroup;
}

/**
 * Builds the complete Google Store Mountain View (X:[-48,-20], Z:[-14,4]).
 */
export function buildGoogleStore(ctx: InteriorBuildContext): void {
  const storeGroup = new THREE.Group();
  storeGroup.name = 'venue-google-store';
  ctx.root.add(storeGroup);

  // 1. Sinuous curved blonde-oak "Cabinet of Curiosities" sculptural spine
  buildCabinetOfCuriosities(ctx, storeGroup);

  // 2. Angelica Trimble-Yanu's "Maka Oniye (Breathing Earth)" Monotype Triptych
  // Mounted prominently on the south-facing cork feature wall at the west end (X=-47.55, Z:[-13,-9])
  // AND facing east into the Store so visitors walking through either portal immediately see it!
  const artGroup = new THREE.Group();
  artGroup.name = 'art-maka-oniye-installation';
  artGroup.position.set(-47.52, INTERIOR_FLOOR_Y, -10.8);
  artGroup.rotation.y = Math.PI / 2;
  storeGroup.add(artGroup);

  // Warm recessed cork feature panel behind the triptych
  const artBacking = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.6, 3.3, 0.08)),
    ctx.materials.corkWall,
  );
  artBacking.position.set(0, 2.25, -0.02);
  artGroup.add(artBacking);

  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 1.38;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.16, 1.54, 0.06)),
      ctx.materials.blondeOak,
    );
    frame.position.set(px, 2.32, 0.05);
    frame.castShadow = true;
    artGroup.add(frame);

    const artTex = createMakaOniyePanelTexture(ctx, i);
    const canvasMesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(1.02, 1.4)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72 })),
    );
    canvasMesh.position.set(px, 2.32, 0.085);
    artGroup.add(canvasMesh);

    // Slim brass gallery picture light above each print
    const lamp = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.42, 0.035, 0.16)),
      ctx.materials.warmBrass,
    );
    lamp.position.set(px, 3.24, 0.14);
    artGroup.add(lamp);
  }

  // Museum placard beneath Maka Oniye
  const artPlaqueTex = ctx.textures.createSignageTexture({
    title: 'Maka Oniye (Breathing Earth)',
    subtitle: 'Angelica Trimble-Yanu · Monotype Print Series · Artist-in-Residence',
    badge: 'Indoor Public Art',
    bgColor: '#f7f4ee',
    textColor: '#202124',
    accentColor: '#b85d3b',
    width: 1024,
    height: 256,
  });
  const artPlaque = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(1.65, 0.42)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artPlaqueTex, roughness: 0.5 })),
  );
  artPlaque.position.set(0, 1.24, 0.06);
  artGroup.add(artPlaque);

  ctx.interactables.push({
    id: 'art-maka-oniye',
    kind: 'art',
    label: 'Maka Oniye (Breathing Earth)',
    subtitle: 'Angelica Trimble-Yanu · Oglála Lakȟóta Sioux Artist-in-Residence',
    promptText: 'Inspect Maka Oniye (Breathing Earth)',
    zone: 'google-store',
    position: [-47.1, INTERIOR_FLOOR_Y + 2.0, -10.8],
    mesh: artGroup,
    radius: 12,
    modalType: 'art-detail',
    payloadId: 'art-maka-oniye',
  });

  // 3. Flagship Pixel Phones Oak Table (SW Quadrant: X = -43.0, Z = -0.6)
  const pixelTableGroup = new THREE.Group();
  pixelTableGroup.position.set(-43.0, INTERIOR_FLOOR_Y, -0.6);
  storeGroup.add(pixelTableGroup);

  const pixelTable = buildOakDisplayTable(
    ctx,
    3.2,
    1.18,
    0.88,
    ctx.materials.blondeOak,
    ctx.materials.warmOak,
  );
  pixelTableGroup.add(pixelTable);

  const pixelScreens = [
    createPixelScreenTexture(ctx, 'camera'),
    createPixelScreenTexture(ctx, 'gemini'),
    createPixelScreenTexture(ctx, 'maps'),
    createPixelScreenTexture(ctx, 'home'),
  ];
  const pixelColors = ['#7C8693', '#8DA58F', '#EFECE6', '#1F2124', '#3E5BA9'];
  for (let i = 0; i < 5; i++) {
    const px = -1.18 + i * 0.59;
    const phone = buildSculptedPixelPhone(ctx, pixelColors[i], pixelScreens[i % pixelScreens.length]);
    phone.position.set(px, 0.88, -0.18);
    phone.rotation.y = 0.08 * (i - 2);
    pixelTableGroup.add(phone);

    // Opposite-side interactive demo device
    if (i < 3) {
      const phoneBack = buildSculptedPixelPhone(
        ctx,
        pixelColors[(i + 2) % pixelColors.length],
        pixelScreens[(i + 1) % pixelScreens.length],
      );
      phoneBack.position.set(-0.7 + i * 0.7, 0.88, 0.24);
      phoneBack.rotation.y = Math.PI;
      pixelTableGroup.add(phoneBack);
    }
  }

  // Minimal tabletop tent card
  const pixelSignTex = ctx.textures.createSignageTexture({
    title: 'Pixel Flagship Series',
    subtitle: 'Tensor AI · Pro Triple Camera · Moonstone, Jade, Porcelain & Obsidian',
    bgColor: '#fbf9f5',
    textColor: '#202124',
    accentColor: '#4285F4',
    googleDots: true,
    width: 512,
    height: 256,
  });
  const pixelCard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.42, 0.21, 0.025)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: pixelSignTex, roughness: 0.4 })),
  );
  pixelCard.position.set(1.25, 0.99, 0.28);
  pixelCard.rotation.x = -0.35;
  pixelTableGroup.add(pixelCard);

  addAABBCollider(ctx, 'store-table-pixel', -43.0, -0.6, 3.25, 1.24, 1.15, 'store-table');
  ctx.interactables.push({
    id: 'store-table-pixel',
    kind: 'product',
    label: 'Pixel Flagship Phones',
    subtitle: 'Interactive 3D Product Inspector · Switch colorways & live screen demos',
    promptText: 'Inspect Pixel Phones in 3D',
    zone: 'google-store',
    position: [-43.0, INTERIOR_FLOOR_Y + 1.0, -0.6],
    mesh: pixelTableGroup,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'pixel',
  });

  // 4. Pixel Watch Showcase Table (SW-Center: X = -39.2, Z = 1.65)
  const watchTableGroup = new THREE.Group();
  watchTableGroup.position.set(-39.2, INTERIOR_FLOOR_Y, 1.65);
  storeGroup.add(watchTableGroup);

  watchTableGroup.add(
    buildOakDisplayTable(ctx, 2.2, 1.05, 0.88, ctx.materials.blondeOak, ctx.materials.warmOak),
  );

  const watchSpecs: Array<{ c: string; b: string; accent: string }> = [
    { c: '#1C1D20', b: '#222428', accent: '#4285F4' },
    { c: '#D6D9DE', b: '#E8E6E1', accent: '#FBBC04' },
    { c: '#D5C39A', b: '#C8D67E', accent: '#34A853' },
    { c: '#7C8693', b: '#6F78C8', accent: '#EA4335' },
  ];
  watchSpecs.forEach((ws, idx) => {
    const faceTex = createWatchFaceTexture(ctx, ws.accent);
    const watch = buildSculptedPixelWatch(ctx, ws.c, ws.b, faceTex);
    watch.position.set(-0.75 + idx * 0.5, 0.88, 0);
    watchTableGroup.add(watch);
  });

  addAABBCollider(ctx, 'store-table-watch', -39.2, 1.65, 2.25, 1.1, 1.1, 'store-table');
  ctx.interactables.push({
    id: 'store-table-watch',
    kind: 'product',
    label: 'Pixel Watch Showcase',
    subtitle: 'Actua 360 domed display · Aluminum finishes & active bands',
    promptText: 'Inspect Pixel Watch in 3D',
    zone: 'google-store',
    position: [-39.2, INTERIOR_FLOOR_Y + 1.0, 1.65],
    mesh: watchTableGroup,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'watch',
  });

  // 5. Pixel Buds Pro 2 Audio Display Table (SW Corner: X = -44.2, Z = 1.95)
  const budsTableGroup = new THREE.Group();
  budsTableGroup.position.set(-44.2, INTERIOR_FLOOR_Y, 1.95);
  storeGroup.add(budsTableGroup);

  budsTableGroup.add(
    buildOakDisplayTable(ctx, 2.2, 0.96, 0.88, ctx.materials.blondeOak, ctx.materials.warmOak),
  );

  const budsColors = ['#EFECE6', '#7B7F78', '#A9CFC0', '#DF7E9F'];
  budsColors.forEach((hex, idx) => {
    const buds = buildSculptedPixelBuds(ctx, hex, idx % 2 === 0);
    buds.position.set(-0.72 + idx * 0.48, 0.88, 0.05);
    budsTableGroup.add(buds);
  });

  addAABBCollider(ctx, 'store-table-buds', -44.2, 1.95, 2.24, 1.02, 1.05, 'store-table');
  ctx.interactables.push({
    id: 'store-table-buds',
    kind: 'product',
    label: 'Pixel Buds Pro 2 Audio Bar',
    subtitle: 'Tensor A1 · Silent Seal Active Noise Cancellation',
    promptText: 'Inspect Pixel Buds Pro 2 in 3D',
    zone: 'google-store',
    position: [-44.2, INTERIOR_FLOOR_Y + 1.0, 1.95],
    mesh: budsTableGroup,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'buds',
  });

  // 6. Nest Smart Home Oak Table (SE Quadrant: X = -27.8, Z = 0.0)
  const nestTableGroup = new THREE.Group();
  nestTableGroup.position.set(-27.8, INTERIOR_FLOOR_Y, 0.0);
  storeGroup.add(nestTableGroup);

  nestTableGroup.add(
    buildOakDisplayTable(ctx, 3.2, 1.24, 0.88, ctx.materials.blondeOak, ctx.materials.warmOak),
  );

  const dialTextures = [
    createNestDialTexture(ctx, '70°', '#34A853'),
    createNestDialTexture(ctx, '68°', '#4285F4'),
    createNestDialTexture(ctx, '72°', '#FBBC04'),
  ];
  const nestRings = ['#C7CBD0', '#D4B982', '#23262A'];
  nestRings.forEach((hex, i) => {
    const tstat = buildNestThermostat(ctx, hex, dialTextures[i]);
    tstat.position.set(-1.12 + i * 0.56, 0.88, -0.18);
    nestTableGroup.add(tstat);
  });

  const hubTex = createNestHubTexture(ctx);
  const hub1 = buildNestHubDisplay(ctx, hubTex);
  hub1.position.set(0.68, 0.88, -0.1);
  hub1.rotation.y = -0.2;
  nestTableGroup.add(hub1);

  const hub2 = buildNestHubDisplay(ctx, hubTex);
  hub2.position.set(1.18, 0.88, 0.12);
  hub2.rotation.y = -0.45;
  nestTableGroup.add(hub2);

  // Tabletop Google TV Streamer pebble
  const streamer = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.28, 0.036, 0.14)),
    ctx.materials.travertine,
  );
  streamer.position.set(-0.35, 0.9, 0.3);
  streamer.rotation.y = 0.15;
  nestTableGroup.add(streamer);

  addAABBCollider(ctx, 'store-table-nest', -27.8, 0.0, 3.25, 1.3, 1.2, 'store-table');
  ctx.interactables.push({
    id: 'store-table-nest',
    kind: 'product',
    label: 'Nest Smart Home & Climate Showcase',
    subtitle: 'Nest Learning Thermostat (4th Gen) · Nest Hub Max · Google TV Streamer',
    promptText: 'Inspect Nest Devices in 3D',
    zone: 'google-store',
    position: [-27.8, INTERIOR_FLOOR_Y + 1.0, 0.0],
    mesh: nestTableGroup,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'nest',
  });

  // 7. The "G" Lounge & Kids Corner (SE Corner: X = -22.8, Z = 1.65)
  const loungeGroup = new THREE.Group();
  loungeGroup.position.set(-22.8, INTERIOR_FLOOR_Y, 1.65);
  storeGroup.add(loungeGroup);

  // Woven oatmeal circular lounge rug
  const rug = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(2.05, 2.05, 0.014, 32)),
    ctx.materials.fabricOatmeal,
  );
  rug.position.y = 0.007;
  rug.receiveShadow = true;
  loungeGroup.add(rug);

  // Sculptural 4-color architectural Google "G" emblem centerpiece
  const gColors = ['#4285F4', '#34A853', '#FBBC04', '#EA4335'];
  for (let q = 0; q < 4; q++) {
    const arcGeo = ctx.registry.trackGeo(
      new THREE.TorusGeometry(0.54, 0.11, 14, 18, Math.PI * 0.42),
    );
    const arcMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({ color: gColors[q], roughness: 0.34, metalness: 0.08 }),
    );
    const seg = new THREE.Mesh(arcGeo, arcMat);
    seg.position.set(0.75, 0.72, 0.2);
    seg.rotation.y = -0.5;
    seg.rotation.z = q * (Math.PI * 0.46) + 0.3;
    seg.castShadow = true;
    loungeGroup.add(seg);
  }
  const gBar = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.16, 0.16)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#4285F4', roughness: 0.34 })),
  );
  gBar.position.set(0.95, 0.72, 0.08);
  gBar.rotation.y = -0.5;
  loungeGroup.add(gBar);

  // Curved warm oak & terracotta cushioned lounge bench
  const benchBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.1, 0.36, 0.72)),
    ctx.materials.blondeOak,
  );
  benchBase.position.set(-0.55, 0.18, 0.72);
  benchBase.castShadow = true;
  benchBase.receiveShadow = true;
  loungeGroup.add(benchBase);

  const benchCushion = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.04, 0.11, 0.66)),
    ctx.materials.fabricTerracotta,
  );
  benchCushion.position.set(-0.55, 0.415, 0.72);
  benchCushion.castShadow = true;
  loungeGroup.add(benchCushion);

  addAABBCollider(ctx, 'store-g-bench', -23.35, 2.37, 2.15, 0.76, 0.65, 'store-seating');
  addCylinderCollider(ctx, 'store-g-emblem', -22.05, 1.85, 0.58, 1.35, 'store-decor');

  // Register 2 clickable SeatSpots in the Google Store "G" Lounge
  const storeSeats = [
    { id: 'seat-store-lounge-1', label: 'Google Store "G" Lounge (West)', x: -23.85, z: 2.32 },
    { id: 'seat-store-lounge-2', label: 'Google Store "G" Lounge (East)', x: -22.85, z: 2.32 },
  ];
  for (const s of storeSeats) {
    ctx.seats.push({
      id: s.id,
      label: s.label,
      zone: 'google-store',
      position: [s.x, INTERIOR_FLOOR_Y + 0.05, s.z],
      lookAt: [-34, 1.6, -6],
      standPosition: [s.x, INTERIOR_FLOOR_Y, s.z - 0.95],
      seatHeight: 0.47,
    });
    const hitMesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.82, 0.45, 0.65)),
      ctx.registry.trackMat(
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
      ),
    );
    hitMesh.position.set(s.x, INTERIOR_FLOOR_Y + 0.28, s.z);
    storeGroup.add(hitMesh);

    ctx.interactables.push({
      id: `interact-${s.id}`,
      kind: 'seat',
      label: s.label,
      promptText: `Sit at ${s.label}`,
      zone: 'google-store',
      position: [s.x, INTERIOR_FLOOR_Y + 0.48, s.z],
      mesh: hitMesh,
      radius: 8,
      seatId: s.id,
    });
  }

  // 8. Warm suspended architectural pendant globes over the Google Store showcase tables
  for (const [px, pz] of [
    [-43.0, -0.6],
    [-39.2, 1.65],
    [-27.8, 0.0],
    [-42.3, -9.8],
    [-25.7, -9.8],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, 3.85, 0.17);
    pend.position.set(px, 0, pz);
    storeGroup.add(pend);
  }
}
