import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, STANDARD_CEILING_Y } from '../siteLayout';
import {
  addAABBCollider,
  addCylinderCollider,
  buildPendantLight,
  buildPottedIndoorTree,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

function createPegboardTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 512);
  c.fillStyle = '#ebdabf';
  c.fillRect(0, 0, 512, 512);

  // Subtle pale Baltic birch wood grain
  c.strokeStyle = 'rgba(168, 134, 92, 0.13)';
  c.lineWidth = 1.5;
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 512;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(170, y + 4, 340, y - 4, 512, y);
    c.stroke();
  }

  // Crisp modular pegboard grid holes
  c.fillStyle = '#85694b';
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
  variant: 0 | 1 | 2 | 3,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 320);
  const bg = ['#f8f3e8', '#eff4ee', '#fbf1e8', '#f3f1f7'][variant];
  c.fillStyle = bg;
  c.fillRect(0, 0, 256, 320);

  // Subtle archival inner frame margin
  c.strokeStyle = 'rgba(60, 52, 44, 0.14)';
  c.lineWidth = 2;
  c.strokeRect(18, 18, 220, 284);

  if (variant === 0) {
    // California Golden Poppy botanical risograph
    c.strokeStyle = '#4e6b4c';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(128, 282);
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
    // Bay Area Eucalyptus sprig print
    c.strokeStyle = '#4f6d5c';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(128, 278);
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
  } else if (variant === 2) {
    // Terracotta ceramic arch & golden sun risograph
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
  } else {
    // Silicon Valley Shoreline hills & Bay sun risograph
    c.fillStyle = '#e89d60';
    c.beginPath();
    c.arc(174, 96, 36, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#587b8a';
    c.beginPath();
    c.moveTo(22, 224);
    c.quadraticCurveTo(108, 142, 234, 198);
    c.lineTo(234, 294);
    c.lineTo(22, 294);
    c.closePath();
    c.fill();
    c.fillStyle = '#7d927b';
    c.beginPath();
    c.moveTo(22, 256);
    c.quadraticCurveTo(148, 198, 234, 248);
    c.lineTo(234, 294);
    c.lineTo(22, 294);
    c.closePath();
    c.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

function createWovenTapestryTexture(
  ctx: InteriorBuildContext,
  variant: 0 | 1 | 2,
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 384);
  const bg = ['#f3ece0', '#ebe3d5', '#f5eee4'][variant];
  c.fillStyle = bg;
  c.fillRect(0, 0, 256, 384);

  const bands =
    variant === 0
      ? ['#c27858', '#d9aa52', '#7d8f7b', '#536c89']
      : variant === 1
        ? ['#7d8f7b', '#c27858', '#e2d7c5', '#34373c']
        : ['#536c89', '#d9aa52', '#c27858', '#7d8f7b'];

  // Woven horizontal bands & geometric California diamond weave
  bands.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect(16, 32 + i * 74, 224, 34);
  });

  // Geometric woven chevron motifs
  c.strokeStyle = '#faf6ee';
  c.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    const y = 49 + row * 74;
    c.beginPath();
    for (let x = 22; x <= 234; x += 26) {
      c.lineTo(x, y + (Math.floor(x / 26) % 2 === 0 ? -10 : 10));
    }
    c.stroke();
  }

  // Soft vertical tassel fringe lines along bottom
  c.strokeStyle = '#c8baa2';
  c.lineWidth = 3;
  for (let x = 24; x <= 232; x += 12) {
    c.beginPath();
    c.moveTo(x, 322);
    c.lineTo(x, 376);
    c.stroke();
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
        roughness: 0.52,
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

function buildMiniSucculent(
  ctx: InteriorBuildContext,
  potMat: THREE.Material,
  leafMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.068, 0.05, 0.11, 12)),
    potMat,
  );
  pot.position.y = 0.055;
  g.add(pot);

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const petal = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.042, 0)),
      leafMat,
    );
    petal.scale.set(1.2, 0.65, 0.9);
    petal.position.set(Math.cos(ang) * 0.032, 0.125, Math.sin(ang) * 0.032);
    g.add(petal);
  }
  const core = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.036, 0)),
    leafMat,
  );
  core.position.y = 0.14;
  g.add(core);
  return g;
}

function buildCuratedGiftBox(
  ctx: InteriorBuildContext,
  w: number,
  h: number,
  d: number,
  boxMat: THREE.Material,
  ribbonMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(ctx.registry.trackGeo(new THREE.BoxGeometry(w, h, d)), boxMat);
  box.position.y = h * 0.5;
  g.add(box);

  const rib1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w + 0.008, h + 0.008, 0.024)),
    ribbonMat,
  );
  rib1.position.y = h * 0.5;
  const rib2 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.024, h + 0.008, d + 0.008)),
    ribbonMat,
  );
  rib2.position.y = h * 0.5;
  g.add(rib1, rib2);
  return g;
}

