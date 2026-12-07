import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, PATIO_DECK_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildOakDisplayTable,
  buildPendantLight,
  buildPottedIndoorTree,
  buildSculptedMidCenturyChair,
  createCapsuleShape,
  createPortraitKioskTexture,
  createRng,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

/**
 * Generates vibrant 3-panel California agricultural mural textures celebrating
 * John Patrick Thomas's "Farm to Table Roundtrip" inside Café @ Mountain View.
 */
function createFarmToTablePanelTexture(
  ctx: InteriorBuildContext,
  panelIndex: 0 | 1 | 2,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 512);

  const sky = c.createLinearGradient(0, 0, 0, 512);
  if (panelIndex === 0) {
    sky.addColorStop(0, '#f7d89c');
    sky.addColorStop(0.55, '#f2b872');
    sky.addColorStop(1, '#5d7c4f');
  } else if (panelIndex === 1) {
    sky.addColorStop(0, '#8cc4e8');
    sky.addColorStop(0.52, '#f5d98e');
    sky.addColorStop(1, '#4b7b52');
  } else {
    sky.addColorStop(0, '#f3b77d');
    sky.addColorStop(0.55, '#e68c63');
    sky.addColorStop(1, '#3d6b56');
  }
  c.fillStyle = sky;
  c.fillRect(0, 0, 512, 512);

  // Rolling Santa Clara Valley hills & soil waves across all 3 panels
  const hills = [
    { y: 265, amp: 36, freq: 0.011, color: '#789c59' },
    { y: 330, amp: 28, freq: 0.014, color: '#567d46' },
    { y: 398, amp: 22, freq: 0.018, color: '#b56a41' },
    { y: 452, amp: 14, freq: 0.022, color: '#7a452b' },
  ];
  hills.forEach((h, hi) => {
    c.fillStyle = h.color;
    c.beginPath();
    c.moveTo(0, 512);
    for (let x = 0; x <= 512; x += 16) {
      const y = h.y + Math.sin((x + panelIndex * 512) * h.freq + hi) * h.amp;
      c.lineTo(x, y);
    }
    c.lineTo(512, 512);
    c.closePath();
    c.fill();
  });

  if (panelIndex === 0) {
    c.fillStyle = '#fde68a';
    c.beginPath();
    c.arc(130, 125, 62, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#5c3c28';
    c.fillRect(344, 195, 24, 96);
    c.fillStyle = '#38633e';
    c.beginPath();
    c.arc(356, 175, 68, 0, Math.PI * 2);
    c.arc(312, 195, 46, 0, Math.PI * 2);
    c.arc(402, 195, 44, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#d9e3a8';
    c.lineWidth = 4;
    for (let r = 0; r < 4; r++) {
      c.beginPath();
      c.moveTo(20, 340 + r * 26);
      c.quadraticCurveTo(256, 305 + r * 26, 492, 348 + r * 26);
      c.stroke();
    }
  } else if (panelIndex === 1) {
    const fruits = [
      { x: 115, y: 175, r: 46, col: '#ea6c32' },
      { x: 248, y: 145, r: 54, col: '#f4b426' },
      { x: 382, y: 185, r: 44, col: '#d94848' },
      { x: 178, y: 245, r: 36, col: '#7ea84c' },
      { x: 325, y: 252, r: 38, col: '#e88b3a' },
    ];
    for (const f of fruits) {
      c.fillStyle = f.col;
      c.beginPath();
      c.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#35613e';
      c.beginPath();
      c.ellipse(f.x + 16, f.y - f.r + 6, 20, 9, -0.4, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = '#fff5e0';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(256, 376, 62, 0, Math.PI * 2);
    c.stroke();
    for (let a = 0; a < 8; a++) {
      const rad = (a / 8) * Math.PI * 2;
      c.beginPath();
      c.moveTo(256, 376);
      c.lineTo(256 + Math.cos(rad) * 62, 376 + Math.sin(rad) * 62);
      c.stroke();
    }
  } else {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(30, 145);
    c.quadraticCurveTo(256, 48, 482, 145);
    c.stroke();
    c.fillStyle = '#faf3e3';
    c.fillRect(58, 304, 396, 26);
    const bowls = [
      { x: 120, col: '#4285F4' },
      { x: 210, col: '#EA4335' },
      { x: 300, col: '#FBBC04' },
      { x: 390, col: '#34A853' },
    ];
    for (const b of bowls) {
      c.fillStyle = b.col;
      c.beginPath();
      c.arc(b.x, 300, 32, 0, Math.PI);
      c.fill();
      c.fillStyle = '#fff9ee';
      c.beginPath();
      c.arc(b.x, 270, 16, 0, Math.PI * 2);
      c.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createCafeMenuBoardTexture(
  ctx: InteriorBuildContext,
  side: 'coffee' | 'food',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(1024, 512);
  c.fillStyle = '#1f2328';
  c.fillRect(0, 0, 1024, 512);

  c.fillStyle = side === 'coffee' ? '#d49a54' : '#7d8f7b';
  c.fillRect(0, 0, 1024, 14);

  c.fillStyle = '#f8f5ef';
  c.font = '700 42px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'left';
  c.fillText(
    side === 'coffee' ? 'CAFÉ @ MOUNTAIN VIEW · ESPRESSO' : 'CALIFORNIA FRESH · PASTRIES & BOWLS',
    44,
    78,
  );

  c.fillStyle = '#a3acb8';
  c.font = '500 22px Inter, sans-serif';
  c.fillText(
    side === 'coffee'
      ? 'Sightglass Coffee (SF) · 100% All-Electric Bar'
      : 'Acme Bread · Cowgirl Creamery · Local Organic Farms',
    44,
    114,
  );

  const rows =
    side === 'coffee'
      ? [
          ['The Engineer (Cold Brew · Honey · Oat)', '$4.50'],
          ['The Noogler (Cinnamon Steamed Oat)', '$2.50'],
          ['Sightglass Cappuccino / Flat White', '$3.50'],
          ['Madagascar Vanilla Latte / Mocha', '$4.50'],
          ['Uji Matcha Latte / Spiced Chai', '$5.00'],
          ['Meyer Lavender Lemonade', '$4.00'],
        ]
      : [
          ['Red Grape & Kabocha Harvest Bowl', '$10.00'],
          ['Little Gem Caesar (Acme Croutons)', '$8.00'],
          ['All-Day Sourdough Egg Sandwich', '$10.00'],
          ['Crispy Local Oyster Mushroom Bun', '$10.00'],
          ['Cultured Butter / Almond Croissant', '$4.50'],
          ['Salted Brown-Butter Chocolate Cookie', '$3.00'],
        ];

  rows.forEach(([name, price], i) => {
    const y = 176 + i * 52;
    c.fillStyle = '#eef1f4';
    c.font = '600 26px Inter, sans-serif';
    c.textAlign = 'left';
    c.fillText(name, 44, y);
    c.fillStyle = '#fbbf24';
    c.textAlign = 'right';
    c.fillText(price, 980, y);

    c.strokeStyle = 'rgba(255,255,255,0.09)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(44, y + 16);
    c.lineTo(980, y + 16);
    c.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates crisp graphic sorting signage for Google's iconic 3-Stream Zero-Waste Station
 * (Compost [green] / Recycle [blue] / Landfill [charcoal]).
 */
function createZeroWasteSignTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(1024, 340);
  c.fillStyle = '#f6f2ea';
  c.fillRect(0, 0, 1024, 340);

  // Clean architectural header
  c.fillStyle = '#202124';
  c.font = '700 32px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'left';
  c.fillText('ZERO-WASTE SORTING STATION', 34, 48);
  c.fillStyle = '#5f6368';
  c.font = '500 20px Inter, sans-serif';
  c.textAlign = 'right';
  c.fillText('Google Sustainability · Divert from Landfill', 990, 48);

  const cols = [
    {
      title: 'COMPOST',
      color: '#34A853',
      items: ['Food Scraps & Napkins', 'Compostable Cups & Lids', 'Wooden Stirrers'],
    },
    {
      title: 'RECYCLE',
      color: '#4285F4',
      items: ['Glass Cold-Brew Bottles', 'Aluminum Cans', 'Clean Paper & Cartons'],
    },
    {
      title: 'LANDFILL',
      color: '#5F6368',
      items: ['Foil Chip Bags', 'Mixed Plastic Wrappers', 'Non-Recyclables'],
    },
  ];

  cols.forEach((col, i) => {
    const x = 32 + i * 328;
    const w = 304;
    c.fillStyle = col.color;
    c.fillRect(x, 76, w, 62);

    // Circular minimalist graphic icon badge
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x + 42, 107, 18, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = col.color;
    c.font = '700 22px "Space Grotesk", sans-serif';
    c.textAlign = 'center';
    c.fillText(i === 0 ? 'C' : i === 1 ? 'R' : 'L', x + 42, 115);

    c.fillStyle = '#ffffff';
    c.font = '700 28px "Space Grotesk", sans-serif';
    c.textAlign = 'left';
    c.fillText(col.title, x + 76, 116);

    c.fillStyle = '#ffffff';
    c.fillRect(x, 138, w, 174);
    c.strokeStyle = col.color;
    c.lineWidth = 4;
    c.strokeRect(x, 76, w, 236);

    c.fillStyle = '#202124';
    c.font = '600 20px Inter, sans-serif';
    col.items.forEach((item, idx) => {
      c.fillText(`• ${item}`, x + 18, 184 + idx * 44);
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

function buildEspressoMachine(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();

  // Gleaming 3-group La Marzocco style brushed stainless steel body
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.96, 0.44, 0.52)),
    ctx.materials.brushedSteel,
  );
  body.position.set(0, 0.28, -0.05);
  body.castShadow = false;
  g.add(body);

  // Warm brass top cup-warmer rail
  const rail = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.92, 0.025, 0.02)),
    ctx.materials.warmBrass,
  );
  rail.position.set(0, 0.54, 0.16);
  g.add(rail);

  // Drip tray deck
  const tray = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.94, 0.06, 0.24)),
    ctx.materials.matteBlackMetal,
  );
  tray.position.set(0, 0.03, 0.2);
  g.add(tray);

  // 3 stainless group heads + warm-oak portafilter handles + warming ceramic espresso cups
  for (const gx of [-0.29, 0, 0.29]) {
    const head = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.05, 0.1, 14)),
      ctx.materials.brushedSteel,
    );
    head.position.set(gx, 0.28, 0.23);
    g.add(head);

    const handle = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.16, 8)),
      ctx.materials.warmOak,
    );
    handle.rotation.x = Math.PI * 0.42;
    handle.position.set(gx, 0.22, 0.31);
    g.add(handle);

    // Stacked porcelain espresso cups on warmer deck
    const cup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.04, 0.032, 0.075, 12)),
      ctx.materials.creamCeramic,
    );
    cup.position.set(gx, 0.54, -0.04);
    g.add(cup);
  }

  // Twin stainless steam wands + pressure gauge dial
  for (const sx of [-0.41, 0.41]) {
    const wand = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8)),
      ctx.materials.brushedSteel,
    );
    wand.position.set(sx, 0.22, 0.24);
    wand.rotation.z = sx < 0 ? 0.2 : -0.2;
    g.add(wand);
  }

  const gauge = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 14)),
    ctx.materials.chalkPlaster,
  );
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(-0.36, 0.39, 0.215);
  g.add(gauge);

  return g;
}

