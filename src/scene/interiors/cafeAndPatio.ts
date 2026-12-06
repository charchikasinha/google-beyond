import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildModernChair,
  buildPendantLight,
  createPortraitKioskTexture,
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

  // Warm sunlit California sky backdrop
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
    // Panel 1: Golden sun, organic terraced rows & Bay Area Coast live oak
    c.fillStyle = '#fde68a';
    c.beginPath();
    c.arc(130, 125, 62, 0, Math.PI * 2);
    c.fill();
    // Stylized oak tree
    c.fillStyle = '#5c3c28';
    c.fillRect(344, 195, 24, 96);
    c.fillStyle = '#38633e';
    c.beginPath();
    c.arc(356, 175, 68, 0, Math.PI * 2);
    c.arc(312, 195, 46, 0, Math.PI * 2);
    c.arc(402, 195, 44, 0, Math.PI * 2);
    c.fill();
    // Terraced crop lines
    c.strokeStyle = '#d9e3a8';
    c.lineWidth = 4;
    for (let r = 0; r < 4; r++) {
      c.beginPath();
      c.moveTo(20, 340 + r * 26);
      c.quadraticCurveTo(256, 305 + r * 26, 492, 348 + r * 26);
      c.stroke();
    }
  } else if (panelIndex === 1) {
    // Panel 2: California citrus orchard, vibrant heirloom harvest & produce wheels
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
    // Stylized bicycle wheel motif (farm-to-table roundtrip)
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
    // Panel 3: Communal table feast under sweeping Gradient Canopy arch
    c.strokeStyle = '#ffffff';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(30, 145);
    c.quadraticCurveTo(256, 48, 482, 145);
    c.stroke();
    // Festive communal dining bowls & espresso cups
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

  // Subtle warm top accent bar
  c.fillStyle = side === 'coffee' ? '#d49a54' : '#6f9b6e';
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

function buildEspressoMachine(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();

  // Main brushed stainless steel housing (3-group La Marzocco style)
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.92, 0.44, 0.52)),
    ctx.materials.brushedSteel,
  );
  body.position.set(0, 0.28, -0.05);
  body.castShadow = false;
  g.add(body);

  // Drip tray deck
  const tray = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.9, 0.06, 0.24)),
    ctx.materials.matteBlackMetal,
  );
  tray.position.set(0, 0.03, 0.2);
  g.add(tray);

  // 3 stainless group heads + angled portafilter handles
  for (const gx of [-0.28, 0, 0.28]) {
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

    // Porcelain cup warming on top deck
    const cup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.04, 0.032, 0.075, 12)),
      ctx.materials.chalkPlaster,
    );
    cup.position.set(gx, 0.54, -0.04);
    g.add(cup);
  }

  // Twin stainless steam wands
  for (const sx of [-0.4, 0.4]) {
    const wand = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8)),
      ctx.materials.brushedSteel,
    );
    wand.position.set(sx, 0.22, 0.24);
    wand.rotation.z = sx < 0 ? 0.2 : -0.2;
    g.add(wand);
  }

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

