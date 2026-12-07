import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  createRng,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

// ============================================================================
// PROCEDURAL SCREEN, SIGNAGE & ART TEXTURES FOR GOOGLE STORE MOUNTAIN VIEW
// ============================================================================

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
    c.fillText('10:26', 128, 124);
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

function createNestHubTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 320);
  const g = c.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#f8f5ef');
  g.addColorStop(1, '#e8efe9');
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 320);

  c.fillStyle = '#202124';
  c.font = '700 30px "Plus Jakarta Sans", sans-serif';
  c.fillText('Good afternoon, Mountain View', 30, 58);

  const tiles = [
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

/**
 * Generates vibrant backlit editorial graphics for the round wooden cubby drum's
 * illuminated upper shadow-boxes (matching Photos 1, 2, 3: rose-pink, sky-blue, watch dial, warm cream!).
 */
function createCubbyBacklightTexture(
  ctx: InteriorBuildContext,
  variant: 'rose' | 'watch' | 'sky' | 'warm',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 256);

  if (variant === 'rose') {
    const g = c.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#f3b7c8');
    g.addColorStop(1, '#df849f');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    // Stylized tilted Pixel phone silhouette on rose-pink editorial backdrop (Photo 1!)
    c.save();
    c.translate(128, 132);
    c.rotate(-0.28);
    c.fillStyle = '#fdf7f9';
    c.fillRect(-44, -76, 88, 152);
    c.fillStyle = '#c86888';
    c.fillRect(-36, -54, 72, 22);
    c.restore();
  } else if (variant === 'watch') {
    const g = c.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#f4f7fb');
    g.addColorStop(1, '#d8e4f2');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    // Bold Pixel Watch dial close-up matching Photo 2 upper-right backlit cubby!
    c.fillStyle = '#181c22';
    c.beginPath();
    c.arc(138, 134, 74, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(138, 134, 58, -1.2, 2.4);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = '700 32px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center';
    c.fillText('10:09', 138, 145);
  } else if (variant === 'sky') {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#c6e4fa');
    g.addColorStop(1, '#5ca5e8');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = 'rgba(255,255,255,0.88)';
    c.beginPath();
    c.arc(128, 128, 56, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1d4ed8';
    c.font = '700 26px "Space Grotesk", sans-serif';
    c.textAlign = 'center';
    c.fillText('Pixel', 128, 136);
  } else {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#fffaf0');
    g.addColorStop(1, '#f3e5cd');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#4285F4';
    c.beginPath();
    c.arc(82, 128, 14, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#EA4335';
    c.beginPath();
    c.arc(112, 128, 14, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FBBC04';
    c.beginPath();
    c.arc(144, 128, 14, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#34A853';
    c.beginPath();
    c.arc(174, 128, 14, 0, Math.PI * 2);
    c.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Glossy vertical digital feature screens mounted into the wooden cubby drum (Photos 1, 2, 3!).
 */
function createDrumVerticalScreenTexture(
  ctx: InteriorBuildContext,
  variant: 'pixel10' | 'watch' | 'gemini' | 'nest',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(384, 640);
  const g = c.createLinearGradient(0, 0, 0, 640);
  if (variant === 'pixel10') {
    g.addColorStop(0, '#092442');
    g.addColorStop(0.5, '#1967d2');
    g.addColorStop(1, '#38bdf8');
  } else if (variant === 'watch') {
    g.addColorStop(0, '#0b1e2d');
    g.addColorStop(0.55, '#0f5c73');
    g.addColorStop(1, '#22d3ee');
  } else if (variant === 'gemini') {
    g.addColorStop(0, '#12132e');
    g.addColorStop(0.5, '#3b2b7a');
    g.addColorStop(1, '#ec4899');
  } else {
    g.addColorStop(0, '#10261e');
    g.addColorStop(0.5, '#2d6a4f');
    g.addColorStop(1, '#74c69d');
  }
  c.fillStyle = g;
  c.fillRect(0, 0, 384, 640);

  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.font = '700 32px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  const titles: Record<typeof variant, [string, string]> = {
    pixel10: ['Google Pixel 10 Pro', 'Ask more of your phone'],
    watch: ['Pixel Watch 3', 'Actua 360 · Run faster'],
    gemini: ['Gemini Live', 'Natural AI conversation'],
    nest: ['Google Nest Home', 'Effortless smart comfort'],
  };
  c.fillText(titles[variant][0], 192, 92);
  c.fillStyle = 'rgba(255,255,255,0.82)';
  c.font = '500 20px Inter, sans-serif';
  c.fillText(titles[variant][1], 192, 130);

  // Clean hero hardware graphic silhouette in center
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.beginPath();
  c.arc(192, 360, 128, 0, Math.PI * 2);
  c.fill();

  if (variant === 'pixel10' || variant === 'gemini') {
    c.fillStyle = '#e5eef8';
    c.fillRect(126, 224, 132, 268);
    c.fillStyle = '#1f2937';
    c.fillRect(138, 258, 108, 36);
    c.fillStyle = '#60a5fa';
    c.beginPath();
    c.arc(166, 276, 10, 0, Math.PI * 2);
    c.arc(194, 276, 10, 0, Math.PI * 2);
    c.arc(222, 276, 10, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillStyle = '#111827';
    c.beginPath();
    c.arc(192, 360, 88, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#a7f3d0';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(192, 360, 68, -0.8, 3.6);
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = '700 42px "Space Grotesk", sans-serif';
    c.fillText(variant === 'watch' ? '10:09' : '70°', 192, 374);
  }

  c.fillStyle = 'rgba(255,255,255,0.92)';
  c.font = '600 18px Inter, sans-serif';
  c.fillText('Click to Inspect in 3D', 192, 588);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates the exact recessed dark lounge media display ("Talkshow | Podcasts | News")
 * visible on the back wall of Photo 4 (687be8f8.jpg)!
 */
function createLoungeMediaScreenTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(1024, 576);
  const bg = c.createLinearGradient(0, 0, 1024, 576);
  bg.addColorStop(0, '#0a0b0e');
  bg.addColorStop(0.5, '#13161c');
  bg.addColorStop(1, '#090b0f');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1024, 576);

  // Subtle ambient blue-slate glow behind center Podcasts pill
  const glow = c.createRadialGradient(512, 310, 30, 512, 310, 320);
  glow.addColorStop(0, 'rgba(130, 180, 255, 0.24)');
  glow.addColorStop(1, 'rgba(10, 11, 14, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 1024, 576);

  const drawPill = (
    x: number,
    y: number,
    w: number,
    h: number,
    bgCol: string,
    fgCol: string,
    text: string,
  ): void => {
    const r = h * 0.5;
    c.fillStyle = bgCol;
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.arc(x + w - r, y + r, r, -Math.PI * 0.5, Math.PI * 0.5);
    c.lineTo(x + r, y + h);
    c.arc(x + r, y + r, r, Math.PI * 0.5, Math.PI * 1.5);
    c.closePath();
    c.fill();

    c.fillStyle = fgCol;
    c.font = '600 44px "Plus Jakarta Sans", Inter, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x + w * 0.5, y + h * 0.5 + 2);
  };

  // Matching Photo 4: left blue-dark "Talkshow", bright white highlighted "Podcasts", right blue-dark "News"
  drawPill(48, 266, 260, 88, '#284574', '#d8e6ff', 'Talkshow');
  drawPill(344, 258, 336, 104, '#f8fbff', '#172554', 'Podcasts');
  drawPill(716, 266, 248, 88, '#284574', '#d8e6ff', 'News');

  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.font = '500 22px Inter, sans-serif';
  c.textAlign = 'center';
  c.fillText('Google TV · YouTube Music · Pixel Experience Lounge', 512, 468);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates evocative lifestyle poster prints tucked into the L-shaped pale-oak
 * illuminated retail shelves (Photo 5 ce889a7b.jpg!).
 */
function createRetailLifestylePrintTexture(
  ctx: InteriorBuildContext,
  variant: 0 | 1 | 2,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 320);
  if (variant === 0) {
    c.fillStyle = '#e5dfd5';
    c.fillRect(0, 0, 256, 320);
    c.fillStyle = '#252930';
    c.beginPath();
    c.arc(128, 150, 52, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#60a5fa';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(128, 150, 38, -0.5, 3.2);
    c.stroke();
    c.fillStyle = '#202124';
    c.font = '700 22px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center';
    c.fillText('Pixel Watch', 128, 264);
  } else if (variant === 1) {
    c.fillStyle = '#c9d78a';
    c.fillRect(0, 0, 256, 320);
    c.fillStyle = '#e56f97';
    c.fillRect(68, 66, 120, 170);
    c.fillStyle = '#ffffff';
    c.fillRect(84, 92, 88, 28);
    c.fillStyle = '#202124';
    c.font = '700 22px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center';
    c.fillText('Pixel Cases', 128, 276);
  } else {
    c.fillStyle = '#dbeafe';
    c.fillRect(0, 0, 256, 320);
    c.fillStyle = '#4285F4';
    c.beginPath();
    c.arc(92, 136, 36, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#34A853';
    c.beginPath();
    c.arc(166, 156, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1e293b';
    c.font = '700 22px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center';
    c.fillText('MV Exclusives', 128, 272);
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

  c.strokeStyle = 'rgba(72, 62, 50, 0.24)';
  c.lineWidth = 2;
  c.strokeRect(36, 44, 440, 592);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

// ============================================================================
// DETAILED 3D HARDWARE PRODUCT SCULPTURES (SMALL PROPS: castShadow = false!)
// ============================================================================

function buildSculptedPixelPhone(
  ctx: InteriorBuildContext,
  bodyHex: string,
  screenTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  const puck = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.02, 14)),
    ctx.materials.creamCeramic,
  );
  puck.position.y = 0.01;
  g.add(puck);

  const phoneHolder = new THREE.Group();
  phoneHolder.position.set(0, 0.112, 0);
  phoneHolder.rotation.x = -0.32;
  g.add(phoneHolder);

  const bodyMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.45 }),
  );
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.132, 0.268, 0.016)),
    bodyMat,
  );
  body.castShadow = false;
  phoneHolder.add(body);

  const screenMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.58,
      roughness: 0.14,
      metalness: 0.05,
    }),
  );
  const screen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.122, 0.252)),
    screenMat,
  );
  screen.position.z = 0.0088;
  phoneHolder.add(screen);

  const visor = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.116, 0.042, 0.012)),
    ctx.materials.brushedSteel,
  );
  visor.position.set(0, 0.07, -0.011);
  phoneHolder.add(visor);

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
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.062, 0.07, 0.1, 16)),
    ctx.materials.paleWhiteOak,
  );
  ped.position.y = 0.05;
  g.add(ped);

  const watchGroup = new THREE.Group();
  watchGroup.position.set(0, 0.138, 0);
  watchGroup.rotation.x = -0.35;
  g.add(watchGroup);

  const bandMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: bandHex, roughness: 0.72 }),
  );
  const band = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.05, 0.21, 0.016)),
    bandMat,
  );
  watchGroup.add(band);

  const caseMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: caseHex, roughness: 0.22, metalness: 0.82 }),
  );
  const bezel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.053, 0.024, 18)),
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
  const face = new THREE.Mesh(ctx.registry.trackGeo(new THREE.CircleGeometry(0.048, 18)), faceMat);
  face.position.z = 0.025;
  watchGroup.add(face);

  return g;
}