function buildCoffeeGrinder(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.28, 0.24)),
    ctx.materials.matteBlackMetal,
  );
  base.position.y = 0.14;
  base.castShadow = false;
  g.add(base);

  const hopper = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.11, 0.045, 0.24, 14)),
    ctx.materials.glassClear,
  );
  hopper.position.y = 0.4;
  g.add(hopper);

  const beans = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.092, 0.04, 0.15, 14)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.78 })),
  );
  beans.position.y = 0.36;
  g.add(beans);

  return g;
}

/**
 * Illuminated double-tier frameless glass pastry vitrine stocked with croissants,
 * tarts, fruit/harvest bowls, and artisan cookies on pale-oak serving boards.
 */
function buildPastryCase(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const w = 1.72;
  const h = 0.6;
  const d = 0.7;

  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.04, d)),
    ctx.materials.honedMarble,
  );
  base.position.y = 0.02;
  g.add(base);

  const glassShell = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.02, h, d - 0.02)),
    ctx.materials.glassClear,
  );
  glassShell.position.y = 0.04 + h * 0.5;
  g.add(glassShell);

  // Brass corner micro-clips
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.018, h, 0.018)),
      ctx.materials.warmBrass,
    );
    post.position.set(sx * (w * 0.5 - 0.02), 0.04 + h * 0.5, d * 0.5 - 0.02);
    g.add(post);
  }

  const midShelf = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.08, 0.016, d - 0.14)),
    ctx.materials.glassFrosted,
  );
  midShelf.position.y = 0.33;
  g.add(midShelf);

  // Warm overhead interior LED lighting strip
  const lightBar = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.12, 0.02, 0.04)),
    ctx.materials.coveGlow,
  );
  lightBar.position.set(0, h + 0.02, 0);
  g.add(lightBar);

  // Pale-oak wooden pastry board + golden laminated croissants on lower left
  const pastryBoard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.86, 0.018, 0.44)),
    ctx.materials.paleWhiteOak,
  );
  pastryBoard.position.set(-0.36, 0.05, 0.04);
  g.add(pastryBoard);

  const croissantMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d89143', roughness: 0.62 }),
  );
  for (let i = 0; i < 4; i++) {
    const cr = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.068, 0.028, 8, 12, Math.PI * 1.18)),
      croissantMat,
    );
    cr.rotation.x = Math.PI / 2;
    cr.position.set(-0.68 + i * 0.21, 0.088, 0.08);
    g.add(cr);
  }

  // California fresh fruit & harvest bowls on lower right
  const bowlColors = ['#698e54', '#d87a3e', '#9c4c63'];
  for (let i = 0; i < 3; i++) {
    const bowl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.11, 0.075, 0.065, 14)),
      ctx.materials.creamCeramic,
    );
    bowl.position.set(0.28 + i * 0.23, 0.075, 0.04);
    g.add(bowl);

    const greens = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.086, 10, 8)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({ color: bowlColors[i], roughness: 0.84 }),
      ),
    );
    greens.scale.set(1, 0.45, 1);
    greens.position.set(0.28 + i * 0.23, 0.115, 0.04);
    g.add(greens);
  }

  // Upper tier: Fruit tarts, brown-butter cookies & muffins on ceramic plates
  const pastryColors = ['#a6693d', '#c75a66', '#6b422d', '#e5ba62', '#8f5236', '#d87e4c'];
  for (let m = 0; m < 6; m++) {
    const mx = -0.62 + m * 0.248;
    const plate = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.072, 0.06, 0.012, 12)),
      ctx.materials.creamCeramic,
    );
    plate.position.set(mx, 0.346, 0);
    g.add(plate);

    const pastry = new THREE.Mesh(
      ctx.registry.trackGeo(
        m % 2 === 0 ? new THREE.SphereGeometry(0.052, 12, 10) : new THREE.CylinderGeometry(0.055, 0.048, 0.038, 12),
      ),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({ color: pastryColors[m], roughness: 0.68 }),
      ),
    );
    pastry.position.set(mx, 0.378, 0);
    g.add(pastry);
  }

  return g;
}

/**
 * Builds an authentic chilled open-front Grab-and-Go glass market cooler stocked with
 * colorful bottled cold brews, cold-pressed juices, lavender lemonades & California harvest bowls.
 */
function buildGrabAndGoCooler(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const w = 2.18;
  const h = 2.16;
  const d = 0.76;

  // Brushed stainless + pale white-oak market cooler cabinet shell
  const backBody = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, h, 0.12)),
    ctx.materials.brushedSteel,
  );
  backBody.position.set(0, h * 0.5, -d * 0.5 + 0.06);
  backBody.castShadow = true;
  g.add(backBody);

  const bottomPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.44, d)),
    ctx.materials.paleWhiteOak,
  );
  bottomPlinth.position.set(0, 0.22, 0);
  bottomPlinth.castShadow = true;
  bottomPlinth.receiveShadow = true;
  g.add(bottomPlinth);

  const topCanopy = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.28, d)),
    ctx.materials.paleWhiteOak,
  );
  topCanopy.position.set(0, h - 0.14, 0);
  g.add(topCanopy);

  // Crystal glass side cheeks framed in brushed steel
  for (const sx of [-1, 1]) {
    const sideGlass = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.032, h - 0.72, d - 0.12)),
      ctx.materials.glassClear,
    );
    sideGlass.position.set(sx * (w * 0.5 - 0.025), 0.44 + (h - 0.72) * 0.5, 0.04);
    g.add(sideGlass);

    const sideFrame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.045, h, 0.06)),
      ctx.materials.matteBlackMetal,
    );
    sideFrame.position.set(sx * (w * 0.5 - 0.022), h * 0.5, d * 0.5 - 0.03);
    g.add(sideFrame);
  }

  // Crisp illuminated cool-white refrigerated interior liner
  const coolBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(w - 0.12, h - 0.74)),
    ctx.materials.coolCoolerGlow,
  );
  coolBack.position.set(0, 0.44 + (h - 0.74) * 0.5, -d * 0.5 + 0.128);
  g.add(coolBack);

  // Header signage ("GRAB & GO · COLD BREW · BOWLS")
  const hdrTex = ctx.textures.createSignageTexture({
    title: 'Grab & Go Market',
    subtitle: 'Sightglass Cold Brew · Juices · California Harvest Bowls',
    bgColor: '#24272c',
    textColor: '#f7f5f0',
    accentColor: '#34A853',
    width: 1024,
    height: 192,
    align: 'center',
  });
  const hdrFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(w - 0.12, 0.24)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: hdrTex, roughness: 0.42 })),
  );
  hdrFace.position.set(0, h - 0.14, d * 0.5 + 0.006);
  g.add(hdrFace);

  // 3 Refrigerated Shelves + bottom deck stocked with colorful bottled drinks & harvest bowls
  const drinkMats = [
    '#4a2e1d', // Cold brew dark roast
    '#c97a3a', // Amber iced tea / oat brew
    '#6c9c5e', // Green cold-pressed juice / Uji matcha
    '#e4b94c', // Meyer lemon / golden ginger
    '#b889c9', // Bay Area lavender lemonade
    '#d95f52', // Blood orange / hibiscus
  ].map((color) =>
    ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.06 }),
    ),
  );

  const shelfYs = [0.45, 0.88, 1.28, 1.62];
  shelfYs.forEach((sy, sIdx) => {
    if (sIdx > 0) {
      const shelf = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.12, 0.02, d - 0.18)),
        ctx.materials.glassFrosted,
      );
      shelf.position.set(0, sy, 0.02);
      g.add(shelf);
    }

    if (sIdx === 0) {
      // Bottom deck: stacked clear-lidded California harvest bowls & Little Gem salads
      for (let b = 0; b < 6; b++) {
        const bx = -0.82 + b * 0.33;
        for (const bz of [-0.1, 0.16]) {
          const bowlBase = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.CylinderGeometry(0.115, 0.088, 0.085, 14)),
            ctx.materials.paleWhiteOak,
          );
          bowlBase.position.set(bx, sy + 0.055, bz);
          g.add(bowlBase);

          const salad = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.032, 12)),
            drinkMats[(b + 2) % drinkMats.length],
          );
          salad.position.set(bx, sy + 0.105, bz);
          g.add(salad);
        }
      }
    } else {
      // Shelves 1-3: Rows of colorful cold brew & cold-pressed juice bottles
      for (let k = 0; k < 10; k++) {
        const bx = -0.9 + k * 0.2;
        const bMat = drinkMats[(k + sIdx * 2) % drinkMats.length];
        for (const bz of [-0.1, 0.13]) {
          const bottle = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.CylinderGeometry(0.038, 0.04, 0.19, 10)),
            bMat,
          );
          bottle.position.set(bx, sy + 0.108, bz);
          g.add(bottle);

          const cap = new THREE.Mesh(
            ctx.registry.trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.028, 8)),
            ctx.materials.chalkPlaster,
          );
          cap.position.set(bx, sy + 0.215, bz);
          g.add(cap);
        }
      }
    }
  });

  return g;
}

/**
 * Builds Google's iconic 3-Stream Zero-Waste Sorting Station (Compost / Recycle / Landfill)
 * with sleek pale-oak cabinetry, color-coded drop chutes, graphic sorting backboard & tray stack.
 */
function buildZeroWasteStation(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const w = 2.08;
  const h = 1.02;
  const d = 0.62;

  // Pale white-oak cabinet carcass + honed marble countertop
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, h, d)),
    ctx.materials.paleWhiteOak,
  );
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const counter = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w + 0.04, 0.045, d + 0.04)),
    ctx.materials.honedMarble,
  );
  counter.position.y = h + 0.022;
  g.add(counter);

  // Backboard with crisp color-coded 3-stream sorting graphic
  const backPanel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.68, 0.055)),
    ctx.materials.paleWhiteOak,
  );
  backPanel.position.set(0, h + 0.36, -d * 0.5 + 0.03);
  g.add(backPanel);

  const signTex = createZeroWasteSignTexture(ctx);
  const signPlane = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(w - 0.08, 0.62)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })),
  );
  signPlane.position.set(0, h + 0.36, -d * 0.5 + 0.062);
  g.add(signPlane);

  // 3 Color-Coded Stream Front Badges + Recessed Dark Drop Chutes (Compost / Recycle / Landfill)
  const streams = [
    { x: -0.62, color: '#34A853', round: false }, // Compost (Green)
    { x: -0.04, color: '#4285F4', round: true }, // Recycle (Blue)
    { x: 0.54, color: '#5F6368', round: false }, // Landfill (Charcoal)
  ];
  for (const st of streams) {
    const mat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.48 }),
    );
    const doorStripe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.02)),
      mat,
    );
    doorStripe.position.set(st.x, h - 0.18, d * 0.5 + 0.01);
    g.add(doorStripe);

    // Chute bezel ring + dark recessed slot on countertop
    const bezel = new THREE.Mesh(
      ctx.registry.trackGeo(
        st.round ? new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16) : new THREE.BoxGeometry(0.28, 0.02, 0.19),
      ),
      mat,
    );
    bezel.position.set(st.x, h + 0.05, 0.04);
    g.add(bezel);

    const hole = new THREE.Mesh(
      ctx.registry.trackGeo(
        st.round ? new THREE.CylinderGeometry(0.082, 0.082, 0.024, 14) : new THREE.BoxGeometry(0.22, 0.024, 0.13),
      ),
      ctx.materials.acousticFeltDark,
    );
    hole.position.set(st.x, h + 0.052, 0.04);
    g.add(hole);
  }

  // Neat dining tray return stack on right end of cabinet
  for (let t = 0; t < 5; t++) {
    const tray = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.32, 0.014, 0.42)),
      t % 2 === 0 ? ctx.materials.warmOak : ctx.materials.matteCharcoalShell,
    );
    tray.position.set(0.86, h + 0.055 + t * 0.017, 0.04);
    tray.rotation.y = (t - 2) * 0.03;
    g.add(tray);
  }

  return g;
}

