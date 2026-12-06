import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  buildOakDisplayTable,
  buildPendantLight,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

function createPegboardTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 512);
  c.fillStyle = '#e7d5b7';
  c.fillRect(0, 0, 512, 512);

  // Subtle birch grain streaks
  c.strokeStyle = 'rgba(165, 130, 88, 0.14)';
  c.lineWidth = 1.5;
  for (let i = 0; i < 45; i++) {
    const y = (i / 45) * 512;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(170, y + 4, 340, y - 4, 512, y);
    c.stroke();
  }

  // Crisp modular pegboard grid holes
  c.fillStyle = '#7e6345';
  const step = 32;
  for (let y = step * 0.5; y < 512; y += step) {
    for (let x = step * 0.5; x < 512; x += step) {
      c.beginPath();
      c.arc(x, y, 3.6, 0, Math.PI * 2);
      c.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createBotanicalPrintTexture(
  ctx: InteriorBuildContext,
  variant: 0 | 1 | 2,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 320);
  const bg = ['#f7f2e7', '#f0f4ee', '#fbf1e8'][variant];
  c.fillStyle = bg;
  c.fillRect(0, 0, 256, 320);

  if (variant === 0) {
    // California Golden Poppy botanical illustration
    c.strokeStyle = '#4e6b4c';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(128, 285);
    c.quadraticCurveTo(118, 210, 128, 132);
    c.stroke();
    c.fillStyle = '#e88b2e';
    for (let a = 0; a < 4; a++) {
      c.save();
      c.translate(128, 118);
      c.rotate((a * Math.PI) / 2 + 0.35);
      c.beginPath();
      c.ellipse(0, -28, 24, 36, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = '#d45a1e';
    c.beginPath();
    c.arc(128, 118, 14, 0, Math.PI * 2);
    c.fill();
  } else if (variant === 1) {
    // Bay Area Eucalyptus sprig
    c.strokeStyle = '#4f6d5c';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(128, 280);
    c.quadraticCurveTo(138, 175, 118, 56);
    c.stroke();
    c.fillStyle = '#6f927d';
    for (let i = 0; i < 9; i++) {
      const y = 74 + i * 22;
      const side = i % 2 === 0 ? -1 : 1;
      c.beginPath();
      c.ellipse(126 + side * 22, y, 18, 11, side * 0.4, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // Terracotta ceramic arch & sun print
    c.fillStyle = '#d27354';
    c.beginPath();
    c.arc(128, 135, 64, Math.PI, 0);
    c.lineTo(192, 265);
    c.lineTo(64, 265);
    c.closePath();
    c.fill();
    c.fillStyle = '#f2c15a';
    c.beginPath();
    c.arc(128, 118, 28, 0, Math.PI * 2);
    c.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function buildCeramicVessel(
  ctx: InteriorBuildContext,
  colorHex: string,
  matCache: Map<string, THREE.MeshStandardMaterial>,
  scaleY = 1.0,
  wide = false,
): THREE.Mesh {
  const pts = wide
    ? [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.075, 0.0),
        new THREE.Vector2(0.115, 0.09),
        new THREE.Vector2(0.095, 0.19),
        new THREE.Vector2(0.068, 0.24),
        new THREE.Vector2(0.076, 0.27),
      ]
    : [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.055, 0.0),
        new THREE.Vector2(0.088, 0.12),
        new THREE.Vector2(0.068, 0.24),
        new THREE.Vector2(0.042, 0.31),
        new THREE.Vector2(0.05, 0.35),
      ];
  const geo = ctx.registry.trackGeo(new THREE.LatheGeometry(pts, 16));
  let mat = matCache.get(colorHex);
  if (!mat) {
    mat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.48,
        metalness: 0.04,
      }),
    );
    matCache.set(colorHex, mat);
  }
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(1, scaleY, 1);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

/**
 * Builds the Pop-Up Shop (X:[-20,-6], Z:[-14,4]) celebrating local Mountain View &
 * Bay Area small businesses & artisans (MOMENT/SJMADE & The Village Market aesthetic).
 */
export function buildPopupShop(ctx: InteriorBuildContext): void {
  const shopGroup = new THREE.Group();
  shopGroup.name = 'venue-popup-shop';
  ctx.root.add(shopGroup);
  const ceramicMatCache = new Map<string, THREE.MeshStandardMaterial>();

  const pegTex = createPegboardTexture(ctx);
  const pegMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.62 }),
  );

  // Overhead Pop-Up Shop hanging birch-framed feature sign (at y = 4.35, clear of 4.2m doorways)
  const bannerTex = ctx.textures.createSignageTexture({
    title: 'Pop-Up Shop · Local Makers',
    subtitle: 'Curated Bay Area Artisans · MOMENT / SJMADE & The Village Market',
    badge: 'Mountain View Community',
    bgColor: '#faf5ec',
    textColor: '#202124',
    accentColor: '#EA4335',
    googleDots: true,
    width: 1024,
    height: 256,
  });
  const bannerFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.4, 1.06, 0.12)),
    ctx.materials.birchWood,
  );
  bannerFrame.position.set(-13.0, 4.62, -13.25);
  shopGroup.add(bannerFrame);

  const bannerFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(4.2, 0.9)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 })),
  );
  bannerFace.position.set(-13.0, 4.62, -13.18);
  shopGroup.add(bannerFace);

  // =========================================================================
  // 1. NW ALCOVE: Modular Pegboard Ceramics & Botanical Candles (Light & Flicker)
  // Footprint: X:[-19.6, -16.6], Z:[-13.5, -9.3] (clear of West Door Z:[-8.5,-2.5] & North Door X:[-16,-10])
  // =========================================================================
  const nwGroup = new THREE.Group();
  nwGroup.name = 'popup-nw-ceramics-candles';
  shopGroup.add(nwGroup);

  // Modular birch pegboard wall along west solid partition (X = -19.65, Z:[-13.5,-9.2])
  const nwPegWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.1, 3.2, 4.1)),
    pegMat,
  );
  nwPegWall.position.set(-19.65, INTERIOR_FLOOR_Y + 1.6, -11.35);
  nwGroup.add(nwPegWall);

  // Pegboard north return panel (X:[-19.6,-16.7], Z = -13.62)
  const nwNorthPeg = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.9, 3.2, 0.1)),
    pegMat,
  );
  nwNorthPeg.position.set(-18.15, INTERIOR_FLOOR_Y + 1.6, -13.62);
  nwGroup.add(nwNorthPeg);

  // Cantilevered pale-birch shelves holding wheel-thrown stoneware ceramics
  const ceramicColors = ['#c96f4e', '#f2eadb', '#7b927c', '#d5a86b', '#526577', '#e6cfb8'];
  for (let row = 0; row < 3; row++) {
    const sy = 1.05 + row * 0.68;
    const shelf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.38, 0.045, 3.6)),
      ctx.materials.birchWood,
    );
    shelf.position.set(-19.42, INTERIOR_FLOOR_Y + sy, -11.35);
    shelf.castShadow = false;
    nwGroup.add(shelf);

    for (let v = 0; v < 6; v++) {
      const vessel = buildCeramicVessel(
        ctx,
        ceramicColors[(row * 2 + v) % ceramicColors.length],
        ceramicMatCache,
        0.75 + (v % 3) * 0.18,
        (row + v) % 2 === 0,
      );
      vessel.position.set(-19.38, INTERIOR_FLOOR_Y + sy + 0.022, -12.85 + v * 0.6);
      nwGroup.add(vessel);
    }
  }

  // Artisan display table in NW alcove (Light & Flicker hand-poured soy candles & soaps)
  const nwTable = buildOakDisplayTable(
    ctx,
    1.7,
    1.1,
    0.84,
    ctx.materials.birchWood,
    ctx.materials.blondeOak,
  );
  nwTable.position.set(-17.85, INTERIOR_FLOOR_Y, -10.8);
  nwGroup.add(nwTable);

  // Amber glass soy candle jars + wax tops + ceramic soap trays
  const jarColors = ['#c27939', '#6e8c72', '#d4a373', '#9d5b49', '#e7dec8', '#4d6473'];
  for (let c = 0; c < 6; c++) {
    const cx = -18.35 + (c % 3) * 0.5;
    const cz = -11.05 + Math.floor(c / 3) * 0.45;
    const jar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.065, 0.06, 0.14, 14)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({
          color: jarColors[c],
          roughness: 0.25,
          metalness: 0.08,
        }),
      ),
    );
    jar.position.set(cx, INTERIOR_FLOOR_Y + 0.91, cz);
    jar.castShadow = false;
    nwGroup.add(jar);

    const wax = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 14)),
      ctx.materials.chalkPlaster,
    );
    wax.position.set(cx, INTERIOR_FLOOR_Y + 0.985, cz);
    nwGroup.add(wax);
  }

  addAABBCollider(ctx, 'popup-nw-table', -17.85, -10.8, 1.78, 1.18, 1.05, 'popup-display');
  addAABBCollider(ctx, 'popup-nw-shelf', -19.45, -11.35, 0.55, 4.1, 2.8, 'popup-shelf');

  ctx.interactables.push({
    id: 'popup-maker-ceramics',
    kind: 'popup-booth',
    label: 'Clay & Craft · Light & Flicker Showcase',
    subtitle: 'Hand-poured botanical soy candles & wheel-thrown Bay Area ceramics',
    promptText: 'Explore Local Bay Area Makers',
    zone: 'popup-shop',
    position: [-17.85, INTERIOR_FLOOR_Y + 1.0, -10.8],
    mesh: nwGroup,
    radius: 10,
    modalType: 'popup-maker',
    payloadId: 'maker-light-and-flicker',
  });

  // =========================================================================
  // 2. NE ALCOVE: Botanical Prints, Dried Florals & Zines (Little Shop of Florals / Midnight Cottage)
  // Footprint: X:[-9.4, -6.4], Z:[-13.5, -9.3]
  // =========================================================================
  const neGroup = new THREE.Group();
  neGroup.name = 'popup-ne-botanicals-prints';
  shopGroup.add(neGroup);

  const nePegWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.1, 3.2, 4.1)),
    pegMat,
  );
  nePegWall.position.set(-6.35, INTERIOR_FLOOR_Y + 1.6, -11.35);
  neGroup.add(nePegWall);

  // 3 framed botanical art prints hung along the east pegboard
  for (let p = 0; p < 3; p++) {
    const pz = -12.6 + p * 1.25;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.05, 0.95, 0.76)),
      ctx.materials.blondeOak,
    );
    frame.position.set(-6.44, INTERIOR_FLOOR_Y + 2.15, pz);
    frame.castShadow = false;
    neGroup.add(frame);

    const printTex = createBotanicalPrintTexture(ctx, (p % 3) as 0 | 1 | 2);
    const print = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(0.66, 0.84)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: printTex, roughness: 0.7 })),
    );
    print.rotation.y = -Math.PI / 2;
    print.position.set(-6.47, INTERIOR_FLOOR_Y + 2.15, pz);
    neGroup.add(print);
  }

  // Tiered birch table with dried floral vases, stationery cards & enamel pin displays
  const neTable = buildOakDisplayTable(
    ctx,
    1.7,
    1.1,
    0.84,
    ctx.materials.birchWood,
    ctx.materials.blondeOak,
  );
  neTable.position.set(-8.15, INTERIOR_FLOOR_Y, -10.8);
  neGroup.add(neTable);

  // Dried floral ceramic pitcher centerpiece
  const pitcher = buildCeramicVessel(ctx, '#efe6d8', ceramicMatCache, 1.15, true);
  pitcher.position.set(-8.45, INTERIOR_FLOOR_Y + 0.84, -10.85);
  neGroup.add(pitcher);

  const stemColors = ['#d89f43', '#c86a4c', '#7c947d', '#e5c687'];
  for (let b = 0; b < 7; b++) {
    const ang = (b / 7) * Math.PI * 2;
    const stem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6)),
      ctx.materials.warmOak,
    );
    stem.position.set(
      -8.45 + Math.cos(ang) * 0.05,
      INTERIOR_FLOOR_Y + 1.24,
      -10.85 + Math.sin(ang) * 0.05,
    );
    stem.rotation.z = Math.cos(ang) * 0.34;
    stem.rotation.x = Math.sin(ang) * 0.34;
    neGroup.add(stem);

    const bloom = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.048, 0)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({ color: stemColors[b % stemColors.length], roughness: 0.8 }),
      ),
    );
    bloom.position.set(
      -8.45 + Math.cos(ang) * 0.14,
      INTERIOR_FLOOR_Y + 1.42,
      -10.85 + Math.sin(ang) * 0.14,
    );
    neGroup.add(bloom);
  }

  // Colorful risograph print & stationery risers
  for (let r = 0; r < 3; r++) {
    const zine = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.035)),
      [ctx.materials.fabricTerracotta, ctx.materials.fabricSage, ctx.materials.fabricMustard][r],
    );
    zine.position.set(-7.95 + r * 0.28, INTERIOR_FLOOR_Y + 1.0, -10.65);
    zine.rotation.x = -0.26;
    neGroup.add(zine);
  }

  addAABBCollider(ctx, 'popup-ne-table', -8.15, -10.8, 1.78, 1.18, 1.1, 'popup-display');
  addAABBCollider(ctx, 'popup-ne-shelf', -6.45, -11.35, 0.45, 4.1, 2.8, 'popup-shelf');

  ctx.interactables.push({
    id: 'popup-maker-botanicals',
    kind: 'popup-booth',
    label: 'Little Shop of Florals & Midnight Cottage',
    subtitle: 'Botanical art prints, dried California florals & indie stationery',
    promptText: 'Explore Local Botanical Makers',
    zone: 'popup-shop',
    position: [-8.15, INTERIOR_FLOOR_Y + 1.0, -10.8],
    mesh: neGroup,
    radius: 10,
    modalType: 'popup-maker',
    payloadId: 'maker-little-shop-florals',
  });

  // =========================================================================
  // 3. SW ALCOVE: Woven Textiles, Artisan Throws & Birch Display Cubes
  // Footprint: X:[-19.5, -16.6], Z:[-1.8, 2.8]
  // =========================================================================
  const swGroup = new THREE.Group();
  swGroup.name = 'popup-sw-textiles';
  shopGroup.add(swGroup);

  // Brushed-brass textile hanging rack along X = -19.1, Z = 0.6
  const rackPostGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.75, 10));
  for (const rz of [-0.6, 1.8]) {
    const post = new THREE.Mesh(rackPostGeo, ctx.materials.warmBrass);
    post.position.set(-19.1, INTERIOR_FLOOR_Y + 0.875, rz);
    swGroup.add(post);
  }
  const topRod = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 2.46, 10)),
    ctx.materials.warmBrass,
  );
  topRod.rotation.x = Math.PI / 2;
  topRod.position.set(-19.1, INTERIOR_FLOOR_Y + 1.72, 0.6);
  swGroup.add(topRod);

  // Hanging hand-woven Bay Area linen & textile drapes
  const textileMats = [
    ctx.materials.fabricOatmeal,
    ctx.materials.fabricTerracotta,
    ctx.materials.fabricSage,
    ctx.materials.fabricMustard,
    ctx.materials.fabricSlate,
  ];
  for (let t = 0; t < 5; t++) {
    const cloth = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.08, 0.92, 0.36)),
      textileMats[t],
    );
    cloth.position.set(-19.1, INTERIOR_FLOOR_Y + 1.24, -0.32 + t * 0.46);
    cloth.castShadow = false;
    swGroup.add(cloth);
  }

  // Modular birch display cubes with woven baskets & ceramics
  const cubeSizes: Array<[number, number, number, number, number]> = [
    [-17.7, 0.4, 0.85, 0.72, 0.85],
    [-17.7, 1.45, 0.72, 0.96, 0.72],
  ];
  for (const [cx, cz, cw, ch, cd] of cubeSizes) {
    const cube = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(cw, ch, cd)),
      ctx.materials.birchWood,
    );
    cube.position.set(cx, INTERIOR_FLOOR_Y + ch * 0.5, cz);
    cube.castShadow = true;
    cube.receiveShadow = true;
    swGroup.add(cube);

    const vase = buildCeramicVessel(ctx, cx < -17.5 && cz > 1 ? '#5f7a68' : '#c66d4e', ceramicMatCache, 0.95, true);
    vase.position.set(cx, INTERIOR_FLOOR_Y + ch, cz);
    swGroup.add(vase);
  }

  addAABBCollider(ctx, 'popup-sw-textile-zone', -18.35, 0.65, 2.2, 2.7, 1.75, 'popup-display');

  // =========================================================================
  // 4. SE ALCOVE: Featured Maker Showcase & Boutique Counter (The Village Market)
  // Footprint: X:[-9.4, -6.5], Z:[-1.6, 2.6]
  // =========================================================================
  const seGroup = new THREE.Group();
  seGroup.name = 'popup-se-village-market';
  shopGroup.add(seGroup);

  const seCounter = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.1, 0.96, 0.82)),
    ctx.materials.flutedOak,
  );
  seCounter.position.set(-8.0, INTERIOR_FLOOR_Y + 0.48, 0.95);
  seCounter.castShadow = true;
  seCounter.receiveShadow = true;
  seGroup.add(seCounter);

  const counterTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.18, 0.06, 0.9)),
    ctx.materials.travertine,
  );
  counterTop.position.set(-8.0, INTERIOR_FLOOR_Y + 0.99, 0.95);
  seGroup.add(counterTop);

  // Featured maker signage easel on counter
  const makerCardTex = ctx.textures.createSignageTexture({
    title: 'Featured Local Makers',
    subtitle: '100% Independent Mountain View & Silicon Valley Creators',
    badge: 'Pop-Up Shop',
    bgColor: '#fcf8f0',
    textColor: '#202124',
    accentColor: '#FBBC04',
    width: 512,
    height: 256,
  });
  const makerCard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.56, 0.3, 0.03)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: makerCardTex, roughness: 0.45 })),
  );
  makerCard.position.set(-8.55, INTERIOR_FLOOR_Y + 1.18, 0.95);
  makerCard.rotation.x = -0.22;
  seGroup.add(makerCard);

  // Glass display cloche & potted Bay Area succulent on counter
  const clocheBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18)),
    ctx.materials.warmOak,
  );
  clocheBase.position.set(-7.65, INTERIOR_FLOOR_Y + 1.035, 0.95);
  seGroup.add(clocheBase);

  const clocheDome = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.24, 18)),
    ctx.materials.glassClear,
  );
  clocheDome.position.set(-7.65, INTERIOR_FLOOR_Y + 1.17, 0.95);
  seGroup.add(clocheDome);

  const miniPot = buildCeramicVessel(ctx, '#c86a4c', ceramicMatCache, 0.45, true);
  miniPot.position.set(-7.2, INTERIOR_FLOOR_Y + 1.02, 0.95);
  seGroup.add(miniPot);
  const succulent = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.085, 1)),
    ctx.materials.fabricSage,
  );
  succulent.position.set(-7.2, INTERIOR_FLOOR_Y + 1.16, 0.95);
  seGroup.add(succulent);

  addAABBCollider(ctx, 'popup-se-counter', -8.0, 0.95, 2.2, 0.96, 1.2, 'popup-counter');

  ctx.interactables.push({
    id: 'popup-maker-village',
    kind: 'popup-booth',
    label: 'The Village Market · Pop-Up Shop',
    subtitle: 'Meet rotating Mountain View & Bay Area artisans & small businesses',
    promptText: 'Browse Pop-Up Shop Makers',
    zone: 'popup-shop',
    position: [-8.0, INTERIOR_FLOOR_Y + 1.1, 0.95],
    mesh: seGroup,
    radius: 10,
    modalType: 'popup-maker',
    payloadId: 'maker-village-market',
  });

  // 5. Warm blown-glass pendant lights suspended throughout the Pop-Up Shop
  for (const [px, pz, drop] of [
    [-17.85, -10.8, 3.65],
    [-8.15, -10.8, 3.65],
    [-17.7, 0.9, 3.7],
    [-8.0, 0.95, 3.65],
    [-13.0, -5.5, 4.35],
    [-13.0, -1.5, 4.35],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, drop, 0.19);
    pend.position.set(px, 0, pz);
    shopGroup.add(pend);
  }
}