function buildSculptedPixelBuds(
  ctx: InteriorBuildContext,
  colorHex: string,
  openLid: boolean,
): THREE.Group {
  const g = new THREE.Group();

  const riser = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.075, 0.082, 0.038, 16)),
    ctx.materials.paleWhiteOak,
  );
  riser.position.y = 0.019;
  g.add(riser);

  const caseMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.38, metalness: 0.04 }),
  );
  const budMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.15 }),
  );

  const lower = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.056, 14, 10)),
    caseMat,
  );
  lower.scale.set(1.05, 1.15, 0.65);
  lower.position.y = 0.086;
  g.add(lower);

  if (openLid) {
    const lid = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.042, 12, 8)),
      caseMat,
    );
    lid.scale.set(1.05, 0.6, 0.62);
    lid.position.set(0, 0.154, -0.026);
    lid.rotation.x = -0.85;
    g.add(lid);

    for (const sx of [-0.022, 0.022]) {
      const bud = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.SphereGeometry(0.019, 10, 8)),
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
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.036)),
    ctx.materials.paleWhiteOak,
  );
  stand.position.set(0, 0.12, -0.028);
  stand.rotation.x = -0.25;
  g.add(stand);

  const ringMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.16, metalness: 0.92 }),
  );
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.084, 0.09, 0.042, 20)),
    ringMat,
  );
  body.rotation.x = Math.PI / 2 - 0.25;
  body.position.set(0, 0.138, 0.01);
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
  const face = new THREE.Mesh(ctx.registry.trackGeo(new THREE.CircleGeometry(0.072, 20)), faceMat);
  face.rotation.x = -0.25;
  face.position.set(0, 0.144, 0.033);
  g.add(face);

  return g;
}

function buildNestHubDisplay(
  ctx: InteriorBuildContext,
  screenTex: THREE.CanvasTexture,
): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.082, 0.11)),
    ctx.materials.fabricOatmeal,
  );
  base.position.set(0, 0.041, -0.02);
  g.add(base);

  const frame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.34, 0.22, 0.016)),
    ctx.materials.chalkPlaster,
  );
  frame.position.set(0, 0.145, 0.03);
  frame.rotation.x = -0.22;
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
  const scr = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(0.31, 0.195)), scrMat);
  scr.position.set(0, 0.146, 0.04);
  scr.rotation.x = -0.22;
  g.add(scr);

  return g;
}

// ============================================================================
// 1. ARCHITECTURAL ROOM ENVELOPE (FULL-HEIGHT BIRCH PANELS + SOUTH STEEL BRACES)
// ============================================================================

function buildStoreArchitecturalShell(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): void {
  const shell = new THREE.Group();
  shell.name = 'store-birch-envelope';
  storeGroup.add(shell);

  const fullH = STANDARD_CEILING_Y - 0.06 - INTERIOR_FLOOR_Y; // ~6.12m cleanly floor-to-ceiling

  // Smooth pale blonde birch architectural wall cladding (inset >= 0.20m from wall centerlines!)
  const birchWalls: Array<{ x: number; z: number; w: number; d: number }> = [
    // Continuous North wall (Z = -13.78, X:[-47.78, -20.22])
    { x: -34.0, z: -13.78, w: 27.56, d: 0.1 },
    // Continuous East wall (X = -20.22, Z:[-13.78, 3.78]) — clean backdrop for Giant White "G"!
    { x: -20.22, z: -5.0, w: 0.1, d: 17.56 },
    // West solid wall NORTH of door-store-west (X = -47.78, Z:[-13.78, -8.16])
    { x: -47.78, z: -10.97, w: 0.1, d: 5.62 },
    // West solid wall SOUTH of door-store-west (X = -47.78, Z:[-1.84, 3.72])
    { x: -47.78, z: 0.94, w: 0.1, d: 5.56 },
  ];

  for (const bw of birchWalls) {
    const panel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(bw.w, fullH, bw.d)),
      ctx.materials.paleBirchPanel,
    );
    panel.position.set(bw.x, INTERIOR_FLOOR_Y + fullH * 0.5, bw.z);
    panel.receiveShadow = true;
    shell.add(panel);

    // Subtle matte-dark recessed baseboard shadow reveal
    const base = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(bw.w + 0.01, 0.075, bw.d + 0.02)),
      ctx.materials.matteBlackMetal,
    );
    base.position.set(bw.x, INTERIOR_FLOOR_Y + 0.038, bw.z);
    shell.add(base);
  }

  // Photo 1 Right-Side Glass Wall Structure: Sleek White Round Columns + Angled White Diagonal
  // Steel Brace Struts & Upper Roller-Shade Valance just inside South Glass (clear of door X:[-37.5,-31.5]!)
  const whiteSteelMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#eef0f2', roughness: 0.32, metalness: 0.25 }),
  );
  const strutXs = [-45.6, -39.2, -29.6, -22.4];
  for (let i = 0; i < strutXs.length; i++) {
    const sx = strutXs[i];
    // Twin vertical white architectural round steel pipes + floor flange collar
    for (const dx of [-0.14, 0.14]) {
      const col = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.085, 0.085, fullH, 14)),
        whiteSteelMat,
      );
      col.position.set(sx + dx, INTERIOR_FLOOR_Y + fullH * 0.5, 3.48);
      shell.add(col);
    }

    const basePlate = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.03, 18)),
      whiteSteelMat,
    );
    basePlate.position.set(sx, INTERIOR_FLOOR_Y + 0.015, 3.48);
    shell.add(basePlate);

    // Iconic angled white steel diagonal brace strut leaning up along the glass (Photo 1!)
    const braceLen = 5.4;
    const brace = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.052, braceLen, 12)),
      whiteSteelMat,
    );
    const tiltDir = i % 2 === 0 ? 1 : -1;
    brace.position.set(sx + tiltDir * 1.15, INTERIOR_FLOOR_Y + 2.45, 3.66);
    brace.rotation.z = -tiltDir * 0.42;
    shell.add(brace);

    addCylinderCollider(ctx, `store-south-strut-${i}`, sx, 3.48, 0.32, fullH, 'store-structure');
  }

  // Crisp upper architectural cream roller-shade valance along the top of the south glass (Photo 1!)
  for (const [vx, vw] of [
    [-42.6, 9.6],
    [-25.8, 10.6],
  ]) {
    const valance = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(vw, 0.92, 0.18)),
      ctx.materials.storeCeilingWhite,
    );
    valance.position.set(vx, STANDARD_CEILING_Y - 0.54, 3.68);
    shell.add(valance);
  }
}

// ============================================================================
// 2. ZONE 1 — LEFT / ENTRY SIDE: CHECKOUT ISLAND & ILLUMINATED L-SHAPED SWAG WALL
//    Matches Photo 5 (ce889a7b.jpg) — keeps door-store-west (Z:[-8,-2]) 100% open!
// ============================================================================

