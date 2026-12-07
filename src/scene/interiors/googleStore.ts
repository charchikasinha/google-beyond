import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildCapsuleOakTable,
  buildPendantLight,
  buildPottedIndoorTree,
  createCapsuleShape,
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

  c.fillStyle = variant === 'maps' ? '#1f2937' : '#ffffff';
  c.font = '700 44px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  if (variant === 'maps') {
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

function createNestHubTexture(
  ctx: InteriorBuildContext,
  mode: 'home' | 'kitchen' = 'home',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 320);
  const g = c.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, mode === 'kitchen' ? '#fbf6ee' : '#f8f5ef');
  g.addColorStop(1, mode === 'kitchen' ? '#f3e5d2' : '#e8efe9');
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 320);

  c.fillStyle = '#202124';
  c.font = '700 30px "Plus Jakarta Sans", sans-serif';
  c.fillText(
    mode === 'kitchen' ? 'California Harvest Recipe' : 'Good afternoon, Mountain View',
    30,
    58,
  );

  const tiles =
    mode === 'kitchen'
      ? [
          { x: 30, y: 92, w: 215, h: 185, bg: '#f6d7b0', label: 'Timer · Sourdough', val: '14:20 left' },
          { x: 264, y: 92, w: 218, h: 84, bg: '#d9ead3', label: 'Kitchen Lights', val: 'Warm 85%' },
          { x: 264, y: 192, w: 218, h: 84, bg: '#d2e3fc', label: 'Now Playing', val: 'SF Indie Chill' },
        ]
      : [
          { x: 30, y: 92, w: 215, h: 185, bg: '#d9ead3', label: 'Living Room', val: '70° Eco' },
          { x: 264, y: 92, w: 218, h: 84, bg: '#d2e3fc', label: 'Solar Canopy', val: '3.9 MW Live' },
          { x: 264, y: 192, w: 218, h: 84, bg: '#fef0d6', label: 'Patio Lights', val: 'Warm 3000K' },
        ];

  for (const t of tiles) {
    c.fillStyle = t.bg;
    c.fillRect(t.x, t.y, t.w, t.h);
    c.fillStyle = '#202124';
    c.font = '600 18px Inter, sans-serif';
    c.fillText(t.label, t.x + 16, t.y + 34);
    c.font = '700 24px "Plus Jakarta Sans", sans-serif';
    c.fillText(t.val, t.x + 16, t.y + 68);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createMiniatureVignetteArtTexture(
  ctx: InteriorBuildContext,
  variant: 'desert' | 'botanical',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 320);
  c.fillStyle = '#f4eee4';
  c.fillRect(0, 0, 256, 320);

  if (variant === 'desert') {
    c.fillStyle = '#e8c499';
    c.beginPath();
    c.arc(165, 92, 42, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#c27858';
    c.beginPath();
    c.moveTo(0, 220);
    c.quadraticCurveTo(96, 150, 256, 205);
    c.lineTo(256, 320);
    c.lineTo(0, 320);
    c.closePath();
    c.fill();
    c.fillStyle = '#7d8f7b';
    c.beginPath();
    c.moveTo(0, 260);
    c.quadraticCurveTo(148, 210, 256, 265);
    c.lineTo(256, 320);
    c.lineTo(0, 320);
    c.closePath();
    c.fill();
  } else {
    c.strokeStyle = '#536854';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(128, 286);
    c.quadraticCurveTo(116, 185, 134, 62);
    c.stroke();
    c.fillStyle = '#7d927b';
    for (let i = 0; i < 8; i++) {
      const y = 84 + i * 24;
      const s = i % 2 === 0 ? -1 : 1;
      c.beginPath();
      c.ellipse(126 + s * 26, y, 22, 11, s * 0.45, 0, Math.PI * 2);
      c.fill();
    }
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

  // Archival cotton-rag paper mat border + warm print plate
  c.fillStyle = '#f8f4ec';
  c.fillRect(0, 0, 512, 680);

  c.fillStyle = '#efe5d4';
  c.fillRect(36, 44, 440, 592);

  c.save();
  c.beginPath();
  c.rect(36, 44, 440, 592);
  c.clip();

  const palettes = [
    ['#b85d3b', '#3a546d', '#7c8f6e', '#d9a45b'],
    ['#2e4960', '#c4714a', '#6d8267', '#e0b36c'],
    ['#8d4b36', '#466173', '#8c9c72', '#cfa052'],
  ];
  const pal = palettes[panelIndex % palettes.length];

  for (let i = 0; i < 22; i++) {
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

  c.strokeStyle = pal[0];
  c.lineWidth = 3.2;
  for (let k = 0; k < 7; k++) {
    c.globalAlpha = 0.55 - k * 0.05;
    c.beginPath();
    const cy = 260 + panelIndex * 35;
    c.arc(256, cy, 38 + k * 28, 0, Math.PI * 2);
    c.stroke();
  }

  c.globalAlpha = 0.88;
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

  c.strokeStyle = '#364438';
  c.lineWidth = 2.4;
  for (let s = 0; s < 10; s++) {
    const sx = 68 + s * 41;
    c.beginPath();
    c.moveTo(sx, 624);
    c.quadraticCurveTo(sx + (rand() - 0.5) * 38, 480, sx + (rand() - 0.5) * 56, 360 + rand() * 140);
    c.stroke();
  }
  c.restore();

  // Thin graphite inner mat shadow line
  c.strokeStyle = 'rgba(72, 62, 50, 0.24)';
  c.lineWidth = 2;
  c.strokeRect(36, 44, 440, 592);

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

  // Matte ceramic/oak low puck cradle + brushed aluminum angle arm
  const puck = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.056, 0.062, 0.022, 16)),
    ctx.materials.creamCeramic,
  );
  puck.position.y = 0.011;
  g.add(puck);

  const cradleArm = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.04, 0.06, 0.014)),
    ctx.materials.champagneAluminum,
  );
  cradleArm.position.set(0, 0.048, -0.018);
  cradleArm.rotation.x = -0.32;
  g.add(cradleArm);

  const phoneHolder = new THREE.Group();
  phoneHolder.position.set(0, 0.115, 0);
  phoneHolder.rotation.x = -0.32;
  g.add(phoneHolder);

  const bodyMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: bodyHex,
      roughness: 0.28,
      metalness: 0.45,
    }),
  );
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.135, 0.275, 0.017)),
    bodyMat,
  );
  body.castShadow = false;
  phoneHolder.add(body);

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

  // Iconic Pixel raised horizontal camera visor bar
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

  const ped = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.068, 0.076, 0.11, 18)),
    ctx.materials.paleWhiteOak,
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
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.08, 0.086, 0.04, 18)),
    ctx.materials.paleWhiteOak,
  );
  riser.position.y = 0.02;
  g.add(riser);

  const caseMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.38, metalness: 0.04 }),
  );
  const budMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.15 }),
  );

  const lower = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.058, 16, 12)),
    caseMat,
  );
  lower.scale.set(1.05, 1.15, 0.65);
  lower.position.y = 0.09;
  lower.castShadow = false;
  g.add(lower);

  if (openLid) {
    const lid = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.045, 14, 10)),
      caseMat,
    );
    lid.scale.set(1.05, 0.6, 0.62);
    lid.position.set(0, 0.16, -0.028);
    lid.rotation.x = -0.85;
    g.add(lid);

    for (const sx of [-0.024, 0.024]) {
      const bud = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.SphereGeometry(0.02, 12, 10)),
        budMat,
      );
      bud.position.set(sx, 0.137, 0.004);
      g.add(bud);
    }
  }

  return g;
}

function buildNestThermostat(
  ctx: InteriorBuildContext,
  ringHex: string,
  dialTex: THREE.CanvasTexture,
  wallMounted = false,
): THREE.Group {
  const g = new THREE.Group();

  if (!wallMounted) {
    const stand = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.04)),
      ctx.materials.paleWhiteOak,
    );
    stand.position.set(0, 0.13, -0.03);
    stand.rotation.x = -0.25;
    stand.castShadow = false;
    g.add(stand);
  }

  const tilt = wallMounted ? 0 : -0.25;
  const ringMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.16, metalness: 0.92 }),
  );
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.088, 0.094, 0.044, 24)),
    ringMat,
  );
  body.rotation.x = Math.PI / 2 + tilt;
  body.position.set(0, wallMounted ? 0 : 0.145, wallMounted ? 0.02 : 0.01);
  body.castShadow = false;
  g.add(body);

  const faceMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: dialTex,
      emissiveMap: dialTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.1,
    }),
  );
  const face = new THREE.Mesh(ctx.registry.trackGeo(new THREE.CircleGeometry(0.076, 24)), faceMat);
  face.rotation.x = tilt;
  face.position.set(0, wallMounted ? 0 : 0.151, wallMounted ? 0.044 : 0.034);
  g.add(face);

  return g;
}

