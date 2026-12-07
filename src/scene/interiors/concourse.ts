import * as THREE from 'three';
import { CONCOURSE_CEILING_Y, INTERIOR_FLOOR_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildPendantLight,
  createRng,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

/**
 * Generates backlit generative AI / digital art textures inspired by
 * Gradient Canvas (Refik Anadol, Casey Reas, Alexandra Daisy Ginsberg, Sasha Stiles).
 */
function createGradientCanvasArtTexture(
  ctx: InteriorBuildContext,
  variant: 0 | 1 | 2 | 3,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(768, 384);
  const rand = createRng(9100 + variant * 211);

  if (variant === 0) {
    // Fluid iridescent data pigment waves (Refik Anadol style)
    const bg = c.createLinearGradient(0, 0, 768, 384);
    bg.addColorStop(0, '#0a1126');
    bg.addColorStop(0.5, '#192a56');
    bg.addColorStop(1, '#2f1947');
    c.fillStyle = bg;
    c.fillRect(0, 0, 768, 384);

    const cols = ['#4285F4', '#38bdf8', '#c084fc', '#f472b6', '#fbbf24', '#34d399'];
    for (let i = 0; i < 42; i++) {
      c.strokeStyle = cols[i % cols.length];
      c.globalAlpha = 0.25 + rand() * 0.4;
      c.lineWidth = 3 + rand() * 11;
      const y0 = 40 + rand() * 304;
      c.beginPath();
      c.moveTo(-20, y0);
      c.bezierCurveTo(
        220,
        y0 + (rand() - 0.5) * 200,
        520,
        y0 + (rand() - 0.5) * 200,
        788,
        y0 + (rand() - 0.5) * 90,
      );
      c.stroke();
    }
    c.globalAlpha = 1;
  } else if (variant === 1) {
    // Generative algorithmic geometric fields (Casey Reas style)
    c.fillStyle = '#f6f2ea';
    c.fillRect(0, 0, 768, 384);
    const cols = ['#2563eb', '#dc2626', '#d97706', '#059669', '#1e293b'];
    for (let i = 0; i < 64; i++) {
      const cx = 60 + rand() * 648;
      const cy = 48 + rand() * 288;
      const r = 14 + rand() * 68;
      c.strokeStyle = cols[i % cols.length];
      c.globalAlpha = 0.35 + rand() * 0.4;
      c.lineWidth = 1.5 + rand() * 2.5;
      c.beginPath();
      c.arc(cx, cy, r, rand() * Math.PI, rand() * Math.PI * 2 + 1.2);
      c.stroke();
    }
    c.globalAlpha = 1;
  } else if (variant === 2) {
    // Pollinator Pathmaker generative California botanical mosaic (Ginsberg style)
    c.fillStyle = '#14261f';
    c.fillRect(0, 0, 768, 384);
    const cols = ['#f59e0b', '#fb7185', '#a78bfa', '#34d399', '#fde047', '#38bdf8'];
    for (let i = 0; i < 160; i++) {
      const x = 24 + rand() * 720;
      const y = 24 + rand() * 336;
      c.fillStyle = cols[i % cols.length];
      c.globalAlpha = 0.45 + rand() * 0.45;
      c.beginPath();
      c.ellipse(x, y, 6 + rand() * 22, 4 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  } else {
    // Kinetic poetic typography & chromatic prism ribbons (Sasha Stiles style)
    const bg = c.createLinearGradient(0, 0, 768, 384);
    bg.addColorStop(0, '#131624');
    bg.addColorStop(1, '#261d3a');
    c.fillStyle = bg;
    c.fillRect(0, 0, 768, 384);

    const phrases = [
      'SOLAR CANOPY · LIVING ARCHITECTURE',
      'GRADIENT CANVAS · MOUNTAIN VIEW',
      'LIGHT · CODE · COMMUNITY · EARTH',
      '1998 — 2026 · HUMAN + MACHINE POETRY',
    ];
    const ribbon = ['#60a5fa', '#f472b6', '#fbbf24', '#34d399'];
    phrases.forEach((p, idx) => {
      c.fillStyle = ribbon[idx % ribbon.length];
      c.globalAlpha = 0.82;
      c.font = '700 32px "Space Grotesk", sans-serif';
      c.fillText(p, 48 + idx * 14, 92 + idx * 72);
    });
    c.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createHistoryTimelineTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(1024, 512);
  c.fillStyle = '#faf7f2';
  c.fillRect(0, 0, 1024, 512);

  // Header strip with Google 4 colors
  const gCols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  gCols.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(i * 256, 0, 256, 10);
  });

  // Virtual Discovery badge
  c.fillStyle = '#e8f0fe';
  c.fillRect(42, 30, 260, 32);
  c.fillStyle = '#1967d2';
  c.font = '700 16px "Plus Jakarta Sans", sans-serif';
  c.fillText('VIRTUAL DISCOVERY EXPERIENCE', 54, 51);

  c.fillStyle = '#202124';
  c.font = '700 40px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  c.fillText('Google History Timeline · 1998 – 2026', 42, 108);

  // Horizontal timeline spine
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(56, 286);
  c.lineTo(968, 286);
  c.stroke();

  const milestones = [
    { yr: '1998', label: 'Menlo Park', sub: 'Search & 1st Doodle', col: '#4285F4' },
    { yr: '2004', label: 'Googleplex', sub: 'Gmail & Mountain View', col: '#EA4335' },
    { yr: '2008', label: 'Chrome & OS', sub: 'Chrome + Android 1.0', col: '#FBBC04' },
    { yr: '2016', label: 'AlphaGo', sub: 'DeepMind & Pixel 1', col: '#34A853' },
    { yr: '2017', label: 'Transformer', sub: 'Attention Paper', col: '#4285F4' },
    { yr: '2023', label: 'Gradient', sub: 'Canopy & Gemini 1.0', col: '#EA4335' },
    { yr: '2026', label: 'Gemini & Q', sub: 'Omni + Willow Quantum', col: '#34A853' },
  ];

  milestones.forEach((m, i) => {
    const x = 86 + i * 142;
    const up = i % 2 === 0;
    c.strokeStyle = m.col;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, 286);
    c.lineTo(x, up ? 216 : 356);
    c.stroke();

    c.fillStyle = m.col;
    c.beginPath();
    c.arc(x, 286, 13, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x, 286, 5, 0, Math.PI * 2);
    c.fill();

    c.textAlign = 'center';
    c.fillStyle = m.col;
    c.font = '700 22px "Space Grotesk", sans-serif';
    c.fillText(m.yr, x, up ? 168 : 386);
    c.fillStyle = '#202124';
    c.font = '700 17px Inter, sans-serif';
    c.fillText(m.label, x, up ? 192 : 410);
    c.fillStyle = '#5f6368';
    c.font = '500 13px Inter, sans-serif';
    c.fillText(m.sub, x, up ? 210 : 428);
  });

  c.textAlign = 'center';
  c.fillStyle = '#1967d2';
  c.font = '600 18px Inter, sans-serif';
  c.fillText('Click or press E to explore all 17 interactive milestones', 512, 482);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createDoodlesArchiveTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(1024, 512);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 1024, 512);

  const gCols = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
  gCols.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(i * 256, 0, 256, 10);
  });

  c.fillStyle = '#fef7e0';
  c.fillRect(42, 26, 260, 30);
  c.fillStyle = '#b06000';
  c.font = '700 15px "Plus Jakarta Sans", sans-serif';
  c.fillText('VIRTUAL DISCOVERY EXPERIENCE', 54, 46);

  c.fillStyle = '#202124';
  c.font = '700 36px "Space Grotesk", sans-serif';
  c.fillText('Iconic Google Doodles Archive', 42, 98);

  const doodles = [
    { yr: '1998', name: 'Burning Man', bg: '#fdf3dc', fg: '#d97706' },
    { yr: '2010', name: 'PAC-MAN 30th', bg: '#0f172a', fg: '#facc15' },
    { yr: '2011', name: 'Les Paul Guitar', bg: '#fef2f2', fg: '#dc2626' },
    { yr: '2011', name: 'Freddie Mercury', bg: '#fffbeb', fg: '#ea580c' },
    { yr: '2012', name: 'Robert Moog', bg: '#1e293b', fg: '#38bdf8' },
    { yr: '2017', name: 'Birth of Hip Hop', bg: '#ecfdf5', fg: '#059669' },
    { yr: '2019', name: 'AI J.S. Bach', bg: '#f5f3ff', fg: '#7c3aed' },
    { yr: '2021', name: 'Champion Island', bg: '#eff6ff', fg: '#2563eb' },
  ];

  doodles.forEach((d, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = 42 + col * 240;
    const y = 126 + row * 172;

    c.fillStyle = d.bg;
    c.fillRect(x, y, 220, 152);
    c.strokeStyle = '#e2e8f0';
    c.lineWidth = 2;
    c.strokeRect(x, y, 220, 152);

    // Colorful graphic motif inside each mini doodle card
    c.fillStyle = d.fg;
    c.beginPath();
    c.arc(x + 110, y + 60, 28, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = '700 18px "Space Grotesk", sans-serif';
    c.textAlign = 'center';
    c.fillText(d.yr, x + 110, y + 66);

    c.fillStyle = d.bg === '#0f172a' || d.bg === '#1e293b' ? '#f8fafc' : '#202124';
    c.font = '700 18px Inter, sans-serif';
    c.fillText(d.name, x + 110, y + 124);
  });

  c.textAlign = 'center';
  c.fillStyle = '#5f6368';
  c.font = '600 17px Inter, sans-serif';
  c.fillText('Click or press E to launch the Interactive Doodles Archive', 512, 492);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Draws a live animated frame of the pixelated Chrome T-Rex Dino Runner onto the
 * 3D arcade cabinet CanvasTexture!
 */
function drawDinoArcadeFrame(c: CanvasRenderingContext2D, elapsed: number): void {
  const W = 512;
  const H = 320;
  const isNight = Math.floor(elapsed / 12) % 2 === 1;
  const bg = isNight ? '#1b1d21' : '#f7f7f7';
  const fg = isNight ? '#e8eaed' : '#535353';

  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Header & live animated score
  const score = String(Math.floor(elapsed * 14) % 99999).padStart(5, '0');
  c.fillStyle = fg;
  c.font = '700 20px monospace';
  c.textAlign = 'left';
  c.fillText('CHROME DINO ARCADE', 20, 32);
  c.textAlign = 'right';
  c.fillText(`HI 01998  ${score}`, W - 20, 32);

  // Horizon desert ground line + scrolling pebbles
  const groundY = 252;
  c.fillRect(0, groundY, W, 3);
  const scroll = (elapsed * 190) % W;
  for (let i = 0; i < 16; i++) {
    const px = ((i * 58 - scroll) % W + W) % W;
    c.fillRect(px, groundY + 8 + (i % 3) * 5, 10 + (i % 2) * 8, 3);
  }

  // Drifting pixel clouds
  for (let cl = 0; cl < 3; cl++) {
    const cx = (((cl * 190 + 90) - elapsed * 32) % (W + 80) + (W + 80)) % (W + 80) - 40;
    const cy = 78 + cl * 24;
    c.globalAlpha = 0.42;
    c.fillRect(cx, cy, 42, 10);
    c.fillRect(cx + 10, cy - 8, 24, 8);
    c.globalAlpha = 1;
  }

  // Approaching pixel cactus + auto-jump physics for the running T-Rex
  const cactusX = (((W + 60) - ((elapsed * 210) % (W + 120))));
  const dinoX = 86;
  const dist = cactusX - dinoX;
  let jumpH = 0;
  if (dist > -45 && dist < 115) {
    const u = (dist + 45) / 160;
    jumpH = Math.sin(u * Math.PI) * 84;
  }

  // Draw Pixel T-Rex
  const dy = groundY - 52 - jumpH;
  c.fillStyle = fg;
  // Head
  c.fillRect(dinoX + 18, dy, 26, 20);
  c.fillRect(dinoX + 34, dy + 14, 14, 6);
  // Eye cutout
  c.fillStyle = bg;
  c.fillRect(dinoX + 24, dy + 4, 4, 4);
  // Torso & tail
  c.fillStyle = fg;
  c.fillRect(dinoX + 8, dy + 18, 22, 22);
  c.fillRect(dinoX, dy + 22, 10, 14);
  c.fillRect(dinoX - 6, dy + 18, 8, 10);
  // Tiny arms
  c.fillRect(dinoX + 30, dy + 24, 8, 4);
  // Alternating running legs
  const legStep = Math.floor(elapsed * 12) % 2;
  if (jumpH > 4) {
    c.fillRect(dinoX + 10, dy + 40, 6, 10);
    c.fillRect(dinoX + 22, dy + 40, 6, 10);
  } else if (legStep === 0) {
    c.fillRect(dinoX + 10, dy + 40, 6, 12);
    c.fillRect(dinoX + 22, dy + 40, 6, 6);
  } else {
    c.fillRect(dinoX + 10, dy + 40, 6, 6);
    c.fillRect(dinoX + 22, dy + 40, 6, 12);
  }

  // Draw Pixel Cactus
  c.fillRect(cactusX, groundY - 44, 12, 44);
  c.fillRect(cactusX - 10, groundY - 32, 10, 8);
  c.fillRect(cactusX - 10, groundY - 42, 6, 16);
  c.fillRect(cactusX + 12, groundY - 26, 10, 8);
  c.fillRect(cactusX + 16, groundY - 38, 6, 18);

  // Prompt bar
  c.fillStyle = '#4285F4';
  c.fillRect(0, H - 30, W, 30);
  c.fillStyle = '#ffffff';
  c.font = '700 15px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.fillText('CLICK OR PRESS [E] TO PLAY CHROME DINO RUNNER', W / 2, H - 10);
}

/**
 * Helper to create the signature frosted-glass & oak "VIRTUAL DISCOVERY" pod backdrop shell.
 */
function buildVirtualDiscoveryPodShell(
  ctx: InteriorBuildContext,
  width: number,
  title: string,
  subtitle: string,
  accentColor: string,
): THREE.Group {
  const pod = new THREE.Group();

  // Fluted warm oak floor plinth
  const plinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(width, 0.14, 1.38)),
    ctx.materials.blondeOak,
  );
  plinth.position.y = 0.07;
  plinth.receiveShadow = true;
  pod.add(plinth);

  // Subtle illuminated LED edge strip along front of plinth
  const edgeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color(accentColor),
      emissiveIntensity: 0.7,
      roughness: 0.2,
    }),
  );
  ctx.emissives.push({ material: edgeMat, dayIntensity: 0.45, nightIntensity: 1.55 });
  const ledEdge = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(width - 0.1, 0.03, 0.03)),
    edgeMat,
  );
  ledEdge.position.set(0, 0.04, 0.7);
  pod.add(ledEdge);

  // Twin side frosted-glass architectural wings framed in slim bronze
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.055, 2.75, 1.24)),
      ctx.materials.glassFrosted,
    );
    wing.position.set(sx * (width * 0.5 - 0.04), 1.52, -0.02);
    pod.add(wing);

    const post = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.075, 2.86, 0.075)),
      ctx.materials.matteBlackMetal,
    );
    post.position.set(sx * (width * 0.5 - 0.04), 1.56, 0.6);
    pod.add(post);
  }

  // Overhead architectural header clearly badged "VIRTUAL DISCOVERY"
  const headerTex = ctx.textures.createSignageTexture({
    title,
    subtitle,
    badge: 'Virtual Discovery Experience',
    bgColor: '#f7f5f0',
    textColor: '#202124',
    accentColor,
    googleDots: true,
    width: 1024,
    height: 256,
  });
  const headerBox = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(width, 0.56, 0.16)),
    ctx.materials.blondeOak,
  );
  headerBox.position.set(0, 2.98, 0.52);
  pod.add(headerBox);

  const headerFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(width - 0.14, 0.46)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: headerTex, roughness: 0.4 })),
  );
  headerFace.position.set(0, 2.98, 0.606);
  pod.add(headerFace);

  return pod;
}