function buildCheckoutAndSwagZone(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): void {
  const merchGroup = new THREE.Group();
  merchGroup.name = 'store-checkout-and-swag-zone';
  storeGroup.add(merchGroup);

  const rand = createRng(5021);
  const caseColors = [
    '#eb89a4', // Rose quartz Pixel case
    '#f3efe8', // Porcelain
    '#7d947f', // Sage / Hazel
    '#23272c', // Obsidian
    '#78a6e8', // Bay blue
    '#e8c468', // Lemongrass / Amber
    '#d97757', // Coral
    '#a798cc', // Iris lavender
  ];
  const caseMats = caseColors.map((color) =>
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.04 })),
  );
  const lifestylePrints = [
    createRetailLifestylePrintTexture(ctx, 0),
    createRetailLifestylePrintTexture(ctx, 1),
    createRetailLifestylePrintTexture(ctx, 2),
  ];

  // Helper: constructs a floor-to-3.18m illuminated pale-oak retail shelving run (Photo 5!)
  const buildIlluminatedShelfRun = (
    axis: 'x' | 'z',
    fixedCoord: number,
    start: number,
    end: number,
    inwardSign: 1 | -1,
    bays: number,
    withLifestylePosters: boolean,
  ): void => {
    const len = end - start;
    const mid = (start + end) * 0.5;
    const shelfH = 3.16;
    const depth = 0.46;
    const bayW = len / bays;

    // Warm backlit cream backpanel
    const back = new THREE.Mesh(
      ctx.registry.trackGeo(
        axis === 'x'
          ? new THREE.BoxGeometry(len, shelfH, 0.05)
          : new THREE.BoxGeometry(0.05, shelfH, len),
      ),
      ctx.materials.chalkPlaster,
    );
    back.position.set(
      axis === 'x' ? mid : fixedCoord,
      INTERIOR_FLOOR_Y + shelfH * 0.5,
      axis === 'x' ? fixedCoord : mid,
    );
    merchGroup.add(back);

    // Lower pale-oak concealed stock drawers (y = 0..0.44m)
    const lowerBase = new THREE.Mesh(
      ctx.registry.trackGeo(
        axis === 'x'
          ? new THREE.BoxGeometry(len + 0.04, 0.42, depth)
          : new THREE.BoxGeometry(depth, 0.42, len + 0.04),
      ),
      ctx.materials.paleWhiteOak,
    );
    lowerBase.position.set(
      axis === 'x' ? mid : fixedCoord + inwardSign * (depth * 0.5),
      INTERIOR_FLOOR_Y + 0.21,
      axis === 'x' ? fixedCoord + inwardSign * (depth * 0.5) : mid,
    );
    lowerBase.castShadow = true;
    lowerBase.receiveShadow = true;
    merchGroup.add(lowerBase);

    // Top pale-oak crown fascia + warm continuous top shelf LED glow strip
    const topCap = new THREE.Mesh(
      ctx.registry.trackGeo(
        axis === 'x'
          ? new THREE.BoxGeometry(len + 0.06, 0.075, depth + 0.04)
          : new THREE.BoxGeometry(depth + 0.04, 0.075, len + 0.06),
      ),
      ctx.materials.paleWhiteOak,
    );
    topCap.position.set(
      axis === 'x' ? mid : fixedCoord + inwardSign * (depth * 0.5),
      INTERIOR_FLOOR_Y + shelfH,
      axis === 'x' ? fixedCoord + inwardSign * (depth * 0.5) : mid,
    );
    merchGroup.add(topCap);

    // Vertical pale-oak bay dividers
    for (let i = 0; i <= bays; i++) {
      const p = start + i * bayW;
      const div = new THREE.Mesh(
        ctx.registry.trackGeo(
          axis === 'x'
            ? new THREE.BoxGeometry(0.055, shelfH, depth + 0.02)
            : new THREE.BoxGeometry(depth + 0.02, shelfH, 0.055),
        ),
        ctx.materials.paleWhiteOak,
      );
      div.position.set(
        axis === 'x' ? p : fixedCoord + inwardSign * (depth * 0.5),
        INTERIOR_FLOOR_Y + shelfH * 0.5,
        axis === 'x' ? fixedCoord + inwardSign * (depth * 0.5) : p,
      );
      merchGroup.add(div);
    }

    // 5 illuminated display shelves + densely packed colorful Pixel cases, boxed hardware & swag!
    const shelfYs = [0.68, 1.18, 1.68, 2.18, 2.66];
    for (let sIdx = 0; sIdx < shelfYs.length; sIdx++) {
      const sy = shelfYs[sIdx];
      const sh = new THREE.Mesh(
        ctx.registry.trackGeo(
          axis === 'x'
            ? new THREE.BoxGeometry(len - 0.04, 0.034, depth - 0.04)
            : new THREE.BoxGeometry(depth - 0.04, 0.034, len - 0.04),
        ),
        ctx.materials.paleWhiteOak,
      );
      sh.position.set(
        axis === 'x' ? mid : fixedCoord + inwardSign * (depth * 0.48),
        INTERIOR_FLOOR_Y + sy,
        axis === 'x' ? fixedCoord + inwardSign * (depth * 0.48) : mid,
      );
      merchGroup.add(sh);

      // Warm under-shelf architectural LED glow strip
      const led = new THREE.Mesh(
        ctx.registry.trackGeo(
          axis === 'x'
            ? new THREE.BoxGeometry(len - 0.14, 0.014, 0.022)
            : new THREE.BoxGeometry(0.022, 0.014, len - 0.14),
        ),
        ctx.materials.coveGlow,
      );
      led.position.set(
        axis === 'x' ? mid : fixedCoord + inwardSign * 0.12,
        INTERIOR_FLOOR_Y + sy - 0.022,
        axis === 'x' ? fixedCoord + inwardSign * 0.12 : mid,
      );
      merchGroup.add(led);

      // Stock every bay on this shelf with colorful Pixel cases, swag boxes & cute Google accessories
      for (let b = 0; b < bays; b++) {
        // Leave mid-bay open on selected bays for vibrant lifestyle graphic prints (Photo 5!)
        if (withLifestylePosters && sIdx === 2 && b % 2 === 0) {
          const posterCenter = start + (b + 0.5) * bayW;
          const poster = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.PlaneGeometry(Math.min(0.68, bayW * 0.62), 0.84)),
            ctx.registry.trackMat(
              new THREE.MeshStandardMaterial({
                map: lifestylePrints[(b / 2) % lifestylePrints.length],
                roughness: 0.55,
              }),
            ),
          );
          if (axis === 'x') {
            poster.position.set(posterCenter, INTERIOR_FLOOR_Y + sy + 0.05, fixedCoord + inwardSign * 0.09);
            if (inwardSign < 0) poster.rotation.y = Math.PI;
          } else {
            poster.position.set(fixedCoord + inwardSign * 0.09, INTERIOR_FLOOR_Y + sy + 0.05, posterCenter);
            poster.rotation.y = inwardSign > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          merchGroup.add(poster);
          continue;
        }

        const itemCount = Math.max(3, Math.floor((bayW - 0.14) / 0.2));
        for (let k = 0; k < itemCount; k++) {
          const ip = start + b * bayW + 0.12 + (k + 0.5) * ((bayW - 0.24) / itemCount);
          const mat = caseMats[Math.floor(rand() * caseMats.length)];
          const isTallBox = (b + k + sIdx) % 3 !== 0;
          const boxH = isTallBox ? 0.24 : 0.17;
          const boxW = isTallBox ? 0.13 : 0.16;
          const item = new THREE.Mesh(
            ctx.registry.trackGeo(
              axis === 'x'
                ? new THREE.BoxGeometry(boxW, boxH, 0.055)
                : new THREE.BoxGeometry(0.055, boxH, boxW),
            ),
            mat,
          );
          item.position.set(
            axis === 'x' ? ip : fixedCoord + inwardSign * 0.24,
            INTERIOR_FLOOR_Y + sy + 0.018 + boxH * 0.5,
            axis === 'x' ? fixedCoord + inwardSign * 0.24 : ip,
          );
          item.castShadow = false;
          merchGroup.add(item);
        }
      }
    }
  };

  // True 90° L-Shaped Illuminated Retail Wall Shelves in NW corner (Photo 5!) + SW Entry Swag Wall
  // Leaves door-store-west (X=-48, Z:[-8.0, -2.0]) 100% open!
  buildIlluminatedShelfRun('x', -13.68, -47.4, -37.2, 1, 7, true);
  buildIlluminatedShelfRun('z', -47.66, -13.2, -8.35, 1, 4, true);
  buildIlluminatedShelfRun('z', -47.66, -1.65, 3.15, 1, 4, false);

  addAABBCollider(ctx, 'store-swag-shelf-nw-north', -42.3, -13.45, 10.3, 0.56, 3.2, 'store-shelf');
  addAABBCollider(ctx, 'store-swag-shelf-nw-west', -47.42, -10.78, 0.56, 4.95, 3.2, 'store-shelf');
  addAABBCollider(ctx, 'store-swag-shelf-sw-west', -47.42, 0.75, 0.56, 4.9, 3.2, 'store-shelf');

  // Pale-Oak Rectangular Checkout & Display Counter Island (Photo 5 ce889a7b.jpg!)
  // Positioned right inside the L-corner at X = -42.6, Z = -10.4 (2.0m+ clear walkways all around!)
  const islandGroup = new THREE.Group();
  islandGroup.position.set(-42.6, INTERIOR_FLOOR_Y, -10.4);
  merchGroup.add(islandGroup);

  const islW = 3.65;
  const islD = 1.24;
  const islH = 0.92;

  // Matte-black recessed structural plinth + stepped pale-oak paneled base (Photo 5!)
  const islPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(islW - 0.34, 0.14, islD - 0.3)),
    ctx.materials.matteBlackMetal,
  );
  islPlinth.position.y = 0.07;
  islandGroup.add(islPlinth);

  const islBody = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(islW - 0.42, islH - 0.24, islD - 0.34)),
    ctx.materials.paleBirchPanel,
  );
  islBody.position.set(0.18, 0.14 + (islH - 0.24) * 0.5, 0);
  islBody.castShadow = true;
  islBody.receiveShadow = true;
  islandGroup.add(islBody);

  // Lower stepped left-side display/checkout cubby box (signature detail in Photo 5!)
  const sideStep = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.68, 0.66, 0.74)),
    ctx.materials.paleWhiteOak,
  );
  sideStep.position.set(-islW * 0.5 - 0.18, 0.33, 0.08);
  sideStep.castShadow = true;
  islandGroup.add(sideStep);

  // Thick crisp cantilevered pale-oak slab countertop
  const islTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(islW, 0.14, islD)),
    ctx.materials.paleWhiteOak,
  );
  islTop.position.y = islH - 0.07;
  islTop.castShadow = true;
  islTop.receiveShadow = true;
  islandGroup.add(islTop);

  // Checkout Pixel Tablet POS screen (`10:26`, Photo 5!), Pixel demos & cute Google swag displays atop island
  const posTex = createPixelScreenTexture(ctx, 'home');
  const posStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.025)),
    ctx.materials.matteBlackMetal,
  );
  posStand.position.set(-0.35, islH + 0.11, 0.05);
  posStand.rotation.x = -0.25;
  islandGroup.add(posStand);

  const posFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.28, 0.18)),
    ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: posTex,
        emissiveMap: posTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.65,
        roughness: 0.15,
      }),
    ),
  );
  posFace.position.set(-0.35, islH + 0.112, 0.066);
  posFace.rotation.x = -0.25;
  islandGroup.add(posFace);

  // Second checkout tablet & accessories tray on island
  const demoPhone = buildSculptedPixelPhone(ctx, '#eb89a4', createPixelScreenTexture(ctx, 'camera'));
  demoPhone.position.set(1.18, islH, 0.18);
  islandGroup.add(demoPhone);

  const demoBuds = buildSculptedPixelBuds(ctx, '#A9CFC0', true);
  demoBuds.position.set(0.45, islH, -0.18);
  islandGroup.add(demoBuds);

  // Cute Android Bugdroid vinyl figurines + ceramic Google Store mugs on counter
  const bugdroidGreen = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#3DDC84', roughness: 0.38, metalness: 0.06 }),
  );
  for (let b = 0; b < 3; b++) {
    const bx = -1.3 + b * 0.28;
    const body = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 12)),
      bugdroidGreen,
    );
    body.position.set(bx, islH + 0.055, -0.14);
    const head = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.055, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      bugdroidGreen,
    );
    head.position.set(bx, islH + 0.112, -0.14);
    islandGroup.add(body, head);
  }

  addAABBCollider(ctx, 'store-checkout-island', -42.75, -10.4, 4.15, 1.32, 1.15, 'store-counter');

  // Secondary SW Entry Swag & Apparel Display Island (X = -42.9, Z = 0.85, clear of South & West doors!)
  const swagTable = new THREE.Group();
  swagTable.position.set(-42.9, INTERIOR_FLOOR_Y, 0.85);
  merchGroup.add(swagTable);

  const swBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.35, 0.72, 0.92)),
    ctx.materials.paleBirchPanel,
  );
  swBase.position.y = 0.36;
  swBase.castShadow = true;
  swBase.receiveShadow = true;
  swagTable.add(swBase);

  const swTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.65, 0.11, 1.14)),
    ctx.materials.paleWhiteOak,
  );
  swTop.position.y = 0.775;
  swTop.castShadow = true;
  swTop.receiveShadow = true;
  swagTable.add(swTop);

  // Folded Google Mountain View hoodies, canvas Campus Bike totes & caps on SW swag table
  const apparelMats = [
    ctx.materials.fabricSlate,
    ctx.materials.fabricOatmeal,
    ctx.materials.fabricSage,
    ctx.materials.fabricTerracotta,
    ctx.materials.fabricMustard,
  ];
  for (let col = 0; col < 4; col++) {
    const sx = -0.84 + col * 0.56;
    for (let st = 0; st < 3; st++) {
      const hoodie = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.36, 0.08, 0.28)),
        apparelMats[(col + st) % apparelMats.length],
      );
      hoodie.position.set(sx, 0.87 + st * 0.084, -0.18);
      hoodie.rotation.y = (st - 1) * 0.05;
      swagTable.add(hoodie);
    }
    // Insulated water bottle / ceramic mug in front row
    const mug = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.044, 0.042, 0.2, 12)),
      caseMats[(col * 2) % caseMats.length],
    );
    mug.position.set(sx, 0.93, 0.28);
    swagTable.add(mug);
  }
  addAABBCollider(ctx, 'store-swag-island-sw', -42.9, 0.85, 2.72, 1.2, 1.05, 'store-table');

  // Preserve exact `store-merch-rack` Interactable ID!
  ctx.interactables.push({
    id: 'store-merch-rack',
    kind: 'product',
    label: 'Google Store Checkout & Mountain View Swag',
    subtitle: 'Pixel cases, Mountain View hoodies, Campus Bike totes, mugs & Bugdroid collectibles',
    promptText: 'Inspect Mountain View Exclusive Merch & Accessories',
    zone: 'google-store',
    position: [-42.6, INTERIOR_FLOOR_Y + 1.2, -10.4],
    mesh: merchGroup,
    radius: 12,
    modalType: 'product-inspector',
    payloadId: 'merch',
  });
}