function buildNestHubDisplay(
  ctx: InteriorBuildContext,
  screenTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.26, 0.09, 0.12)),
    ctx.materials.fabricOatmeal,
  );
  base.position.set(0, 0.045, -0.02);
  base.castShadow = false;
  g.add(base);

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
      emissiveIntensity: 0.58,
      roughness: 0.15,
    }),
  );
  const scr = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(0.33, 0.21)), scrMat);
  scr.position.set(0, 0.156, 0.042);
  scr.rotation.x = -0.22;
  g.add(scr);

  return g;
}

function buildNestAudioSpeaker(
  ctx: InteriorBuildContext,
  mat: THREE.Material,
): THREE.Mesh {
  const geo = ctx.registry.trackGeo(new THREE.CapsuleGeometry(0.068, 0.085, 8, 12));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(1.15, 1.0, 0.65);
  mesh.position.y = 0.11;
  mesh.castShadow = false;
  return mesh;
}

/**
 * Builds warm pale Venetian-plaster architectural feature wall panels with subtle
 * cork & pale white-oak vertical acoustic reveals inside Google Store's solid perimeters
 * (cleanly inset >= 0.18m from wall centerlines for zero Z-fighting and clear portals!).
 */
function buildStoreArchitecturalShell(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): void {
  const shell = new THREE.Group();
  shell.name = 'store-venetian-plaster-shell';
  storeGroup.add(shell);

  const wallPanels: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    mat: THREE.Material;
    revealsAxis?: 'x' | 'z';
    revealCount?: number;
  }> = [
    // North Spine West solid bay (X:[-47.5,-37.4], Z=-13.72, capped flush at wainscotH 3.12m)
    {
      x: -42.45,
      z: -13.72,
      w: 10.1,
      h: 3.12,
      d: 0.12,
      mat: ctx.materials.venetianPlaster,
      revealsAxis: 'x',
      revealCount: 5,
    },
    // North Spine East solid bay (X:[-30.6,-20.5], Z=-13.72, capped flush at wainscotH 3.12m)
    {
      x: -25.55,
      z: -13.72,
      w: 10.1,
      h: 3.12,
      d: 0.12,
      mat: ctx.materials.venetianPlaster,
      revealsAxis: 'x',
      revealCount: 5,
    },
    // East Partition North solid bay (X=-20.26, Z:[-13.6,-8.8], clear of clerestory glass)
    {
      x: -20.26,
      z: -11.2,
      w: 0.12,
      h: 3.12,
      d: 4.8,
      mat: ctx.materials.venetianPlaster,
      revealsAxis: 'z',
      revealCount: 3,
    },
    // East Partition South solid bay (X=-20.26, Z:[-2.2,+3.6], behind "G" Lounge)
    {
      x: -20.26,
      z: 0.7,
      w: 0.12,
      h: 3.12,
      d: 5.8,
      mat: ctx.materials.venetianPlaster,
      revealsAxis: 'z',
      revealCount: 4,
    },
  ];

  for (const wp of wallPanels) {
    const panel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(wp.w, wp.h, wp.d)),
      wp.mat,
    );
    panel.position.set(wp.x, INTERIOR_FLOOR_Y + wp.h * 0.5, wp.z);
    panel.receiveShadow = true;
    shell.add(panel);

    // Subtle warm oak vertical acoustic reveal ribs
    if (wp.revealsAxis && wp.revealCount) {
      for (let i = 1; i <= wp.revealCount; i++) {
        const frac = i / (wp.revealCount + 1) - 0.5;
        if (wp.revealsAxis === 'x') {
          const rib = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.BoxGeometry(0.055, wp.h - 0.2, 0.04)),
            ctx.materials.paleWhiteOak,
          );
          rib.position.set(wp.x + frac * wp.w, INTERIOR_FLOOR_Y + wp.h * 0.5, wp.z + 0.075);
          shell.add(rib);
        } else {
          const rib = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.BoxGeometry(0.04, wp.h - 0.2, 0.055)),
            ctx.materials.paleWhiteOak,
          );
          rib.position.set(wp.x - 0.075, INTERIOR_FLOOR_Y + wp.h * 0.5, wp.z + frac * wp.d);
          shell.add(rib);
        }
      }
    }
  }

  // Tactile recessed cork acoustic panel on East-South wall flanking the "G" Lounge
  const loungeCork = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.06, 2.38, 3.6)),
    ctx.materials.corkWall,
  );
  loungeCork.position.set(-20.34, INTERIOR_FLOOR_Y + 1.82, 1.15);
  shell.add(loungeCork);

  const loungeCorkFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.08, 0.07, 3.74)),
    ctx.materials.paleWhiteOak,
  );
  loungeCorkFrame.position.set(-20.35, INTERIOR_FLOOR_Y + 3.04, 1.15);
  const loungeCorkBot = loungeCorkFrame.clone();
  loungeCorkBot.position.y = INTERIOR_FLOOR_Y + 0.6;
  shell.add(loungeCorkFrame, loungeCorkBot);
}

/**
 * Constructs a single authentic Aidlin Darling recessed arched warm-oak Nest Smart Home
 * vignette alcove (real arched ExtrudeGeometry cutout, glowing warm arch cove, domestic decor).
 */