function buildPastryCase(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const w = 1.65;
  const h = 0.56;
  const d = 0.68;

  // Base metallic trim + lit interior shelves
  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.04, d)),
    ctx.materials.travertine,
  );
  base.position.y = 0.02;
  g.add(base);

  const glassShell = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.02, h, d - 0.02)),
    ctx.materials.glassClear,
  );
  glassShell.position.y = 0.04 + h * 0.5;
  g.add(glassShell);

  const midShelf = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.08, 0.016, d - 0.12)),
    ctx.materials.glassFrosted,
  );
  midShelf.position.y = 0.3;
  g.add(midShelf);

  // Warm interior LED lighting bar at top of pastry case
  const lightBar = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.12, 0.02, 0.04)),
    ctx.materials.coveGlow,
  );
  lightBar.position.set(0, h, 0);
  g.add(lightBar);

  // Golden laminated croissants on lower shelf
  const croissantMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#d69043', roughness: 0.65 }),
  );
  for (let i = 0; i < 4; i++) {
    const cr = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.068, 0.028, 8, 12, Math.PI * 1.15)),
      croissantMat,
    );
    cr.rotation.x = Math.PI / 2;
    cr.position.set(-0.56 + i * 0.24, 0.075, 0.08);
    g.add(cr);
  }

  // California fresh harvest bowls on lower right
  const bowlColors = ['#698e54', '#d87a3e', '#9c4c63'];
  for (let i = 0; i < 3; i++) {
    const bowl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.11, 0.075, 0.065, 14)),
      ctx.materials.chalkPlaster,
    );
    bowl.position.set(0.28 + i * 0.22, 0.075, 0.04);
    g.add(bowl);

    const greens = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.085, 10, 8)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({ color: bowlColors[i], roughness: 0.85 }),
      ),
    );
    greens.scale.set(1, 0.45, 1);
    greens.position.set(0.28 + i * 0.22, 0.115, 0.04);
    g.add(greens);
  }

  // Fruit muffins & cupcakes on mid shelf (y = 0.31)
  const muffinColors = ['#a6693d', '#c75a66', '#6b422d', '#e5ba62', '#8f5236'];
  for (let m = 0; m < 5; m++) {
    const cup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.04, 0.055, 12)),
      ctx.materials.fabricOatmeal,
    );
    cup.position.set(-0.52 + m * 0.26, 0.34, 0);
    g.add(cup);

    const top = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.055, 12, 10)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({ color: muffinColors[m], roughness: 0.72 }),
      ),
    );
    top.position.set(-0.52 + m * 0.26, 0.375, 0);
    g.add(top);
  }

  return g;
}

function buildShadeUmbrella(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();

  // Heavy travertine umbrella base weight
  const base = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16)),
    ctx.materials.matteBlackMetal,
  );
  base.position.y = 0.04;
  g.add(base);

  // Matte charcoal central pole
  const pole = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 2.95, 12)),
    ctx.materials.matteBlackMetal,
  );
  pole.position.y = 1.48;
  pole.castShadow = true;
  g.add(pole);

  // Warm sand/cream architectural octagonal canvas shade canopy
  const canvasMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f2ece0',
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  const canopy = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.ConeGeometry(1.78, 0.52, 8, 1, true)),
    canvasMat,
  );
  canopy.position.y = 2.95;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  // Top vented wind cap
  const ventCap = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.ConeGeometry(0.45, 0.16, 8)),
    canvasMat,
  );
  ventCap.position.y = 3.24;
  g.add(ventCap);

  // Warm glowing under-hub lantern ring for dusk/night patio ambiance
  const hubGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 18)),
    ctx.materials.pendantGlow,
  );
  hubGlow.rotation.x = Math.PI / 2;
  hubGlow.position.y = 2.66;
  g.add(hubGlow);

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
 * Builds Café @ Mountain View (X:[-6,20], Z:[-14,4]) and its Shaded Outdoor Teak Patio
 * furniture & umbrellas (X:[-6,22], Z:[4,16]).
 */