// ============================================================================
// 3. ZONE 2 — CENTERPIECE: ICONIC ROUND WALK-IN WOODEN CUBBY DRUM
//    Matches Photos 1 (dcf3601a), 2 (275a8001), 3 (b58e5733)!
// ============================================================================

function normalizeAngle(a: number): number {
  let out = a % (Math.PI * 2);
  if (out < 0) out += Math.PI * 2;
  return out;
}

function angularDistance(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(diff, Math.PI * 2 - diff);
}

function buildCurvedCounterArcMesh(
  ctx: InteriorBuildContext,
  rInner: number,
  rOuter: number,
  startAngle: number,
  endAngle: number,
  thickness: number,
  mat: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  // Note: ExtrudeGeometry rotated -PI/2 around X maps shape (x, y) -> world (x, z = -y)!
  // So world angle theta (x = r cos(theta), z = r sin(theta)) maps to shape angle -theta!
  const a0 = -endAngle;
  const a1 = -startAngle;
  shape.absarc(0, 0, rOuter, a0, a1, false);
  shape.absarc(0, 0, rInner, a1, a0, true);
  shape.closePath();

  const geo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 24,
    }),
  );
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildWoodenCubbyDrum(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): void {
  const cx = -31.8;
  const cz = -4.2;
  const rIn = 3.25;
  const rOut = 4.35;
  const rMid = (rIn + rOut) * 0.5; // 3.80m

  // TWO tall matte-black steel rectangular doorway portals:
  // Portal 1 (+1.72 rad / +98.5°): faces South entrance & left swag zone!
  // Portal 2 (-0.22 rad / -12.6°): opens straight East into the Giant White "G" Back Lounge!
  const portalAngles = [1.72, -0.22];
  const portalHalfAngle = 0.4; // ~2.55m clear doorway opening at inner radius!

  const isInsidePortal = (ang: number, pad = 0): boolean =>
    portalAngles.some((pa) => angularDistance(ang, pa) < portalHalfAngle + pad);

  const drumGroup = new THREE.Group();
  drumGroup.name = 'google-store-wooden-cubby-drum';
  drumGroup.position.set(cx, INTERIOR_FLOOR_Y, cz);
  storeGroup.add(drumGroup);

  const rand = createRng(7741);
  const dummy = new THREE.Object3D();

  // -------------------------------------------------------------------------
  // 3a. TIERED STACKED & STAGGERED WARM-OAK CUBBY BOXES (y = 0..3.66m)
  //     Built with InstancedMesh for crisp architectural detail & ultra-low draw calls!
  // -------------------------------------------------------------------------
  const oakBoxMatrices: THREE.Matrix4[] = [];
  const darkRecessMatrices: THREE.Matrix4[] = [];

  const pushBox = (
    target: THREE.Matrix4[],
    x: number,
    y: number,
    z: number,
    rotY: number,
    sx: number,
    sy: number,
    sz: number,
  ): void => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    target.push(dummy.matrix.clone());
  };

  // Lower base rows (below waist counter y = 0..0.86m, 3 staggered courses)
  const lowerRows = [
    { y: 0.14, h: 0.26, count: 34 },
    { y: 0.43, h: 0.27, count: 32 },
    { y: 0.72, h: 0.26, count: 36 },
  ];
  for (let ri = 0; ri < lowerRows.length; ri++) {
    const row = lowerRows[ri];
    for (let i = 0; i < row.count; i++) {
      const ang = (i / row.count) * Math.PI * 2 + ri * 0.08;
      // Clear full steel portal opening + cheek thickness + half-cubby chord so zero wood pokes into portals!
      if (isInsidePortal(ang, 0.12)) continue;

      const chordW = (2 * Math.PI * rMid) / row.count * 0.94;
      const radialStagger = (rand() - 0.5) * 0.16;
      const depth = 1.04 + (rand() - 0.5) * 0.18;
      const rr = rMid + radialStagger;
      const rotY = -ang + Math.PI * 0.5;

      pushBox(
        oakBoxMatrices,
        Math.cos(ang) * rr,
        row.y,
        Math.sin(ang) * rr,
        rotY,
        chordW,
        row.h,
        depth,
      );

      // Recessed darker horizontal shadow cubby grooves on every second box (Photo 1 & 3!)
      if ((i + ri) % 2 === 0) {
        pushBox(
          darkRecessMatrices,
          Math.cos(ang) * (rOut + 0.02),
          row.y,
          Math.sin(ang) * (rOut + 0.02),
          rotY,
          chordW * 0.76,
          row.h * 0.64,
          0.08,
        );
        pushBox(
          darkRecessMatrices,
          Math.cos(ang) * (rIn - 0.02),
          row.y,
          Math.sin(ang) * (rIn - 0.02),
          rotY,
          chordW * 0.68,
          row.h * 0.64,
          0.08,
        );
      }
    }
  }

  // Upper stacked & staggered wooden cubbies (y = 1.02..3.68m, 4 sculptural courses!)
  // Mix of open shadow-box cubbies (top/bottom/left/right oak walls + recessed back) & solid oak blocks
  const upperRows = [
    { y: 1.32, h: 0.56, count: 28 },
    { y: 1.94, h: 0.58, count: 26 },
    { y: 2.58, h: 0.6, count: 28 },
    { y: 3.24, h: 0.62, count: 30 },
  ];

  // Collect backlit illuminated shadow-box placements for Photos 1 & 2's glowing pink/blue/watch/warm squares!
  interface BacklitBoxSpec {
    x: number;
    y: number;
    z: number;
    rotY: number;
    w: number;
    h: number;
    variant: 'rose' | 'watch' | 'sky' | 'warm';
  }
  const backlitSpecs: BacklitBoxSpec[] = [];
  const variants: Array<'rose' | 'watch' | 'sky' | 'warm'> = ['rose', 'warm', 'sky', 'watch'];

  // Angles reserved for the 4 vertical matte-black digital feature screens (full half-bezel + half-cubby clearance!)
  const screenAngles = [1.02, 2.58, 3.92, 5.15];
  const isNearScreen = (ang: number): boolean =>
    screenAngles.some((sa) => angularDistance(ang, sa) < 0.28);

  const portalTopClearY = 3.09; // Strictly above the 3.05m matte-black steel portal lintel top!

  for (let ri = 0; ri < upperRows.length; ri++) {
    const row = upperRows[ri];
    for (let i = 0; i < row.count; i++) {
      const ang = (i / row.count) * Math.PI * 2 + ri * 0.11;
      const inPortalSpan = isInsidePortal(ang, 0.16);
      // Top row (ri === 3) bridges cleanly ABOVE the 3.05m matte-black portals with zero lintel clipping!
      const abovePortal = ri === 3;
      if (!abovePortal && inPortalSpan) continue;

      const rowH = abovePortal && inPortalSpan ? 0.52 : row.h;
      const rowY = abovePortal && inPortalSpan ? portalTopClearY + rowH * 0.5 : row.y;

      const chordW = ((2 * Math.PI * rMid) / row.count) * 0.92;
      const rotY = -ang + Math.PI * 0.5;

      // Clear ALL 3 rows overlapped by the 1.48m tall vertical digital screens (y: 0.98..2.46m -> ri 0, 1, 2)
      if (ri <= 2 && isNearScreen(ang)) {
        // Recessed central structural core behind screen (strictly inside rIn+0.25..rOut-0.25)
        pushBox(
          oakBoxMatrices,
          Math.cos(ang) * rMid,
          rowY,
          Math.sin(ang) * rMid,
          rotY,
          chordW * 0.92,
          rowH,
          0.32,
        );
        continue;
      }

      const stagger = (rand() - 0.5) * 0.24;
      const boxDepth = 0.98 + (rand() - 0.5) * 0.24;
      const rr = rMid + stagger * 0.5;
      const isOpenDisplay = (i + ri) % 3 !== 0;

      if (isOpenDisplay) {
        // Open sculpted oak cubby box (top, bottom, left, right oak boards + recessed central core)
        const wallT = 0.045;
        // Top & bottom planks
        pushBox(
          oakBoxMatrices,
          Math.cos(ang) * rr,
          rowY + rowH * 0.5 - wallT * 0.5,
          Math.sin(ang) * rr,
          rotY,
          chordW,
          wallT,
          boxDepth,
        );
        pushBox(
          oakBoxMatrices,
          Math.cos(ang) * rr,
          rowY - rowH * 0.5 + wallT * 0.5,
          Math.sin(ang) * rr,
          rotY,
          chordW,
          wallT,
          boxDepth,
        );
        // Left & right side cheeks
        const tangentX = -Math.sin(ang);
        const tangentZ = Math.cos(ang);
        for (const side of [-1, 1]) {
          const off = side * (chordW * 0.5 - wallT * 0.5);
          pushBox(
            oakBoxMatrices,
            Math.cos(ang) * rr + tangentX * off,
            rowY,
            Math.sin(ang) * rr + tangentZ * off,
            rotY,
            wallT,
            rowH - wallT * 2,
            boxDepth,
          );
        }
        // Central dark-oak divider core separating inner & outer cubby niches
        pushBox(
          darkRecessMatrices,
          Math.cos(ang) * rr,
          rowY,
          Math.sin(ang) * rr,
          rotY,
          chordW - wallT * 2,
          rowH - wallT * 2,
          0.12,
        );

        // Luminous backlit glowing product shadow-boxes on upper tiers (ri >= 1, Photos 1 & 2!)
        if (ri >= 1 && (i * 7 + ri * 3) % 3 !== 0) {
          const variant = variants[(i + ri) % variants.length];
          const outerFaceR = rr + boxDepth * 0.5 - 0.08;
          const innerFaceR = rr - boxDepth * 0.5 + 0.08;
          // Outer backlit box graphic
          backlitSpecs.push({
            x: Math.cos(ang) * outerFaceR,
            y: rowY,
            z: Math.sin(ang) * outerFaceR,
            rotY: -ang + Math.PI * 0.5,
            w: chordW - 0.12,
            h: rowH - 0.12,
            variant,
          });
          // Inner backlit box graphic
          backlitSpecs.push({
            x: Math.cos(ang) * innerFaceR,
            y: rowY,
            z: Math.sin(ang) * innerFaceR,
            rotY: -ang - Math.PI * 0.5,
            w: chordW * 0.84 - 0.1,
            h: rowH - 0.12,
            variant: variants[(i + ri + 2) % variants.length],
          });
        }
      } else {
        // Staggered closed sculptural oak cubby block (Photo 3 Jenga texture!)
        pushBox(
          oakBoxMatrices,
          Math.cos(ang) * (rr + stagger * 0.45),
          rowY,
          Math.sin(ang) * (rr + stagger * 0.45),
          rotY,
          chordW * 0.96,
          rowH * 0.95,
          boxDepth + 0.12,
        );
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3b. ~168 CANTILEVERED RADIATING WOODEN BOX-BEAMS CROWNING THE DRUM (y = 3.68..4.88m!)
  //     Spans FULL 360° including overhead above both matte-black portals (Photos 1, 2, 3!!)
  // -------------------------------------------------------------------------
  const beamEndCapMatrices: THREE.Matrix4[] = [];
  const beamTiers = [
    { y: 3.74, count: 38, baseLen: 1.85, lenJitter: 0.72, h: 0.16, w: 0.14 },
    { y: 3.96, count: 36, baseLen: 2.15, lenJitter: 0.95, h: 0.17, w: 0.15 },
    { y: 4.19, count: 36, baseLen: 2.38, lenJitter: 1.05, h: 0.18, w: 0.15 },
    { y: 4.43, count: 32, baseLen: 2.05, lenJitter: 0.92, h: 0.17, w: 0.14 },
    { y: 4.66, count: 28, baseLen: 1.65, lenJitter: 0.75, h: 0.16, w: 0.13 },
  ]; // 170 cantilevered beams total!

  for (let ti = 0; ti < beamTiers.length; ti++) {
    const tier = beamTiers[ti];
    for (let i = 0; i < tier.count; i++) {
      const ang = (i / tier.count) * Math.PI * 2 + ti * 0.055;
      const beamLen = tier.baseLen + (rand() - 0.35) * tier.lenJitter;
      // Bias radial center slightly outward so cantilevered beams fan dramatically outward (Photo 1!)
      const radialCenter = rMid + 0.24 + (rand() - 0.4) * 0.34;
      const rotY = -ang + Math.PI * 0.5;

      pushBox(
        oakBoxMatrices,
        Math.cos(ang) * radialCenter,
        tier.y,
        Math.sin(ang) * radialCenter,
        rotY,
        tier.w,
        tier.h,
        beamLen,
      );

      // Recessed dark hollow end-cap reveals on outer & inner tips of cantilevered wood box-beams (Photo 3!)
      const outerTipR = radialCenter + beamLen * 0.5 + 0.004;
      pushBox(
        beamEndCapMatrices,
        Math.cos(ang) * outerTipR,
        tier.y,
        Math.sin(ang) * outerTipR,
        rotY,
        tier.w * 0.62,
        tier.h * 0.62,
        0.016,
      );
      const innerTipR = radialCenter - beamLen * 0.5 - 0.004;
      pushBox(
        beamEndCapMatrices,
        Math.cos(ang) * innerTipR,
        tier.y,
        Math.sin(ang) * innerTipR,
        rotY,
        tier.w * 0.62,
        tier.h * 0.62,
        0.016,
      );
    }
  }

  // Instantiate ALL drum oak cubbies & cantilevered beams in ONE InstancedMesh (1 draw call!)
  const unitBoxGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const oakInst = new THREE.InstancedMesh(unitBoxGeo, ctx.materials.drumOak, oakBoxMatrices.length);
  oakInst.castShadow = true;
  oakInst.receiveShadow = true;
  for (let i = 0; i < oakBoxMatrices.length; i++) {
    oakInst.setMatrixAt(i, oakBoxMatrices[i]);
  }
  oakInst.instanceMatrix.needsUpdate = true;
  drumGroup.add(oakInst);

  // Dark oak cubby recesses (1 draw call!)
  const recessInst = new THREE.InstancedMesh(
    unitBoxGeo,
    ctx.materials.drumOakDark,
    darkRecessMatrices.length,
  );
  for (let i = 0; i < darkRecessMatrices.length; i++) {
    recessInst.setMatrixAt(i, darkRecessMatrices[i]);
  }
  recessInst.instanceMatrix.needsUpdate = true;
  drumGroup.add(recessInst);

  // Hollow cantilevered beam dark end-caps (1 draw call!)
  const endCapInst = new THREE.InstancedMesh(
    unitBoxGeo,
    ctx.materials.acousticFeltDark,
    beamEndCapMatrices.length,
  );
  for (let i = 0; i < beamEndCapMatrices.length; i++) {
    endCapInst.setMatrixAt(i, beamEndCapMatrices[i]);
  }
  endCapInst.instanceMatrix.needsUpdate = true;
  drumGroup.add(endCapInst);

  // Luminous backlit shadow-box display faces (grouped by 4 shared textures -> batched cleanly!)
  const makeBacklitMat = (
    variant: 'rose' | 'watch' | 'sky' | 'warm',
    emissiveHex: string,
    emissiveIntensity: number,
    roughness: number,
  ): THREE.MeshStandardMaterial => {
    const tex = createCubbyBacklightTexture(ctx, variant);
    return ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(emissiveHex),
        emissiveIntensity,
        roughness,
      }),
    );
  };
  const backlitMats: Record<'rose' | 'watch' | 'sky' | 'warm', THREE.MeshStandardMaterial> = {
    rose: makeBacklitMat('rose', '#ffd6e4', 0.72, 0.25),
    watch: makeBacklitMat('watch', '#eef6ff', 0.78, 0.22),
    sky: makeBacklitMat('sky', '#d8eeff', 0.74, 0.24),
    warm: makeBacklitMat('warm', '#fff5e0', 0.68, 0.28),
  };
  for (const m of Object.values(backlitMats)) {
    ctx.emissives.push({ material: m, dayIntensity: 0.65, nightIntensity: 1.25 });
  }

  for (const bl of backlitSpecs) {
    const face = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(bl.w, bl.h)),
      backlitMats[bl.variant],
    );
    face.position.set(bl.x, bl.y, bl.z);
    face.rotation.y = bl.rotY;
    drumGroup.add(face);
  }

  // -------------------------------------------------------------------------
  // 3c. TWO TALL MATTE-BLACK STEEL RECTANGULAR DOORWAY PORTALS (Photos 2 & 3!)
  // -------------------------------------------------------------------------
  const portalH = 3.04;
  const portalW = 2.48; // clear internal width between steel side plates!
  const portalD = 1.26; // spans cleanly from inner radius to outer radius
  const plateT = 0.085;

  for (const pAng of portalAngles) {
    const pGroup = new THREE.Group();
    pGroup.position.set(Math.cos(pAng) * rMid, 0, Math.sin(pAng) * rMid);
    pGroup.rotation.y = -pAng + Math.PI * 0.5;
    drumGroup.add(pGroup);

    // Left & Right tall matte-black painted steel portal cheek plates
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(plateT, portalH, portalD)),
        ctx.materials.matteBlackMetal,
      );
      cheek.position.set(side * (portalW * 0.5 + plateT * 0.5), portalH * 0.5, 0);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      pGroup.add(cheek);
    }

    // Thick matte-black steel top portal lintel header
    const lintel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(portalW + plateT * 2, plateT * 1.2, portalD)),
      ctx.materials.matteBlackMetal,
    );
    lintel.position.set(0, portalH - plateT * 0.5, 0);
    lintel.castShadow = true;
    pGroup.add(lintel);
  }

  // -------------------------------------------------------------------------
  // 3d. CONTINUOUS CURVED WARM-OAK COUNTERTOP LEDGES (OUTER + INNER WAIST)
  //     Cleanly split around the 2 matte-black steel doorway portals!
  // -------------------------------------------------------------------------
  const solidArcs: Array<[number, number]> = [
    [0.21, 1.29], // South-East arc (razor-flush with matte-black portal cheek plates!)
    [2.15, Math.PI * 2 - 0.65], // North-West grand arc
  ];

  const counterY = 0.875;
  const counterThick = 0.052;
  for (const [aStart, aEnd] of solidArcs) {
    // Outer curved display countertop ledge (R = 4.30..4.82m)
    const outerLedge = buildCurvedCounterArcMesh(
      ctx,
      4.3,
      4.82,
      aStart,
      aEnd,
      counterThick,
      ctx.materials.paleWhiteOak,
    );
    outerLedge.position.y = counterY;
    drumGroup.add(outerLedge);

    // Inner curved display countertop ledge (R = 2.80..3.28m)
    const innerLedge = buildCurvedCounterArcMesh(
      ctx,
      2.8,
      3.28,
      aStart,
      aEnd,
      counterThick,
      ctx.materials.paleWhiteOak,
    );
    innerLedge.position.y = counterY;
    drumGroup.add(innerLedge);
  }
  const counterTopY = counterY + counterThick + 0.008; // ~0.935m above floor

  // -------------------------------------------------------------------------
  // 3e. 4 GLOSSY BLACK VERTICAL DIGITAL FEATURE SCREENS (Photos 1, 2, 3!)
  // -------------------------------------------------------------------------
  const screenDefs: Array<{ ang: number; side: 'outer' | 'inner'; variant: 'pixel10' | 'watch' | 'gemini' | 'nest' }> = [
    { ang: 1.02, side: 'outer', variant: 'pixel10' },
    { ang: 2.58, side: 'outer', variant: 'gemini' },
    { ang: 3.92, side: 'inner', variant: 'watch' },
    { ang: 5.15, side: 'inner', variant: 'nest' },
  ];
  for (const sd of screenDefs) {
    // Nudge screens cleanly proud of drum face (zero wood-bezel intersection!)
    const sr = sd.side === 'outer' ? rOut + 0.11 : rIn - 0.11;
    const scGroup = new THREE.Group();
    scGroup.position.set(Math.cos(sd.ang) * sr, 1.74, Math.sin(sd.ang) * sr);
    scGroup.rotation.y = sd.side === 'outer' ? -sd.ang + Math.PI * 0.5 : -sd.ang - Math.PI * 0.5;
    drumGroup.add(scGroup);

    const bezel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.9, 1.44, 0.08)),
      ctx.materials.matteBlackMetal,
    );
    scGroup.add(bezel);

    // Slim recessed mounting spine anchoring the vertical screen cleanly back into the drum core
    const mountPost = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 1.12, 0.54)),
      ctx.materials.matteBlackMetal,
    );
    mountPost.position.z = -0.3;
    scGroup.add(mountPost);

    const tex = createDrumVerticalScreenTexture(ctx, sd.variant);
    const mat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.62,
        roughness: 0.14,
        metalness: 0.06,
      }),
    );
    ctx.emissives.push({ material: mat, dayIntensity: 0.55, nightIntensity: 1.05 });

    const face = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(0.84, 1.38)), mat);
    face.position.z = 0.046;
    scGroup.add(face);
  }

  // -------------------------------------------------------------------------
  // 3f. DETAILED 3D HARDWARE DISPLAYS ON CURVED COUNTERTOPS + CUBBY SPECIALS
  //     Preserves ALL 4 original product Interactable IDs!
  // -------------------------------------------------------------------------
  const placeOnCounter = (
    parent: THREE.Group,
    obj: THREE.Object3D,
    ang: number,
    side: 'outer' | 'inner',
  ): void => {
    const rr = side === 'outer' ? 4.58 : 3.02;
    obj.position.set(Math.cos(ang) * rr, counterTopY, Math.sin(ang) * rr);
    obj.rotation.y = side === 'outer' ? -ang + Math.PI * 0.5 : -ang - Math.PI * 0.5;
    parent.add(obj);
  };

  // Zone A: Pixel Flagship Phones (`store-table-pixel` -> payloadId: 'pixel')
  const pixelZone = new THREE.Group();
  pixelZone.name = 'drum-pixel-zone';
  drumGroup.add(pixelZone);

  const pixelScreens = [
    createPixelScreenTexture(ctx, 'camera'),
    createPixelScreenTexture(ctx, 'gemini'),
    createPixelScreenTexture(ctx, 'maps'),
    createPixelScreenTexture(ctx, 'home'),
  ];
  const pixelColors = ['#7C8693', '#8DA58F', '#EFECE6', '#1F2124', '#3E5BA9', '#DF7E9F'];
  const pixelOuterAngles = [2.28, 2.42, 2.74, 2.88, 3.02];
  pixelOuterAngles.forEach((a, i) => {
    const phone = buildSculptedPixelPhone(ctx, pixelColors[i % pixelColors.length], pixelScreens[i % 4]);
    placeOnCounter(pixelZone, phone, a, 'outer');
  });
  [2.34, 2.66, 2.98].forEach((a, i) => {
    const phone = buildSculptedPixelPhone(
      ctx,
      pixelColors[(i + 2) % pixelColors.length],
      pixelScreens[(i + 1) % 4],
    );
    placeOnCounter(pixelZone, phone, a, 'inner');
  });

  ctx.interactables.push({
    id: 'store-table-pixel',
    kind: 'product',
    label: 'Pixel 10 Pro & Fold Showcase',
    subtitle: 'Interactive 3D Product Inspector · Switch colorways & live screen demos',
    promptText: 'Inspect Pixel Phones in 3D',
    zone: 'google-store',
    position: [cx + Math.cos(2.65) * 4.6, INTERIOR_FLOOR_Y + 1.15, cz + Math.sin(2.65) * 4.6],
    mesh: pixelZone,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'pixel',
  });

  // Zone B: Pixel Watch 3 & Watch-Band Display Bar (`store-table-watch` -> payloadId: 'watch')
  const watchZone = new THREE.Group();
  watchZone.name = 'drum-watch-zone';
  drumGroup.add(watchZone);

  const watchSpecs: Array<{ c: string; b: string; accent: string }> = [
    { c: '#1C1D20', b: '#222428', accent: '#4285F4' },
    { c: '#D6D9DE', b: '#E8E6E1', accent: '#FBBC04' },
    { c: '#D5C39A', b: '#C8D67E', accent: '#34A853' },
    { c: '#7C8693', b: '#6F78C8', accent: '#EA4335' },
  ];
  [0.34, 0.52, 0.7, 0.86, 1.18].forEach((a, i) => {
    const ws = watchSpecs[i % watchSpecs.length];
    const watch = buildSculptedPixelWatch(ctx, ws.c, ws.b, createWatchFaceTexture(ctx, ws.accent));
    placeOnCounter(watchZone, watch, a, 'outer');
  });
  [0.44, 0.78, 1.12].forEach((a, i) => {
    const ws = watchSpecs[(i + 1) % watchSpecs.length];
    const watch = buildSculptedPixelWatch(ctx, ws.c, ws.b, createWatchFaceTexture(ctx, ws.accent));
    placeOnCounter(watchZone, watch, a, 'inner');
  });

  // Iconic horizontal colorful Watch-Band Display Bar inside an open oak cubby (Photo 2 & Photo 3!)
  const bandBarGroup = new THREE.Group();
  const bandAng = 0.62;
  bandBarGroup.position.set(Math.cos(bandAng) * (rOut - 0.14), 1.94, Math.sin(bandAng) * (rOut - 0.14));
  bandBarGroup.rotation.y = -bandAng + Math.PI * 0.5;
  watchZone.add(bandBarGroup);

  const dowel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 10)),
    ctx.materials.paleWhiteOak,
  );
  dowel.rotation.z = Math.PI / 2;
  bandBarGroup.add(dowel);

  const bandPalette = ['#e87a5d', '#6fa3d8', '#7d9b7c', '#e6c15c', '#2f343a', '#e8dfd2', '#d6789c', '#536c89'];
  bandPalette.forEach((col, bi) => {
    const loop = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.055, 14)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.74 })),
    );
    loop.rotation.z = Math.PI / 2;
    loop.position.x = -0.28 + bi * 0.08;
    bandBarGroup.add(loop);
  });

  ctx.interactables.push({
    id: 'store-table-watch',
    kind: 'product',
    label: 'Pixel Watch 3 & Band Bar',
    subtitle: 'Actua 360 domed display · Aluminum finishes & active bands',
    promptText: 'Inspect Pixel Watch in 3D',
    zone: 'google-store',
    position: [cx + Math.cos(0.75) * 4.6, INTERIOR_FLOOR_Y + 1.15, cz + Math.sin(0.75) * 4.6],
    mesh: watchZone,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'watch',
  });

  // Zone C: Pixel Buds Pro 2 Audio Bar (`store-table-buds` -> payloadId: 'buds')
  const budsZone = new THREE.Group();
  budsZone.name = 'drum-buds-zone';
  drumGroup.add(budsZone);

  const budsColors = ['#EFECE6', '#7B7F78', '#A9CFC0', '#DF7E9F'];
  [3.24, 3.44, 3.64, 4.18].forEach((a, i) => {
    const buds = buildSculptedPixelBuds(ctx, budsColors[i % budsColors.length], i % 2 === 0);
    placeOnCounter(budsZone, buds, a, 'outer');
  });
  [3.36, 3.66].forEach((a, i) => {
    const buds = buildSculptedPixelBuds(ctx, budsColors[(i + 2) % budsColors.length], true);
    placeOnCounter(budsZone, buds, a, 'inner');
  });

  ctx.interactables.push({
    id: 'store-table-buds',
    kind: 'product',
    label: 'Pixel Buds Pro 2 Audio Bar',
    subtitle: 'Tensor A1 · Silent Seal Active Noise Cancellation',
    promptText: 'Inspect Pixel Buds Pro 2 in 3D',
    zone: 'google-store',
    position: [cx + Math.cos(3.52) * 4.6, INTERIOR_FLOOR_Y + 1.15, cz + Math.sin(3.52) * 4.6],
    mesh: budsZone,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'buds',
  });

  // Zone D: Nest Smart Home & Security Cubbies (`store-table-nest` -> payloadId: 'nest')
  const nestZone = new THREE.Group();
  nestZone.name = 'drum-nest-zone';
  drumGroup.add(nestZone);

  const dialTextures = [
    createNestDialTexture(ctx, '70°', '#34A853'),
    createNestDialTexture(ctx, '68°', '#4285F4'),
    createNestDialTexture(ctx, '72°', '#FBBC04'),
  ];
  const nestRings = ['#C7CBD0', '#D4B982', '#23262A'];
  [4.46, 4.7, 4.94].forEach((a, i) => {
    const tstat = buildNestThermostat(ctx, nestRings[i], dialTextures[i]);
    placeOnCounter(nestZone, tstat, a, 'outer');
  });

  const hubTex = createNestHubTexture(ctx);
  [5.28, 5.48].forEach((a) => {
    const hub = buildNestHubDisplay(ctx, hubTex);
    placeOnCounter(nestZone, hub, a, 'outer');
  });
  [4.56, 4.86].forEach((a, i) => {
    const tstat = buildNestThermostat(ctx, nestRings[(i + 1) % 3], dialTextures[i]);
    placeOnCounter(nestZone, tstat, a, 'inner');
  });

  // Twin Nest Cams mounted inside an illuminated cubby (matching Photo 2 right side!)
  const camAng = 5.38;
  const camGroup = new THREE.Group();
  camGroup.position.set(Math.cos(camAng) * (rOut - 0.12), 1.94, Math.sin(camAng) * (rOut - 0.12));
  camGroup.rotation.y = -camAng + Math.PI * 0.5;
  nestZone.add(camGroup);
  for (const offset of [-0.18, 0.18]) {
    const camBody = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.052, 0.11, 14)),
      ctx.materials.chalkPlaster,
    );
    camBody.rotation.x = Math.PI / 2;
    camBody.position.set(offset, 0, 0.04);
    const camLens = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CircleGeometry(0.042, 14)),
      ctx.materials.matteBlackMetal,
    );
    camLens.position.set(offset, 0, 0.098);
    camGroup.add(camBody, camLens);
  }

  ctx.interactables.push({
    id: 'store-table-nest',
    kind: 'product',
    label: 'Nest Smart Home & Climate Showcase',
    subtitle: 'Nest Learning Thermostat (4th Gen) · Nest Hub Max · Nest Cam',
    promptText: 'Inspect Nest Devices in 3D',
    zone: 'google-store',
    position: [cx + Math.cos(4.92) * 4.6, INTERIOR_FLOOR_Y + 1.15, cz + Math.sin(4.92) * 4.6],
    mesh: nestZone,
    radius: 10,
    modalType: 'product-inspector',
    payloadId: 'nest',
  });

  // -------------------------------------------------------------------------
  // 3g. CURVED ARC COLLIDERS (100% CLEAR WALK-THROUGH AT BOTH PORTALS!)
  //     Portal 1 (+1.72 rad) & Portal 2 (-0.22 rad) keep >= 2.55m clear span!
  // -------------------------------------------------------------------------
  const colliderArcs: Array<{ start: number; end: number; count: number; prefix: string }> = [
    { start: 0.3, end: 1.2, count: 4, prefix: 'drum-arc-se' },
    { start: 2.24, end: Math.PI * 2 - 0.74, count: 12, prefix: 'drum-arc-nw' },
  ];

  for (const arc of colliderArcs) {
    for (let i = 0; i < arc.count; i++) {
      const t = arc.count > 1 ? i / (arc.count - 1) : 0.5;
      const a = arc.start + t * (arc.end - arc.start);
      const colX = cx + Math.cos(a) * 3.88;
      const colZ = cz + Math.sin(a) * 3.88;
      addCylinderCollider(ctx, `${arc.prefix}-${i}`, colX, colZ, 0.62, 3.6, 'store-cubby-drum');
    }
  }
}