/**
 * Builds the adorable sculpted 3D green Android Bot (#3DDC84) with articulated waving arm!
 */
function buildSculptedAndroidBot(ctx: InteriorBuildContext): {
  root: THREE.Group;
  rightArm: THREE.Group;
} {
  const root = new THREE.Group();

  const botMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3DDC84',
      roughness: 0.28,
      metalness: 0.08,
    }),
  );
  const eyeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.5,
      roughness: 0.1,
    }),
  );

  // Legs
  for (const lx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CapsuleGeometry(0.058, 0.16, 8, 12)),
      botMat,
    );
    leg.position.set(lx, 0.15, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  // Torso cylinder with softly rounded bottom
  const torso = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 24)),
    botMat,
  );
  torso.position.y = 0.46;
  torso.castShadow = true;
  root.add(torso);

  const bottomCap = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.26, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
    botMat,
  );
  bottomCap.scale.y = 0.35;
  bottomCap.position.y = 0.25;
  root.add(bottomCap);

  // Domed hemispherical Android head
  const head = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.258, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    botMat,
  );
  head.position.y = 0.7;
  head.castShadow = true;
  root.add(head);

  // Glossy white eyes
  for (const ex of [-0.095, 0.095]) {
    const eye = new THREE.Mesh(ctx.registry.trackGeo(new THREE.SphereGeometry(0.028, 12, 10)), eyeMat);
    eye.position.set(ex, 0.82, 0.22);
    root.add(eye);
  }

  // Iconic twin angled antennae
  for (const ax of [-1, 1]) {
    const ant = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CapsuleGeometry(0.014, 0.12, 6, 8)),
      botMat,
    );
    ant.position.set(ax * 0.13, 0.98, 0);
    ant.rotation.z = -ax * 0.45;
    root.add(ant);
  }

  // Left static arm
  const leftArm = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CapsuleGeometry(0.056, 0.26, 8, 12)),
    botMat,
  );
  leftArm.position.set(-0.34, 0.48, 0);
  leftArm.castShadow = true;
  root.add(leftArm);

  // Right articulated waving arm (pivoted at shoulder!)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 0.61, 0);
  const rArmMesh = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CapsuleGeometry(0.056, 0.26, 8, 12)),
    botMat,
  );
  rArmMesh.position.y = -0.13;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);
  root.add(rightArm);

  return { root, rightArm };
}