export function buildCafeAndPatio(ctx: InteriorBuildContext): void {
  const cafeGroup = new THREE.Group();
  cafeGroup.name = 'venue-cafe-and-patio';
  ctx.root.add(cafeGroup);

  // =========================================================================
  // 1. SCULPTED FLUTED-WOOD & TERRAZZO ESPRESSO & PASTRY ISLAND
  // Centered at (7.0, -9.9), leaving 3.4m behind to Concourse Portal (Z=-14, X:[4,10])
  // and 7.6m in front to teleport [7, -1.5]!
  // =========================================================================
  const counterGroup = new THREE.Group();
  counterGroup.name = 'cafe-espresso-island';
  counterGroup.position.set(7.0, INTERIOR_FLOOR_Y, -9.9);
  cafeGroup.add(counterGroup);

  const islandW = 4.9;
  const islandD = 1.32;
  const islandH = 1.02;

  // Fluted blonde-oak sculptural counter base + curved bullnose ends
  const baseBody = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(islandW - 0.8, islandH, islandD)),
    ctx.materials.flutedOak,
  );
  baseBody.position.y = islandH * 0.5;
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  counterGroup.add(baseBody);

  for (const sx of [-1, 1]) {
    const endCap = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(islandD * 0.5, islandD * 0.5, islandH, 20)),
      ctx.materials.flutedOak,
    );
    endCap.position.set(sx * (islandW * 0.5 - 0.4), islandH * 0.5, 0);
    endCap.castShadow = true;
    counterGroup.add(endCap);
  }

  // Light honed terrazzo counter slab
  const slab = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(islandW - 0.72, 0.065, islandD + 0.1)),
    ctx.materials.travertine,
  );
  slab.position.y = islandH + 0.032;
  slab.receiveShadow = true;
  counterGroup.add(slab);
  for (const sx of [-1, 1]) {
    const slabCap = new THREE.Mesh(
      ctx.registry.trackGeo(
        new THREE.CylinderGeometry((islandD + 0.1) * 0.5, (islandD + 0.1) * 0.5, 0.065, 20),
      ),
      ctx.materials.travertine,
    );
    slabCap.position.set(sx * (islandW * 0.5 - 0.36), islandH + 0.032, 0);
    counterGroup.add(slabCap);
  }

  // Gleaming 3-group stainless espresso machine (west-center of bar)
  const espresso = buildEspressoMachine(ctx);
  espresso.position.set(-1.35, islandH + 0.065, -0.05);
  counterGroup.add(espresso);

  // Twin Sightglass coffee grinders beside espresso machine
  const grinder1 = buildCoffeeGrinder(ctx);
  grinder1.position.set(-0.62, islandH + 0.065, -0.14);
  const grinder2 = buildCoffeeGrinder(ctx);
  grinder2.position.set(-0.34, islandH + 0.065, -0.14);
  counterGroup.add(grinder1, grinder2);

  // Brass Pour-Over Dripper Bar (center)
  const pourRack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.66, 0.025, 0.16)),
    ctx.materials.warmBrass,
  );
  pourRack.position.set(0.22, islandH + 0.31, 0.08);
  counterGroup.add(pourRack);
  for (const px of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)),
      ctx.materials.warmBrass,
    );
    leg.position.set(0.22 + px, islandH + 0.185, 0.08);
    counterGroup.add(leg);
  }
  for (const dx of [-0.18, 0, 0.18]) {
    const dripper = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.ConeGeometry(0.062, 0.085, 12)),
      ctx.materials.chalkPlaster,
    );
    dripper.rotation.x = Math.PI;
    dripper.position.set(0.22 + dx, islandH + 0.34, 0.08);
    counterGroup.add(dripper);

    const carafe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.055, 0.13, 12)),
      ctx.materials.glassClear,
    );
    carafe.position.set(0.22 + dx, islandH + 0.13, 0.08);
    counterGroup.add(carafe);
  }

  // Illuminated Glass Pastry Case (east half of bar)
  const pastryCase = buildPastryCase(ctx);
  pastryCase.position.set(1.42, islandH + 0.065, 0.05);
  counterGroup.add(pastryCase);

  // Crisp Overhead Suspended Digital Menu Boards above the Espresso Island
  const coffeeMenuTex = createCafeMenuBoardTexture(ctx, 'coffee');
  const foodMenuTex = createCafeMenuBoardTexture(ctx, 'food');

  const menuCanopy = new THREE.Group();
  menuCanopy.position.set(0, 3.45, 0);
  counterGroup.add(menuCanopy);

  for (const rx of [-1.8, 0, 1.8]) {
    const rod = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, STANDARD_CEILING_Y - 3.6, 8)),
      ctx.materials.matteBlackMetal,
    );
    rod.position.set(rx, (STANDARD_CEILING_Y - 3.45) * 0.5 + 0.2, 0);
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
  // 2. ALL-ELECTRIC KITCHEN PASS & ORDER KIOSK (NE Solid Wall X:[11.4,19.4], Z:[-13.5,-11.4])
  // =========================================================================
  const kitchenPass = new THREE.Group();
  kitchenPass.name = 'cafe-all-electric-kitchen';
  cafeGroup.add(kitchenPass);

  const backCounter = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.2, 0.96, 1.0)),
    ctx.materials.travertine,
  );
  backCounter.position.set(15.6, INTERIOR_FLOOR_Y + 0.48, -13.0);
  backCounter.castShadow = true;
  kitchenPass.add(backCounter);

  // Shelving with Sightglass coffee bags & ceramic stacks
  for (const sy of [1.75, 2.45]) {
    const sh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(6.8, 0.05, 0.36)),
      ctx.materials.blondeOak,
    );
    sh.position.set(15.6, INTERIOR_FLOOR_Y + sy, -13.55);
    kitchenPass.add(sh);

    for (let i = 0; i < 10; i++) {
      const bag = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.14, 0.24, 0.1)),
        i % 3 === 0 ? ctx.materials.fabricOatmeal : i % 3 === 1 ? ctx.materials.fabricTerracotta : ctx.materials.fabricSage,
      );
      bag.position.set(12.6 + i * 0.65, INTERIOR_FLOOR_Y + sy + 0.145, -13.5);
      kitchenPass.add(bag);
    }
  }

  // Freestanding Digital Self-Order Kiosk at (11.75, -10.1)
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(11.75, INTERIOR_FLOOR_Y, -10.1);
  kioskGroup.rotation.y = -0.35;
  cafeGroup.add(kioskGroup);

  const kioskStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.54, 1.48, 0.32)),
    ctx.materials.blondeOak,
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
  // Mounted along NW solid north wall (X:[-5.3,+3.1], Z=-13.62) above cushioned banquette
  // =========================================================================
  const muralGroup = new THREE.Group();
  muralGroup.name = 'art-farm-to-table-mural';
  muralGroup.position.set(-1.1, INTERIOR_FLOOR_Y, -13.62);
  cafeGroup.add(muralGroup);

  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 2.68;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.54, 2.54, 0.08)),
      ctx.materials.blondeOak,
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

    // Warm gallery picture light bar above each mural panel
    const lamp = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.75, 0.04, 0.18)),
      ctx.materials.warmBrass,
    );
    lamp.position.set(px, 4.35, 0.14);
    muralGroup.add(lamp);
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
  // 4. INDOOR CAFÉ BANQUETTE & DINING TABLES (9 CLICKABLE SEATSPOTS)
  // =========================================================================

  // 4a. NW Cushioned Banquette tucked beneath the mural (X:[-4.8,+2.4], Z=-12.85)
  const banqBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.2, 0.38, 0.78)),
    ctx.materials.blondeOak,
  );
  banqBase.position.set(-1.2, INTERIOR_FLOOR_Y + 0.19, -12.95);
  banqBase.castShadow = true;
  cafeGroup.add(banqBase);

  const banqSeat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.14, 0.1, 0.72)),
    ctx.materials.fabricTerracotta,
  );
  banqSeat.position.set(-1.2, INTERIOR_FLOOR_Y + 0.43, -12.95);
  cafeGroup.add(banqSeat);

  const banqBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.14, 0.55, 0.14)),
    ctx.materials.fabricTerracotta,
  );
  banqBack.position.set(-1.2, INTERIOR_FLOOR_Y + 0.74, -13.28);
  cafeGroup.add(banqBack);
  addAABBCollider(ctx, 'cafe-nw-banquette', -1.2, -12.95, 7.25, 0.85, 1.0, 'cafe-seating');

  const banqXs = [-3.5, -1.2, 1.1];
  banqXs.forEach((bx, idx) => {
    // Round bistro oak table in front of banquette
    const tTop = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.045, 20)),
      ctx.materials.blondeOak,
    );
    tTop.position.set(bx, INTERIOR_FLOOR_Y + 0.74, -11.75);
    tTop.castShadow = true;
    cafeGroup.add(tTop);
    const tStem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.72, 10)),
      ctx.materials.matteBlackMetal,
    );
    tStem.position.set(bx, INTERIOR_FLOOR_Y + 0.36, -11.75);
    cafeGroup.add(tStem);
    const tBase = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 14)),
      ctx.materials.matteBlackMetal,
    );
    tBase.position.set(bx, INTERIOR_FLOOR_Y + 0.015, -11.75);
    cafeGroup.add(tBase);

    // Porcelain coffee mug on table
    const mug = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.045, 0.038, 0.095, 12)),
      ctx.materials.chalkPlaster,
    );
    mug.position.set(bx + 0.14, INTERIOR_FLOOR_Y + 0.81, -11.78);
    cafeGroup.add(mug);

    addCylinderCollider(ctx, `cafe-banq-tbl-${idx}`, bx, -11.75, 0.5, 0.85, 'cafe-table');

    registerClickableSeat(
      ctx,
      cafeGroup,
      `seat-cafe-banquette-${idx + 1}`,
      `Café Mural Banquette ${idx + 1}`,
      'cafe',
      [bx, INTERIOR_FLOOR_Y + 0.04, -12.82],
      [7, 1.4, -9.8],
      [bx, INTERIOR_FLOOR_Y, -10.65],
    );
  });

  // 4b. Indoor Window & Lounge Tables (SW, South-Center Divider, SE)
  const indoorTableConfigs: Array<{
    id: string;
    label: string;
    x: number;
    z: number;
    cushion: THREE.Material;
    seatOffsets: Array<{ dx: number; dz: number; rotY: number; look: [number, number, number]; standDx: number; standDz: number }>;
  }> = [
    {
      id: 'in-sw-1',
      label: 'Café West Window Table',
      x: -4.1,
      z: -0.2,
      cushion: ctx.materials.fabricSage,
      seatOffsets: [
        { dx: 0, dz: -0.78, rotY: 0, look: [2, 2.0, 26], standDx: 1.0, standDz: -0.9 },
      ],
    },
    {
      id: 'in-sw-2',
      label: 'Café South-West Corner Table',
      x: -4.1,
      z: 2.1,
      cushion: ctx.materials.fabricOatmeal,
      seatOffsets: [
        { dx: 0, dz: -0.78, rotY: 0, look: [2, 2.0, 28], standDx: 1.0, standDz: -0.9 },
      ],
    },
    {
      id: 'in-sc',
      label: 'Café Patio-View Lounge Table',
      x: 7.4,
      z: 2.05,
      cushion: ctx.materials.fabricTerracotta,
      seatOffsets: [
        { dx: -0.82, dz: 0, rotY: Math.PI / 2, look: [3, 2.5, 29], standDx: -0.82, standDz: -1.05 },
        { dx: 0.82, dz: 0, rotY: -Math.PI / 2, look: [2, 2.5, 29], standDx: 0.82, standDz: -1.05 },
      ],
    },
    {
      id: 'in-se-1',
      label: 'Café East Lounge Table',
      x: 18.0,
      z: -0.2,
      cushion: ctx.materials.fabricSlate,
      seatOffsets: [
        { dx: 0, dz: -0.78, rotY: 0, look: [8, 2.0, 26], standDx: -1.0, standDz: -0.9 },
      ],
    },
    {
      id: 'in-se-2',
      label: 'Café South-East Window Table',
      x: 18.0,
      z: 2.1,
      cushion: ctx.materials.fabricMustard,
      seatOffsets: [
        { dx: 0, dz: -0.78, rotY: 0, look: [4, 2.2, 28], standDx: -1.0, standDz: -0.9 },
      ],
    },
  ];

  let indoorSeatIdx = 1;
  for (const cfg of indoorTableConfigs) {
    // Round warm oak indoor café table
    const top = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 22)),
      ctx.materials.blondeOak,
    );
    top.position.set(cfg.x, INTERIOR_FLOOR_Y + 0.74, cfg.z);
    top.castShadow = true;
    top.receiveShadow = true;
    cafeGroup.add(top);

    const ped = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.05, 0.72, 12)),
      ctx.materials.matteBlackMetal,
    );
    ped.position.set(cfg.x, INTERIOR_FLOOR_Y + 0.36, cfg.z);
    cafeGroup.add(ped);

    const foot = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16)),
      ctx.materials.matteBlackMetal,
    );
    foot.position.set(cfg.x, INTERIOR_FLOOR_Y + 0.015, cfg.z);
    cafeGroup.add(foot);

    // Decorative ceramic coffee cup + small vase
    const cup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10)),
      ctx.materials.chalkPlaster,
    );
    cup.position.set(cfg.x + 0.16, INTERIOR_FLOOR_Y + 0.81, cfg.z - 0.12);
    cafeGroup.add(cup);

    addCylinderCollider(ctx, `cafe-tbl-${cfg.id}`, cfg.x, cfg.z, 0.56, 0.85, 'cafe-table');

    for (const s of cfg.seatOffsets) {
      const chair = buildModernChair(ctx, ctx.materials.warmOak, cfg.cushion);
      chair.position.set(cfg.x + s.dx, INTERIOR_FLOOR_Y, cfg.z + s.dz);
      chair.rotation.y = s.rotY;
      cafeGroup.add(chair);

      const seatId = `seat-cafe-indoor-${indoorSeatIdx++}`;
      registerClickableSeat(
        ctx,
        cafeGroup,
        seatId,
        cfg.seatOffsets.length > 1 ? `${cfg.label} (${indoorSeatIdx - 1})` : cfg.label,
        'cafe',
        [cfg.x + s.dx, INTERIOR_FLOOR_Y + 0.04, cfg.z + s.dz],
        s.look,
        [cfg.x + s.standDx, INTERIOR_FLOOR_Y, cfg.z + s.standDz],
      );
    }
  }

  // Warm indoor glass globe pendants over the Espresso Island & Café dining
  // Island pendants are positioned south (Z = -8.65, drop = 4.05) completely clear of menuCanopy (Z = -9.9, Y = 3.45)
  for (const [px, pz, drop] of [
    [5.2, -8.65, 4.05],
    [7.0, -8.65, 4.05],
    [8.8, -8.65, 4.05],
    [-3.5, -11.75, 3.55],
    [-1.2, -11.75, 3.55],
    [1.1, -11.75, 3.55],
    [7.4, 2.05, 3.8],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, drop, 0.18);
    pend.position.set(px, 0, pz);
    cafeGroup.add(pend);
  }

  // =========================================================================
  // 5. SHADED OUTDOOR TEAK PATIO (X:[-6,22], Z:[4,16], y = 0.02)
  // Leaves straight-through exits from West Portal X:[-1,5], East Portal X:[10,16],
  // and clear teleport spot LOCATIONS['cafe-patio'] at [7, 0.02, 12.5]!
  // =========================================================================
  const patioGroup = new THREE.Group();
  patioGroup.name = 'cafe-outdoor-teak-patio';
  cafeGroup.add(patioGroup);

  const patioChairMats = [
    ctx.materials.fabricTerracotta,
    ctx.materials.fabricSage,
    ctx.materials.fabricSlate,
    ctx.materials.fabricMustard,
    ctx.materials.fabricOatmeal,
  ];

  const patioTables: Array<{
    id: string;
    label: string;
    x: number;
    z: number;
    hasUmbrella: boolean;
    colorIdx: number;
  }> = [
    { id: 'patio-w1', label: 'Teak Patio West Terrace (North)', x: -3.7, z: 7.5, hasUmbrella: true, colorIdx: 0 },
    { id: 'patio-w2', label: 'Teak Patio West Terrace (South)', x: -3.7, z: 12.6, hasUmbrella: true, colorIdx: 1 },
    { id: 'patio-c1', label: 'Teak Patio Center Overlook', x: 7.4, z: 7.6, hasUmbrella: true, colorIdx: 2 },
    { id: 'patio-e1', label: 'Teak Patio East Terrace (North)', x: 18.0, z: 7.5, hasUmbrella: true, colorIdx: 3 },
    { id: 'patio-e2', label: 'Teak Patio East Terrace (South)', x: 18.0, z: 12.6, hasUmbrella: false, colorIdx: 4 },
    { id: 'patio-sw', label: 'Teak Patio Orb-View Table', x: 1.5, z: 13.4, hasUmbrella: false, colorIdx: 0 },
  ];

  const icedCoffeeFillMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#8f5b38', roughness: 0.35 }),
  );
  const planterTuftAltMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b7e5c', roughness: 0.88 }),
  );

  let patioSeatIdx = 1;
  for (const pt of patioTables) {
    const tbl = new THREE.Group();
    tbl.position.set(pt.x, INTERIOR_FLOOR_Y, pt.z);
    patioGroup.add(tbl);

    // Slatted outdoor FSC teak tabletop (6 distinct teak slats with dark reveal gaps)
    const tableW = 1.42;
    const tableD = 0.94;
    const slatCount = 6;
    const slatD = (tableD - 0.06) / slatCount;
    for (let s = 0; s < slatCount; s++) {
      const slat = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(tableW, 0.042, slatD - 0.015)),
        ctx.materials.teakWood,
      );
      slat.position.set(0, 0.74, -tableD * 0.5 + 0.03 + slatD * (s + 0.5));
      slat.castShadow = false;
      slat.receiveShadow = true;
      tbl.add(slat);
    }

    // Matte architectural dark-steel Lilium-style outdoor table legs
    for (const sx of [-0.58, 0.58]) {
      for (const sz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.72, 8)),
          ctx.materials.matteBlackMetal,
        );
        leg.position.set(sx, 0.36, sz);
        leg.castShadow = false;
        tbl.add(leg);
      }
    }

    // Iced coffee cup with straw & pastry plate on table
    const icedCup = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.046, 0.035, 0.13, 12)),
      ctx.materials.glassClear,
    );
    icedCup.position.set(0.28, 0.825, 0.12);
    tbl.add(icedCup);
    const coffeeFill = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.04, 0.031, 0.095, 10)),
      icedCoffeeFillMat,
    );
    coffeeFill.position.set(0.28, 0.81, 0.12);
    tbl.add(coffeeFill);

    if (pt.hasUmbrella) {
      const umb = buildShadeUmbrella(ctx);
      tbl.add(umb);
    }

    addAABBCollider(ctx, `patio-tbl-${pt.id}`, pt.x, pt.z, tableW + 0.1, tableD + 0.1, 0.9, 'patio-table');

    // 2 colorful modern outdoor chairs flanking north & south sides (visitors look out toward The Orb!)
    const chairNorth = buildModernChair(
      ctx,
      ctx.materials.matteBlackMetal,
      patioChairMats[pt.colorIdx % patioChairMats.length],
    );
    chairNorth.position.set(pt.x - 0.32, INTERIOR_FLOOR_Y, pt.z - 0.74);
    chairNorth.rotation.y = 0; // Facing south toward The Orb & Plaza!
    patioGroup.add(chairNorth);

    const chairSouth = buildModernChair(
      ctx,
      ctx.materials.matteBlackMetal,
      patioChairMats[(pt.colorIdx + 2) % patioChairMats.length],
    );
    chairSouth.position.set(pt.x + 0.32, INTERIOR_FLOOR_Y, pt.z + 0.74);
    chairSouth.rotation.y = Math.PI; // Facing north toward Gradient Canopy
    patioGroup.add(chairSouth);

    registerClickableSeat(
      ctx,
      patioGroup,
      `seat-patio-${patioSeatIdx++}`,
      `${pt.label} · Plaza View`,
      'cafe-patio',
      [pt.x - 0.32, INTERIOR_FLOOR_Y + 0.04, pt.z - 0.74],
      [2, 3.6, 30], // Looking straight out over The Orb & Plaza!
      [pt.x - 1.25, INTERIOR_FLOOR_Y, pt.z - 0.74],
    );

    registerClickableSeat(
      ctx,
      patioGroup,
      `seat-patio-${patioSeatIdx++}`,
      `${pt.label} · Canopy View`,
      'cafe-patio',
      [pt.x + 0.32, INTERIOR_FLOOR_Y + 0.04, pt.z + 0.74],
      [4, 5.5, -6], // Looking back at Gradient Canopy & Café glass pavilion
      [pt.x + 1.25, INTERIOR_FLOOR_Y, pt.z + 0.74],
    );
  }

  // Low perimeter slatted teak planter boxes framing the south edge of the Outdoor Teak Patio
  const planterPositions: Array<[number, number]> = [
    [-5.1, 15.2],
    [12.4, 15.2],
    [20.4, 15.2],
  ];
  for (let p = 0; p < planterPositions.length; p++) {
    const [px, pz] = planterPositions[p];
    const box = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.85, 0.56, 0.68)),
      ctx.materials.teakWood,
    );
    box.position.set(px, INTERIOR_FLOOR_Y + 0.28, pz);
    box.castShadow = true;
    box.receiveShadow = true;
    patioGroup.add(box);

    // Sculptural California native sage & lavender tufts inside planter
    for (let k = 0; k < 5; k++) {
      const tuft = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.2 + (k % 2) * 0.05, 1)),
        k % 2 === 0 ? ctx.materials.fabricSage : planterTuftAltMat,
      );
      tuft.position.set(px - 0.66 + k * 0.33, INTERIOR_FLOOR_Y + 0.66, pz);
      tuft.castShadow = false;
      patioGroup.add(tuft);
    }

    addAABBCollider(ctx, `patio-planter-${p}`, px, pz, 1.9, 0.72, 0.9, 'patio-planter');
  }
}