// ============================================================================
// 4. ZONE 3 — INNER / BACK LOUNGE: GIANT BACKLIT WHITE "G" & LOW CHARCOAL COUCHES
//    Matches Photos 2 (275a8001), 3 (b58e5733), 4 (687be8f8)!
// ============================================================================

/**
 * Builds the unmistakable ~3.15m tall geometric backlit glowing white Google "G"
 * sculpture mounted on the smooth pale-birch East wall (Photo 4 687be8f8.jpg!).
 */
function buildGiantBacklitWhiteG(ctx: InteriorBuildContext): THREE.Group {
  const gGroup = new THREE.Group();
  gGroup.name = 'google-store-giant-white-g';

  const rOut = 1.56;
  const rIn = 0.96;
  const startAng = 0.74; // ~42° clean geometric top-right opening of Google "G"
  const endAng = Math.PI * 2 + 0.16; // rises cleanly flush with top edge of horizontal crossbar

  // Extruded C-ring letterform body
  const cShape = new THREE.Shape();
  cShape.absarc(0, 0, rOut, startAng, endAng, false);
  cShape.absarc(0, 0, rIn, endAng, startAng, true);
  cShape.closePath();

  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 40,
  };

  const gGlowMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#ddf2ff'),
      emissiveIntensity: 1.6,
      roughness: 0.14,
      metalness: 0.02,
    }),
  );
  ctx.emissives.push({ material: gGlowMat, dayIntensity: 1.55, nightIntensity: 2.35 });

  // Crisp subtle recessed shadow spacer behind the extruded G so the silhouette pops cleanly in afternoon daylight!
  const gShadowMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#8f7d64', roughness: 0.9, metalness: 0.0 }),
  );
  const cShadowGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(cShape, { depth: 0.03, bevelEnabled: false, curveSegments: 32 }),
  );
  const cShadowMesh = new THREE.Mesh(cShadowGeo, gShadowMat);
  cShadowMesh.position.z = -0.022;
  gGroup.add(cShadowMesh);

  const cGeo = ctx.registry.trackGeo(new THREE.ExtrudeGeometry(cShape, extrudeOpts));
  const cMesh = new THREE.Mesh(cGeo, gGlowMat);
  gGroup.add(cMesh);

  // Clean horizontal crossbar of the "G" joining smoothly with the right vertical outer wall
  const barW = rOut - 0.03;
  const barH = rOut - rIn; // 0.60m exact uniform stroke thickness!
  const barShape = new THREE.Shape();
  barShape.moveTo(0.02, -barH * 0.5);
  barShape.lineTo(barW, -barH * 0.5);
  barShape.lineTo(barW, barH * 0.5);
  barShape.lineTo(0.02, barH * 0.5);
  barShape.closePath();

  const barShadowGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(barShape, { depth: 0.03, bevelEnabled: false }),
  );
  const barShadowMesh = new THREE.Mesh(barShadowGeo, gShadowMat);
  barShadowMesh.position.set(0, -0.04, -0.022);
  gGroup.add(barShadowMesh);

  const barGeo = ctx.registry.trackGeo(new THREE.ExtrudeGeometry(barShape, extrudeOpts));
  const barMesh = new THREE.Mesh(barGeo, gGlowMat);
  barMesh.position.y = -0.04;
  gGroup.add(barMesh);

  // Luminous cool-white radial backlit wall halo glow behind the "G" (Photo 4 cyan-white aura on birch wall!)
  const [hCanvas, hc] = makeCanvas2D(256, 256);
  const radGrad = hc.createRadialGradient(128, 128, 28, 128, 128, 126);
  radGrad.addColorStop(0, 'rgba(225, 244, 255, 0.78)');
  radGrad.addColorStop(0.55, 'rgba(186, 228, 255, 0.38)');
  radGrad.addColorStop(1, 'rgba(186, 228, 255, 0.0)');
  hc.fillStyle = radGrad;
  hc.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(hCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(haloTex);

  const haloMat = ctx.registry.trackMat(
    new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const haloPlane = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(4.6, 4.6)), haloMat);
  haloPlane.position.z = -0.01;
  gGroup.add(haloPlane);

  return gGroup;
}