/**
 * Builds the luminous Gradient Canvas Concourse (Z:[-20,-14], X:[-48,42])
 * with backlit digital art panels, Visitor Welcome Desk, gallery benches,
 * and 5 modern glass-and-timber Virtual Discovery Experience pods!
 */
export function buildConcourseAndDiscovery(ctx: InteriorBuildContext): void {
  const concGroup = new THREE.Group();
  concGroup.name = 'venue-gradient-canvas-concourse';
  ctx.root.add(concGroup);

  // =========================================================================
  // 1. BACKLIT "GRADIENT CANVAS" DIGITAL ART GALLERY PANELS (Z = -19.64, high gallery rail)
  // =========================================================================
  const artPanels: Array<{ x: number; title: string; artist: string; variant: 0 | 1 | 2 | 3 }> = [
    { x: -33.5, title: 'Machine Hallucinations', artist: 'Refik Anadol · Gradient Canvas', variant: 0 },
    { x: -12.5, title: 'Process Algorithmic Fields', artist: 'Casey Reas · Gradient Canvas', variant: 1 },
    { x: 9.5, title: 'Pollinator Pathmaker', artist: 'Alexandra Daisy Ginsberg · Gradient Canvas', variant: 2 },
    { x: 29.5, title: 'Technelegy Poetic Streams', artist: 'Sasha Stiles · Gradient Canvas', variant: 3 },
  ];

  const gradientCanvasGallery = new THREE.Group();
  gradientCanvasGallery.name = 'art-gradient-canvas-gallery';
  concGroup.add(gradientCanvasGallery);

  for (const ap of artPanels) {
    const panel = new THREE.Group();
    panel.position.set(ap.x, INTERIOR_FLOOR_Y + 5.45, -19.64);
    gradientCanvasGallery.add(panel);

    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(5.6, 2.95, 0.14)),
      ctx.materials.champagneAluminum,
    );
    panel.add(frame);

    const artTex = createGradientCanvasArtTexture(ctx, ap.variant);
    const artMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: artTex,
        emissiveMap: artTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.46,
        roughness: 0.28,
      }),
    );
    ctx.emissives.push({ material: artMat, dayIntensity: 0.36, nightIntensity: 0.95 });

    const canvasMesh = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(5.36, 2.7)), artMat);
    canvasMesh.position.z = 0.08;
    panel.add(canvasMesh);

    // Subtle museum label below each panel
    const lblTex = ctx.textures.createSignageTexture({
      title: ap.title,
      subtitle: ap.artist,
      badge: 'Gradient Canvas · Permanent Digital Exhibition',
      bgColor: '#1b1f26',
      textColor: '#ffffff',
      accentColor: '#4285F4',
      width: 1024,
      height: 192,
    });
    const lbl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(2.6, 0.48)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.45 })),
    );
    lbl.position.set(0, -1.84, 0.06);
    panel.add(lbl);
  }

  ctx.interactables.push({
    id: 'art-gradient-canvas',
    kind: 'art',
    label: 'Gradient Canvas Digital Exhibition',
    subtitle: 'Refik Anadol · Casey Reas · Alexandra Daisy Ginsberg · Sasha Stiles',
    promptText: 'Explore Gradient Canvas Digital Art',
    zone: 'entrance',
    position: [9.5, INTERIOR_FLOOR_Y + 4.2, -19.0],
    mesh: gradientCanvasGallery,
    radius: 20,
    modalType: 'art-detail',
    payloadId: 'art-gradient-canvas',
  });

  // =========================================================================
  // 2. VISITOR INFORMATION WELCOME DESK (X = -13.0, Z = -18.7)
  // =========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.name = 'concourse-welcome-desk';
  deskGroup.position.set(-13.0, INTERIOR_FLOOR_Y, -18.7);
  concGroup.add(deskGroup);

  const deskBody = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.2, 0.98, 1.05)),
    ctx.materials.travertine,
  );
  deskBody.position.y = 0.49;
  deskBody.castShadow = true;
  deskGroup.add(deskBody);

  const deskFlute = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.0, 0.78, 0.08)),
    ctx.materials.flutedOak,
  );
  deskFlute.position.set(0, 0.44, 0.53);
  deskGroup.add(deskFlute);

  // Miniature 3D architectural scale model of Gradient Canopy under glass display case!
  const modelPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.3, 0.08, 0.76)),
    ctx.materials.blondeOak,
  );
  modelPlinth.position.set(0, 1.02, 0);
  deskGroup.add(modelPlinth);

  const miniRoof = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.18, 0.36, 0.14, 6)),
    ctx.materials.brushedSteel,
  );
  miniRoof.scale.set(2.1, 1, 1.25);
  miniRoof.position.set(-0.08, 1.13, -0.04);
  deskGroup.add(miniRoof);

  const miniOrb = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.IcosahedronGeometry(0.065, 1)),
    ctx.materials.chalkPlaster,
  );
  miniOrb.position.set(0.36, 1.12, 0.12);
  deskGroup.add(miniOrb);

  const modelCase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.32, 0.34, 0.78)),
    ctx.materials.glassClear,
  );
  modelCase.position.set(0, 1.22, 0);
  deskGroup.add(modelCase);

  const welcomeTex = ctx.textures.createSignageTexture({
    title: 'Visitor Information',
    subtitle: '2000 N. Shoreline Blvd · Free Public Access · Maps & Discovery Log',
    badge: 'Google Visitor Experience',
    bgColor: '#f7f5f0',
    textColor: '#202124',
    accentColor: '#4285F4',
    googleDots: true,
    width: 1024,
    height: 256,
  });
  const welcomeBoard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(2.6, 0.65)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: welcomeTex, roughness: 0.45 })),
  );
  welcomeBoard.position.set(0, 2.35, -0.78);
  deskGroup.add(welcomeBoard);

  addAABBCollider(ctx, 'concourse-welcome-desk', -13.0, -18.7, 3.3, 1.2, 1.5, 'concourse-desk');
  ctx.interactables.push({
    id: 'concourse-welcome-desk',
    kind: 'info-kiosk',
    label: 'Visitor Information Desk',
    subtitle: 'View your campus discovery progress, architectural guide & map',
    promptText: 'Open Visitor Discovery Log & Guide',
    zone: 'entrance',
    position: [-13.0, INTERIOR_FLOOR_Y + 1.2, -18.1],
    mesh: deskGroup,
    radius: 10,
    modalType: 'discovery-log',
    payloadId: 'discovery',
  });

  // =========================================================================
  // 3. POD 1 — PLAYABLE CHROME DINOSAUR ARCADE CONSOLE (X = -41.0, Z = -18.85)
  // =========================================================================
  const dinoGroup = new THREE.Group();
  dinoGroup.name = 'discovery-pod-chrome-dino';
  dinoGroup.position.set(-41.0, INTERIOR_FLOOR_Y, -18.85);
  concGroup.add(dinoGroup);

  dinoGroup.add(
    buildVirtualDiscoveryPodShell(
      ctx,
      2.8,
      'Chrome Dino Arcade',
      'Playable 60fps Offline T-Rex Runner',
      '#34A853',
    ),
  );

  // Sculpted oak & matte-black retro-modern upright arcade cabinet
  const cabBody = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.12, 1.98, 0.78)),
    ctx.materials.blondeOak,
  );
  cabBody.position.set(0, 1.13, -0.08);
  cabBody.castShadow = true;
  dinoGroup.add(cabBody);

  const cabDeck = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.14, 0.14, 0.46)),
    ctx.materials.matteBlackMetal,
  );
  cabDeck.position.set(0, 1.06, 0.36);
  cabDeck.rotation.x = 0.14;
  dinoGroup.add(cabDeck);

  // Tactile arcade Jump & Duck buttons + joystick
  const btnJump = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.035, 14)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#34A853', roughness: 0.3 })),
  );
  btnJump.position.set(0.22, 1.14, 0.42);
  const btnDuck = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.035, 14)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#4285F4', roughness: 0.3 })),
  );
  btnDuck.position.set(0.38, 1.14, 0.38);
  const joyStick = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8)),
    ctx.materials.brushedSteel,
  );
  joyStick.position.set(-0.26, 1.17, 0.4);
  const joyBall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.038, 12, 10)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#EA4335', roughness: 0.25 })),
  );
  joyBall.position.set(-0.26, 1.23, 0.4);
  dinoGroup.add(btnJump, btnDuck, joyStick, joyBall);

  // Live animated pixel Chrome Dino CanvasTexture screen!
  const [dinoCanvas, dinoCtx] = makeCanvas2D(512, 320);
  const dinoTex = new THREE.CanvasTexture(dinoCanvas);
  dinoTex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(dinoTex);

  const dinoScreenMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: dinoTex,
      emissiveMap: dinoTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.18,
    }),
  );
  const dinoScreen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.96, 0.6)),
    dinoScreenMat,
  );
  dinoScreen.position.set(0, 1.56, 0.32);
  dinoScreen.rotation.x = -0.14;
  dinoScreen.userData.noMerge = true;
  dinoGroup.add(dinoScreen);

  drawDinoArcadeFrame(dinoCtx, 0);
  dinoTex.needsUpdate = true;

  let dinoAccum = 0;
  ctx.updatables.push((dt, elapsed, state) => {
    // Only redraw & upload arcade canvas texture when visitor is near the concourse pod
    const dx = state.cameraPosition.x - -41.0;
    const dz = state.cameraPosition.z - -18.1;
    if (dx * dx + dz * dz > 24 * 24) return;
    dinoAccum += dt;
    if (dinoAccum >= 0.12) {
      dinoAccum = 0;
      drawDinoArcadeFrame(dinoCtx, elapsed);
      dinoTex.needsUpdate = true;
    }
  });

  addAABBCollider(ctx, 'discovery-dino-pod', -41.0, -18.85, 2.86, 1.45, 2.9, 'discovery-pod');
  ctx.interactables.push({
    id: 'discovery-chrome-dino',
    kind: 'info-kiosk',
    label: 'Playable Chrome Dino Arcade',
    subtitle: 'Virtual Discovery · Play the classic offline T-Rex runner',
    promptText: 'Play Chrome Dinosaur Arcade',
    zone: 'entrance',
    position: [-41.0, INTERIOR_FLOOR_Y + 1.45, -18.1],
    mesh: dinoGroup,
    radius: 10,
    modalType: 'chrome-dino',
    payloadId: 'dino',
  });

  // =========================================================================
  // 4. POD 2 — SIMULATED GEMINI LIVE DEMO POD (X = -22.5, Z = -18.85)
  // Features a softly glowing iridescent prism ring & floating 4-point Gemini star!
  // =========================================================================
  const geminiGroup = new THREE.Group();
  geminiGroup.name = 'discovery-pod-gemini-live';
  geminiGroup.position.set(-22.5, INTERIOR_FLOOR_Y, -18.85);
  concGroup.add(geminiGroup);

  geminiGroup.add(
    buildVirtualDiscoveryPodShell(
      ctx,
      3.0,
      'Gemini Live Demo Pod',
      'Simulated Offline AI Campus Guide',
      '#4285F4',
    ),
  );

  // Sculptural fluted oak & glass conversation pedestal
  const gemPed = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.56, 0.64, 0.96, 24)),
    ctx.materials.flutedOak,
  );
  gemPed.position.set(0, 0.62, 0.04);
  gemPed.castShadow = true;
  geminiGroup.add(gemPed);

  // Softly glowing iridescent Gemini Prism Ring (animated in update()!)
  const prismRingMat = ctx.registry.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#a5b4fc',
      emissive: new THREE.Color('#4f7cff'),
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.25,
      iridescence: 1.0,
      iridescenceIOR: 1.45,
      clearcoat: 1.0,
    }),
  );
  ctx.emissives.push({ material: prismRingMat, dayIntensity: 0.72, nightIntensity: 1.85 });

  const outerPrismRing = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(0.46, 0.036, 16, 48)),
    prismRingMat,
  );
  outerPrismRing.position.set(0, 1.72, -0.05);
  outerPrismRing.userData.noMerge = true;
  geminiGroup.add(outerPrismRing);

  const innerPrismRing = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(0.32, 0.022, 12, 36)),
    prismRingMat,
  );
  innerPrismRing.position.set(0, 1.72, -0.05);
  innerPrismRing.userData.noMerge = true;
  geminiGroup.add(innerPrismRing);

  // Floating sculptural 4-point Gemini Spark crystal at ring center
  const gemSpark = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.OctahedronGeometry(0.16, 0)),
    ctx.registry.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e0e7ff',
        emissive: new THREE.Color('#818cf8'),
        emissiveIntensity: 1.15,
        roughness: 0.08,
        metalness: 0.15,
        iridescence: 1.0,
      }),
    ),
  );
  gemSpark.scale.set(0.75, 1.25, 0.75);
  gemSpark.position.set(0, 1.72, -0.05);
  gemSpark.userData.noMerge = true;
  geminiGroup.add(gemSpark);

  // Tilted dark-glass Gemini Live touch panel on pedestal
  const gemTex = ctx.textures.createSignageTexture({
    title: 'Ask Gemini Live',
    subtitle: 'Simulated Offline Demo · Architecture, Art & Store Guide',
    badge: 'Virtual Discovery',
    bgColor: '#0f1629',
    textColor: '#ffffff',
    accentColor: '#818cf8',
    width: 512,
    height: 320,
  });
  const gemConsole = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.76, 0.46, 0.04)),
    ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: gemTex,
        emissiveMap: gemTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.55,
        roughness: 0.18,
      }),
    ),
  );
  gemConsole.position.set(0, 1.14, 0.34);
  gemConsole.rotation.x = -0.62;
  geminiGroup.add(gemConsole);

  // Gentle iridescent breathing + orbital motion for Gemini prism rings
  const gemColorA = new THREE.Color('#4285F4');
  const gemColorB = new THREE.Color('#a855f7');
  const gemColorC = new THREE.Color('#22d3ee');
  const gemTmpColor = new THREE.Color();
  ctx.updatables.push((_, elapsed) => {
    outerPrismRing.rotation.y = elapsed * 0.55;
    outerPrismRing.rotation.x = Math.sin(elapsed * 0.7) * 0.22;
    innerPrismRing.rotation.y = -elapsed * 0.85;
    innerPrismRing.rotation.z = Math.cos(elapsed * 0.9) * 0.35;
    gemSpark.position.y = 1.72 + Math.sin(elapsed * 2.1) * 0.06;
    gemSpark.rotation.y = elapsed * 1.1;

    const phase = (Math.sin(elapsed * 0.8) + 1) * 0.5;
    if (phase < 0.5) {
      gemTmpColor.lerpColors(gemColorA, gemColorB, phase * 2);
    } else {
      gemTmpColor.lerpColors(gemColorB, gemColorC, (phase - 0.5) * 2);
    }
    prismRingMat.emissive.copy(gemTmpColor);
  });

  addAABBCollider(ctx, 'discovery-gemini-pod', -22.5, -18.85, 3.06, 1.45, 2.9, 'discovery-pod');
  ctx.interactables.push({
    id: 'discovery-gemini-live',
    kind: 'info-kiosk',
    label: 'Simulated Gemini Live Demo Pod',
    subtitle: 'Virtual Discovery · Ask questions about Gradient Canopy & Public Art',
    promptText: 'Launch Simulated Gemini Live Demo',
    zone: 'entrance',
    position: [-22.5, INTERIOR_FLOOR_Y + 1.5, -18.1],
    mesh: geminiGroup,
    radius: 10,
    modalType: 'gemini-demo',
    payloadId: 'gemini',
  });

  // =========================================================================
  // 5. POD 3 — GOOGLE HISTORY TIMELINE WALL (1998–2026) (X = -2.0, Z = -19.15)
  // Exact match to SITE_ANCHORS.historyTimelineWall!
  // =========================================================================
  const historyGroup = new THREE.Group();
  historyGroup.name = 'discovery-pod-google-history';
  historyGroup.position.set(-2.0, INTERIOR_FLOOR_Y, -19.0);
  concGroup.add(historyGroup);

  historyGroup.add(
    buildVirtualDiscoveryPodShell(
      ctx,
      6.4,
      'Google History Timeline (1998–2026)',
      'From the Menlo Park Garage to Gradient Canopy & Quantum AI',
      '#EA4335',
    ),
  );

  const histTex = createHistoryTimelineTexture(ctx);
  const histMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: histTex,
      emissiveMap: histTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.38,
      roughness: 0.28,
    }),
  );
  ctx.emissives.push({ material: histMat, dayIntensity: 0.32, nightIntensity: 0.85 });

  const histWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(5.9, 2.32, 0.14)),
    ctx.materials.blondeOak,
  );
  histWall.position.set(0, 1.48, -0.45);
  historyGroup.add(histWall);

  const histFace = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(5.74, 2.18)), histMat);
  histFace.position.set(0, 1.48, -0.37);
  historyGroup.add(histFace);

  // Sleek interactive oak & glass touch rail in front of timeline
  const histRail = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.8, 0.08, 0.34)),
    ctx.materials.warmOak,
  );
  histRail.position.set(0, 0.94, 0.25);
  histRail.rotation.x = -0.2;
  historyGroup.add(histRail);

  addAABBCollider(ctx, 'discovery-history-wall', -2.0, -19.0, 6.45, 1.45, 2.9, 'discovery-pod');
  ctx.interactables.push({
    id: 'discovery-google-history',
    kind: 'history-wall',
    label: 'Google History Timeline (1998–2026)',
    subtitle: 'Virtual Discovery · Interactive 17-milestone exhibition',
    promptText: 'Explore Google History Timeline (1998–2026)',
    zone: 'entrance',
    position: [-2.0, INTERIOR_FLOOR_Y + 1.5, -18.2],
    mesh: historyGroup,
    radius: 12,
    modalType: 'google-history',
    payloadId: 'history',
  });

  // =========================================================================
  // 6. POD 4 — GOOGLE DOODLES INTERACTIVE ARCHIVE KIOSK (X = 21.5, Z = -19.0)
  // Exact match to SITE_ANCHORS.doodleGalleryWall!
  // =========================================================================
  const doodlesGroup = new THREE.Group();
  doodlesGroup.name = 'discovery-pod-doodles';
  doodlesGroup.position.set(21.5, INTERIOR_FLOOR_Y, -19.0);
  concGroup.add(doodlesGroup);

  doodlesGroup.add(
    buildVirtualDiscoveryPodShell(
      ctx,
      5.4,
      'Google Doodles Archive',
      '8 Iconic Interactive Doodles · 1998 Burning Man to Champion Island',
      '#FBBC04',
    ),
  );

  const doodTex = createDoodlesArchiveTexture(ctx);
  const doodMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      map: doodTex,
      emissiveMap: doodTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.4,
      roughness: 0.26,
    }),
  );
  ctx.emissives.push({ material: doodMat, dayIntensity: 0.34, nightIntensity: 0.88 });

  const doodBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.95, 2.28, 0.14)),
    ctx.materials.blondeOak,
  );
  doodBack.position.set(0, 1.46, -0.45);
  doodlesGroup.add(doodBack);

  const doodFace = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(4.8, 2.14)), doodMat);
  doodFace.position.set(0, 1.46, -0.37);
  doodlesGroup.add(doodFace);

  // Front angled touch console for browsing Doodles
  const doodConsoleBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.4, 0.88, 0.44)),
    ctx.materials.flutedOak,
  );
  doodConsoleBase.position.set(0, 0.56, 0.24);
  doodlesGroup.add(doodConsoleBase);

  addAABBCollider(ctx, 'discovery-doodles-kiosk', 21.5, -19.0, 5.45, 1.45, 2.9, 'discovery-pod');
  ctx.interactables.push({
    id: 'discovery-google-doodles',
    kind: 'doodle-gallery',
    label: 'Google Doodles Interactive Archive',
    subtitle: 'Virtual Discovery · Browse 8 beloved historical Doodles',
    promptText: 'Explore Google Doodles Archive',
    zone: 'entrance',
    position: [21.5, INTERIOR_FLOOR_Y + 1.45, -18.2],
    mesh: doodlesGroup,
    radius: 12,
    modalType: 'doodle-gallery',
    payloadId: 'doodles',
  });

  // =========================================================================
  // 7. POD 5 — ANDROID MASCOT SHOWCASE DISPLAY (X = 36.8, Z = -18.85)
  // Cute sculpted 3D green Android Bot on a sleek museum glass plinth!
  // =========================================================================
  const androidGroup = new THREE.Group();
  androidGroup.name = 'discovery-pod-android-mascot';
  androidGroup.position.set(36.8, INTERIOR_FLOOR_Y, -18.85);
  concGroup.add(androidGroup);

  androidGroup.add(
    buildVirtualDiscoveryPodShell(
      ctx,
      2.9,
      'Android Mascot Showcase',
      'Customize Bugdroid & Explore Android Version Statues',
      '#3DDC84',
    ),
  );

  // Sleek circular fluted-oak pedestal + illuminated glowing plinth ring
  const botPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.58, 0.64, 0.92, 24)),
    ctx.materials.flutedOak,
  );
  botPlinth.position.set(0, 0.6, 0.02);
  botPlinth.castShadow = true;
  androidGroup.add(botPlinth);

  const botRing = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(0.55, 0.02, 10, 32)),
    ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#a7f3d0',
        emissive: new THREE.Color('#3DDC84'),
        emissiveIntensity: 0.9,
      }),
    ),
  );
  botRing.rotation.x = Math.PI / 2;
  botRing.position.set(0, 1.07, 0.02);
  androidGroup.add(botRing);

  // Cute sculpted 3D green Android Bot turning gently & waving!
  const bot = buildSculptedAndroidBot(ctx);
  bot.root.position.set(0, 1.09, 0.02);
  bot.root.userData.noMerge = true;
  androidGroup.add(bot.root);

  // Crystal glass museum vitrine enclosing the Android Bot
  const vitrine = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 1.32, 24)),
    ctx.materials.glassClear,
  );
  vitrine.position.set(0, 1.72, 0.02);
  androidGroup.add(vitrine);

  ctx.updatables.push((_, elapsed) => {
    bot.root.rotation.y = Math.sin(elapsed * 0.65) * 0.45;
    bot.rightArm.rotation.z = 2.45 + Math.sin(elapsed * 4.5) * 0.32;
  });

  addAABBCollider(ctx, 'discovery-android-pod', 36.8, -18.85, 2.96, 1.45, 2.9, 'discovery-pod');
  ctx.interactables.push({
    id: 'discovery-android-mascot',
    kind: 'info-kiosk',
    label: 'Android Mascot Showcase',
    subtitle: 'Virtual Discovery · Customize the Android Bot & explore statue history',
    promptText: 'Open Android Mascot Customizer & Gallery',
    zone: 'entrance',
    position: [36.8, INTERIOR_FLOOR_Y + 1.55, -18.1],
    mesh: androidGroup,
    radius: 10,
    modalType: 'android-mascot',
    payloadId: 'android',
  });

  // =========================================================================
  // 8. CONCOURSE GALLERY BENCHES (2 CLICKABLE SEATSPOTS) + HIGH GALLERY PENDANTS
  // =========================================================================
  const concBenchDefs: Array<{ id: string; label: string; x: number; look: [number, number, number] }> = [
    { id: 'seat-concourse-west', label: 'Gradient Canvas Gallery Bench (West)', x: -31.2, look: [-31.2, INTERIOR_FLOOR_Y + 1.8, -6] },
    { id: 'seat-concourse-east', label: 'Gradient Canvas Gallery Bench (East)', x: 10.2, look: [10.2, INTERIOR_FLOOR_Y + 1.8, -6] },
  ];

  for (const b of concBenchDefs) {
    const bench = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.2, 0.36, 0.68)),
      ctx.materials.blondeOak,
    );
    bench.position.set(b.x, INTERIOR_FLOOR_Y + 0.18, -18.95);
    bench.castShadow = true;
    concGroup.add(bench);

    const cushion = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.12, 0.09, 0.62)),
      ctx.materials.fabricOatmeal,
    );
    cushion.position.set(b.x, INTERIOR_FLOOR_Y + 0.405, -18.95);
    concGroup.add(cushion);

    addAABBCollider(ctx, b.id, b.x, -18.95, 2.26, 0.74, 0.55, 'concourse-bench');
    ctx.seats.push({
      id: b.id,
      label: b.label,
      zone: 'entrance',
      position: [b.x, INTERIOR_FLOOR_Y + 0.04, -18.92],
      lookAt: b.look,
      standPosition: [b.x, INTERIOR_FLOOR_Y, -17.95],
      seatHeight: 0.47,
    });

    const hit = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.1, 0.46, 0.68)),
      ctx.registry.trackMat(
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
      ),
    );
    hit.position.set(b.x, INTERIOR_FLOOR_Y + 0.32, -18.95);
    concGroup.add(hit);

    ctx.interactables.push({
      id: `interact-${b.id}`,
      kind: 'seat',
      label: b.label,
      promptText: `Sit at ${b.label}`,
      zone: 'entrance',
      position: [b.x, INTERIOR_FLOOR_Y + 0.48, -18.95],
      mesh: hit,
      radius: 9,
      seatId: b.id,
    });
  }

  // Sculptural indoor olive/ficus planter accents tucked cleanly against south spine ends
  // (leaving West X=-48 & East X=+42 Concourse Terrace Portals Z:[-19,-15] 100% wide open!)
  for (const [px, pz, id] of [
    [-45.6, -14.6, 'concourse-planter-w'],
    [39.8, -14.6, 'concourse-planter-e'],
  ] as const) {
    const pot = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.42, 0.34, 0.62, 16)),
      ctx.materials.travertine,
    );
    pot.position.set(px, INTERIOR_FLOOR_Y + 0.31, pz);
    pot.castShadow = true;
    concGroup.add(pot);

    const trunk = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.045, 0.06, 1.35, 8)),
      ctx.materials.warmOak,
    );
    trunk.position.set(px, INTERIOR_FLOOR_Y + 1.2, pz);
    concGroup.add(trunk);

    for (let f = 0; f < 4; f++) {
      const ang = (f / 4) * Math.PI * 2;
      const crown = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.36, 1)),
        ctx.materials.fabricSage,
      );
      crown.position.set(
        px + Math.cos(ang) * 0.24,
        INTERIOR_FLOOR_Y + 1.92 + (f % 2) * 0.22,
        pz + Math.sin(ang) * 0.24,
      );
      crown.castShadow = false;
      concGroup.add(crown);
    }
    addCylinderCollider(ctx, id, px, pz, 0.48, 2.2, 'concourse-planter');
  }

  // High architectural glass pendant fixtures running along the 90m Concourse promenade
  for (const px of [-36, -24, -13, -2, 10, 21.5, 34]) {
    const pend = buildPendantLight(ctx, CONCOURSE_CEILING_Y, INTERIOR_FLOOR_Y + 6.1, 0.24);
    pend.position.set(px, 0, -16.6);
    concGroup.add(pend);
  }
}