/**
 * Builds the Café Condiment & Filtered Water Bar (fluted pale-oak counter, brushed-steel
 * water refill tap, glass carafes, stacked ceramic mugs, thermal oat/milk carafes & napkins).
 */
function buildCondimentWaterBar(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const w = 1.44;
  const h = 0.92;
  const d = 0.64;

  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, h, d)),
    ctx.materials.flutedOak,
  );
  base.position.y = h * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const top = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w + 0.05, 0.045, d + 0.05)),
    ctx.materials.honedMarble,
  );
  top.position.y = h + 0.022;
  g.add(top);

  // Filtered Water Dispenser Tower + Stainless Drip Grate (left side)
  const grate = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.32, 0.014, 0.24)),
    ctx.materials.brushedSteel,
  );
  grate.position.set(-0.44, h + 0.05, 0.06);
  g.add(grate);

  const tapPost = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.02, 0.34, 10)),
    ctx.materials.brushedSteel,
  );
  tapPost.position.set(-0.44, h + 0.21, -0.09);
  g.add(tapPost);

  const tapSpout = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8)),
    ctx.materials.brushedSteel,
  );
  tapSpout.rotation.x = Math.PI / 2;
  tapSpout.position.set(-0.44, h + 0.36, -0.02);
  g.add(tapSpout);

  // Glass water carafes & stainless thermal oat/milk carafes (center)
  for (const [cx, cz, isSteel] of [
    [-0.1, -0.08, false],
    [0.06, -0.08, false],
    [0.24, -0.06, true],
    [0.42, -0.06, true],
  ] as const) {
    const carafe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.056, 0.24, 12)),
      isSteel ? ctx.materials.brushedSteel : ctx.materials.glassClear,
    );
    carafe.position.set(cx, h + 0.165, cz);
    g.add(carafe);
  }

  // Stacked cream ceramic mugs & napkin holder (right side)
  for (let m = 0; m < 3; m++) {
    const mug = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.085, 10)),
      ctx.materials.creamCeramic,
    );
    mug.position.set(0.02 + m * 0.11, h + 0.088, 0.14);
    g.add(mug);
  }

  const napkinBox = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.14, 0.12)),
    ctx.materials.paleWhiteOak,
  );
  napkinBox.position.set(0.54, h + 0.115, 0.12);
  g.add(napkinBox);

  return g;
}

/**
 * Builds an authentic cream/tan architectural SQUARE market umbrella (Photo 6 0ff7a326.jpg):
 * - 2.76m × 2.76m slightly pitched square pyramid-hip canvas canopy (#e6dfd2)
 * - Visible dark charcoal underside radial & diagonal ribs + top wind-vent cap
 * - Dark-charcoal steel center mast, square heavy steel deck baseplate & warm evening hub glow
 */
function buildSquareMarketUmbrella(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.54, 0.045, 0.54)),
    ctx.materials.matteBlackMetal,
  );
  base.position.y = 0.022;
  g.add(base);

  const pole = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 2.92, 12)),
    ctx.materials.matteBlackMetal,
  );
  pole.position.y = 1.46;
  pole.castShadow = true;
  g.add(pole);

  const canvasMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#e6dfd2',
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );

  // 4-sided pyramid rotated PI/4 -> crisp architectural SQUARE market umbrella canopy (2.76m × 2.76m!)
  const canopy = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.ConeGeometry(1.96, 0.52, 4, 1, true)),
    canvasMat,
  );
  canopy.position.y = 2.94;
  canopy.rotation.y = Math.PI * 0.25;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  // Top square wind-vent cap
  const ventCap = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.ConeGeometry(0.56, 0.16, 4)),
    canvasMat,
  );
  ventCap.position.y = 3.24;
  ventCap.rotation.y = Math.PI * 0.25;
  g.add(ventCap);

  // Visible dark structural underside ribs (4 corner diagonals + 4 cardinal ribs, Photo 6!)
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2;
    const isCorner = r % 2 === 1;
    const ribLen = isCorner ? 1.88 : 1.36;
    const rib = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.02, 0.02, ribLen)),
      ctx.materials.matteBlackMetal,
    );
    rib.position.set(Math.sin(ang) * (ribLen * 0.5), 2.8, Math.cos(ang) * (ribLen * 0.5));
    rib.rotation.y = ang;
    rib.rotation.x = isCorner ? 0.27 : 0.34;
    g.add(rib);
  }

  // Subtle warm evening collar glow under umbrella hub
  const hubGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(0.14, 0.02, 8, 16)),
    ctx.materials.pendantGlow,
  );
  hubGlow.rotation.x = Math.PI / 2;
  hubGlow.position.y = 2.64;
  g.add(hubGlow);

  return g;
}

/**
 * Builds suspended matte-white rectangular overhead ceiling planter troughs dripping with
 * lush cascading green trailing ivy/pothos vines just inside the Café's tall front glass
 * (matching Photo 7 f56d745b.jpg!). Uses 2 InstancedMeshes for all hanging foliage clusters.
 */
function buildSuspendedIvyPlanterTroughs(
  ctx: InteriorBuildContext,
  cafeGroup: THREE.Group,
): void {
  const troughGroup = new THREE.Group();
  troughGroup.name = 'cafe-suspended-ivy-troughs';
  cafeGroup.add(troughGroup);

  const troughY = INTERIOR_FLOOR_Y + 3.68; // 4.66m world Y (clearly visible through tall upper glass!)
  const troughZ = 3.02; // just inside South front glass wall (Z = 4.0)
  const troughDefs: Array<{ x: number; len: number }> = [
    { x: -2.6, len: 4.8 },
    { x: 8.1, len: 4.6 },
    { x: 17.4, len: 3.6 },
  ];

  const darkMatrices: THREE.Matrix4[] = [];
  const brightMatrices: THREE.Matrix4[] = [];
  const rand = createRng(9124);
  const dummy = new THREE.Object3D();

  for (const td of troughDefs) {
    // Matte-white architectural rectangular planter trough box
    const box = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(td.len, 0.36, 0.44)),
      ctx.materials.chalkPlaster,
    );
    box.position.set(td.x, troughY, troughZ);
    box.castShadow = false;
    box.receiveShadow = true;
    troughGroup.add(box);

    // Dark soil bed tucked cleanly inside top of white trough
    const soil = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(td.len - 0.08, 0.05, 0.36)),
      ctx.materials.acousticFeltDark,
    );
    soil.position.set(td.x, troughY + 0.16, troughZ);
    troughGroup.add(soil);

    // Slim stainless ceiling suspension cables anchoring trough up to STANDARD_CEILING_Y
    const rodLen = Math.max(0.4, STANDARD_CEILING_Y - (troughY + 0.18));
    for (const endSign of [-1, 1]) {
      const rx = td.x + endSign * (td.len * 0.5 - 0.35);
      const cable = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, rodLen, 6)),
        ctx.materials.brushedSteel,
      );
      cable.position.set(rx, troughY + 0.18 + rodLen * 0.5, troughZ);
      troughGroup.add(cable);
    }

    // Lush overflowing mounded foliage along top of trough + cascading trailing ivy vines!
    const topClumps = Math.floor(td.len * 5.2);
    for (let i = 0; i < topClumps; i++) {
      const fx = td.x - td.len * 0.48 + (i / Math.max(1, topClumps - 1)) * (td.len * 0.96);
      const fz = troughZ + (rand() - 0.5) * 0.28;
      const fy = troughY + 0.24 + rand() * 0.2;
      const s = 0.14 + rand() * 0.1;
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(rand() * 0.8, rand() * Math.PI, rand() * 0.8);
      dummy.scale.set(s * 1.25, s * 0.85, s * 1.1);
      dummy.updateMatrix();
      (i % 2 === 0 ? darkMatrices : brightMatrices).push(dummy.matrix.clone());
    }

    // Trailing cascading ivy/pothos tendrils dripping 0.5m..1.35m down BOTH front (+Z) & back (-Z)!
    const vineCols = Math.floor(td.len * 3.8);
    for (let v = 0; v < vineCols; v++) {
      const vx = td.x - td.len * 0.46 + (v / Math.max(1, vineCols - 1)) * (td.len * 0.92);
      for (const side of [1, -1]) {
        const dropLen = 0.45 + rand() * 0.92;
        const leafNodes = Math.max(4, Math.floor(dropLen / 0.15));
        for (let n = 0; n < leafNodes; n++) {
          const frac = n / leafNodes;
          const swayX = Math.sin(frac * 4.5 + v * 1.3) * 0.06;
          const ly = troughY + 0.16 - frac * dropLen;
          const lz = troughZ + side * (0.24 + Math.sin(frac * 3.2) * 0.04);
          const ls = (0.095 - frac * 0.032) * (0.85 + rand() * 0.35);
          dummy.position.set(vx + swayX, ly, lz);
          dummy.rotation.set(rand() * 0.7, rand() * Math.PI, rand() * 0.7);
          dummy.scale.set(ls * 1.15, ls * 1.35, ls * 0.72);
          dummy.updateMatrix();
          ((v + n) % 3 === 0 ? brightMatrices : darkMatrices).push(dummy.matrix.clone());
        }
      }
    }
  }

  const leafGeo = ctx.registry.trackGeo(new THREE.DodecahedronGeometry(1, 0));
  const darkInst = new THREE.InstancedMesh(leafGeo, ctx.materials.trailingIvyDark, darkMatrices.length);
  for (let i = 0; i < darkMatrices.length; i++) darkInst.setMatrixAt(i, darkMatrices[i]);
  darkInst.instanceMatrix.needsUpdate = true;

  const brightInst = new THREE.InstancedMesh(
    leafGeo,
    ctx.materials.trailingIvyBright,
    brightMatrices.length,
  );
  for (let i = 0; i < brightMatrices.length; i++) brightInst.setMatrixAt(i, brightMatrices[i]);
  brightInst.instanceMatrix.needsUpdate = true;

  troughGroup.add(darkInst, brightInst);
}