function buildArchedNestAlcove(
  ctx: InteriorBuildContext,
  kind: 'living-room' | 'kitchen',
  hubTex: THREE.CanvasTexture,
  dialTex: THREE.CanvasTexture,
  artTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();
  const outerW = 2.02;
  const outerH = 3.12;
  const depth = 0.92;
  const archR = 0.78; // inner alcove opening width = 1.56m
  const archSpringY = 2.12; // total arch crown height = 2.90m

  // 1. Extruded warm Venetian-plaster facade wall WITH real arched recessed doorway/alcove cutout!
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-outerW * 0.5, 0);
  wallShape.lineTo(outerW * 0.5, 0);
  wallShape.lineTo(outerW * 0.5, outerH);
  wallShape.lineTo(-outerW * 0.5, outerH);
  wallShape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-archR, 0.04);
  hole.lineTo(-archR, archSpringY);
  hole.absarc(0, archSpringY, archR, Math.PI, 0, true);
  hole.lineTo(archR, 0.04);
  hole.closePath();
  wallShape.holes.push(hole);

  const surroundGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(wallShape, {
      depth: depth,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 18,
    }),
  );
  // Center along Z from -depth*0.5 to +depth*0.5
  surroundGeo.translate(0, 0, -depth * 0.5);
  const surround = new THREE.Mesh(surroundGeo, ctx.materials.venetianPlaster);
  surround.castShadow = true;
  surround.receiveShadow = true;
  g.add(surround);

  // 2. Warm pale white-oak arched trim liner hugging the inner arch lip!
  const linerShape = new THREE.Shape();
  linerShape.moveTo(-(archR + 0.055), 0.04);
  linerShape.lineTo(-(archR + 0.055), archSpringY);
  linerShape.absarc(0, archSpringY, archR + 0.055, Math.PI, 0, true);
  linerShape.lineTo(archR + 0.055, 0.04);
  linerShape.lineTo(archR - 0.01, 0.04);
  linerShape.lineTo(archR - 0.01, archSpringY);
  linerShape.absarc(0, archSpringY, archR - 0.01, 0, Math.PI, false);
  linerShape.lineTo(-(archR - 0.01), 0.04);
  linerShape.closePath();

  const linerGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(linerShape, {
      depth: depth + 0.04,
      bevelEnabled: false,
      curveSegments: 18,
    }),
  );
  linerGeo.translate(0, 0, -(depth + 0.04) * 0.5);
  const liner = new THREE.Mesh(linerGeo, ctx.materials.paleWhiteOak);
  liner.castShadow = false;
  g.add(liner);

  // 3. Soft warm interior arch cove LED glow tucked inside the curved ceiling of the alcove!
  const coveArch = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(archR - 0.05, 0.022, 8, 22, Math.PI)),
    ctx.materials.coveGlow,
  );
  coveArch.position.set(0, archSpringY, 0.05);
  g.add(coveArch);

  // Recessed interior backwall of alcove
  const backMat = kind === 'kitchen' ? ctx.materials.whiteSubwayTile : ctx.materials.venetianPlaster;
  const backWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(outerW - 0.06, outerH - 0.06, 0.08)),
    backMat,
  );
  backWall.position.set(0, outerH * 0.5, -depth * 0.5 + 0.04);
  backWall.receiveShadow = true;
  g.add(backWall);

  // Warm blonde-oak interior alcove floor base
  const floorStep = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(archR * 2, 0.05, depth)),
    ctx.materials.paleWhiteOak,
  );
  floorStep.position.set(0, 0.025, 0);
  g.add(floorStep);

  if (kind === 'living-room') {
    // Sleek mid-century pale-oak credenza with fluted drawer doors
    const credBody = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.36, 0.44, 0.48)),
      ctx.materials.flutedOak,
    );
    credBody.position.set(0, 0.44, -0.14);
    credBody.castShadow = false;
    g.add(credBody);

    const credTop = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.4, 0.036, 0.5)),
      ctx.materials.paleWhiteOak,
    );
    credTop.position.set(0, 0.678, -0.14);
    g.add(credTop);

    for (const lx of [-0.56, 0.56]) {
      for (const lz of [-0.3, 0.02]) {
        const leg = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.012, 0.22, 8)),
          ctx.materials.warmOak,
        );
        leg.position.set(lx, 0.13, lz);
        g.add(leg);
      }
    }

    // Miniature framed landscape art hung on warm plaster wall
    const artFrame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.035)),
      ctx.materials.paleWhiteOak,
    );
    artFrame.position.set(-0.22, 1.56, -depth * 0.5 + 0.1);
    g.add(artFrame);

    const artPlane = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(0.48, 0.64)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.7 })),
    );
    artPlane.position.set(-0.22, 1.56, -depth * 0.5 + 0.122);
    g.add(artPlane);

    // Wall-mounted Nest Learning Thermostat (4th Gen) glowing beside framed art!
    const wallTstat = buildNestThermostat(ctx, '#D4B982', dialTex, true);
    wallTstat.position.set(0.38, 1.56, -depth * 0.5 + 0.085);
    g.add(wallTstat);

    // Glowing Nest Hub Max on credenza
    const hub = buildNestHubDisplay(ctx, hubTex);
    hub.position.set(0.18, 0.696, -0.06);
    hub.rotation.y = -0.18;
    g.add(hub);

    // Warm matte terracotta ceramic vase + botanical sprig
    const vasePts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.055, 0),
      new THREE.Vector2(0.092, 0.12),
      new THREE.Vector2(0.048, 0.25),
      new THREE.Vector2(0.058, 0.29),
    ];
    const vase = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.LatheGeometry(vasePts, 14)),
      ctx.materials.terracottaCeramic,
    );
    vase.position.set(-0.46, 0.696, -0.14);
    g.add(vase);

    const sprig = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.085, 1)),
      ctx.materials.oliveFoliage,
    );
    sprig.position.set(-0.46, 1.06, -0.14);
    g.add(sprig);

    // Nest Audio chalk speaker
    const spk = buildNestAudioSpeaker(ctx, ctx.materials.fabricSage);
    spk.position.set(-0.18, 0.79, -0.16);
    g.add(spk);
  } else {
    // Curated Nest Kitchen Vignette: Pale-oak cabinetry + Honed Marble countertop + Floating shelves
    const cab = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.5, 0.84, 0.58)),
      ctx.materials.paleWhiteOak,
    );
    cab.position.set(0, 0.46, -0.12);
    g.add(cab);

    // Subtle brass drawer pulls
    for (const px of [-0.36, 0.36]) {
      const pull = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.16, 0.018, 0.025)),
        ctx.materials.warmBrass,
      );
      pull.position.set(px, 0.72, 0.18);
      g.add(pull);
    }

    // Thick honed veined white-marble kitchen countertop
    const marbleSlab = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.54, 0.05, 0.62)),
      ctx.materials.honedMarble,
    );
    marbleSlab.position.set(0, 0.905, -0.11);
    marbleSlab.receiveShadow = true;
    g.add(marbleSlab);

    // Floating pale-oak kitchen shelf + warm under-shelf LED strip
    const upperShelf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.38, 0.042, 0.26)),
      ctx.materials.paleWhiteOak,
    );
    upperShelf.position.set(0, 1.66, -depth * 0.5 + 0.21);
    g.add(upperShelf);

    const shelfGlow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.26, 0.018, 0.03)),
      ctx.materials.coveGlow,
    );
    shelfGlow.position.set(0, 1.63, -depth * 0.5 + 0.15);
    g.add(shelfGlow);

    // Stacked stoneware bowls, ceramic mugs & mini herb pot on floating shelf
    for (let b = 0; b < 3; b++) {
      const bowl = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.085, 0.055, 0.055, 14)),
        b % 2 === 0 ? ctx.materials.creamCeramic : ctx.materials.terracottaCeramic,
      );
      bowl.position.set(-0.42, 1.71 + b * 0.048, -depth * 0.5 + 0.22);
      g.add(bowl);
    }
    const herbPot = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.068, 0.052, 0.11, 12)),
      ctx.materials.terracottaCeramic,
    );
    herbPot.position.set(0.42, 1.735, -depth * 0.5 + 0.22);
    g.add(herbPot);
    const herbLeaf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.09, 1)),
      ctx.materials.ficusFoliage,
    );
    herbLeaf.position.set(0.42, 1.84, -depth * 0.5 + 0.22);
    g.add(herbLeaf);

    // Framed miniature botanical print leaning on shelf
    const miniArt = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(0.28, 0.34)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.65 })),
    );
    miniArt.position.set(0.0, 1.86, -depth * 0.5 + 0.15);
    miniArt.rotation.x = -0.14;
    g.add(miniArt);

    // Glowing Nest Hub Max recipe dashboard on marble counter!
    const hub = buildNestHubDisplay(ctx, hubTex);
    hub.position.set(-0.14, 0.93, -0.04);
    hub.rotation.y = 0.16;
    g.add(hub);

    // Warm ceramic carafe + Nest Audio speaker on kitchen counter
    const carafe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 0.21, 14)),
      ctx.materials.creamCeramic,
    );
    carafe.position.set(0.42, 1.035, -0.06);
    g.add(carafe);

    const spk = buildNestAudioSpeaker(ctx, ctx.materials.fabricOatmeal);
    spk.position.set(-0.52, 1.03, -0.14);
    g.add(spk);
  }

  // Minimal brass vignette header plaque above the arch crown
  const plaqueTex = ctx.textures.createSignageTexture({
    title: kind === 'living-room' ? 'Nest · Living Room' : 'Nest · Kitchen',
    subtitle: kind === 'living-room' ? 'Learning Thermostat · TV · Audio' : 'Nest Hub Max · Helpful Home',
    bgColor: '#efe9df',
    textColor: '#202124',
    accentColor: kind === 'living-room' ? '#34A853' : '#4285F4',
    width: 512,
    height: 128,
    align: 'center',
  });
  const plaque = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(1.12, 0.26)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.45 })),
  );
  plaque.position.set(0, outerH - 0.15, depth * 0.5 + 0.024);
  g.add(plaque);

  return g;
}

/**
 * Builds Aidlin Darling Design's elevated 120-ft undulating "Cabinet of Curiosities"
 * pale white-oak slatted ribbon, West Hardware Curiosities illuminated showcase,
 * East Google Mountain View Merch Wall, and twin Built-In Arched Nest Smart Home Vignettes.
 * Strictly preserves arch clearance >= 4.35m over North Concourse Portal (X:[-37,-31])!
 */