/**
 * Builds the Pop-Up Shop (X:[-20,-6], Z:[-14,4]) transformed into a bright, gallery-like
 * Bay Area local makers boutique featuring modular Baltic birch pegboard walls with brass pegs,
 * stepped blonde-wood display cubes & tiered islands, rich local maker goods, directional
 * gallery track spotlights, and crisp suspended MOMENT / SJMADE featured-partner signage!
 */
export function buildPopupShop(ctx: InteriorBuildContext): void {
  const shopGroup = new THREE.Group();
  shopGroup.name = 'venue-popup-shop';
  ctx.root.add(shopGroup);
  const ceramicMatCache = new Map<string, THREE.MeshStandardMaterial>();

  const pegTex = createPegboardTexture(ctx);
  const pegMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.58 }),
  );

  // =========================================================================
  // 0. BRIGHT GALLERY-WHITE PERIMETER SHELL & SUSPENDED FEATURED-PARTNER BANNERS
  // =========================================================================
  const galleryBackdropSpecs: Array<[number, number, number, number, number]> = [
    // Continuous West solid partition wall (X = -19.76, zero internal doors in v3, capped cleanly at 3.12m wainscot)
    [-19.76, -5.0, 0.06, 3.12, 17.3],
    // Continuous East solid partition wall (X = -6.24, zero internal doors in v3, capped cleanly at 3.12m wainscot)
    [-6.24, -5.0, 0.06, 3.12, 17.3],
    // Continuous North solid spine wall (Z = -13.76, zero internal doors in v3, capped cleanly at 3.12m wainscot)
    [-13.0, -13.76, 13.5, 3.12, 0.06],
  ];
  for (const [gx, gz, gw, gh, gd] of galleryBackdropSpecs) {
    const wall = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(gw, gh, gd)),
      ctx.materials.chalkPlaster,
    );
    wall.position.set(gx, INTERIOR_FLOOR_Y + gh * 0.5, gz);
    wall.receiveShadow = true;
    shopGroup.add(wall);

    // Slim pale-birch cap trim along the wainscot ledge
    const ledge = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(gw + 0.03, 0.036, gd + 0.03)),
      ctx.materials.birchWood,
    );
    ledge.position.set(gx, INTERIOR_FLOOR_Y + gh + 0.018, gz);
    shopGroup.add(ledge);
  }

  // Crisp Suspended Featured-Partner Banner ("MOMENT / SJMADE · Local Bay Area Makers")
  // Suspended cleanly at Y = 4.72m (well above 4.2m doorways!)
  const bannerTex = ctx.textures.createSignageTexture({
    title: 'MOMENT / SJMADE · Local Bay Area Makers',
    subtitle: 'Pop-Up Shop · Independent Ceramics · Botanicals · Textiles · Apothecary',
    badge: 'Featured Partner · Mountain View',
    bgColor: '#faf6ee',
    textColor: '#202124',
    accentColor: '#c27858',
    googleDots: true,
    width: 1024,
    height: 256,
    align: 'center',
  });

  const buildSuspendedPartnerBanner = (bz: number): void => {
    const bannerY = INTERIOR_FLOOR_Y + 4.74;
    const bGroup = new THREE.Group();
    bGroup.position.set(-13.0, bannerY, bz);
    shopGroup.add(bGroup);

    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(4.76, 1.04, 0.1)),
      ctx.materials.birchWood,
    );
    bGroup.add(frame);

    const faceMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.44 }),
    );
    const front = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(4.6, 0.9)), faceMat);
    front.position.z = 0.056;
    const back = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(4.6, 0.9)), faceMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.056;
    bGroup.add(front, back);

    for (const rx of [-1.85, 1.85]) {
      const rodLen = Math.max(0.25, STANDARD_CEILING_Y - bannerY - 0.52);
      const rod = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.014, 0.014, rodLen, 8)),
        ctx.materials.matteBlackMetal,
      );
      rod.position.set(rx, 0.52 + rodLen * 0.5, 0);
      bGroup.add(rod);
    }
  };
  buildSuspendedPartnerBanner(-12.75);
  // Recess interior partner banner cleanly deeper inside Pop-Up Shop so it never collides behind exterior glass lettering!
  buildSuspendedPartnerBanner(-3.8);

  // Collect all 3D brushed-brass pegboard dowel positions for a single InstancedMesh (1 draw call!)
  const brassPegPositions: Array<{ x: number; y: number; z: number; axis: 'x' | 'z' }> = [];

  // =========================================================================
  // 1. NW ALCOVE: Modular Baltic Birch Pegboards, Stoneware Ceramics & Tiered Candle Island
  // Footprint: X:[-19.6, -16.6], Z:[-13.5, -9.3] (clear of West Portal & North Portal!)
  // =========================================================================
  const nwGroup = new THREE.Group();
  nwGroup.name = 'popup-nw-ceramics-candles';
  shopGroup.add(nwGroup);

  const nwPegWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.08, 3.02, 4.15)),
    pegMat,
  );
  nwPegWall.position.set(-19.66, INTERIOR_FLOOR_Y + 1.54, -11.35);
  nwGroup.add(nwPegWall);

  const nwNorthPeg = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.95, 3.02, 0.08)),
    pegMat,
  );
  nwNorthPeg.position.set(-18.12, INTERIOR_FLOOR_Y + 1.54, -13.66);
  nwGroup.add(nwNorthPeg);

  // Brass pegs & cantilevered Baltic birch shelves loaded with wheel-thrown stoneware vases & mugs
  const ceramicColors = ['#c96f4e', '#f2eadb', '#7d8f7b', '#d5a86b', '#536c89', '#e6cfb8'];
  for (let row = 0; row < 3; row++) {
    const sy = 1.04 + row * 0.68;
    const shelf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.36, 0.042, 3.7)),
      ctx.materials.birchWood,
    );
    shelf.position.set(-19.42, INTERIOR_FLOOR_Y + sy, -11.35);
    nwGroup.add(shelf);

    // Brass shelf support pegs jutting out of pegboard
    for (const pz of [-12.85, -11.35, -9.85]) {
      brassPegPositions.push({ x: -19.56, y: INTERIOR_FLOOR_Y + sy - 0.036, z: pz, axis: 'x' });
    }

    for (let v = 0; v < 6; v++) {
      const vz = -12.85 + v * 0.6;
      if (row === 0 && v % 2 === 1) {
        // Hand-thrown matte stoneware coffee mug with handle
        const mug = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.046, 0.11, 12)),
          v % 4 === 1 ? ctx.materials.terracottaCeramic : ctx.materials.creamCeramic,
        );
        mug.position.set(-19.38, INTERIOR_FLOOR_Y + sy + 0.076, vz);
        nwGroup.add(mug);
      } else {
        const vessel = buildCeramicVessel(
          ctx,
          ceramicColors[(row * 2 + v) % ceramicColors.length],
          ceramicMatCache,
          0.74 + (v % 3) * 0.18,
          (row + v) % 2 === 0,
        );
        vessel.position.set(-19.38, INTERIOR_FLOOR_Y + sy + 0.022, vz);
        nwGroup.add(vessel);
      }
    }
  }

  // Hanging stoneware mugs & mini wooden shelf on NW North Pegboard
  const nwNorthShelf = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.3, 0.042, 0.32)),
    ctx.materials.birchWood,
  );
  nwNorthShelf.position.set(-18.12, INTERIOR_FLOOR_Y + 1.55, -13.46);
  nwGroup.add(nwNorthShelf);
  for (const bx of [-18.95, -18.12, -17.3]) {
    brassPegPositions.push({ x: bx, y: INTERIOR_FLOOR_Y + 1.51, z: -13.56, axis: 'z' });
    brassPegPositions.push({ x: bx, y: INTERIOR_FLOOR_Y + 2.32, z: -13.56, axis: 'z' });
  }
  for (let i = 0; i < 4; i++) {
    const vessel = buildCeramicVessel(ctx, ceramicColors[i], ceramicMatCache, 0.85, i % 2 === 0);
    vessel.position.set(-18.9 + i * 0.52, INTERIOR_FLOOR_Y + 1.57, -13.44);
    nwGroup.add(vessel);
  }

  // Stepped 3-Tier Blonde-Birch Modular Center-NW Display Island (Amber Apothecary Candles & Gift Boxes)
  const nwBaseCube = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.72, 0.78, 1.12)),
    ctx.materials.birchWood,
  );
  nwBaseCube.position.set(-17.85, INTERIOR_FLOOR_Y + 0.39, -10.8);
  nwBaseCube.castShadow = true;
  nwBaseCube.receiveShadow = true;
  nwGroup.add(nwBaseCube);

  const nwStepMid = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.16, 0.16, 0.68)),
    ctx.materials.paleWhiteOak,
  );
  nwStepMid.position.set(-17.92, INTERIOR_FLOOR_Y + 0.86, -10.84);
  nwStepMid.receiveShadow = true;
  nwGroup.add(nwStepMid);

  const nwStepTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.56, 0.16, 0.44)),
    ctx.materials.birchWood,
  );
  nwStepTop.position.set(-18.08, INTERIOR_FLOOR_Y + 1.02, -10.88);
  nwGroup.add(nwStepTop);

  // Amber glass apothecary soy candles with cream labels & brushed-brass lids
  const jarColors = ['#b86628', '#9c5222', '#c47936', '#7a4522', '#d49448', '#8f5228'];
  for (let c = 0; c < 6; c++) {
    const isTop = c < 2;
    const cx = isTop ? -18.2 + c * 0.24 : -18.3 + (c - 2) * 0.3;
    const cz = isTop ? -10.88 : -10.66;
    const cy = isTop ? 1.1 : 0.94;
    const jar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.056, 0.054, 0.13, 14)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({ color: jarColors[c], roughness: 0.22, metalness: 0.08 }),
      ),
    );
    jar.position.set(cx, INTERIOR_FLOOR_Y + cy + 0.065, cz);
    nwGroup.add(jar);

    // Cream apothecary paper label band
    const lbl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.058, 0.057, 0.065, 14)),
      ctx.materials.chalkPlaster,
    );
    lbl.position.set(cx, INTERIOR_FLOOR_Y + cy + 0.065, cz);
    nwGroup.add(lbl);

    // Brushed brass lid or cream soy wax top
    const topCap = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 12)),
      c % 2 === 0 ? ctx.materials.warmBrass : ctx.materials.creamCeramic,
    );
    topCap.position.set(cx, INTERIOR_FLOOR_Y + cy + 0.135, cz);
    nwGroup.add(topCap);
  }

  // Curated ribbon-tied gift boxes & mini succulent on lower birch deck
  const gift1 = buildCuratedGiftBox(
    ctx,
    0.26,
    0.11,
    0.22,
    ctx.materials.fabricOatmeal,
    ctx.materials.fabricTerracotta,
  );
  gift1.position.set(-17.25, INTERIOR_FLOOR_Y + 0.78, -10.55);
  gift1.rotation.y = 0.2;
  nwGroup.add(gift1);

  const nwSucc = buildMiniSucculent(ctx, ctx.materials.terracottaCeramic, ctx.materials.oliveFoliage);
  nwSucc.position.set(-17.2, INTERIOR_FLOOR_Y + 0.78, -11.05);
  nwGroup.add(nwSucc);

  addAABBCollider(ctx, 'popup-nw-table', -17.85, -10.8, 1.78, 1.18, 1.15, 'popup-display');
  addAABBCollider(ctx, 'popup-nw-shelf', -19.45, -11.35, 0.55, 4.15, 2.8, 'popup-shelf');

  ctx.interactables.push({
    id: 'popup-maker-ceramics',
    kind: 'popup-booth',
    label: 'Clay & Craft · Light & Flicker Showcase',
    subtitle: 'Hand-poured amber apothecary soy candles & wheel-thrown Bay Area stoneware',
    promptText: 'Explore Local Bay Area Makers',
    zone: 'popup-shop',
    position: [-17.85, INTERIOR_FLOOR_Y + 1.0, -10.8],
    mesh: nwGroup,
    radius: 10,
    modalType: 'popup-maker',
    payloadId: 'maker-light-and-flicker',
  });

  // =========================================================================
  // 2. NE ALCOVE: Framed Botanical & Risograph Prints + Tiered Floral Makers Island
  // Footprint: X:[-9.4, -6.4], Z:[-13.5, -9.3]
  // =========================================================================
  const neGroup = new THREE.Group();
  neGroup.name = 'popup-ne-botanicals-prints';
  shopGroup.add(neGroup);

  const nePegWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.08, 3.02, 4.15)),
    pegMat,
  );
  nePegWall.position.set(-6.34, INTERIOR_FLOOR_Y + 1.54, -11.35);
  neGroup.add(nePegWall);

  const neNorthPeg = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.95, 3.02, 0.08)),
    pegMat,
  );
  neNorthPeg.position.set(-7.88, INTERIOR_FLOOR_Y + 1.54, -13.66);
  neGroup.add(neNorthPeg);

  // 3 framed botanical/risograph prints hung from brass pegs on East Pegboard + 1 on North Pegboard!
  for (let p = 0; p < 3; p++) {
    const pz = -12.65 + p * 1.28;
    const frame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.05, 0.96, 0.76)),
      ctx.materials.paleWhiteOak,
    );
    frame.position.set(-6.43, INTERIOR_FLOOR_Y + 2.15, pz);
    neGroup.add(frame);

    const printTex = createBotanicalPrintTexture(ctx, p as 0 | 1 | 2);
    const print = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(0.66, 0.86)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: printTex, roughness: 0.68 })),
    );
    print.rotation.y = -Math.PI / 2;
    print.position.set(-6.462, INTERIOR_FLOOR_Y + 2.15, pz);
    neGroup.add(print);

    brassPegPositions.push({ x: -6.42, y: INTERIOR_FLOOR_Y + 2.7, z: pz, axis: 'x' });
  }

  // 4th framed California Shoreline hills risograph on NE North Pegboard
  const northFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.86, 1.06, 0.05)),
    ctx.materials.paleWhiteOak,
  );
  northFrame.position.set(-7.88, INTERIOR_FLOOR_Y + 2.18, -13.57);
  neGroup.add(northFrame);

  const northPrintTex = createBotanicalPrintTexture(ctx, 3);
  const northPrint = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.76, 0.96)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: northPrintTex, roughness: 0.68 })),
  );
  northPrint.position.set(-7.88, INTERIOR_FLOOR_Y + 2.18, -13.54);
  neGroup.add(northPrint);
  brassPegPositions.push({ x: -7.88, y: INTERIOR_FLOOR_Y + 2.78, z: -13.56, axis: 'z' });

  // Stepped blonde-birch tiered display island in NE alcove
  const neBaseCube = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.72, 0.78, 1.12)),
    ctx.materials.birchWood,
  );
  neBaseCube.position.set(-8.15, INTERIOR_FLOOR_Y + 0.39, -10.8);
  neBaseCube.castShadow = true;
  neBaseCube.receiveShadow = true;
  neGroup.add(neBaseCube);

  const neRiser = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.74, 0.16, 0.72)),
    ctx.materials.paleWhiteOak,
  );
  neRiser.position.set(-8.46, INTERIOR_FLOOR_Y + 0.86, -10.85);
  neGroup.add(neRiser);

  // Sculpted ceramic dried-floral pitcher centerpiece on stepped riser
  const pitcher = buildCeramicVessel(ctx, '#efe6d8', ceramicMatCache, 1.15, true);
  pitcher.position.set(-8.46, INTERIOR_FLOOR_Y + 0.94, -10.85);
  neGroup.add(pitcher);

  const stemColors = ['#d89f43', '#c86a4c', '#7d8f7b', '#e5c687'];
  for (let b = 0; b < 7; b++) {
    const ang = (b / 7) * Math.PI * 2;
    const stem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6)),
      ctx.materials.warmOak,
    );
    stem.position.set(
      -8.46 + Math.cos(ang) * 0.05,
      INTERIOR_FLOOR_Y + 1.34,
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
      -8.46 + Math.cos(ang) * 0.14,
      INTERIOR_FLOOR_Y + 1.52,
      -10.85 + Math.sin(ang) * 0.14,
    );
    neGroup.add(bloom);
  }

  // Colorful risograph zine/print stand + terracotta mini succulents
  for (let r = 0; r < 3; r++) {
    const zine = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.32, 0.035)),
      [ctx.materials.fabricTerracotta, ctx.materials.fabricSage, ctx.materials.fabricMustard][r],
    );
    zine.position.set(-7.9 + r * 0.27, INTERIOR_FLOOR_Y + 0.94, -10.62);
    zine.rotation.x = -0.26;
    neGroup.add(zine);
  }
  const neSucc = buildMiniSucculent(ctx, ctx.materials.terracottaCeramic, ctx.materials.ficusFoliage);
  neSucc.position.set(-7.62, INTERIOR_FLOOR_Y + 0.78, -11.08);
  neGroup.add(neSucc);

  addAABBCollider(ctx, 'popup-ne-table', -8.15, -10.8, 1.78, 1.18, 1.15, 'popup-display');
  addAABBCollider(ctx, 'popup-ne-shelf', -6.45, -11.35, 0.45, 4.15, 2.8, 'popup-shelf');

  ctx.interactables.push({
    id: 'popup-maker-botanicals',
    kind: 'popup-booth',
    label: 'Little Shop of Florals & Midnight Cottage',
    subtitle: 'Botanical risograph prints, dried California florals & indie stationery',
    promptText: 'Explore Local Botanical Makers',
    zone: 'popup-shop',
    position: [-8.15, INTERIOR_FLOOR_Y + 1.0, -10.8],
    mesh: neGroup,
    radius: 10,
    modalType: 'popup-maker',
    payloadId: 'maker-little-shop-florals',
  });

  // =========================================================================
  // 3. SW ALCOVE: Woven Wall Hangings, Brass Textile Rack & Stepped Blonde-Wood Cubes
  // Footprint: X:[-19.6, -16.6], Z:[-1.8, 2.8]
  // =========================================================================
  const swGroup = new THREE.Group();
  swGroup.name = 'popup-sw-textiles';
  shopGroup.add(swGroup);

  // Baltic birch pegboard wall showcasing 3 hand-woven tapestry wall hangings (capped cleanly inside 3.12m wainscot)
  const swPegWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.08, 3.02, 4.3)),
    pegMat,
  );
  swPegWall.position.set(-19.66, INTERIOR_FLOOR_Y + 1.54, 0.55);
  swGroup.add(swPegWall);

  for (let w = 0; w < 3; w++) {
    const wz = -0.82 + w * 1.38;
    const dowel = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.92, 8)),
      ctx.materials.warmOak,
    );
    dowel.rotation.x = Math.PI / 2;
    dowel.position.set(-19.56, INTERIOR_FLOOR_Y + 2.68, wz);
    swGroup.add(dowel);

    brassPegPositions.push({ x: -19.58, y: INTERIOR_FLOOR_Y + 2.72, z: wz - 0.36, axis: 'x' });
    brassPegPositions.push({ x: -19.58, y: INTERIOR_FLOOR_Y + 2.72, z: wz + 0.36, axis: 'x' });

    const tapTex = createWovenTapestryTexture(ctx, w as 0 | 1 | 2);
    const tap = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(0.76, 1.14)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: tapTex, roughness: 0.9 })),
    );
    tap.rotation.y = Math.PI / 2;
    tap.position.set(-19.57, INTERIOR_FLOOR_Y + 2.08, wz);
    swGroup.add(tap);
  }

  // Stepped 4-piece modular blonde-birch display cube island cluster (0.48m, 0.72m, 0.96m, 0.60m)
  const cubeCluster: Array<{ x: number; z: number; w: number; h: number; d: number }> = [
    { x: -17.95, z: -0.65, w: 0.78, h: 0.52, d: 0.78 },
    { x: -17.85, z: 0.28, w: 0.84, h: 0.76, d: 0.84 },
    { x: -17.85, z: 1.24, w: 0.74, h: 0.98, d: 0.74 },
    { x: -18.72, z: 0.75, w: 0.62, h: 0.64, d: 0.68 },
  ];
  cubeCluster.forEach((cb, idx) => {
    const cube = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(cb.w, cb.h, cb.d)),
      idx % 2 === 0 ? ctx.materials.birchWood : ctx.materials.paleWhiteOak,
    );
    cube.position.set(cb.x, INTERIOR_FLOOR_Y + cb.h * 0.5, cb.z);
    cube.castShadow = true;
    cube.receiveShadow = true;
    swGroup.add(cube);

    // Rich maker goods atop each stepped display cube
    if (idx === 0) {
      const box = buildCuratedGiftBox(
        ctx,
        0.34,
        0.15,
        0.28,
        ctx.materials.fabricSage,
        ctx.materials.warmBrass,
      );
      box.position.set(cb.x, INTERIOR_FLOOR_Y + cb.h, cb.z);
      box.rotation.y = 0.25;
      swGroup.add(box);
    } else if (idx === 1) {
      const vase = buildCeramicVessel(ctx, '#c27858', ceramicMatCache, 1.0, true);
      vase.position.set(cb.x - 0.14, INTERIOR_FLOOR_Y + cb.h, cb.z);
      const succ = buildMiniSucculent(ctx, ctx.materials.creamCeramic, ctx.materials.oliveFoliage);
      succ.position.set(cb.x + 0.18, INTERIOR_FLOOR_Y + cb.h, cb.z + 0.1);
      swGroup.add(vase, succ);
    } else if (idx === 2) {
      const vase = buildCeramicVessel(ctx, '#536c89', ceramicMatCache, 1.1, false);
      vase.position.set(cb.x, INTERIOR_FLOOR_Y + cb.h, cb.z);
      swGroup.add(vase);
    } else {
      // Folded colorful Bay Area linen throws stacked on stepped cube
      const throwMats = [ctx.materials.fabricTerracotta, ctx.materials.fabricOatmeal, ctx.materials.fabricMustard];
      for (let t = 0; t < 3; t++) {
        const fold = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.BoxGeometry(0.38, 0.085, 0.32)),
          throwMats[t],
        );
        fold.position.set(cb.x, INTERIOR_FLOOR_Y + cb.h + 0.045 + t * 0.088, cb.z);
        fold.rotation.y = (t - 1) * 0.08;
        swGroup.add(fold);
      }
    }
  });

  addAABBCollider(ctx, 'popup-sw-textile-zone', -18.25, 0.45, 2.3, 2.85, 1.75, 'popup-display');

  // =========================================================================
  // 4. SE ALCOVE: Featured Partner Boutique Counter, East Pegboard & Maker Spotlight
  // Footprint: X:[-9.4, -6.4], Z:[-1.6, 2.6] (preserving popup-host-1 at [-9.5, 0.95]!)
  // =========================================================================
  const seGroup = new THREE.Group();
  seGroup.name = 'popup-se-village-market';
  shopGroup.add(seGroup);

  // SE East Baltic Birch Pegboard wall with floating shelves & stoneware display (inside 3.12m wainscot)
  const sePegWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.08, 3.02, 4.1)),
    pegMat,
  );
  sePegWall.position.set(-6.34, INTERIOR_FLOOR_Y + 1.54, 0.55);
  seGroup.add(sePegWall);

  for (let row = 0; row < 2; row++) {
    const sy = 1.48 + row * 0.72;
    const sh = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.34, 0.042, 3.1)),
      ctx.materials.birchWood,
    );
    sh.position.set(-6.54, INTERIOR_FLOOR_Y + sy, 0.55);
    seGroup.add(sh);
    for (const pz of [-0.65, 0.55, 1.75]) {
      brassPegPositions.push({ x: -6.42, y: INTERIOR_FLOOR_Y + sy - 0.036, z: pz, axis: 'x' });
    }
    for (let k = 0; k < 4; k++) {
      const gz = -0.55 + k * 0.74;
      if ((row + k) % 2 === 0) {
        const gb = buildCuratedGiftBox(
          ctx,
          0.22,
          0.14,
          0.24,
          k % 2 === 0 ? ctx.materials.fabricOatmeal : ctx.materials.fabricMustard,
          ctx.materials.fabricTerracotta,
        );
        gb.position.set(-6.54, INTERIOR_FLOOR_Y + sy + 0.022, gz);
        seGroup.add(gb);
      } else {
        const vessel = buildCeramicVessel(
          ctx,
          ceramicColors[(row + k) % ceramicColors.length],
          ceramicMatCache,
          0.82,
          true,
        );
        vessel.position.set(-6.54, INTERIOR_FLOOR_Y + sy + 0.022, gz);
        seGroup.add(vessel);
      }
    }
  }

  // Sculpted fluted Baltic birch & honed-marble boutique checkout counter
  const seCounter = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.12, 0.94, 0.84)),
    ctx.materials.flutedOak,
  );
  seCounter.position.set(-8.0, INTERIOR_FLOOR_Y + 0.47, 0.95);
  seCounter.castShadow = true;
  seCounter.receiveShadow = true;
  seGroup.add(seCounter);

  const counterTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.2, 0.055, 0.92)),
    ctx.materials.honedMarble,
  );
  counterTop.position.set(-8.0, INTERIOR_FLOOR_Y + 0.968, 0.95);
  seGroup.add(counterTop);

  // Featured maker signage easel on counter
  const makerCardTex = ctx.textures.createSignageTexture({
    title: 'Featured Local Makers',
    subtitle: 'MOMENT / SJMADE · 100% Independent Bay Area Creators',
    badge: 'Pop-Up Shop',
    bgColor: '#fcf8f0',
    textColor: '#202124',
    accentColor: '#c27858',
    width: 512,
    height: 256,
  });
  const makerCard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.56, 0.3, 0.03)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: makerCardTex, roughness: 0.45 })),
  );
  makerCard.position.set(-8.55, INTERIOR_FLOOR_Y + 1.15, 0.95);
  makerCard.rotation.x = -0.22;
  seGroup.add(makerCard);

  // Glass display cloche, curated gift box & terracotta mini succulent on boutique counter
  const clocheBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18)),
    ctx.materials.paleWhiteOak,
  );
  clocheBase.position.set(-7.68, INTERIOR_FLOOR_Y + 1.01, 0.95);
  seGroup.add(clocheBase);

  const clocheDome = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 0.24, 18)),
    ctx.materials.glassClear,
  );
  clocheDome.position.set(-7.68, INTERIOR_FLOOR_Y + 1.145, 0.95);
  seGroup.add(clocheDome);

  const clocheArt = buildCeramicVessel(ctx, '#c27858', ceramicMatCache, 0.56, true);
  clocheArt.position.set(-7.68, INTERIOR_FLOOR_Y + 1.025, 0.95);
  seGroup.add(clocheArt);

  const seSucc = buildMiniSucculent(ctx, ctx.materials.terracottaCeramic, ctx.materials.oliveFoliage);
  seSucc.position.set(-7.2, INTERIOR_FLOOR_Y + 0.996, 0.95);
  seGroup.add(seSucc);

  addAABBCollider(ctx, 'popup-se-counter', -8.0, 0.95, 2.22, 0.96, 1.2, 'popup-counter');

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

  // =========================================================================
  // 5. INSTANCED BRUSHED-BRASS PEGBOARD PEGS (1 draw call!) + INDOOR GREENERY
  // =========================================================================
  const pegGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8));
  const pegInst = new THREE.InstancedMesh(pegGeo, ctx.materials.warmBrass, brassPegPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < brassPegPositions.length; i++) {
    const bp = brassPegPositions[i];
    dummy.position.set(bp.x, bp.y, bp.z);
    dummy.rotation.set(bp.axis === 'z' ? Math.PI / 2 : 0, 0, bp.axis === 'x' ? Math.PI / 2 : 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pegInst.setMatrixAt(i, dummy.matrix);
  }
  pegInst.instanceMatrix.needsUpdate = true;
  shopGroup.add(pegInst);

  // Two compact potted indoor plants flanking the sunny south glass window corners
  const swPlant = buildPottedIndoorTree(ctx, 'ficus', 'terracotta', 0.84, 501);
  swPlant.position.set(-19.05, INTERIOR_FLOOR_Y, 3.12);
  shopGroup.add(swPlant);
  addCylinderCollider(ctx, 'popup-plant-sw', -19.05, 3.12, 0.38, 2.0, 'popup-decor');

  const sePlant = buildPottedIndoorTree(ctx, 'olive', 'cream', 0.86, 509);
  sePlant.position.set(-6.95, INTERIOR_FLOOR_Y, 3.12);
  shopGroup.add(sePlant);
  addCylinderCollider(ctx, 'popup-plant-se', -6.95, 3.12, 0.38, 2.0, 'popup-decor');

  // =========================================================================
  // 6. DIRECTIONAL GALLERY TRACK LIGHTING GRID (INTERIOR_FLOOR_Y + 4.62m) & WARM PENDANTS
  // =========================================================================
  const trackY = INTERIOR_FLOOR_Y + 4.62;
  const nsTrackGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.055, 0.055, 14.8));
  const ewTrackGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(8.8, 0.055, 0.055));

  for (const tx of [-17.4, -8.6]) {
    const rail = new THREE.Mesh(nsTrackGeo, ctx.materials.matteBlackMetal);
    rail.position.set(tx, trackY, -5.2);
    shopGroup.add(rail);

    for (const tz of [-11.5, -5.2, 1.2]) {
      const stem = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.01, 0.01, STANDARD_CEILING_Y - trackY, 6)),
        ctx.materials.matteBlackMetal,
      );
      stem.position.set(tx, trackY + (STANDARD_CEILING_Y - trackY) * 0.5, tz);
      shopGroup.add(stem);
    }
  }
  for (const tz of [-10.8, 0.6]) {
    const cross = new THREE.Mesh(ewTrackGeo, ctx.materials.matteBlackMetal);
    cross.position.set(-13.0, trackY, tz);
    shopGroup.add(cross);
  }

  // 16 directional cylindrical warm gallery track spotlights aimed at the pegboard walls & islands
  const spotConfigs: Array<[number, number, number, number]> = [
    [-17.4, -12.2, 0, 0.48],
    [-17.4, -10.8, 0, 0.32],
    [-17.4, -9.6, 0, 0.45],
    [-17.4, -1.0, 0, 0.45],
    [-17.4, 0.6, 0, 0.35],
    [-17.4, 2.0, 0, 0.48],
    [-8.6, -12.2, 0, -0.48],
    [-8.6, -10.8, 0, -0.32],
    [-8.6, -9.6, 0, -0.45],
    [-8.6, -1.0, 0, -0.45],
    [-8.6, 0.6, 0, -0.35],
    [-8.6, 2.0, 0, -0.48],
    [-15.2, -10.8, -0.35, 0],
    [-10.8, -10.8, -0.35, 0],
    [-15.2, 0.6, 0.35, 0],
    [-10.8, 0.6, 0.35, 0],
  ];

  const spotBodyGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 0.19, 12));
  const spotLensGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10));
  const spotBodies = new THREE.InstancedMesh(
    spotBodyGeo,
    ctx.materials.matteBlackMetal,
    spotConfigs.length,
  );
  const spotLenses = new THREE.InstancedMesh(
    spotLensGeo,
    ctx.materials.pendantGlow,
    spotConfigs.length,
  );

  spotConfigs.forEach(([sx, sz, rx, rz], idx) => {
    dummy.position.set(sx, trackY - 0.14, sz);
    dummy.rotation.set(rx, 0, rz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    spotBodies.setMatrixAt(idx, dummy.matrix);

    const lensOffset = new THREE.Vector3(0, -0.1, 0).applyEuler(new THREE.Euler(rx, 0, rz));
    dummy.position.set(sx + lensOffset.x, trackY - 0.14 + lensOffset.y, sz + lensOffset.z);
    dummy.updateMatrix();
    spotLenses.setMatrixAt(idx, dummy.matrix);
  });
  spotBodies.instanceMatrix.needsUpdate = true;
  spotLenses.instanceMatrix.needsUpdate = true;
  shopGroup.add(spotBodies, spotLenses);

  // Warm blown-glass architectural pendants along the central promenade & maker alcoves
  for (const [px, pz, drop] of [
    [-17.85, -10.8, 3.65],
    [-8.15, -10.8, 3.65],
    [-17.85, 0.55, 3.68],
    [-8.0, 0.95, 3.65],
    [-13.0, -5.5, 4.35],
    [-13.0, -1.4, 4.35],
  ]) {
    const pend = buildPendantLight(ctx, STANDARD_CEILING_Y, INTERIOR_FLOOR_Y + drop, 0.17);
    pend.position.set(px, 0, pz);
    shopGroup.add(pend);
  }
}