/**
 * Builds a sleek tall matte dark-bronze cylindrical planter overflowing with lush
 * California olive & rosemary foliage (matching Photo 6 right foreground & Photo 7!).
 */
function buildTallBronzePlanter(
  ctx: InteriorBuildContext,
  shrubMats: THREE.Material[],
  radius = 0.42,
  height = 0.94,
  seed = 404,
): THREE.Group {
  const g = new THREE.Group();
  const rand = createRng(seed);

  const cyl = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(radius, radius * 0.96, height, 22)),
    ctx.materials.matteDarkBronze,
  );
  cyl.position.y = height * 0.5;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  g.add(cyl);

  // Subtle recessed dark rim collar
  const rim = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(radius - 0.015, 0.016, 8, 22)),
    ctx.materials.matteBlackMetal,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height;
  g.add(rim);

  const soil = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(radius - 0.03, radius - 0.03, 0.04, 16)),
    ctx.materials.acousticFeltDark,
  );
  soil.position.y = height - 0.03;
  g.add(soil);

  // Compact, fine-textured Mediterranean olive & rosemary shrub crown (Photo 6 0ff7a326.jpg!)
  // Subtle woody stems fanning gently inside the crown
  for (let st = 0; st < 6; st++) {
    const sang = (st / 6) * Math.PI * 2 + rand() * 0.35;
    const stem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.011, 0.016, 0.28, 6)),
      ctx.materials.darkWalnutSlats,
    );
    stem.position.set(Math.cos(sang) * 0.1, height + 0.08, Math.sin(sang) * 0.1);
    stem.rotation.set(Math.sin(sang) * 0.38, 0, -Math.cos(sang) * 0.38);
    g.add(stem);
  }

  // 34 small varied deep-olive & rosemary foliage sprigs hugging the bronze planter rim organically
  for (let k = 0; k < 34; k++) {
    const tier = k < 10 ? 2 : k < 22 ? 1 : 0; // 0 = outer rim drape, 1 = mid mound, 2 = compact crown
    const ang = (k / (tier === 0 ? 12 : tier === 1 ? 12 : 10)) * Math.PI * 2 + rand() * 0.55;
    const maxR = (tier === 0 ? 0.36 : tier === 1 ? 0.24 : 0.12) * (radius / 0.42);
    const rad = maxR * (0.68 + rand() * 0.36);
    const sprigR = (tier === 2 ? 0.072 : 0.062) + rand() * 0.042;
    const liftY =
      tier === 0 ? 0.02 + rand() * 0.1 : tier === 1 ? 0.12 + rand() * 0.13 : 0.22 + rand() * 0.14;

    const sprig = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(sprigR, 0)),
      shrubMats[k % shrubMats.length],
    );
    sprig.scale.set(1.15 + rand() * 0.35, 0.72 + rand() * 0.42, 0.95 + rand() * 0.35);
    sprig.position.set(Math.cos(ang) * rad, height + liftY, Math.sin(ang) * rad);
    sprig.rotation.set(rand() * 0.9, rand() * Math.PI, rand() * 0.9);
    sprig.castShadow = false;
    g.add(sprig);
  }

  return g;
}

function registerClickableSeat(
  ctx: InteriorBuildContext,
  parent: THREE.Object3D,
  id: string,
  label: string,
  zone: 'cafe' | 'cafe-patio',
  pos: [number, number, number],
  lookAt: [number, number, number],
  standPos: [number, number, number],
  seatHeight = 0.47,
): void {
  ctx.seats.push({
    id,
    label,
    zone,
    position: pos,
    lookAt,
    standPosition: standPos,
    seatHeight,
  });

  const hit = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.68, 0.55, 0.68)),
    ctx.registry.trackMat(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    ),
  );
  hit.position.set(pos[0], pos[1] + 0.35, pos[2]);
  parent.add(hit);

  ctx.interactables.push({
    id: `interact-${id}`,
    kind: 'seat',
    label,
    promptText: `Sit at ${label}`,
    zone,
    position: [pos[0], pos[1] + 0.5, pos[2]],
    mesh: hit,
    radius: 8,
    seatId: id,
  });
}

/**
 * Builds Café @ Mountain View (X:[-6,20], Z:[-14,4]) and its harmonized Shaded Outdoor
 * Teak Patio (X:[-6,22], Z:[4,16]).
 */