function buildCabinetOfCuriositiesAndAlcoves(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): THREE.Group {
  const spineGroup = new THREE.Group();
  spineGroup.name = 'cabinet-of-curiosities';
  storeGroup.add(spineGroup);

  const ribCount = 62;
  const xStart = -46.8;
  const xEnd = -20.8;

  // 1. Undulating overhead curved slatted pale white-oak ribbon
  // Bottom sits cleanly >= 4.04m everywhere (completely clear above 3.91m shelf header signs!)
  // and arches >= 4.71m across the entire North Concourse Portal X:[-37,-31].
  const upperRibGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.095, 0.96, 1.16));
  const upperRibs = new THREE.InstancedMesh(upperRibGeo, ctx.materials.paleWhiteOak, ribCount);
  upperRibs.castShadow = true;
  upperRibs.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const t = i / (ribCount - 1);
    const x = xStart + t * (xEnd - xStart);
    const waveZ = -11.55 + Math.sin(t * Math.PI * 3.2) * 0.55;
    const distFromDoor = Math.abs(x - -34.0);
    // Flat-topped smooth cosine arch keeping rib bottom >= 4.71m across North Portal X:[-37,-31]
    const archFactor =
      distFromDoor <= 2.2
        ? 1.0
        : distFromDoor < 4.8
          ? Math.cos(((distFromDoor - 2.2) / 2.6) * (Math.PI * 0.5))
          : 0;
    const archLift = archFactor * 0.64;
    const scaleY = 1.0 - archFactor * 0.24;
    dummy.position.set(x, 4.52 + archLift, waveZ);
    dummy.rotation.set(0, Math.cos(t * Math.PI * 3.2) * 0.16, 0);
    dummy.scale.set(1, scaleY, 1 + Math.sin(t * Math.PI * 2.2) * 0.14);
    dummy.updateMatrix();
    upperRibs.setMatrixAt(i, dummy.matrix);
  }
  upperRibs.instanceMatrix.needsUpdate = true;
  spineGroup.add(upperRibs);

  // Continuous sinuous pale-oak sculptural upper cornice ribbon cleanly framing the top edge
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = xStart + t * (xEnd - xStart);
    const z = -11.05 + Math.sin(t * Math.PI * 3.2) * 0.55;
    const distFromDoor = Math.abs(x - -34.0);
    const lift = distFromDoor < 4.4 ? Math.cos((distFromDoor / 4.4) * (Math.PI * 0.5)) * 0.52 : 0;
    curvePts.push(new THREE.Vector3(x, 5.04 + lift, z));
  }
  const waveCurve = new THREE.CatmullRomCurve3(curvePts);
  const tubeGeo = ctx.registry.trackGeo(new THREE.TubeGeometry(waveCurve, 56, 0.11, 10, false));
  const topRibbon = new THREE.Mesh(tubeGeo, ctx.materials.warmOak);
  spineGroup.add(topRibbon);

  // 2. West Hardware Curiosities Illuminated Showcase Bay (X:[-41.5,-37.7], Z=-11.9)
  const buildCurioShowcase = (): THREE.Group => {
    const bay = new THREE.Group();
    const xMin = -41.5;
    const xMax = -37.7;
    const w = xMax - xMin;
    const cx = (xMin + xMax) * 0.5;
    const cz = -11.95;

    // Flush pale-oak plinth & concealed inventory base
    const base = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.78, 1.05)),
      ctx.materials.paleWhiteOak,
    );
    base.position.set(cx, INTERIOR_FLOOR_Y + 0.39, cz);
    base.castShadow = true;
    base.receiveShadow = true;
    bay.add(base);

    // Cork-lined recessed curio backdrop
    const back = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.08, 2.42, 0.14)),
      ctx.materials.corkWall,
    );
    back.position.set(cx, INTERIOR_FLOOR_Y + 1.98, cz - 0.44);
    bay.add(back);

    // Illuminated cubby dividers + warm vertical showcase LED strips
    const bays = 3;
    const bayW = w / bays;
    for (let i = 0; i <= bays; i++) {
      const dx = xMin + i * bayW;
      const div = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.09, 2.44, 0.88)),
        ctx.materials.paleWhiteOak,
      );
      div.position.set(dx, INTERIOR_FLOOR_Y + 2.0, cz);
      bay.add(div);

      if (i < bays) {
        const vGlow = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.02, 2.26, 0.025)),
          ctx.materials.coveGlow,
        );
        vGlow.position.set(dx + 0.06, INTERIOR_FLOOR_Y + 1.98, cz - 0.32);
        bay.add(vGlow);
      }
    }

    // Glass vitrine shelves + warm oak upper shelves
    for (const [idx, sy] of [1.46, 2.18, 2.92].entries()) {
      const shelf = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.14, 0.036, 0.72)),
        idx === 1 ? ctx.materials.glassFrosted : ctx.materials.paleWhiteOak,
      );
      shelf.position.set(cx, INTERIOR_FLOOR_Y + sy, cz + 0.02);
      bay.add(shelf);

      const hGlow = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.24, 0.018, 0.03)),
        ctx.materials.coveGlow,
      );
      hGlow.position.set(cx, INTERIOR_FLOOR_Y + sy - 0.032, cz - 0.24);
      bay.add(hGlow);
    }

    // Curated colorful hardware engineering curiosities (color swatches, Tensor silicon tiles, glass lenses)
    const curioHex = ['#7C8693', '#8DA58F', '#EFECE6', '#4285F4', '#E4B34C', '#DF7E9F'];
    for (let i = 0; i < 6; i++) {
      const sx = xMin + 0.42 + i * 0.59;
      const swatch = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.05)),
        ctx.registry.trackMat(
          new THREE.MeshStandardMaterial({ color: curioHex[i], roughness: 0.32, metalness: 0.24 }),
        ),
      );
      swatch.position.set(sx, INTERIOR_FLOOR_Y + 1.66, cz + 0.04);
      swatch.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.2;
      bay.add(swatch);

      // Glass vitrine hardware orb / optical lens assembly on mid shelf
      const vitrine = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14)),
        ctx.materials.glassClear,
      );
      vitrine.position.set(sx, INTERIOR_FLOOR_Y + 2.33, cz + 0.04);
      bay.add(vitrine);

      const artifact = new THREE.Mesh(
        ctx.registry.trackGeo(
          i % 2 === 0 ? new THREE.OctahedronGeometry(0.065, 0) : new THREE.TorusGeometry(0.055, 0.018, 8, 16),
        ),
        i % 3 === 0 ? ctx.materials.warmBrass : ctx.materials.brushedSteel,
      );
      artifact.position.set(sx, INTERIOR_FLOOR_Y + 2.32, cz + 0.04);
      bay.add(artifact);
    }

    // Minimalist Cabinet of Curiosities architectural header plaque
    const spineSignTex = ctx.textures.createSignageTexture({
      title: 'Cabinet of Curiosities',
      subtitle: 'Aidlin Darling Design · FSC White Oak & Cork',
      badge: 'Google Store MV',
      bgColor: '#f5efe4',
      textColor: '#202124',
      accentColor: '#4285F4',
      googleDots: true,
      width: 1024,
      height: 256,
    });
    const spineSignFrame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(3.3, 0.86, 0.05)),
      ctx.materials.paleWhiteOak,
    );
    spineSignFrame.position.set(cx, INTERIOR_FLOOR_Y + 3.46, cz + 0.55);
    bay.add(spineSignFrame);

    const spineSign = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(3.2, 0.78)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: spineSignTex, roughness: 0.45 })),
    );
    spineSign.position.set(cx, INTERIOR_FLOOR_Y + 3.46, cz + 0.582);
    bay.add(spineSign);

    return bay;
  };

  // 3. East Curated Google Mountain View Merch Wall (X:[-30.2,-25.1], Z=-11.55)
  // Positioned right where NPC `store-shopper-4` ([-25.5, -9.6]) looks at the merch!
  const buildMerchWall = (): THREE.Group => {
    const bay = new THREE.Group();
    bay.name = 'store-merch-wall-bay';
    const xMin = -30.2;
    const xMax = -25.1;
    const w = xMax - xMin; // 5.1m
    const cx = (xMin + xMax) * 0.5;
    const cz = -11.55;

    // Flush pale-oak lower drawer cabinet
    const base = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.78, 1.04)),
      ctx.materials.paleWhiteOak,
    );
    base.position.set(cx, INTERIOR_FLOOR_Y + 0.39, cz);
    base.castShadow = true;
    base.receiveShadow = true;
    bay.add(base);

    // Crisp matte chalk-white architectural merch backpanel (real Google Store look!)
    const back = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.08, 2.44, 0.14)),
      ctx.materials.chalkPlaster,
    );
    back.position.set(cx, INTERIOR_FLOOR_Y + 2.0, cz - 0.44);
    bay.add(back);

    // Illuminated oak grid bays (4 vertical bays × 3 shelves)
    const bays = 4;
    const bayW = w / bays;
    for (let i = 0; i <= bays; i++) {
      const dx = xMin + i * bayW;
      const div = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.085, 2.46, 0.86)),
        ctx.materials.paleWhiteOak,
      );
      div.position.set(dx, INTERIOR_FLOOR_Y + 2.02, cz);
      bay.add(div);

      if (i < bays) {
        const vGlow = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.018, 2.28, 0.025)),
          ctx.materials.coveGlow,
        );
        vGlow.position.set(dx + 0.055, INTERIOR_FLOOR_Y + 2.0, cz - 0.32);
        bay.add(vGlow);
      }
    }

    for (const sy of [1.45, 2.16, 2.86]) {
      const shelf = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.14, 0.048, 0.76)),
        ctx.materials.paleWhiteOak,
      );
      shelf.position.set(cx, INTERIOR_FLOOR_Y + sy, cz + 0.04);
      bay.add(shelf);

      const glow = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.24, 0.018, 0.032)),
        ctx.materials.coveGlow,
      );
      glow.position.set(cx, INTERIOR_FLOOR_Y + sy - 0.035, cz - 0.24);
      bay.add(glow);
    }

    // Shared colorway materials for lean draw calls
    const hoodieMats = ['#2d3a4d', '#ebe4d8', '#68826b', '#4285F4', '#c27858', '#2c2f34'].map(
      (color) => ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.88 })),
    );
    const bottleMats = ['#d2d8e0', '#34A853', '#4285F4', '#FBBC04', '#EA4335', '#efeae0'].map(
      (color, idx) =>
        ctx.registry.trackMat(
          new THREE.MeshStandardMaterial({
            color,
            roughness: idx % 2 === 0 ? 0.2 : 0.44,
            metalness: idx % 2 === 0 ? 0.84 : 0.08,
          }),
        ),
    );
    const bugdroidGreen = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({ color: '#3DDC84', roughness: 0.42, metalness: 0.05 }),
    );

    // Countertop (y = 0.78): Campus Bike Canvas Totes & Mountain View Caps
    for (let t = 0; t < 4; t++) {
      const tx = xMin + 0.64 + t * 1.26;
      const tote = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.36, 0.4, 0.11)),
        ctx.materials.fabricOatmeal,
      );
      tote.position.set(tx - 0.2, INTERIOR_FLOOR_Y + 0.99, cz + 0.14);
      tote.rotation.y = -0.14 + t * 0.08;
      bay.add(tote);

      const badge = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.2, 0.028, 0.01)),
        ctx.materials.accentBlueGlow,
      );
      badge.position.set(tx - 0.2, INTERIOR_FLOOR_Y + 1.04, cz + 0.2);
      bay.add(badge);

      // Mountain View cap on oak peg stand
      const capMat = t % 2 === 0 ? ctx.materials.fabricSlate : ctx.materials.fabricSage;
      const capDome = new THREE.Mesh(
        ctx.registry.trackGeo(
          new THREE.SphereGeometry(0.105, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        ),
        capMat,
      );
      capDome.position.set(tx + 0.26, INTERIOR_FLOOR_Y + 0.9, cz + 0.16);
      bay.add(capDome);
      const brim = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.012, 12, 1, false, -0.7, 1.4)),
        capMat,
      );
      brim.position.set(tx + 0.26, INTERIOR_FLOOR_Y + 0.91, cz + 0.22);
      bay.add(brim);
    }

    // Lower shelf (y = 1.45): Neatly folded Mountain View hoodies & Chrome Dino tees
    for (let b = 0; b < 4; b++) {
      const sx = xMin + 0.64 + b * 1.26;
      for (const offset of [-0.26, 0.26]) {
        for (let stack = 0; stack < 3; stack++) {
          const folded = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.BoxGeometry(0.34, 0.088, 0.27)),
            hoodieMats[(b * 2 + stack + (offset > 0 ? 1 : 0)) % hoodieMats.length],
          );
          folded.position.set(sx + offset, INTERIOR_FLOOR_Y + 1.52 + stack * 0.092, cz + 0.08);
          folded.rotation.y = (stack - 1) * 0.04;
          bay.add(folded);
        }
      }
    }

    // Mid shelf (y = 2.16): Insulated Android Buoy Bottles & Mountain View Mural Mugs
    for (let k = 0; k < 8; k++) {
      const bx = xMin + 0.36 + k * 0.62;
      const bottle = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.044, 0.24, 12)),
        bottleMats[k % bottleMats.length],
      );
      bottle.position.set(bx, INTERIOR_FLOOR_Y + 2.3, cz + 0.1);
      bay.add(bottle);

      const cap = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10)),
        ctx.materials.matteBlackMetal,
      );
      cap.position.set(bx, INTERIOR_FLOOR_Y + 2.44, cz + 0.1);
      bay.add(cap);
    }

    // Upper shelf (y = 2.86): Cute Android Bugdroid vinyl figurines & plushies!
    for (let p = 0; p < 4; p++) {
      const px = xMin + 0.64 + p * 1.26;
      const body = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 14)),
        bugdroidGreen,
      );
      body.position.set(px, INTERIOR_FLOOR_Y + 2.96, cz + 0.1);
      bay.add(body);
      const head = new THREE.Mesh(
        ctx.registry.trackGeo(
          new THREE.SphereGeometry(0.075, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        ),
        bugdroidGreen,
      );
      head.position.set(px, INTERIOR_FLOOR_Y + 3.035, cz + 0.1);
      bay.add(head);

      // Companion plushie sphere
      const plush = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.SphereGeometry(0.09, 12, 10)),
        p % 2 === 0 ? ctx.materials.fabricOatmeal : ctx.materials.fabricTerracotta,
      );
      plush.position.set(px + 0.28, INTERIOR_FLOOR_Y + 2.97, cz + 0.12);
      bay.add(plush);
    }

    const merchSignTex = ctx.textures.createSignageTexture({
      title: 'Mountain View Merch',
      subtitle: 'Hoodies · Tees · Android Buoy Bottles · Totes & Plushies',
      badge: 'Google Store Exclusives',
      bgColor: '#f7f3ec',
      textColor: '#202124',
      accentColor: '#34A853',
      googleDots: true,
      width: 1024,
      height: 256,
    });
    const merchSignFrame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(3.5, 0.9, 0.05)),
      ctx.materials.paleWhiteOak,
    );
    merchSignFrame.position.set(cx, INTERIOR_FLOOR_Y + 3.46, cz + 0.55);
    bay.add(merchSignFrame);

    const merchSign = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(3.4, 0.82)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: merchSignTex, roughness: 0.45 })),
    );
    merchSign.position.set(cx, INTERIOR_FLOOR_Y + 3.46, cz + 0.582);
    bay.add(merchSign);

    return bay;
  };

  const westCurio = buildCurioShowcase();
  const eastMerch = buildMerchWall();
  spineGroup.add(westCurio, eastMerch);

  // 4. TWO AUTHENTIC BUILT-IN RECESSED ARCHED WARM-OAK NEST SMART HOME VIGNETTES!
  // Positioned prominently in the NE wing facing South (X:[-24.75, -20.55], Z=-11.95)
  const livingHubTex = createNestHubTexture(ctx, 'home');
  const kitchenHubTex = createNestHubTexture(ctx, 'kitchen');
  const alcoveDialTex = createNestDialTexture(ctx, '70°', '#34A853');
  const desertArtTex = createMiniatureVignetteArtTexture(ctx, 'desert');
  const botArtTex = createMiniatureVignetteArtTexture(ctx, 'botanical');

  const alcovesGroup = new THREE.Group();
  alcovesGroup.name = 'store-arched-nest-alcoves';
  spineGroup.add(alcovesGroup);

  const livingAlcove = buildArchedNestAlcove(
    ctx,
    'living-room',
    livingHubTex,
    alcoveDialTex,
    desertArtTex,
  );
  livingAlcove.position.set(-23.72, INTERIOR_FLOOR_Y, -11.95);
  alcovesGroup.add(livingAlcove);

  const kitchenAlcove = buildArchedNestAlcove(
    ctx,
    'kitchen',
    kitchenHubTex,
    alcoveDialTex,
    botArtTex,
  );
  kitchenAlcove.position.set(-21.62, INTERIOR_FLOOR_Y, -11.95);
  alcovesGroup.add(kitchenAlcove);

  // Colliders for West Curio, East Merch, and Twin Arched Nest Alcoves (North Portal X:[-37,-31] 100% open!)
  addAABBCollider(ctx, 'store-cabinet-west', -39.6, -11.95, 3.85, 1.15, 3.0, 'store-cabinet');
  addAABBCollider(ctx, 'store-cabinet-east', -27.65, -11.55, 5.18, 1.15, 3.0, 'store-cabinet');
  addAABBCollider(ctx, 'store-nest-alcoves', -22.67, -11.95, 4.2, 1.05, 3.15, 'store-cabinet');

  // Preserve exact `store-merch-rack` Interactable ID!
  ctx.interactables.push({
    id: 'store-merch-rack',
    kind: 'product',
    label: 'Google Mountain View Exclusive Merch',
    subtitle: 'Shoreline hoodies, Campus Bike totes, Android Buoy bottles, caps & plushies',
    promptText: 'Inspect Mountain View Exclusive Merch',
    zone: 'google-store',
    position: [-27.65, INTERIOR_FLOOR_Y + 1.4, -10.8],
    mesh: eastMerch,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'merch',
  });

  return spineGroup;
}