/**
 * Helper: builds a sculpted rounded rectangular bolster cushion in dark charcoal woven fabric.
 */
function buildCharcoalBolster(
  ctx: InteriorBuildContext,
  length: number,
  height: number,
  depth: number,
): THREE.Mesh {
  const r = Math.min(height, depth) * 0.42;
  const hw = length * 0.5 - r;
  const hh = height * 0.5 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -height * 0.5);
  shape.lineTo(hw, -height * 0.5);
  shape.quadraticCurveTo(length * 0.5, -height * 0.5, length * 0.5, -hh);
  shape.lineTo(length * 0.5, hh);
  shape.quadraticCurveTo(length * 0.5, height * 0.5, hw, height * 0.5);
  shape.lineTo(-hw, height * 0.5);
  shape.quadraticCurveTo(-length * 0.5, height * 0.5, -length * 0.5, hh);
  shape.lineTo(-length * 0.5, -hh);
  shape.quadraticCurveTo(-length * 0.5, -height * 0.5, -hw, -height * 0.5);

  const geo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.06, depth - 0.07),
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 10,
    }),
  );
  geo.translate(0, 0, -(depth - 0.07) * 0.5);
  const mesh = new THREE.Mesh(geo, ctx.materials.charcoalWovenFabric);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Helper: builds the sleek light-grey modern lounge armchair visible in Photo 3 (b58e5733.jpg!).
 */