export function buildCafeAndPatio(ctx: InteriorBuildContext): void {
  const cafeGroup = new THREE.Group();
  cafeGroup.name = 'venue-cafe-and-patio';
  ctx.root.add(cafeGroup);

  // =========================================================================
  // 1. SWEEPING CURVED FLUTED PALE-OAK & HONED MARBLE ESPRESSO / PASTRY ISLAND
  // Centered at (7.0, -9.9), leaving 3.4m clear to Concourse Portal & clear barista station
  // =========================================================================
  const counterGroup = new THREE.Group();
  counterGroup.name = 'cafe-espresso-island';
  counterGroup.position.set(7.0, INTERIOR_FLOOR_Y, -9.9);
  cafeGroup.add(counterGroup);

  const islandW = 5.05;
  const islandD = 1.36;
  const islandH = 1.02;

  // Recessed bronze toe-kick plinth
  const kickShape = createCapsuleShape(islandW - 0.14, islandD - 0.14);
  const kickGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(kickShape, { depth: 0.075, bevelEnabled: false, curveSegments: 16 }),
  );
  kickGeo.rotateX(-Math.PI / 2);
  const islandKick = new THREE.Mesh(kickGeo, ctx.materials.matteBlackMetal);
  counterGroup.add(islandKick);

  // Sculpted curved fluted pale-oak main island body
  const baseShape = createCapsuleShape(islandW, islandD);
  const baseGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(baseShape, { depth: islandH - 0.08, bevelEnabled: false, curveSegments: 20 }),
  );
  baseGeo.rotateX(-Math.PI / 2);
  const baseBody = new THREE.Mesh(baseGeo, ctx.materials.flutedOak);
  baseBody.position.y = 0.075;
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  counterGroup.add(baseBody);

  // Subtle warm under-counter linear LED glow lip
  const underGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(islandW - 1.1, 0.02, 0.025)),
    ctx.materials.coveGlow,
  );
  underGlow.position.set(0, islandH - 0.015, islandD * 0.5 + 0.015);
  counterGroup.add(underGlow);

  // Thick bullnosed honed veined white-marble counter slab
  const slabShape = createCapsuleShape(islandW + 0.1, islandD + 0.1);
  const slabGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 20,
    }),
  );
  slabGeo.rotateX(-Math.PI / 2);
  const slab = new THREE.Mesh(slabGeo, ctx.materials.honedMarble);
  slab.position.y = islandH + 0.008;
  slab.receiveShadow = true;
  counterGroup.add(slab);

  const counterTopY = islandH + 0.072;

  // Gleaming 3-group stainless espresso machine
  const espresso = buildEspressoMachine(ctx);
  espresso.position.set(-1.38, counterTopY, -0.05);
  counterGroup.add(espresso);

  // Twin Sightglass coffee grinders
  const grinder1 = buildCoffeeGrinder(ctx);
  grinder1.position.set(-0.62, counterTopY, -0.14);
  const grinder2 = buildCoffeeGrinder(ctx);
  grinder2.position.set(-0.34, counterTopY, -0.14);
  counterGroup.add(grinder1, grinder2);

  // Brass Pour-Over Dripper Bar
  const pourRack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.66, 0.025, 0.16)),
    ctx.materials.warmBrass,
  );
  pourRack.position.set(0.22, counterTopY + 0.245, 0.08);
  counterGroup.add(pourRack);
  for (const px of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)),
      ctx.materials.warmBrass,
    );
    leg.position.set(0.22 + px, counterTopY + 0.12, 0.08);
    counterGroup.add(leg);
  }
  for (const dx of [-0.18, 0, 0.18]) {
    const dripper = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.ConeGeometry(0.062, 0.085, 12)),
      ctx.materials.creamCeramic,
    );
    dripper.rotation.x = Math.PI;
    dripper.position.set(0.22 + dx, counterTopY + 0.275, 0.08);
    counterGroup.add(dripper);

    const carafe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.055, 0.13, 12)),
      ctx.materials.glassClear,
    );
    carafe.position.set(0.22 + dx, counterTopY + 0.065, 0.08);
    counterGroup.add(carafe);
  }

  // Illuminated Double-Tier Glass Pastry Vitrine
  const pastryCase = buildPastryCase(ctx);
  pastryCase.position.set(1.42, counterTopY, 0.04);
  counterGroup.add(pastryCase);

  // Crisp Overhead Suspended Minimal Menu Boards (Z = -9.9, Y = 3.45 — 100% clear of pendant globes at Z = -8.65!)
  const coffeeMenuTex = createCafeMenuBoardTexture(ctx, 'coffee');
  const foodMenuTex = createCafeMenuBoardTexture(ctx, 'food');

  const menuCanopy = new THREE.Group();
  menuCanopy.position.set(0, 3.45, 0);
  counterGroup.add(menuCanopy);

  const menuRodLen = Math.max(0.4, STANDARD_CEILING_Y - (INTERIOR_FLOOR_Y + 3.45) - 0.53);
  for (const rx of [-1.8, 0, 1.8]) {
    const rod = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, menuRodLen, 8)),
      ctx.materials.matteBlackMetal,
    );
    rod.position.set(rx, 0.53 + menuRodLen * 0.5, 0);
    menuCanopy.add(rod);
  }

  const menuDefs: Array<{ x: number; tex: THREE.CanvasTexture }> = [
    { x: -1.16, tex: coffeeMenuTex },
    { x: 1.16, tex: foodMenuTex },
  ];
  for (const md of menuDefs) {
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.15, 1.06, 0.08)),
      ctx.materials.matteBlackMetal,
    );
    frame.position.set(md.x, 0, 0);
    menuCanopy.add(frame);

    const screenMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: md.tex,
        emissiveMap: md.tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.42,
        roughness: 0.3,
      }),
    );
    const front = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(2.05, 0.98)), screenMat);
    front.position.set(md.x, 0, 0.045);
    menuCanopy.add(front);
  }

  addAABBCollider(ctx, 'cafe-espresso-island', 7.0, -9.9, islandW + 0.15, islandD + 0.15, 1.55, 'cafe-counter');

  ctx.interactables.push({
    id: 'cafe-espresso-bar',
    kind: 'cafe-counter',
    label: 'Café @ Mountain View Espresso Bar',
    subtitle: 'Sightglass Coffee · The Engineer · Fresh Pastries & Harvest Bowls',
    promptText: 'Order Coffee & Food at Café @ Mountain View',
    zone: 'cafe',
    position: [7.0, INTERIOR_FLOOR_Y + 1.15, -9.2],
    mesh: counterGroup,
    radius: 11,
    modalType: 'cafe-menu',
    payloadId: 'espresso-bar',
  });

  // =========================================================================
  // 2. GLOSSY WHITE SUBWAY-TILE KITCHEN BACKWALL, GRAB-AND-GO COOLER & ORDER KIOSK
  // =========================================================================
  const kitchenPass = new THREE.Group();
  kitchenPass.name = 'cafe-all-electric-kitchen';
  cafeGroup.add(kitchenPass);

  // Glossy white horizontal subway-tile backsplash wall (X:[11.4,19.6], Z=-13.68, capped flush at wainscotH 3.12m)
  const subwayWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(8.2, 2.14, 0.08)),
    ctx.materials.whiteSubwayTile,
  );
  subwayWall.position.set(15.5, INTERIOR_FLOOR_Y + 2.04, -13.68);
  subwayWall.receiveShadow = true;
  kitchenPass.add(subwayWall);

  // Pale-oak trim molding capping the subway-tile kitchen backsplash cleanly at wainscot height
  const tileTrim = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(8.26, 0.055, 0.12)),
    ctx.materials.paleWhiteOak,
  );
  tileTrim.position.set(15.5, INTERIOR_FLOOR_Y + 3.12, -13.66);
  kitchenPass.add(tileTrim);

  // Fluted pale-oak & honed-marble all-electric kitchen backbar counter
  const backCounterBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.2, 0.92, 0.96)),
    ctx.materials.flutedOak,
  );
  backCounterBase.position.set(15.6, INTERIOR_FLOOR_Y + 0.46, -13.02);
  backCounterBase.castShadow = true;
  kitchenPass.add(backCounterBase);

  const backCounterSlab = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.28, 0.055, 1.02)),
    ctx.materials.honedMarble,
  );
  backCounterSlab.position.set(15.6, INTERIOR_FLOOR_Y + 0.948, -13.02);
  kitchenPass.add(backCounterSlab);

  // Floating pale-oak shelves with Sightglass coffee bags, ceramic mug stacks & warm cove strip
  for (const sy of [1.75, 2.48]) {
    const sh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(6.9, 0.05, 0.34)),
      ctx.materials.paleWhiteOak,
    );
    sh.position.set(15.55, INTERIOR_FLOOR_Y + sy, -13.48);
    kitchenPass.add(sh);

    const shGlow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(6.6, 0.018, 0.03)),
      ctx.materials.coveGlow,
    );
    shGlow.position.set(15.55, INTERIOR_FLOOR_Y + sy - 0.036, -13.56);
    kitchenPass.add(shGlow);

    for (let i = 0; i < 10; i++) {
      const ix = 12.55 + i * 0.66;
      if (sy < 2.0 && i % 2 === 1) {
        // Ceramic bowl / cup stack
        const stack = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.068, 0.052, 0.16, 12)),
          ctx.materials.creamCeramic,
        );
        stack.position.set(ix, INTERIOR_FLOOR_Y + sy + 0.105, -13.46);
        kitchenPass.add(stack);
      } else {
        const bag = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.14, 0.24, 0.1)),
          i % 3 === 0
            ? ctx.materials.fabricOatmeal
            : i % 3 === 1
              ? ctx.materials.fabricTerracotta
              : ctx.materials.fabricSage,
        );
        bag.position.set(ix, INTERIOR_FLOOR_Y + sy + 0.145, -13.46);
        kitchenPass.add(bag);
      }
    }
  }

  // Built-in Chilled Grab-and-Go Glass Market Cooler along NE partition wall (X = 19.32, Z = -10.8)
  const grabCooler = buildGrabAndGoCooler(ctx);
  grabCooler.position.set(19.32, INTERIOR_FLOOR_Y, -10.8);
  grabCooler.rotation.y = -Math.PI / 2; // Facing West into Café!
  kitchenPass.add(grabCooler);
  addAABBCollider(ctx, 'cafe-grab-and-go', 19.32, -10.8, 0.82, 2.24, 2.2, 'cafe-counter');

  // Condiment & Filtered Water Bar tucked cleanly beside west end of Espresso Island (X = 2.55, Z = -9.9)
  const condBar = buildCondimentWaterBar(ctx);
  condBar.position.set(2.55, INTERIOR_FLOOR_Y, -9.9);
  cafeGroup.add(condBar);
  addAABBCollider(ctx, 'cafe-condiment-bar', 2.55, -9.9, 1.52, 0.72, 1.15, 'cafe-counter');

  // Authentic Google 3-Stream Zero-Waste Sorting Station along NW partition wall (X = -5.36, Z = -10.2)
  const zeroWaste = buildZeroWasteStation(ctx);
  zeroWaste.position.set(-5.36, INTERIOR_FLOOR_Y, -10.2);
  zeroWaste.rotation.y = Math.PI / 2; // Facing East into Café!
  cafeGroup.add(zeroWaste);
  addAABBCollider(ctx, 'cafe-zero-waste', -5.36, -10.2, 0.7, 2.15, 1.75, 'cafe-counter');

  // Freestanding Digital Self-Order Kiosk at (11.75, -10.1)
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(11.75, INTERIOR_FLOOR_Y, -10.1);
  kioskGroup.rotation.y = -0.35;
  cafeGroup.add(kioskGroup);

  const kioskStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.54, 1.48, 0.32)),
    ctx.materials.paleWhiteOak,
  );
  kioskStand.position.y = 0.74;
  kioskStand.castShadow = true;
  kioskGroup.add(kioskStand);

  const kioskTex = createPortraitKioskTexture(ctx, {
    badge: 'Café @ Mountain View',
    titleLines: ['Order Coffee', '& Bowls'],
    subtitle: 'Sightglass espresso, seasonal specials & local California fare',
    accentColor: '#FBBC04',
    bgTop: '#242930',
    bgBottom: '#161a20',
    cards: [
      { tag: 'Signature Drink', tagColor: '#FBBC04', label: 'The Engineer · Honey Oat Brew' },
      { tag: 'Fresh Pastries', tagColor: '#EA4335', label: 'Cultured Butter Croissants' },
      { tag: 'Harvest Bowls', tagColor: '#34A853', label: 'Kabocha & Little Gem Salads' },
    ],
    ctaText: 'Click or Press E · Open Menu',
  });
  const kioskScreen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.46, 0.6)),
    ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: kioskTex,
        emissiveMap: kioskTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.48,
        roughness: 0.2,
      }),
    ),
  );
  kioskScreen.position.set(0, 1.12, 0.168);
  kioskGroup.add(kioskScreen);

  addAABBCollider(ctx, 'cafe-backbar', 15.6, -13.0, 7.3, 1.15, 2.5, 'cafe-counter');
  addAABBCollider(ctx, 'cafe-order-kiosk', 11.75, -10.1, 0.66, 0.5, 1.55, 'cafe-kiosk');

  ctx.interactables.push({
    id: 'cafe-order-kiosk',
    kind: 'cafe-counter',
    label: 'Café Digital Order Kiosk',
    subtitle: 'Customize drinks, seasonal specials & fresh California bowls',
    promptText: 'Open Café Menu & Place Order',
    zone: 'cafe',
    position: [11.75, INTERIOR_FLOOR_Y + 1.2, -9.9],
    mesh: kioskGroup,
    radius: 9,
    modalType: 'cafe-menu',
    payloadId: 'order-kiosk',
  });

  // =========================================================================
  // 3. JOHN PATRICK THOMAS'S 3-PANEL "FARM TO TABLE ROUNDTRIP" MURAL
  // Mounted along NW solid north wall (X:[-5.3,+3.1], Z=-13.62) above plush banquette
  // =========================================================================
  const muralGroup = new THREE.Group();
  muralGroup.name = 'art-farm-to-table-mural';
  muralGroup.position.set(-1.1, INTERIOR_FLOOR_Y, -13.62);
  cafeGroup.add(muralGroup);

  // Subtle warm Venetian plaster gallery backdrop framing the triptych
  const muralBackdrop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(8.5, 3.6, 0.05)),
    ctx.materials.venetianPlaster,
  );
  muralBackdrop.position.set(0, 2.8, -0.04);
  muralGroup.add(muralBackdrop);

  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 2.68;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.54, 2.54, 0.08)),
      ctx.materials.paleWhiteOak,
    );
    frame.position.set(px, 2.95, 0);
    frame.castShadow = true;
    muralGroup.add(frame);

    const panelTex = createFarmToTablePanelTexture(ctx, i as 0 | 1 | 2);
    const artPlane = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(2.4, 2.4)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.68 })),
    );
    artPlane.position.set(px, 2.95, 0.046);
    muralGroup.add(artPlane);

    const lamp = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.82, 0.04, 0.18)),
      ctx.materials.warmBrass,
    );
    lamp.position.set(px, 4.35, 0.14);
    const lampGlow = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.74, 0.015, 0.05)),
      ctx.materials.coveGlow,
    );
    lampGlow.position.set(px, 4.325, 0.16);
    muralGroup.add(lamp, lampGlow);
  }

  const muralPlaqueTex = ctx.textures.createSignageTexture({
    title: 'Farm to Table Roundtrip',
    subtitle: 'John Patrick Thomas · Three-Part California Agricultural Mural',
    badge: 'Indoor Public Art',
    bgColor: '#faf6ef',
    textColor: '#202124',
    accentColor: '#34A853',
    width: 1024,
    height: 256,
  });
  const muralPlaque = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(1.7, 0.42)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: muralPlaqueTex, roughness: 0.5 })),
  );
  muralPlaque.position.set(0, 1.45, 0.05);
  muralGroup.add(muralPlaque);

  ctx.interactables.push({
    id: 'art-farm-to-table',
    kind: 'art',
    label: 'Farm to Table Roundtrip',
    subtitle: 'John Patrick Thomas · 3-Panel California Agriculture Mural',
    promptText: 'Explore Farm to Table Roundtrip Mural',
    zone: 'cafe',
    position: [-1.1, INTERIOR_FLOOR_Y + 2.6, -13.2],
    mesh: muralGroup,
    radius: 14,
    modalType: 'art-detail',
    payloadId: 'art-farm-to-table',
  });

  // =========================================================================
  // 4. PLUSH PERIMETER BANQUETTE, ROUND BISTRO TABLES & COMMUNAL HARVEST OAK TABLE
  // (Preserves all 9 original indoor SeatSpots + adds 2 Communal Table seats = 11 indoor!)
  // =========================================================================

  // 4a. Plush vertical-channel cushioned perimeter banquette directly beneath mural
  const banqBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.24, 0.36, 0.78)),
    ctx.materials.paleWhiteOak,
  );
  banqBase.position.set(-1.2, INTERIOR_FLOOR_Y + 0.18, -12.95);
  banqBase.castShadow = true;
  cafeGroup.add(banqBase);

  const banqKick = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.1, 0.07, 0.7)),
    ctx.materials.matteBlackMetal,
  );
  banqKick.position.set(-1.2, INTERIOR_FLOOR_Y + 0.035, -12.95);
  cafeGroup.add(banqKick);

  // Soft tailored seat cushion + vertical channel-stitched backrest panels (warm cream & muted sage)
  const banqSeat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.16, 0.11, 0.72)),
    ctx.materials.fabricOatmeal,
  );
  banqSeat.position.set(-1.2, INTERIOR_FLOOR_Y + 0.425, -12.94);
  cafeGroup.add(banqSeat);

  for (let ch = 0; ch < 12; ch++) {
    const cx = -4.48 + ch * 0.595;
    const channel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.55, 0.56, 0.14)),
      ch % 4 === 1 || ch % 4 === 2 ? ctx.materials.fabricSage : ctx.materials.fabricOatmeal,
    );
    channel.position.set(cx, INTERIOR_FLOOR_Y + 0.74, -13.27);
    cafeGroup.add(channel);
  }
  addAABBCollider(ctx, 'cafe-nw-banquette', -1.2, -12.95, 7.28, 0.86, 1.02, 'cafe-seating');

  const banqXs = [-3.5, -1.2, 1.1];
  banqXs.forEach((bx, idx) => {
    // Round blonde-oak bistro table with sculpted pedestal base
    const tTop = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.47, 0.46, 0.044, 22)),
      ctx.materials.paleWhiteOak,
    );
    tTop.position.set(bx, INTERIOR_FLOOR_Y + 0.74, -11.75);
    tTop.castShadow = true;
    tTop.receiveShadow = true;
    cafeGroup.add(tTop);

    const tStem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.72, 10)),
      ctx.materials.matteBlackMetal,
    );
    tStem.position.set(bx, INTERIOR_FLOOR_Y + 0.36, -11.75);
    cafeGroup.add(tStem);

    const tBase = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.24, 0.25, 0.028, 16)),
      ctx.materials.matteBlackMetal,
    );
    tBase.position.set(bx, INTERIOR_FLOOR_Y + 0.014, -11.75);
    cafeGroup.add(tBase);

    // Ceramic mug + mini stoneware bud vase
    const mug = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.044, 0.037, 0.092, 12)),
      ctx.materials.creamCeramic,
    );
    mug.position.set(bx + 0.15, INTERIOR_FLOOR_Y + 0.808, -11.78);
    cafeGroup.add(mug);

    const budVase = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.026, 0.038, 0.11, 10)),
      idx % 2 === 0 ? ctx.materials.terracottaCeramic : ctx.materials.cafeSageShell,
    );
    budVase.position.set(bx - 0.18, INTERIOR_FLOOR_Y + 0.816, -11.72);
    cafeGroup.add(budVase);

    addCylinderCollider(ctx, `cafe-banq-tbl-${idx}`, bx, -11.75, 0.5, 0.85, 'cafe-table');

    registerClickableSeat(
      ctx,
      cafeGroup,
      `seat-cafe-banquette-${idx + 1}`,
      `Café Mural Banquette ${idx + 1}`,
      'cafe',
      [bx, INTERIOR_FLOOR_Y + 0.04, -12.82],
      [7, INTERIOR_FLOOR_Y + 1.4, -9.8],
      [bx, INTERIOR_FLOOR_Y, -10.65],
    );
  });

  // 4b. Authentic California Palette Sculpted Mid-Century Chairs + Round Blonde-Oak Bistro Tables
  // Palette: Muted Sage (#7d8f7b), Terracotta (#c27858), Warm Cream (#e7dfd3), Matte Charcoal (#34373c)
  const roundBistroConfigs: Array<{
    id: string;
    label: string;
    seatId: string;
    x: number;
    z: number;
    shellMat: THREE.Material;
    look: [number, number, number];
    standDx: number;
  }> = [
    {
      id: 'in-sw-1',
      label: 'Café West Window Table',
      seatId: 'seat-cafe-indoor-1',
      x: -4.1,
      z: -0.2,
      shellMat: ctx.materials.cafeSageShell,
      look: [2, 2.8, 36],
      standDx: 1.0,
    },
    {
      id: 'in-sw-2',
      label: 'Café South-West Corner Table',
      seatId: 'seat-cafe-indoor-2',
      x: -4.1,
      z: 2.1,
      shellMat: ctx.materials.cafeCreamShell,
      look: [2, 2.8, 36],
      standDx: 1.0,
    },
    {
      id: 'in-se-1',
      label: 'Café East Lounge Table',
      seatId: 'seat-cafe-indoor-5',
      x: 18.0,
      z: -0.2,
      shellMat: ctx.materials.matteCharcoalShell,
      look: [8, 2.8, 36],
      standDx: -1.0,
    },
    {
      id: 'in-se-2',
      label: 'Café South-East Window Table',
      seatId: 'seat-cafe-indoor-6',
      x: 18.0,
      z: 2.1,
      shellMat: ctx.materials.cafeTerracottaShell,
      look: [4, 3.0, 36],
      standDx: -1.0,
    },
  ];

  for (const cfg of roundBistroConfigs) {
    const top = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.52, 0.51, 0.048, 24)),
      ctx.materials.paleWhiteOak,
    );
    top.position.set(cfg.x, INTERIOR_FLOOR_Y + 0.74, cfg.z);
    top.castShadow = true;
    top.receiveShadow = true;
    cafeGroup.add(top);

    const ped = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.04, 0.048, 0.72, 12)),
      ctx.materials.matteBlackMetal,
    );
    ped.position.set(cfg.x, INTERIOR_FLOOR_Y + 0.36, cfg.z);
    cafeGroup.add(ped);

    const foot = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.28, 0.29, 0.028, 16)),
      ctx.materials.matteBlackMetal,
    );
    foot.position.set(cfg.x, INTERIOR_FLOOR_Y + 0.014, cfg.z);
    cafeGroup.add(foot);

    const cup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10)),
      ctx.materials.creamCeramic,
    );
    cup.position.set(cfg.x + 0.16, INTERIOR_FLOOR_Y + 0.81, cfg.z - 0.12);
    cafeGroup.add(cup);

    addCylinderCollider(ctx, `cafe-tbl-${cfg.id}`, cfg.x, cfg.z, 0.56, 0.85, 'cafe-table');

    // Sculpted curved mid-century bentwood/shell chair on blonde-oak tapered legs
    const chair = buildSculptedMidCenturyChair(ctx, cfg.shellMat, ctx.materials.paleWhiteOak);
    chair.position.set(cfg.x, INTERIOR_FLOOR_Y, cfg.z - 0.78);
    chair.rotation.y = 0;
    cafeGroup.add(chair);

    registerClickableSeat(
      ctx,
      cafeGroup,
      cfg.seatId,
      cfg.label,
      'cafe',
      [cfg.x, INTERIOR_FLOOR_Y + 0.04, cfg.z - 0.78],
      cfg.look,
      [cfg.x + cfg.standDx, INTERIOR_FLOOR_Y, cfg.z - 0.9],
    );
  }

  // 4c. Signature Communal Harvest Oak Table (X = 7.4, Z = 1.62, between twin South Patio portals!)
  // Preserves exact positions of `cafe-pair-1` (6.58, 2.05) & `cafe-pair-2` (8.22, 2.05)
  // AND seats `seat-cafe-indoor-3` & `seat-cafe-indoor-4`, plus 2 new communal seats!
  const communalTbl = buildOakDisplayTable(
    ctx,
    1.16,
    2.62,
    0.75,
    ctx.materials.paleWhiteOak,
    ctx.materials.warmOak,
  );
  communalTbl.position.set(7.4, INTERIOR_FLOOR_Y, 1.62);
  cafeGroup.add(communalTbl);

  // Tabletop oak herb trough + ceramic carafes along communal table spine
  const trough = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.11, 1.05)),
    ctx.materials.creamCeramic,
  );
  trough.position.set(7.4, INTERIOR_FLOOR_Y + 0.805, 1.62);
  cafeGroup.add(trough);

  for (let h = 0; h < 4; h++) {
    const herb = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.09, 1)),
      h % 2 === 0 ? ctx.materials.oliveFoliage : ctx.materials.ficusFoliage,
    );
    herb.position.set(7.4, INTERIOR_FLOOR_Y + 0.91, 1.24 + h * 0.25);
    cafeGroup.add(herb);
  }

  addAABBCollider(ctx, 'cafe-tbl-in-sc', 7.4, 1.62, 1.22, 2.68, 0.88, 'cafe-table');

  const communalSeats: Array<{
    seatId: string;
    label: string;
    x: number;
    z: number;
    rotY: number;
    shellMat: THREE.Material;
    look: [number, number, number];
    stand: [number, number, number];
  }> = [
    {
      seatId: 'seat-cafe-indoor-3',
      label: 'Communal Harvest Oak Table (SW)',
      x: 6.58,
      z: 2.05,
      rotY: Math.PI / 2,
      shellMat: ctx.materials.cafeTerracottaShell,
      look: [2, 3.0, 36],
      stand: [5.75, INTERIOR_FLOOR_Y, 2.05],
    },
    {
      seatId: 'seat-cafe-indoor-4',
      label: 'Communal Harvest Oak Table (SE)',
      x: 8.22,
      z: 2.05,
      rotY: -Math.PI / 2,
      shellMat: ctx.materials.cafeSageShell,
      look: [2, 3.0, 36],
      stand: [9.05, INTERIOR_FLOOR_Y, 2.05],
    },
    {
      seatId: 'seat-cafe-communal-1',
      label: 'Communal Harvest Oak Table (NW)',
      x: 6.58,
      z: 1.05,
      rotY: Math.PI / 2,
      shellMat: ctx.materials.cafeCreamShell,
      look: [7, INTERIOR_FLOOR_Y + 1.5, -9.8],
      stand: [5.75, INTERIOR_FLOOR_Y, 1.05],
    },
    {
      seatId: 'seat-cafe-communal-2',
      label: 'Communal Harvest Oak Table (NE)',
      x: 8.22,
      z: 1.05,
      rotY: -Math.PI / 2,
      shellMat: ctx.materials.matteCharcoalShell,
      look: [7, INTERIOR_FLOOR_Y + 1.5, -9.8],
      stand: [9.05, INTERIOR_FLOOR_Y, 1.05],
    },
  ];

  for (const cs of communalSeats) {
    const ch = buildSculptedMidCenturyChair(ctx, cs.shellMat, ctx.materials.paleWhiteOak);
    ch.position.set(cs.x, INTERIOR_FLOOR_Y, cs.z);
    ch.rotation.y = cs.rotY;
    cafeGroup.add(ch);

    registerClickableSeat(
      ctx,
      cafeGroup,
      cs.seatId,
      cs.label,
      'cafe',
      [cs.x, INTERIOR_FLOOR_Y + 0.04, cs.z],
      cs.look,
      cs.stand,
    );
  }

  // =========================================================================
  // 5. SUSPENDED WHITE PLANTER TROUGHS WITH TRAILING IVY + TERRACOTTA/BRONZE TREES (Photo 7!)
  // =========================================================================
  buildSuspendedIvyPlanterTroughs(ctx, cafeGroup);

  const cafeTrees: Array<{
    id: string;
    x: number;
    z: number;
    variant: 'olive' | 'ficus';
    pot: 'terracotta' | 'cream' | 'slate';
    scale: number;
    seed: number;
  }> = [
    { id: 'cafe-tree-nw', x: 3.25, z: -13.12, variant: 'olive', pot: 'cream', scale: 1.05, seed: 301 },
    { id: 'cafe-tree-ne', x: 10.72, z: -13.12, variant: 'ficus', pot: 'terracotta', scale: 1.04, seed: 307 },
    { id: 'cafe-tree-sw', x: -5.22, z: 3.12, variant: 'ficus', pot: 'terracotta', scale: 1.08, seed: 313 },
    { id: 'cafe-tree-se', x: 19.18, z: 3.12, variant: 'olive', pot: 'terracotta', scale: 1.06, seed: 319 },
    // Additional tall terracotta/bronze window planters framing the center front glass (Photo 7!)
    { id: 'cafe-tree-win-w', x: 5.9, z: 3.22, variant: 'ficus', pot: 'terracotta', scale: 1.02, seed: 325 },
    { id: 'cafe-tree-win-e', x: 10.1, z: 3.22, variant: 'olive', pot: 'slate', scale: 0.98, seed: 331 },
  ];
  for (const tr of cafeTrees) {
    const tree = buildPottedIndoorTree(ctx, tr.variant, tr.pot, tr.scale, tr.seed);
    tree.position.set(tr.x, INTERIOR_FLOOR_Y, tr.z);
    cafeGroup.add(tree);
    addCylinderCollider(ctx, tr.id, tr.x, tr.z, 0.4, 2.3, 'cafe-planter');
  }

  // Warm indoor glass globe pendants over Espresso Island, Mural Banquette & Communal Table
  // Elevated cleanly by +INTERIOR_FLOOR_Y and 100% clear of menuCanopy!
  for (const [px, pz, drop] of [
    [5.2, -8.65, 4.05],
    [7.0, -8.65, 4.05],
    [8.8, -8.65, 4.05],
    [-3.5, -11.75, 3.55],
    [-1.2, -11.75, 3.55],
    [1.1, -11.75, 3.55],
    [7.4, 1.15, 3.78],
    [7.4, 2.2, 3.78],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, INTERIOR_FLOOR_Y + drop, 0.18);
    pend.position.set(px, 0, pz);
    cafeGroup.add(pend);
  }

  // =========================================================================
  // 6. PHOTO-ACCURATE ELEVATED DARK-WALNUT/IPE WOODEN CAFÉ DECK (Photo 6 0ff7a326.jpg!)
  //    Footprint: X:[-6, 22], Z:[4.0, 15.6], top surface at y = PATIO_DECK_Y = 0.98m
  //    Cleanly notched around stairs-cafe-deck (X:[0.0, 7.5], Z:[14.2, 15.6])!
  // =========================================================================
  const patioGroup = new THREE.Group();
  patioGroup.name = 'cafe-outdoor-dark-wood-deck';
  cafeGroup.add(patioGroup);

  // 6a. Rich dark espresso/walnut horizontal-slatted wooden deck floor slabs (0.04m thick, flush at 0.98m)
  const deckSlabThickness = 0.04;
  const deckSlabCenterY = PATIO_DECK_Y - deckSlabThickness * 0.5;
  const deckSections: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
    // Main northern deck expanse (X:[-6, 22], Z:[4.0, 14.2])
    { minX: -6.0, maxX: 22.0, minZ: 4.0, maxZ: 14.2 },
    // South-West deck wing (west of stairs-cafe-deck X:[0.0, 7.5])
    { minX: -6.0, maxX: 0.0, minZ: 14.2, maxZ: 15.6 },
    // South-East deck wing (east of stairs-cafe-deck X:[0.0, 7.5])
    { minX: 7.5, maxX: 22.0, minZ: 14.2, maxZ: 15.6 },
  ];
  for (const ds of deckSections) {
    const w = ds.maxX - ds.minX;
    const d = ds.maxZ - ds.minZ;
    const mesh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, deckSlabThickness, d)),
      ctx.materials.darkWalnutDeck,
    );
    mesh.position.set((ds.minX + ds.maxX) * 0.5, deckSlabCenterY, (ds.minZ + ds.maxZ) * 0.5);
    mesh.receiveShadow = true;
    patioGroup.add(mesh);
  }

  // Crisp dark-bronze threshold edging framing the top of stairs-cafe-deck (Photo 6!)
  const stairLip = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.56, 0.046, 0.08)),
    ctx.materials.matteDarkBronze,
  );
  stairLip.position.set(3.75, deckSlabCenterY + 0.002, 14.2);
  patioGroup.add(stairLip);

  // 6b. CONTINUOUS BUILT-IN HORIZONTAL-SLATTED DARK-WOOD PERIMETER BENCHES WITH CUSHIONS (Photo 6!)
  //     Uses a single InstancedMesh for all crisp horizontal walnut slats across all 4 perimeter runs!
  const benchSlatMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  interface PerimeterBenchSpec {
    id: string;
    axis: 'x' | 'z';
    fixed: number;
    start: number;
    end: number;
    faceSign: 1 | -1; // +1 faces +Z or +X; -1 faces -Z or -X
    seats: Array<{ id: string; label: string; coord: number; lookAt: [number, number, number] }>;
  }

  const benchSpecs: PerimeterBenchSpec[] = [
    // West Edge Built-In Bench (Photo 6 left foreground! Facing East +X across the deck)
    {
      id: 'patio-bench-west',
      axis: 'z',
      fixed: -5.42,
      start: 5.4,
      end: 14.65,
      faceSign: 1,
      seats: [
        {
          id: 'seat-patio-bench-1',
          label: 'Café Deck Built-In Wood Bench (West-North)',
          coord: 7.8,
          lookAt: [12, PATIO_DECK_Y + 1.8, 10],
        },
        {
          id: 'seat-patio-bench-2',
          label: 'Café Deck Built-In Wood Bench (West-South)',
          coord: 12.2,
          lookAt: [8, PATIO_DECK_Y + 2.0, 28],
        },
      ],
    },
    // South-West Parapet Built-In Bench (clear west of stairs-cafe-deck X:[0.0, 7.5] & stair planter!)
    {
      id: 'patio-bench-sw',
      axis: 'x',
      fixed: 15.08,
      start: -4.9,
      end: -1.14,
      faceSign: -1,
      seats: [
        {
          id: 'seat-patio-bench-3',
          label: 'Café Deck Built-In Wood Bench (South-West)',
          coord: -3.0,
          lookAt: [4, PATIO_DECK_Y + 3.2, -2],
        },
      ],
    },
    // South-East Parapet Built-In Bench (clear east of stairs-cafe-deck X:[0.0, 7.5] & stair planter!)
    {
      id: 'patio-bench-se',
      axis: 'x',
      fixed: 15.08,
      start: 8.74,
      end: 20.6,
      faceSign: -1,
      seats: [
        {
          id: 'seat-patio-bench-4',
          label: 'Café Deck Built-In Wood Bench (South-Center)',
          coord: 11.4,
          lookAt: [8, PATIO_DECK_Y + 3.2, -2],
        },
        {
          id: 'seat-patio-bench-5',
          label: 'Café Deck Built-In Wood Bench (South-East)',
          coord: 17.6,
          lookAt: [12, PATIO_DECK_Y + 3.2, -2],
        },
      ],
    },
    // East Edge Built-In Bench (inset cleanly to X = 20.95, 100% clear of mast-s3 V-column at X = 22, Z = 11!)
    {
      id: 'patio-bench-east',
      axis: 'z',
      fixed: 20.95,
      start: 5.4,
      end: 14.65,
      faceSign: -1,
      seats: [
        {
          id: 'seat-patio-bench-6',
          label: 'Café Deck Built-In Wood Bench (East)',
          coord: 10.0,
          lookAt: [4, PATIO_DECK_Y + 1.8, 12],
        },
      ],
    },
  ];

  const benchCushionMats = [
    ctx.materials.fabricSlate,
    ctx.materials.fabricSage,
    ctx.materials.fabricMustard,
    ctx.materials.fabricTerracotta,
  ];

  for (let bi = 0; bi < benchSpecs.length; bi++) {
    const bs = benchSpecs[bi];
    const len = bs.end - bs.start;
    const mid = (bs.start + bs.end) * 0.5;
    const benchD = 0.64;
    const seatH = 0.44;
    const backH = 0.42;

    // Dark recessed structural steel plinth under bench
    const plinth = new THREE.Mesh(
      ctx.registry.trackGeo(
        bs.axis === 'x'
          ? new THREE.BoxGeometry(len - 0.14, 0.36, benchD - 0.14)
          : new THREE.BoxGeometry(benchD - 0.14, 0.36, len - 0.14),
      ),
      ctx.materials.matteDarkBronze,
    );
    plinth.position.set(
      bs.axis === 'x' ? mid : bs.fixed,
      PATIO_DECK_Y + 0.18,
      bs.axis === 'x' ? bs.fixed : mid,
    );
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    patioGroup.add(plinth);

    // 7 horizontal dark-walnut slats forming the seat deck (Photo 6 slatted bench look!)
    for (let s = 0; s < 7; s++) {
      const off = -benchD * 0.44 + (s / 6) * (benchD * 0.88);
      if (bs.axis === 'x') {
        dummy.position.set(mid, PATIO_DECK_Y + seatH, bs.fixed + off);
        dummy.scale.set(len, 0.042, 0.068);
      } else {
        dummy.position.set(bs.fixed + off, PATIO_DECK_Y + seatH, mid);
        dummy.scale.set(0.068, 0.042, len);
      }
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      benchSlatMatrices.push(dummy.matrix.clone());
    }

    // 5 horizontal dark-walnut slats forming the integrated slatted backrest
    const backOffset = -bs.faceSign * (benchD * 0.42);
    for (let b = 0; b < 5; b++) {
      const by = PATIO_DECK_Y + seatH + 0.08 + b * 0.082;
      if (bs.axis === 'x') {
        dummy.position.set(mid, by, bs.fixed + backOffset);
        dummy.scale.set(len, 0.056, 0.052);
      } else {
        dummy.position.set(bs.fixed + backOffset, by, mid);
        dummy.scale.set(0.052, 0.056, len);
      }
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      benchSlatMatrices.push(dummy.matrix.clone());
    }

    // Muted slate-blue & olive/terracotta back/seat throw cushions along bench (Photo 6!)
    const cushionCount = Math.max(2, Math.floor(len / 2.2));
    for (let c = 0; c < cushionCount; c++) {
      const p = bs.start + 0.9 + (c / Math.max(1, cushionCount - 1)) * Math.max(0.1, len - 1.8);
      const cMat = benchCushionMats[(bi + c) % benchCushionMats.length];
      const backPillow = new THREE.Mesh(
        ctx.registry.trackGeo(
          bs.axis === 'x'
            ? new THREE.BoxGeometry(0.56, 0.34, 0.13)
            : new THREE.BoxGeometry(0.13, 0.34, 0.56),
        ),
        cMat,
      );
      backPillow.position.set(
        bs.axis === 'x' ? p : bs.fixed + backOffset + bs.faceSign * 0.1,
        PATIO_DECK_Y + seatH + 0.2,
        bs.axis === 'x' ? bs.fixed + backOffset + bs.faceSign * 0.1 : p,
      );
      patioGroup.add(backPillow);

      const seatPad = new THREE.Mesh(
        ctx.registry.trackGeo(
          bs.axis === 'x'
            ? new THREE.BoxGeometry(0.68, 0.048, 0.44)
            : new THREE.BoxGeometry(0.44, 0.048, 0.68),
        ),
        benchCushionMats[(bi + c + 2) % benchCushionMats.length],
      );
      seatPad.position.set(
        bs.axis === 'x' ? p : bs.fixed + bs.faceSign * 0.06,
        PATIO_DECK_Y + seatH + 0.044,
        bs.axis === 'x' ? bs.fixed + bs.faceSign * 0.06 : p,
      );
      patioGroup.add(seatPad);
    }

    // Exact bench AABB collider elevated at PATIO_DECK_Y
    addAABBCollider(
      ctx,
      bs.id,
      bs.axis === 'x' ? mid : bs.fixed,
      bs.axis === 'x' ? bs.fixed : mid,
      bs.axis === 'x' ? len + 0.08 : benchD + 0.08,
      bs.axis === 'x' ? benchD + 0.08 : len + 0.08,
      seatH + backH,
      'patio-bench',
      PATIO_DECK_Y,
    );

    // Register clickable perimeter bench SeatSpots!
    for (const s of bs.seats) {
      const sx = bs.axis === 'x' ? s.coord : bs.fixed + bs.faceSign * 0.1;
      const sz = bs.axis === 'x' ? bs.fixed + bs.faceSign * 0.1 : s.coord;
      const standX = bs.axis === 'x' ? s.coord : bs.fixed + bs.faceSign * 0.92;
      const standZ = bs.axis === 'x' ? bs.fixed + bs.faceSign * 0.92 : s.coord;
      registerClickableSeat(
        ctx,
        patioGroup,
        s.id,
        s.label,
        'cafe-patio',
        [sx, PATIO_DECK_Y + 0.04, sz],
        s.lookAt,
        [standX, PATIO_DECK_Y, standZ],
        0.46,
      );
    }
  }

  // Single InstancedMesh for ALL horizontal dark-walnut bench slats (1 draw call!)
  const slatUnitGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const benchSlatsInst = new THREE.InstancedMesh(
    slatUnitGeo,
    ctx.materials.darkWalnutSlats,
    benchSlatMatrices.length,
  );
  benchSlatsInst.castShadow = true;
  benchSlatsInst.receiveShadow = true;
  for (let i = 0; i < benchSlatMatrices.length; i++) {
    benchSlatsInst.setMatrixAt(i, benchSlatMatrices[i]);
  }
  benchSlatsInst.instanceMatrix.needsUpdate = true;
  patioGroup.add(benchSlatsInst);

  // 6c. 8 CREAM/TAN SQUARE MARKET UMBRELLAS + WHITE PEDESTAL TABLES + MODERN OUTDOOR CHAIRS (Photo 6!)
  //     Cleanly clear of both Café doorways (X:[0.5,5.5], [11,15.5]), stairs (X:[0,7.5], Z:[14.2,15.6]),
  //     and LOCATIONS['cafe-patio'] teleport landing at (7, 0.98, 12.2)!
  const whiteTableMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f2f0ec', roughness: 0.34, metalness: 0.06 }),
  );
  const deckChairMats = [
    ctx.materials.matteCharcoalShell,
    ctx.materials.cafeSageShell,
    ctx.materials.fabricMustard,
    ctx.materials.cafeTerracottaShell,
  ];

  const patioTables: Array<{
    id: string;
    label: string;
    x: number;
    z: number;
    wide: boolean;
    colorIdx: number;
    registerSeats: boolean;
  }> = [
    // Row 1 (North-Mid, 4 umbrellas)
    { id: 'patio-w1', label: 'Café Deck West-North Table', x: -2.6, z: 7.6, wide: true, colorIdx: 0, registerSeats: true },
    { id: 'patio-c1', label: 'Café Deck Center Overlook Table', x: 8.0, z: 7.6, wide: true, colorIdx: 1, registerSeats: true },
    { id: 'patio-e1', label: 'Café Deck East-Center Table', x: 13.4, z: 7.6, wide: false, colorIdx: 2, registerSeats: true },
    { id: 'patio-e2', label: 'Café Deck East-North Table', x: 18.4, z: 7.6, wide: false, colorIdx: 0, registerSeats: true },
    // Row 2 (South-Mid, 4 umbrellas — keeps stairs X:[0,7.5] & teleport (7, 12.2) 100% open!)
    { id: 'patio-w2', label: 'Café Deck West-South Table', x: -2.6, z: 12.1, wide: true, colorIdx: 2, registerSeats: true },
    { id: 'patio-se1', label: 'Café Deck Orb-View Table', x: 10.4, z: 12.1, wide: false, colorIdx: 0, registerSeats: true },
    { id: 'patio-se2', label: 'Café Deck South-Center Table', x: 14.6, z: 12.1, wide: false, colorIdx: 1, registerSeats: false },
    { id: 'patio-se3', label: 'Café Deck South-East Table', x: 18.6, z: 12.1, wide: false, colorIdx: 3, registerSeats: false },
  ];

  const icedCoffeeFillMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#8f5b38', roughness: 0.35 }),
  );

  let patioSeatIdx = 1;
  for (const pt of patioTables) {
    const tbl = new THREE.Group();
    tbl.position.set(pt.x, PATIO_DECK_Y, pt.z);
    patioGroup.add(tbl);

    // Crisp white square or twin-pedestal white dining tabletop on flat circular white disc base (Photo 6!)
    const tableW = pt.wide ? 1.48 : 1.08;
    const tableD = pt.wide ? 0.96 : 1.08;

    const top = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(tableW, 0.044, tableD)),
      whiteTableMat,
    );
    top.position.y = 0.74;
    top.castShadow = true;
    top.receiveShadow = true;
    tbl.add(top);

    const pedOffsets = pt.wide ? [-0.38, 0.38] : [0];
    for (const px of pedOffsets) {
      const stem = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.72, 12)),
        whiteTableMat,
      );
      stem.position.set(px, 0.36, 0);
      tbl.add(stem);

      const discBase = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.022, 18)),
        whiteTableMat,
      );
      discBase.position.set(px, 0.011, 0);
      discBase.receiveShadow = true;
      tbl.add(discBase);
    }

    // Small iced Sightglass coffee cup accent
    const icedCup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.044, 0.034, 0.125, 12)),
      ctx.materials.glassClear,
    );
    icedCup.position.set(0.24, 0.825, 0.14);
    const coffeeFill = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.038, 0.03, 0.09, 10)),
      icedCoffeeFillMat,
    );
    coffeeFill.position.set(0.24, 0.81, 0.14);
    tbl.add(icedCup, coffeeFill);

    // Cream/tan square architectural market umbrella centered slightly offset so pole stays sleek
    const umbrella = buildSquareMarketUmbrella(ctx);
    umbrella.position.set(0, 0, -0.02);
    tbl.add(umbrella);

    addAABBCollider(
      ctx,
      `patio-tbl-${pt.id}`,
      pt.x,
      pt.z,
      tableW + 0.08,
      tableD + 0.08,
      0.9,
      'patio-table',
      PATIO_DECK_Y,
    );

    // Modern dark-charcoal / olive / mustard outdoor chairs flanking north & south
    const chairNorth = buildSculptedMidCenturyChair(
      ctx,
      deckChairMats[pt.colorIdx % deckChairMats.length],
      ctx.materials.matteBlackMetal,
    );
    chairNorth.position.set(pt.x - 0.24, PATIO_DECK_Y, pt.z - (tableD * 0.5 + 0.28));
    chairNorth.rotation.y = 0;
    patioGroup.add(chairNorth);

    const chairSouth = buildSculptedMidCenturyChair(
      ctx,
      deckChairMats[(pt.colorIdx + 1) % deckChairMats.length],
      ctx.materials.matteBlackMetal,
    );
    chairSouth.position.set(pt.x + 0.24, PATIO_DECK_Y, pt.z + (tableD * 0.5 + 0.28));
    chairSouth.rotation.y = Math.PI;
    patioGroup.add(chairSouth);

    if (pt.registerSeats) {
      registerClickableSeat(
        ctx,
        patioGroup,
        `seat-patio-${patioSeatIdx++}`,
        `${pt.label} · Plaza View`,
        'cafe-patio',
        [pt.x - 0.24, PATIO_DECK_Y + 0.04, pt.z - (tableD * 0.5 + 0.28)],
        [2, 3.8, 36],
        [pt.x - 1.15, PATIO_DECK_Y, pt.z - (tableD * 0.5 + 0.28)],
      );

      registerClickableSeat(
        ctx,
        patioGroup,
        `seat-patio-${patioSeatIdx++}`,
        `${pt.label} · Canopy View`,
        'cafe-patio',
        [pt.x + 0.24, PATIO_DECK_Y + 0.04, pt.z + (tableD * 0.5 + 0.28)],
        [6, 6.2, -6],
        [pt.x + 1.15, PATIO_DECK_Y, pt.z + (tableD * 0.5 + 0.28)],
      );
    }
  }

  // 6d. TALL MATTE DARK-BRONZE CYLINDRICAL PLANTERS FLANKING STAIRS & DECK CORNERS (Photo 6!)
  const bronzePlanterPositions: Array<{ id: string; x: number; z: number; r: number; h: number; seed: number }> = [
    // Flanking concrete stair opening (strictly outside stairs-cafe-deck X:[0.0, 7.5] & cheek curbs!)
    { id: 'patio-planter-stair-w', x: -0.64, z: 14.52, r: 0.42, h: 0.94, seed: 601 },
    { id: 'patio-planter-stair-e', x: 8.14, z: 14.52, r: 0.42, h: 0.94, seed: 607 },
    // Flanking west & east northern deck corners beside glass facade
    { id: 'patio-planter-nw', x: -5.28, z: 4.68, r: 0.38, h: 0.88, seed: 613 },
    { id: 'patio-planter-ne', x: 20.95, z: 4.68, r: 0.38, h: 0.88, seed: 619 },
  ];

  const deckShrubMats = [
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#3b5236', roughness: 0.84 })),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#2d402b', roughness: 0.86 })),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#506449', roughness: 0.82 })),
  ];

  for (const bp of bronzePlanterPositions) {
    const planter = buildTallBronzePlanter(ctx, deckShrubMats, bp.r, bp.h, bp.seed);
    planter.position.set(bp.x, PATIO_DECK_Y, bp.z);
    patioGroup.add(planter);
    addCylinderCollider(ctx, bp.id, bp.x, bp.z, bp.r + 0.05, bp.h + 0.45, 'patio-planter', PATIO_DECK_Y);
  }
}