/**
 * Builds the authentic "Here to Help" Support & Repair Bar in the Northwest Alcove
 * (`X = -44.2, Z = -10.35`): sculpted rounded-end fluted white-oak consultation counter,
 * 3 consultation stools, diagnostic pads, and crisp backlit minimal "Here to Help" signage!
 */
function buildHereToHelpBar(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): void {
  const helpGroup = new THREE.Group();
  helpGroup.name = 'store-here-to-help-bar';
  storeGroup.add(helpGroup);

  const bx = -44.2;
  const bz = -10.35;
  const barW = 3.15;
  const barD = 0.84;
  const barH = 0.94;

  // Rounded-capsule fluted pale-oak consultation counter base
  const bodyShape = createCapsuleShape(barW - 0.08, barD - 0.08);
  const bodyGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: barH - 0.11,
      bevelEnabled: false,
      curveSegments: 16,
    }),
  );
  bodyGeo.rotateX(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, ctx.materials.flutedOak);
  bodyMesh.position.set(bx, INTERIOR_FLOOR_Y + 0.055, bz);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  helpGroup.add(bodyMesh);

  // Recessed dark bronze toe-kick
  const kickShape = createCapsuleShape(barW - 0.16, barD - 0.16);
  const kickGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(kickShape, { depth: 0.055, bevelEnabled: false, curveSegments: 12 }),
  );
  kickGeo.rotateX(-Math.PI / 2);
  const kick = new THREE.Mesh(kickGeo, ctx.materials.matteBlackMetal);
  kick.position.set(bx, INTERIOR_FLOOR_Y, bz);
  helpGroup.add(kick);

  // Smooth bullnosed pale-oak / honed-travertine consultation slab top
  const topShape = createCapsuleShape(barW, barD);
  const topGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(topShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  topGeo.rotateX(-Math.PI / 2);
  const topSlab = new THREE.Mesh(topGeo, ctx.materials.travertine);
  topSlab.position.set(bx, INTERIOR_FLOOR_Y + barH - 0.056, bz);
  topSlab.receiveShadow = true;
  helpGroup.add(topSlab);

  // Tabletop diagnostic charging mats & minimal acrylic check-in stand
  for (const dx of [-0.85, 0.0, 0.85]) {
    const pad = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.42, 0.012, 0.28)),
      ctx.materials.matteCharcoalShell,
    );
    pad.position.set(bx + dx, INTERIOR_FLOOR_Y + barH + 0.008, bz + 0.05);
    helpGroup.add(pad);

    // Consultation stool (pale oak legs + cream bouclé circular cushion) in front of counter
    const stoolX = bx + dx;
    const stoolZ = bz + 0.72;
    const seat = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.19, 0.18, 0.065, 16)),
      ctx.materials.boucleCream,
    );
    seat.position.set(stoolX, INTERIOR_FLOOR_Y + 0.64, stoolZ);
    helpGroup.add(seat);

    const legGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.012, 0.62, 8));
    for (const a of [0, 1, 2, 3]) {
      const ang = a * (Math.PI * 0.5) + Math.PI * 0.25;
      const leg = new THREE.Mesh(legGeo, ctx.materials.paleWhiteOak);
      leg.position.set(
        stoolX + Math.cos(ang) * 0.14,
        INTERIOR_FLOOR_Y + 0.31,
        stoolZ + Math.sin(ang) * 0.14,
      );
      leg.rotation.z = -Math.cos(ang) * 0.08;
      leg.rotation.x = Math.sin(ang) * 0.08;
      helpGroup.add(leg);
    }
    const footRing = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.15, 0.009, 8, 16)),
      ctx.materials.matteBlackMetal,
    );
    footRing.rotation.x = Math.PI / 2;
    footRing.position.set(stoolX, INTERIOR_FLOOR_Y + 0.22, stoolZ);
    helpGroup.add(footRing);
  }

  // Warm cork acoustic backdrop panel behind Here to Help (strictly inside 3.12m wainscot)
  const corkBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.4, 2.76, 0.06)),
    ctx.materials.corkWall,
  );
  corkBack.position.set(bx, INTERIOR_FLOOR_Y + 1.64, -13.62);
  helpGroup.add(corkBack);

  const haloBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.68, 0.74, 0.03)),
    ctx.materials.coveGlow,
  );
  haloBack.position.set(bx, INTERIOR_FLOOR_Y + 2.48, -13.56);
  helpGroup.add(haloBack);

  const helpSignTex = ctx.textures.createSignageTexture({
    title: 'Here to Help',
    subtitle: 'Pixel Repair · Device Setup · Trade-In & Support Bar',
    badge: 'Google Store Specialists',
    bgColor: '#f7f4ee',
    textColor: '#202124',
    accentColor: '#4285F4',
    googleDots: true,
    width: 1024,
    height: 256,
    align: 'center',
  });
  const helpSignFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.6, 0.66, 0.05)),
    ctx.materials.paleWhiteOak,
  );
  helpSignFrame.position.set(bx, INTERIOR_FLOOR_Y + 2.48, -13.52);
  helpGroup.add(helpSignFrame);

  const helpSignFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(2.48, 0.56)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: helpSignTex, roughness: 0.42 })),
  );
  helpSignFace.position.set(bx, INTERIOR_FLOOR_Y + 2.48, -13.49);
  helpGroup.add(helpSignFace);

  addAABBCollider(ctx, 'store-here-to-help', bx, bz + 0.2, barW + 0.1, barD + 0.55, 1.15, 'store-counter');
}