function buildLightGreyLoungeArmchair(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();

  // Thin brushed-steel wireframe sled legs
  for (const sx of [-0.34, 0.34]) {
    const legF = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8)),
      ctx.materials.brushedSteel,
    );
    legF.position.set(sx, 0.18, 0.24);
    legF.rotation.x = 0.14;
    const legB = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8)),
      ctx.materials.brushedSteel,
    );
    legB.position.set(sx, 0.18, -0.24);
    legB.rotation.x = -0.14;
    const bar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.52, 8)),
      ctx.materials.brushedSteel,
    );
    bar.rotation.x = Math.PI / 2;
    bar.position.set(sx, 0.02, 0);
    g.add(legF, legB, bar);
  }

  // Deep contoured light-grey upholstered seat cushion + wrap-around curved arms & back
  const seat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.76, 0.16, 0.68)),
    ctx.materials.lightGreyFabric,
  );
  seat.position.set(0, 0.42, 0.02);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.76, 0.42, 0.14)),
    ctx.materials.lightGreyFabric,
  );
  back.position.set(0, 0.68, -0.27);
  back.rotation.x = -0.12;
  g.add(back);

  for (const sx of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 0.28, 0.64)),
      ctx.materials.lightGreyFabric,
    );
    arm.position.set(sx, 0.58, 0.0);
    g.add(arm);
  }

  return g;
}