/**
 * Builds the complete Aidlin Darling Design Google Store Mountain View (X:[-48,-20], Z:[-14,4]).
 */
export function buildGoogleStore(ctx: InteriorBuildContext): void {
  const storeGroup = new THREE.Group();
  storeGroup.name = 'venue-google-store';
  ctx.root.add(storeGroup);

  // 1. Warm pale Venetian-plaster & cork/oak architectural wall shell
  buildStoreArchitecturalShell(ctx, storeGroup);

  // 2. Elevated 120-ft undulating "Cabinet of Curiosities", Merch Wall & Twin Arched Nest Alcoves
  buildCabinetOfCuriositiesAndAlcoves(ctx, storeGroup);

  // 3. "Here to Help" Support & Repair Bar (Northwest Alcove)
  buildHereToHelpBar(ctx, storeGroup);

  // 4. Angelica Trimble-Yanu's "Maka Oniye (Breathing Earth)" Archival Monotype Triptych
  const artGroup = new THREE.Group();
  artGroup.name = 'art-maka-oniye-installation';
  artGroup.position.set(-47.52, INTERIOR_FLOOR_Y, -10.8);
  artGroup.rotation.y = Math.PI / 2;
  storeGroup.add(artGroup);

  // Venetian plaster architectural surround + warm recessed cork gallery field
  const plasterBackdrop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.9, 3.85, 0.06)),
    ctx.materials.venetianPlaster,
  );
  plasterBackdrop.position.set(0, 2.25, -0.05);
  artGroup.add(plasterBackdrop);

  const artBacking = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.45, 3.1, 0.05)),
    ctx.materials.corkWall,
  );
  artBacking.position.set(0, 2.28, 0.0);
  artGroup.add(artBacking);

  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 1.38;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.18, 1.56, 0.065)),
      ctx.materials.paleWhiteOak,
    );
    frame.position.set(px, 2.34, 0.055);
    frame.castShadow = true;
    artGroup.add(frame);

    const artTex = createMakaOniyePanelTexture(ctx, i);
    const canvasMesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(1.04, 1.42)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72 })),
    );
    canvasMesh.position.set(px, 2.34, 0.092);
    artGroup.add(canvasMesh);

    // Brushed brass gallery picture light with warm glowing diffuser strip
    const lampArm = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.16)),
      ctx.materials.warmBrass,
    );
    lampArm.position.set(px, 3.24, 0.09);
    const lampBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.038, 0.065)),
      ctx.materials.warmBrass,
    );
    lampBar.position.set(px, 3.24, 0.17);
    const lampGlow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.4, 0.015, 0.04)),
      ctx.materials.coveGlow,
    );
    lampGlow.position.set(px, 3.218, 0.17);
    artGroup.add(lampArm, lampBar, lampGlow);
  }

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
    ctx.registry.trackGeo(new THREE.PlaneGeometry(1.68, 0.42)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artPlaqueTex, roughness: 0.48 })),
  );
  artPlaque.position.set(0, 1.24, 0.065);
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

  // 5. Flagship Pixel Phones Sculpted Rounded-Capsule Oak Table (SW Quadrant: X = -43.0, Z = -0.6)
  const pixelTableGroup = new THREE.Group();
  pixelTableGroup.position.set(-43.0, INTERIOR_FLOOR_Y, -0.6);
  storeGroup.add(pixelTableGroup);

  pixelTableGroup.add(
    buildCapsuleOakTable(ctx, 3.0, 1.16, 0.88, {
      withCableTray: true,
      withRiserStrip: false,
      twinPedestal: true,
    }),
  );

  const pixelScreens = [
    createPixelScreenTexture(ctx, 'camera'),
    createPixelScreenTexture(ctx, 'gemini'),
    createPixelScreenTexture(ctx, 'maps'),
    createPixelScreenTexture(ctx, 'home'),
  ];
  const pixelColors = ['#7C8693', '#8DA58F', '#EFECE6', '#1F2124', '#3E5BA9'];
  for (let i = 0; i < 5; i++) {
    const px = -1.05 + i * 0.525;
    const phone = buildSculptedPixelPhone(ctx, pixelColors[i], pixelScreens[i % pixelScreens.length]);
    phone.position.set(px, 0.88, -0.22);
    phone.rotation.y = 0.07 * (i - 2);
    pixelTableGroup.add(phone);

    if (i < 3) {
      const phoneBack = buildSculptedPixelPhone(
        ctx,
        pixelColors[(i + 2) % pixelColors.length],
        pixelScreens[(i + 1) % pixelScreens.length],
      );
      phoneBack.position.set(-0.68 + i * 0.68, 0.88, 0.24);
      phoneBack.rotation.y = Math.PI;
      pixelTableGroup.add(phoneBack);
    }
  }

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
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.4, 0.2, 0.025)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: pixelSignTex, roughness: 0.4 })),
  );
  pixelCard.position.set(1.06, 0.99, 0.26);
  pixelCard.rotation.x = -0.35;
  pixelTableGroup.add(pixelCard);

  addAABBCollider(ctx, 'store-table-pixel', -43.0, -0.6, 3.05, 1.22, 1.15, 'store-table');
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

  // 6. Pixel Watch Showcase Capsule Oak Table (SW-Center: X = -39.2, Z = 1.65)
  const watchTableGroup = new THREE.Group();
  watchTableGroup.position.set(-39.2, INTERIOR_FLOOR_Y, 1.65);
  storeGroup.add(watchTableGroup);

  watchTableGroup.add(
    buildCapsuleOakTable(ctx, 2.36, 1.05, 0.88, {
      withCableTray: false,
      withRiserStrip: true,
      twinPedestal: false,
    }),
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
    watch.position.set(-0.66 + idx * 0.44, 0.911, 0);
    watchTableGroup.add(watch);
  });

  addAABBCollider(ctx, 'store-table-watch', -39.2, 1.65, 2.4, 1.1, 1.1, 'store-table');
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

  // 7. Pixel Buds Pro 2 Audio Bar Capsule Oak Table (SW Corner: X = -44.2, Z = 1.95)
  const budsTableGroup = new THREE.Group();
  budsTableGroup.position.set(-44.2, INTERIOR_FLOOR_Y, 1.95);
  storeGroup.add(budsTableGroup);

  budsTableGroup.add(
    buildCapsuleOakTable(ctx, 2.28, 0.98, 0.88, {
      withCableTray: false,
      withRiserStrip: true,
      twinPedestal: false,
    }),
  );

  const budsColors = ['#EFECE6', '#7B7F78', '#A9CFC0', '#DF7E9F'];
  budsColors.forEach((hex, idx) => {
    const buds = buildSculptedPixelBuds(ctx, hex, idx % 2 === 0);
    buds.position.set(-0.63 + idx * 0.42, 0.911, 0.0);
    budsTableGroup.add(buds);
  });

  addAABBCollider(ctx, 'store-table-buds', -44.2, 1.95, 2.32, 1.04, 1.05, 'store-table');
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

  // 8. Nest Smart Home Capsule Oak Table (SE Quadrant: X = -27.8, Z = 0.0)
  const nestTableGroup = new THREE.Group();
  nestTableGroup.position.set(-27.8, INTERIOR_FLOOR_Y, 0.0);
  storeGroup.add(nestTableGroup);

  nestTableGroup.add(
    buildCapsuleOakTable(ctx, 3.0, 1.18, 0.88, {
      withCableTray: true,
      withRiserStrip: false,
      twinPedestal: true,
    }),
  );

  const dialTextures = [
    createNestDialTexture(ctx, '70°', '#34A853'),
    createNestDialTexture(ctx, '68°', '#4285F4'),
    createNestDialTexture(ctx, '72°', '#FBBC04'),
  ];
  const nestRings = ['#C7CBD0', '#D4B982', '#23262A'];
  nestRings.forEach((hex, i) => {
    const tstat = buildNestThermostat(ctx, hex, dialTextures[i]);
    tstat.position.set(-1.02 + i * 0.52, 0.88, -0.2);
    nestTableGroup.add(tstat);
  });

  const hubTex = createNestHubTexture(ctx, 'home');
  const hub1 = buildNestHubDisplay(ctx, hubTex);
  hub1.position.set(0.56, 0.88, -0.14);
  hub1.rotation.y = -0.2;
  nestTableGroup.add(hub1);

  const hub2 = buildNestHubDisplay(ctx, hubTex);
  hub2.position.set(1.04, 0.88, 0.14);
  hub2.rotation.y = -0.45;
  nestTableGroup.add(hub2);

  // Tabletop Nest Audio fabric speaker + Google TV Streamer pebble
  const tableAudio = buildNestAudioSpeaker(ctx, ctx.materials.fabricOatmeal);
  tableAudio.position.set(-0.75, 0.99, 0.24);
  nestTableGroup.add(tableAudio);

  const streamer = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.28, 0.036, 0.14)),
    ctx.materials.creamCeramic,
  );
  streamer.position.set(-0.22, 0.9, 0.28);
  streamer.rotation.y = 0.15;
  nestTableGroup.add(streamer);

  addAABBCollider(ctx, 'store-table-nest', -27.8, 0.0, 3.05, 1.24, 1.2, 'store-table');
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

  // 9. Cozy Curved Bouclé "G" Lounge, Circular Felt Poufs & Kids Corner (SE: X = -22.8, Z = 1.65)
  const loungeGroup = new THREE.Group();
  loungeGroup.position.set(-22.8, INTERIOR_FLOOR_Y, 1.65);
  storeGroup.add(loungeGroup);

  // Warm woven circular area rug
  const rug = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(2.12, 2.12, 0.014, 32)),
    ctx.materials.fabricOatmeal,
  );
  rug.position.y = 0.007;
  rug.receiveShadow = true;
  loungeGroup.add(rug);

  const rugBorder = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(2.08, 0.018, 8, 36)),
    ctx.materials.warmOak,
  );
  rugBorder.rotation.x = Math.PI / 2;
  rugBorder.position.y = 0.012;
  loungeGroup.add(rugBorder);

  // Sculptural curved cream bouclé lounge sofa on recessed pale-oak plinth
  // Preserves exact clickable SeatSpots at (-23.85, 2.32) & (-22.85, 2.32)!
  const sofaSeatShape = createCapsuleShape(2.26, 0.78);
  const sofaBaseGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(sofaSeatShape, { depth: 0.12, bevelEnabled: false, curveSegments: 16 }),
  );
  sofaBaseGeo.rotateX(-Math.PI / 2);
  const sofaBase = new THREE.Mesh(sofaBaseGeo, ctx.materials.paleWhiteOak);
  sofaBase.position.set(-0.55, 0.015, 0.72);
  sofaBase.castShadow = true;
  loungeGroup.add(sofaBase);

  const sofaCushGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(sofaSeatShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  sofaCushGeo.rotateX(-Math.PI / 2);
  const sofaCush = new THREE.Mesh(sofaCushGeo, ctx.materials.boucleCream);
  sofaCush.position.set(-0.55, 0.16, 0.72);
  sofaCush.castShadow = true;
  sofaCush.receiveShadow = true;
  loungeGroup.add(sofaCush);

  // Sculpted plush curved bouclé sofa backrest wrapping smoothly behind seats
  const sofaBackShape = createCapsuleShape(2.3, 0.24);
  const sofaBackGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(sofaBackShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.045,
      bevelSegments: 3,
      curveSegments: 14,
    }),
  );
  sofaBackGeo.rotateX(-Math.PI / 2);
  const sofaBack = new THREE.Mesh(sofaBackGeo, ctx.materials.boucleCream);
  sofaBack.position.set(-0.55, 0.44, 1.0);
  sofaBack.castShadow = false;
  loungeGroup.add(sofaBack);

  // Soft muted terracotta & sage throw pillows resting on curved bouclé sofa
  for (const [px, rot, mat] of [
    [-1.25, 0.28, ctx.materials.fabricTerracotta],
    [0.14, -0.26, ctx.materials.fabricSage],
  ] as const) {
    const pillow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.18, 12, 10)),
      mat,
    );
    pillow.scale.set(1.25, 0.9, 0.48);
    pillow.position.set(px, 0.56, 0.82);
    pillow.rotation.y = rot;
    loungeGroup.add(pillow);
  }

  // Low circular pale-oak coffee / kids interactive Pixel Tablet table
  const kidsTableTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 20)),
    ctx.materials.paleWhiteOak,
  );
  kidsTableTop.position.set(-0.55, 0.44, -0.45);
  kidsTableTop.receiveShadow = true;
  const kidsTableBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 16)),
    ctx.materials.flutedOak,
  );
  kidsTableBase.position.set(-0.55, 0.21, -0.45);
  const kidsTablet = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.28, 0.016, 0.2)),
    ctx.materials.accentBlueGlow,
  );
  kidsTablet.position.set(-0.55, 0.472, -0.45);
  kidsTablet.rotation.y = 0.24;
  loungeGroup.add(kidsTableTop, kidsTableBase, kidsTablet);

  // 3 Clustered Circular Muted-Felt Pouf Ottomans (authentic Google Store Mountain View signature!)
  const cobaltFeltMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#4A7BD0', roughness: 0.9 }),
  );
  const poufDefs: Array<{ x: number; z: number; r: number; h: number; mat: THREE.Material }> = [
    { x: -1.55, z: -0.78, r: 0.31, h: 0.42, mat: cobaltFeltMat },
    { x: 0.62, z: -0.92, r: 0.28, h: 0.39, mat: ctx.materials.fabricMustard },
    { x: 1.38, z: -0.42, r: 0.27, h: 0.41, mat: ctx.materials.fabricSage },
  ];
  poufDefs.forEach((pf, idx) => {
    const pouf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(pf.r, pf.r * 1.04, pf.h, 18)),
      pf.mat,
    );
    pouf.position.set(pf.x, pf.h * 0.5, pf.z);
    pouf.castShadow = false;
    pouf.receiveShadow = true;
    loungeGroup.add(pouf);

    const poufTop = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(pf.r, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      pf.mat,
    );
    poufTop.scale.y = 0.18;
    poufTop.position.set(pf.x, pf.h, pf.z);
    loungeGroup.add(poufTop);

    addCylinderCollider(
      ctx,
      `store-pouf-${idx}`,
      -22.8 + pf.x,
      1.65 + pf.z,
      pf.r + 0.05,
      pf.h + 0.08,
      'store-seating',
    );
  });

  // Sculptural 4-color architectural Google "G" emblem on fluted travertine pedestal
  const gPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 0.16, 20)),
    ctx.materials.travertine,
  );
  gPlinth.position.set(0.95, 0.08, 0.35);
  loungeGroup.add(gPlinth);

  const gColors = ['#4285F4', '#34A853', '#FBBC04', '#EA4335'];
  for (let q = 0; q < 4; q++) {
    const arcGeo = ctx.registry.trackGeo(
      new THREE.TorusGeometry(0.52, 0.105, 14, 18, Math.PI * 0.42),
    );
    const arcMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({ color: gColors[q], roughness: 0.32, metalness: 0.08 }),
    );
    const seg = new THREE.Mesh(arcGeo, arcMat);
    seg.position.set(0.95, 0.78, 0.35);
    seg.rotation.y = -0.5;
    seg.rotation.z = q * (Math.PI * 0.46) + 0.3;
    seg.castShadow = true;
    loungeGroup.add(seg);
  }
  const gBar = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.44, 0.15, 0.15)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#4285F4', roughness: 0.32 })),
  );
  gBar.position.set(1.14, 0.78, 0.23);
  gBar.rotation.y = -0.5;
  loungeGroup.add(gBar);

  addAABBCollider(ctx, 'store-g-bench', -23.35, 2.42, 2.34, 0.94, 0.85, 'store-seating');
  addCylinderCollider(ctx, 'store-g-emblem', -21.85, 2.0, 0.56, 1.4, 'store-decor');
  addCylinderCollider(ctx, 'store-kids-table', -23.35, 1.2, 0.44, 0.52, 'store-table');

  // Register 2 existing clickable SeatSpots + 1 extra felt pouf SeatSpot in the "G" Lounge
  const storeSeats = [
    {
      id: 'seat-store-lounge-1',
      label: 'Google Store "G" Lounge Bouclé Sofa (West)',
      x: -23.85,
      z: 2.32,
      standX: -23.85,
      standZ: 1.52,
      seatHeight: 0.46,
    },
    {
      id: 'seat-store-lounge-2',
      label: 'Google Store "G" Lounge Bouclé Sofa (East)',
      x: -22.85,
      z: 2.32,
      standX: -22.85,
      standZ: 1.52,
      seatHeight: 0.46,
    },
    {
      id: 'seat-store-pouf-1',
      label: 'Google Store Felt Pouf Ottoman',
      x: -24.35,
      z: 0.87,
      standX: -24.35,
      standZ: -0.05,
      seatHeight: 0.43,
    },
  ];
  for (const s of storeSeats) {
    ctx.seats.push({
      id: s.id,
      label: s.label,
      zone: 'google-store',
      position: [s.x, INTERIOR_FLOOR_Y + 0.05, s.z],
      lookAt: [-34, 1.6, -6],
      standPosition: [s.standX, INTERIOR_FLOOR_Y, s.standZ],
      seatHeight: s.seatHeight,
    });
    const hitMesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.8, 0.46, 0.66)),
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

  // 10. Two sculptural potted indoor California trees framing the sunlit glass corners
  const swFicus = buildPottedIndoorTree(ctx, 'ficus', 'cream', 1.02, 201);
  swFicus.position.set(-46.8, INTERIOR_FLOOR_Y, 3.05);
  storeGroup.add(swFicus);
  addCylinderCollider(ctx, 'store-tree-sw', -46.8, 3.05, 0.42, 2.2, 'store-planter');

  const seOlive = buildPottedIndoorTree(ctx, 'olive', 'terracotta', 0.96, 209);
  seOlive.position.set(-21.15, INTERIOR_FLOOR_Y, 3.12);
  storeGroup.add(seOlive);
  addCylinderCollider(ctx, 'store-tree-se', -21.15, 3.12, 0.42, 2.2, 'store-planter');

  // 11. Warm suspended architectural pendant globes over key Google Store tables & Here to Help Bar
  for (const [px, pz] of [
    [-43.0, -0.6],
    [-39.2, 1.65],
    [-27.8, 0.0],
    [-44.2, -10.35],
    [-27.6, -9.8],
    [-22.7, -9.8],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, 3.88, 0.16);
    pend.position.set(px, 0, pz);
    storeGroup.add(pend);
  }
}