function buildBigGLoungeAndNorthGallery(
  ctx: InteriorBuildContext,
  storeGroup: THREE.Group,
): void {
  const loungeGroup = new THREE.Group();
  loungeGroup.name = 'google-store-big-g-lounge';
  storeGroup.add(loungeGroup);

  // 1. GIANT ~3.15m BACKLIT GLOWING WHITE "G" ON EAST BIRCH WALL (X = -20.34, Z = -7.8)
  //    Aligned straight across from the Drum's East matte-black doorway portal (Photos 2 & 4!)
  const giantG = buildGiantBacklitWhiteG(ctx);
  giantG.position.set(-20.32, INTERIOR_FLOOR_Y + 2.55, -7.8);
  giantG.rotation.y = -Math.PI / 2; // Faces West (-X) into lounge & straight through Portal 2!
  loungeGroup.add(giantG);

  // 2. LOW DARK-CHARCOAL WOVEN BENCH COUCH DIRECTLY BENEATH THE GIANT "G" (Photo 4!)
  const benchBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.92, 0.08, 5.5)),
    ctx.materials.matteBlackMetal,
  );
  benchBase.position.set(-20.92, INTERIOR_FLOOR_Y + 0.04, -7.8);
  loungeGroup.add(benchBase);

  const benchDeck = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.06, 0.34, 5.75)),
    ctx.materials.charcoalWovenFabric,
  );
  benchDeck.position.set(-20.96, INTERIOR_FLOOR_Y + 0.25, -7.8);
  benchDeck.castShadow = true;
  benchDeck.receiveShadow = true;
  loungeGroup.add(benchDeck);

  // Twin thick dark-charcoal rectangular bolster backrests resting along East wall under G!
  for (const bz of [-9.25, -6.35]) {
    const bolster = buildCharcoalBolster(ctx, 1.72, 0.34, 0.34);
    bolster.rotation.y = Math.PI / 2;
    bolster.position.set(-20.66, INTERIOR_FLOOR_Y + 0.56, bz);
    loungeGroup.add(bolster);
  }
  addAABBCollider(ctx, 'store-g-bench', -20.96, -7.8, 1.12, 5.82, 0.78, 'store-seating');

  // 3. HUGE LOW DARK-CHARCOAL SQUARE/RECTANGULAR PLATFORM DAYBED COUCH IN CENTER (Photo 4!)
  //    Positioned at (-23.95, -7.8), leaving LOCATIONS['google-store'] (-24, -4.5) 1.85m clear!
  const dayW = 2.25;
  const dayL = 2.86;
  const dayPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(dayW - 0.26, 0.08, dayL - 0.26)),
    ctx.materials.matteBlackMetal,
  );
  dayPlinth.position.set(-23.95, INTERIOR_FLOOR_Y + 0.04, -7.8);
  loungeGroup.add(dayPlinth);

  const dayDeck = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(dayW, 0.34, dayL)),
    ctx.materials.charcoalWovenFabric,
  );
  dayDeck.position.set(-23.95, INTERIOR_FLOOR_Y + 0.25, -7.8);
  dayDeck.castShadow = true;
  dayDeck.receiveShadow = true;
  loungeGroup.add(dayDeck);

  // Two thick dark-charcoal bolster cushions resting atop the giant platform daybed (Photo 4!)
  for (const bz of [-8.65, -6.95]) {
    const dbBolster = buildCharcoalBolster(ctx, 0.96, 0.34, 0.36);
    dbBolster.position.set(-23.95, INTERIOR_FLOOR_Y + 0.56, bz);
    loungeGroup.add(dbBolster);
  }
  addAABBCollider(ctx, 'store-g-daybed', -23.95, -7.8, dayW + 0.08, dayL + 0.08, 0.76, 'store-seating');

  // 4. CLUSTERED ROUND DARK-CHARCOAL POUF OTTOMANS (Photo 4 — includes blue-topped pouf!)
  const blueTopMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#4c88c4', roughness: 0.85 }),
  );
  const poufDefs: Array<{ x: number; z: number; r: number; h: number; blueTop?: boolean }> = [
    { x: -21.95, z: -11.55, r: 0.34, h: 0.4 },
    { x: -23.45, z: -11.25, r: 0.38, h: 0.4, blueTop: true },
    { x: -25.15, z: -10.55, r: 0.34, h: 0.4 },
    { x: -24.25, z: -0.92, r: 0.32, h: 0.4 },
  ];
  poufDefs.forEach((pf, idx) => {
    const pouf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(pf.r, pf.r * 1.03, pf.h, 18)),
      ctx.materials.charcoalWovenFabric,
    );
    pouf.position.set(pf.x, INTERIOR_FLOOR_Y + pf.h * 0.5, pf.z);
    pouf.receiveShadow = true;
    loungeGroup.add(pouf);

    const topCap = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(pf.r * 0.94, pf.r * 0.98, 0.035, 18)),
      pf.blueTop ? blueTopMat : ctx.materials.charcoalWovenFabric,
    );
    topCap.position.set(pf.x, INTERIOR_FLOOR_Y + pf.h + 0.015, pf.z);
    loungeGroup.add(topCap);

    addCylinderCollider(ctx, `store-pouf-${idx}`, pf.x, pf.z, pf.r + 0.04, pf.h + 0.08, 'store-seating');
  });

  // 5. SLEEK LIGHT-GREY LOUNGE ARMCHAIR (Photo 3 b58e5733.jpg!)
  const armchair = buildLightGreyLoungeArmchair(ctx);
  armchair.position.set(-25.25, INTERIOR_FLOOR_Y, -1.55);
  armchair.rotation.y = -0.68; // Angled toward Portal 2 & Drum!
  loungeGroup.add(armchair);
  addCylinderCollider(ctx, 'store-lounge-armchair', -25.25, -1.55, 0.48, 0.9, 'store-seating');

  // 6. RECESSED DARK-FRAMED MEDIA SCREEN ("Talkshow / Podcasts / News") ON NORTH WALL (Photo 4!)
  const mediaGroup = new THREE.Group();
  mediaGroup.name = 'store-lounge-media-screen';
  mediaGroup.position.set(-24.0, INTERIOR_FLOOR_Y, -13.66);
  loungeGroup.add(mediaGroup);

  // Matte-black recessed architectural alcove frame
  const mediaFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.75, 2.55, 0.14)),
    ctx.materials.matteBlackMetal,
  );
  mediaFrame.position.set(0, 1.48, 0);
  mediaGroup.add(mediaFrame);

  const mediaTex = createLoungeMediaScreenTexture(ctx);
  const mediaMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: mediaTex,
      emissiveMap: mediaTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.72,
      roughness: 0.18,
    }),
  );
  ctx.emissives.push({ material: mediaMat, dayIntensity: 0.65, nightIntensity: 1.15 });

  const mediaScreen = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(3.52, 2.28)), mediaMat);
  mediaScreen.position.set(0, 1.48, 0.078);
  mediaGroup.add(mediaScreen);

  // 7. ANGELICA TRIMBLE-YANU'S "MAKA ONIYE (BREATHING EARTH)" FRAMED ART TRIPTYCH
  //    Mounted cleanly on North birch wall at X = -32.0, Z = -13.66 (facing South!)
  const artGroup = new THREE.Group();
  artGroup.name = 'art-maka-oniye-installation';
  artGroup.position.set(-32.0, INTERIOR_FLOOR_Y, -13.66);
  storeGroup.add(artGroup);

  const artBacking = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.45, 2.95, 0.05)),
    ctx.materials.corkWall,
  );
  artBacking.position.set(0, 2.15, 0.0);
  artGroup.add(artBacking);

  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 1.38;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.18, 1.56, 0.065)),
      ctx.materials.paleWhiteOak,
    );
    frame.position.set(px, 2.24, 0.055);
    frame.castShadow = true;
    artGroup.add(frame);

    const artTex = createMakaOniyePanelTexture(ctx, i);
    const canvasMesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(1.04, 1.42)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.72 })),
    );
    canvasMesh.position.set(px, 2.24, 0.092);
    artGroup.add(canvasMesh);

    const lampBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.036, 0.065)),
      ctx.materials.warmBrass,
    );
    lampBar.position.set(px, 3.14, 0.16);
    const lampGlow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.4, 0.015, 0.04)),
      ctx.materials.coveGlow,
    );
    lampGlow.position.set(px, 3.118, 0.16);
    artGroup.add(lampBar, lampGlow);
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
  artPlaque.position.set(0, 1.14, 0.065);
  artGroup.add(artPlaque);

  ctx.interactables.push({
    id: 'art-maka-oniye',
    kind: 'art',
    label: 'Maka Oniye (Breathing Earth)',
    subtitle: 'Angelica Trimble-Yanu · Oglála Lakȟóta Sioux Artist-in-Residence',
    promptText: 'Inspect Maka Oniye (Breathing Earth)',
    zone: 'google-store',
    position: [-32.0, INTERIOR_FLOOR_Y + 2.0, -13.25],
    mesh: artGroup,
    radius: 12,
    modalType: 'art-detail',
    payloadId: 'art-maka-oniye',
  });

  // 8. REGISTER 6 CLICKABLE SEATSPOTS IN THE BIG G LOUNGE (ALL ELEVATED AT INTERIOR_FLOOR_Y!)
  //    Preserves original IDs: `seat-store-lounge-1`, `seat-store-lounge-2`, `seat-store-pouf-1`!
  const storeSeats: Array<{
    id: string;
    label: string;
    x: number;
    z: number;
    lookAt: [number, number, number];
    standX: number;
    standZ: number;
    seatHeight: number;
  }> = [
    {
      id: 'seat-store-lounge-1',
      label: 'Big G Lounge Charcoal Bench (North)',
      x: -21.15,
      z: -9.15,
      lookAt: [-31.8, INTERIOR_FLOOR_Y + 1.8, -5.0],
      standX: -22.15,
      standZ: -9.15,
      seatHeight: 0.42,
    },
    {
      id: 'seat-store-lounge-2',
      label: 'Big G Lounge Charcoal Bench (South)',
      x: -21.15,
      z: -6.45,
      lookAt: [-31.8, INTERIOR_FLOOR_Y + 1.8, -5.0],
      standX: -22.15,
      standZ: -6.45,
      seatHeight: 0.42,
    },
    {
      id: 'seat-store-daybed-1',
      label: 'Big G Lounge Platform Daybed (Facing G)',
      x: -23.35,
      z: -7.8,
      lookAt: [-20.32, INTERIOR_FLOOR_Y + 2.55, -7.8],
      standX: -22.3,
      standZ: -7.8,
      seatHeight: 0.42,
    },
    {
      id: 'seat-store-daybed-2',
      label: 'Big G Lounge Platform Daybed (Facing Drum)',
      x: -24.55,
      z: -7.8,
      lookAt: [-31.8, INTERIOR_FLOOR_Y + 1.9, -4.2],
      standX: -25.65,
      standZ: -7.8,
      seatHeight: 0.42,
    },
    {
      id: 'seat-store-armchair',
      label: 'Google Store Light-Grey Lounge Armchair',
      x: -25.25,
      z: -1.55,
      lookAt: [-31.8, INTERIOR_FLOOR_Y + 1.9, -4.2],
      standX: -26.1,
      standZ: -2.25,
      seatHeight: 0.45,
    },
    {
      id: 'seat-store-pouf-1',
      label: 'Big G Lounge Charcoal Pouf Ottoman',
      x: -23.45,
      z: -11.25,
      lookAt: [-20.32, INTERIOR_FLOOR_Y + 2.55, -7.8],
      standX: -23.45,
      standZ: -10.2,
      seatHeight: 0.42,
    },
  ];

  for (const s of storeSeats) {
    ctx.seats.push({
      id: s.id,
      label: s.label,
      zone: 'google-store',
      position: [s.x, INTERIOR_FLOOR_Y + 0.04, s.z],
      lookAt: s.lookAt,
      standPosition: [s.standX, INTERIOR_FLOOR_Y, s.standZ],
      seatHeight: s.seatHeight,
    });

    const hitMesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.84, 0.48, 0.72)),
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
}

// ============================================================================
// PUBLIC BUILDER ENTRYPOINT
// ============================================================================

/**
 * Photo-accurate Google Store Mountain View (X:[-48,-20], Z:[-14,4], y = INTERIOR_FLOOR_Y = 0.98m):
 * - Warm wide-plank honey-oak hardwood floor, smooth white ceiling with recessed black slots & white track spots
 * - Smooth pale blonde birch architectural walls & south glass diagonal white steel brace struts
 * - Zone 1 (Left/Entry): Pale-oak rectangular Checkout & Display Island + L-shaped illuminated retail shelves
 * - Zone 2 (Centerpiece): Iconic Round Walk-In Wooden Cubby Drum crowned by 170 cantilevered radiating wood beams,
 *   TWO tall matte-black steel doorway portals, curved oak hardware ledges & backlit shadow-box cubbies
 * - Zone 3 (Back Lounge): Giant ~3.15m backlit glowing white "G", low charcoal woven bench + giant square platform
 *   daybed with bolsters, charcoal poufs, light-grey lounge armchair, recessed Talkshow/Podcasts/News media screen,
 *   and Angelica Trimble-Yanu's Maka Oniye (Breathing Earth) triptych!
 */
export function buildGoogleStore(ctx: InteriorBuildContext): void {
  const storeGroup = new THREE.Group();
  storeGroup.name = 'venue-google-store';
  ctx.root.add(storeGroup);

  // 1. Pale blonde birch architectural walls & south glass white steel columns/braces
  buildStoreArchitecturalShell(ctx, storeGroup);

  // 2. Zone 1 — Left/Entry Checkout Island & L-shaped illuminated pale-oak swag shelves
  buildCheckoutAndSwagZone(ctx, storeGroup);

  // 3. Zone 2 — Centerpiece Iconic Round Walk-In Wooden Cubby Drum + 2 Matte-Black Steel Portals
  buildWoodenCubbyDrum(ctx, storeGroup);

  // 4. Zone 3 — Inner/Back Big "G" Lounge, Charcoal Platform Daybed, Media Screen & Maka Oniye Art
  buildBigGLoungeAndNorthGallery(ctx, storeGroup);
}
