import * as THREE from 'three';
import { INTERIOR_FLOOR_Y, PATIO_DECK_Y, STANDARD_CEILING_Y } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';
import {
  addAABBCollider,
  addCylinderCollider,
  buildSculptedMidCenturyChair,
  createPortraitKioskTexture,
  createRng,
  makeCanvas2D,
  type InteriorBuildContext,
} from './shared';

/**
 * Generates vibrant graphic California agricultural mural textures celebrating
 * John Patrick Thomas's "Farm to Table Roundtrip" in Café @ Mountain View's back-left
 * alcove (matching Photo 3's bright cream plaster, turquoise Bay waves, Golden Gate,
 * coral-orange produce farmer, harvest truck & warm gold sun!).
 */
function createFarmToTableMuralTexture(
  ctx: InteriorBuildContext,
  panel: 'north' | 'west',
): THREE.CanvasTexture {
  const W = panel === 'north' ? 1024 : 512;
  const H = 512;
  const [canvas, c] = makeCanvas2D(W, H);

  // Warm matte cream gallery plaster backdrop
  c.fillStyle = '#f5f1e7';
  c.fillRect(0, 0, W, H);

  if (panel === 'west') {
    // Photo 3 left wall: bold coral-orange illustrated farmer carrying harvest baskets over turquoise waves
    c.fillStyle = '#33aaa1';
    c.beginPath();
    c.moveTo(0, 415);
    c.quadraticCurveTo(130, 385, 256, 415);
    c.quadraticCurveTo(384, 445, 512, 410);
    c.lineTo(512, 512);
    c.lineTo(0, 512);
    c.closePath();
    c.fill();

    // Bold cream wave ribbons
    c.strokeStyle = '#f5f1e7';
    c.lineWidth = 8;
    for (let w = 0; w < 2; w++) {
      c.beginPath();
      c.moveTo(20, 452 + w * 28);
      c.quadraticCurveTo(150, 434 + w * 28, 280, 456 + w * 28);
      c.quadraticCurveTo(395, 474 + w * 28, 492, 448 + w * 28);
      c.stroke();
    }

    // Coral-orange California sun & botanical rays
    c.fillStyle = '#efb94b';
    c.beginPath();
    c.arc(96, 108, 54, 0, Math.PI * 2);
    c.fill();

    // Stylized cheerful coral-orange farm worker silhouette holding produce (Photo 3 left!)
    c.fillStyle = '#e76e42';
    c.strokeStyle = '#e76e42';
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Wide sun hat & head
    c.beginPath();
    c.ellipse(278, 134, 62, 16, -0.08, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(278, 126, 26, Math.PI, 0);
    c.fill();
    c.fillStyle = '#f5f1e7';
    c.beginPath();
    c.arc(278, 168, 26, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Friendly face details
    c.fillStyle = '#e76e42';
    c.beginPath();
    c.arc(268, 164, 3.5, 0, Math.PI * 2);
    c.arc(288, 164, 3.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(278, 174, 10, 0.2, Math.PI - 0.2);
    c.lineWidth = 4;
    c.stroke();

    // Outstretched arms & overalls carrying colorful fruit/veggie crate
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(240, 206);
    c.lineTo(155, 250);
    c.moveTo(316, 206);
    c.lineTo(405, 248);
    c.stroke();

    c.fillStyle = '#e76e42';
    c.fillRect(236, 206, 84, 118);
    // Crisp white shirt stripe inside overalls
    c.fillStyle = '#f5f1e7';
    c.fillRect(256, 206, 44, 32);

    // Walking legs
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(256, 324);
    c.lineTo(222, 412);
    c.moveTo(300, 324);
    c.lineTo(342, 412);
    c.stroke();

    // Harvest produce baskets in both hands
    for (const [bx, by, col] of [
      [142, 232, '#efb94b'],
      [176, 218, '#33aaa1'],
      [414, 230, '#efb94b'],
      [386, 214, '#e76e42'],
    ] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(bx, by, 24, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // Photo 3 back wall: bold turquoise-teal Bay waves, Golden Gate towers, G-Farm delivery truck & citrus orchard!
    // Soft warm-gold horizon band
    c.fillStyle = '#f1cc70';
    c.beginPath();
    c.arc(205, 118, 72, 0, Math.PI * 2);
    c.fill();

    // Golden Gate suspension towers & catenary cable (echoing Photo 3 top-center!)
    c.strokeStyle = '#d9a43c';
    c.lineWidth = 10;
    for (const tx of [290, 560]) {
      c.beginPath();
      c.moveTo(tx, 60);
      c.lineTo(tx, 238);
      c.moveTo(tx + 34, 60);
      c.lineTo(tx + 34, 238);
      c.moveTo(tx - 4, 108);
      c.lineTo(tx + 38, 108);
      c.moveTo(tx - 4, 164);
      c.lineTo(tx + 38, 164);
      c.stroke();
    }
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(95, 195);
    c.quadraticCurveTo(210, 185, 307, 74);
    c.quadraticCurveTo(440, 215, 577, 74);
    c.quadraticCurveTo(680, 185, 840, 200);
    c.stroke();

    // Sweeping turquoise-teal Bay waves & rolling Santa Clara hills
    c.fillStyle = '#32a9a0';
    c.beginPath();
    c.moveTo(0, 222);
    c.bezierCurveTo(240, 172, 460, 266, 740, 196);
    c.bezierCurveTo(860, 168, 955, 204, 1024, 232);
    c.lineTo(1024, 512);
    c.lineTo(0, 512);
    c.closePath();
    c.fill();

    // Dynamic white wave crests across the turquoise Bay
    c.strokeStyle = '#f5f1e7';
    c.lineWidth = 9;
    c.lineCap = 'round';
    for (let r = 0; r < 4; r++) {
      const wy = 248 + r * 36;
      c.beginPath();
      for (let x = 24; x <= 990; x += 96) {
        c.moveTo(x, wy);
        c.quadraticCurveTo(x + 36, wy - 18, x + 72, wy);
      }
      c.stroke();
    }

    // Lower warm Santa Clara farmland band
    c.fillStyle = '#dfeae1';
    c.beginPath();
    c.moveTo(0, 385);
    c.quadraticCurveTo(512, 340, 1024, 388);
    c.lineTo(1024, 512);
    c.lineTo(0, 512);
    c.closePath();
    c.fill();

    // Friendly turquoise & cream "G-Farm" California produce truck (Photo 3 center-right!)
    c.save();
    c.translate(458, 302);
    c.rotate(-0.08);
    c.fillStyle = '#f5f1e7';
    c.strokeStyle = '#1f6e68';
    c.lineWidth = 7;
    c.fillRect(0, 16, 178, 96);
    c.strokeRect(0, 16, 178, 96);
    // Truck cab
    c.beginPath();
    c.moveTo(178, 38);
    c.lineTo(234, 38);
    c.lineTo(254, 72);
    c.lineTo(254, 112);
    c.lineTo(178, 112);
    c.closePath();
    c.fill();
    c.stroke();
    // Cab window
    c.fillStyle = '#32a9a0';
    c.fillRect(190, 48, 42, 28);
    // Coral & gold harvest fruits stacked on truck roof
    const cargo = [
      { x: 34, y: 10, r: 22, col: '#e76e42' },
      { x: 76, y: 4, r: 26, col: '#efb94b' },
      { x: 122, y: 8, r: 24, col: '#34A853' },
      { x: 158, y: 14, r: 18, col: '#e76e42' },
    ];
    for (const fg of cargo) {
      c.fillStyle = fg.col;
      c.beginPath();
      c.arc(fg.x, fg.y, fg.r, 0, Math.PI * 2);
      c.fill();
    }
    // Stylized "G FARM" lettering on truck side
    c.fillStyle = '#32a9a0';
    c.font = '800 32px "Space Grotesk", sans-serif';
    c.textAlign = 'center';
    c.fillText('G · FARM', 88, 76);
    // Wheels
    for (const wx of [48, 212]) {
      c.fillStyle = '#1f6e68';
      c.beginPath();
      c.arc(wx, 116, 26, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f5f1e7';
      c.beginPath();
      c.arc(wx, 116, 11, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // Cheerful coral-orange botanical foliage & citrus accents framing left & right edges
    for (const [fx, fy, fr, col] of [
      [88, 290, 34, '#e76e42'],
      [154, 330, 26, '#efb94b'],
      [848, 286, 36, '#e76e42'],
      [918, 324, 30, '#efb94b'],
      [956, 250, 24, '#e76e42'],
    ] as const) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(fx, fy, fr, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1f6e68';
      c.beginPath();
      c.ellipse(fx + fr * 0.5, fy - fr * 0.8, 18, 8, -0.45, 0, Math.PI * 2);
      c.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates Photo 2's warm golden-ochre curved arched mural texture with crisp cream-white
 * hand-drawn California agricultural & café line art (roosters, sun rays, harvest bowls, olive vines).
 */
function createGoldenAlcoveMuralTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const [canvas, c] = makeCanvas2D(W, H);

  // Rich warm golden-ochre wall wash (Photo 2 hidden right alcove!)
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#d89c22');
  bg.addColorStop(0.5, '#e2ac32');
  bg.addColorStop(1, '#d3951d');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Subtle cream-white decorative curved arch border echoing the plaster arch reveal
  c.strokeStyle = 'rgba(255, 248, 230, 0.88)';
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(34, H - 18);
  c.lineTo(34, 150);
  c.quadraticCurveTo(34, 34, 154, 34);
  c.lineTo(W - 154, 34);
  c.quadraticCurveTo(W - 34, 34, W - 34, 150);
  c.lineTo(W - 34, H - 18);
  c.stroke();

  // Horizontal harvest stripe pattern at lower edge (visible on left edge of Photo 2 ochre arch!)
  c.fillStyle = 'rgba(255, 247, 228, 0.78)';
  for (let s = 0; s < 5; s++) {
    c.fillRect(48, 338 + s * 28, 170, 12);
  }

  // Radiant rising California sun rays (center-left)
  c.strokeStyle = 'rgba(255, 248, 232, 0.82)';
  c.lineWidth = 5;
  const sunX = 278;
  const sunY = 172;
  c.beginPath();
  c.arc(sunX, sunY, 44, 0, Math.PI * 2);
  c.stroke();
  for (let r = 0; r < 12; r++) {
    const a = (r / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(sunX + Math.cos(a) * 58, sunY + Math.sin(a) * 58);
    c.lineTo(sunX + Math.cos(a) * 92, sunY + Math.sin(a) * 92);
    c.stroke();
  }

  // Iconic whimsical white line-art farm rooster / hen (Photo 2 center of golden mural!)
  c.save();
  c.translate(545, 245);
  c.strokeStyle = '#fff9ec';
  c.fillStyle = 'rgba(255, 249, 236, 0.22)';
  c.lineWidth = 7;
  // Plump stylized bird body
  c.beginPath();
  c.ellipse(0, 16, 86, 56, -0.1, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Arched neck & head
  c.beginPath();
  c.moveTo(-64, 0);
  c.quadraticCurveTo(-96, -42, -74, -76);
  c.quadraticCurveTo(-52, -92, -32, -72);
  c.quadraticCurveTo(-18, -44, -26, -18);
  c.fill();
  c.stroke();
  // Comb & beak
  c.beginPath();
  c.moveTo(-88, -68);
  c.lineTo(-108, -60);
  c.lineTo(-86, -50);
  c.stroke();
  for (let cb = 0; cb < 3; cb++) {
    c.beginPath();
    c.arc(-68 + cb * 14, -88, 9, Math.PI, 0);
    c.stroke();
  }
  // Sweeping tail feathers
  for (let tf = 0; tf < 4; tf++) {
    c.beginPath();
    c.moveTo(68, -4 + tf * 10);
    c.quadraticCurveTo(126, -54 + tf * 16, 152 - tf * 10, -18 + tf * 22);
    c.stroke();
  }
  // Decorative wing scalloping
  c.beginPath();
  c.arc(-6, 18, 42, 0.1, Math.PI - 0.1);
  c.stroke();
  // Legs
  c.beginPath();
  c.moveTo(-14, 70);
  c.lineTo(-18, 120);
  c.moveTo(22, 68);
  c.lineTo(28, 120);
  c.stroke();
  c.restore();

  // Hand-drawn farm crate, coffee cup & olive branch motifs on right side
  c.strokeStyle = '#fff9ec';
  c.lineWidth = 6;
  // Harvest produce basket
  c.strokeRect(765, 290, 165, 92);
  c.beginPath();
  c.moveTo(765, 322);
  c.lineTo(930, 322);
  c.moveTo(765, 354);
  c.lineTo(930, 354);
  c.stroke();
  for (let p = 0; p < 4; p++) {
    c.beginPath();
    c.arc(792 + p * 36, 272, 20, 0, Math.PI * 2);
    c.stroke();
  }

  // Flowing olive branches & botanical leaves across upper right
  c.beginPath();
  c.moveTo(720, 118);
  c.quadraticCurveTo(830, 74, 945, 138);
  c.stroke();
  for (let lf = 0; lf < 6; lf++) {
    const lx = 745 + lf * 34;
    const ly = 108 + Math.sin(lf * 0.9) * 14;
    c.beginPath();
    c.ellipse(lx, ly - 16, 16, 7, -0.5, 0, Math.PI * 2);
    c.ellipse(lx + 8, ly + 16, 16, 7, 0.5, 0, Math.PI * 2);
    c.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Crisp matte-white printed architectural Café menu board framed in pale oak (Photos 2 & 3!).
 */
function createCafePrintedMenuTexture(
  ctx: InteriorBuildContext,
  board: 'food' | 'drinks',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(768, 1024);
  c.fillStyle = '#faf7f1';
  c.fillRect(0, 0, 768, 1024);

  // Subtle top forest-green hairline rule
  c.fillStyle = '#1b4737';
  c.fillRect(42, 42, 684, 6);

  const sections =
    board === 'food'
      ? [
          {
            heading: 'SALADS & HARVEST BOWLS',
            rows: [
              ['RED GRAPE & KABOCHA BOWL', '10.00'],
              ['LITTLE GEM CAESAR · ACME CROUTONS', '8.00'],
              ['CALIFORNIA CITRUS & AVOCADO SALAD', '9.50'],
              ['HEIRLOOM TOMATO & BURRATA', '10.50'],
            ],
          },
          {
            heading: 'ARTISAN SANDWICHES',
            rows: [
              ['ALL-DAY SOURDOUGH EGG SANDWICH', '10.00'],
              ['CRISPY OYSTER MUSHROOM BUN', '10.00'],
              ['HERB ROASTED TURKEY & BRIE', '11.50'],
              ['SMOKED SALMON TARTINE', '11.00'],
            ],
          },
          {
            heading: 'IN-HOUSE PASTRIES & SHAREABLES',
            rows: [
              ['CULTURED BUTTER CROISSANT', '4.50'],
              ['DARK CHOCOLATE LAYER CAKE', '6.00'],
              ['STRAWBERRY CREAM MILLE-FEUILLE', '5.50'],
              ['SALTED BROWN-BUTTER COOKIE', '3.00'],
            ],
          },
        ]
      : [
          {
            heading: 'SIGHTGLASS ESPRESSO BAR',
            rows: [
              ['THE ENGINEER · HONEY OAT BREW', '4.50'],
              ['THE NOOGLER · CINNAMON STEAMED OAT', '2.50'],
              ['CAPPUCCINO / FLAT WHITE', '3.50'],
              ['SINGLE-ORIGIN POUR-OVER', '4.25'],
            ],
          },
          {
            heading: 'SPECIALTY BEVERAGES',
            rows: [
              ['UJI CEREMONIAL MATCHA LATTE', '5.00'],
              ['MADAGASCAR VANILLA LATTE', '4.50'],
              ['MEYER LAVENDER LEMONADE', '4.00'],
              ['NITRO COLD BREW ON TAP', '4.75'],
            ],
          },
          {
            heading: 'GRAB & GO · COLD-PRESSED',
            rows: [
              ['SANTA CLARA GREEN JUICE', '5.50'],
              ['BLOOD ORANGE SPARKLING TONIC', '4.25'],
              ['SEASONAL KOMBUCHA BOTTLE', '4.50'],
              ['SPARKLING MINERAL WATER', '3.00'],
            ],
          },
        ];

  let y = 96;
  for (const sec of sections) {
    c.fillStyle = '#1b4737';
    c.font = '800 26px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'left';
    c.fillText(sec.heading, 44, y);
    y += 14;
    c.fillStyle = '#d8d2c6';
    c.fillRect(44, y, 680, 2);
    y += 40;

    for (const [name, price] of sec.rows) {
      c.fillStyle = '#242926';
      c.font = '600 22px Inter, sans-serif';
      c.textAlign = 'left';
      c.fillText(name, 44, y, 560);

      c.fillStyle = '#47544d';
      c.font = '700 22px Inter, sans-serif';
      c.textAlign = 'right';
      c.fillText(`$${price}`, 722, y);
      y += 48;
    }
    y += 32;
  }

  // Footer note
  c.fillStyle = '#6c756f';
  c.font = '500 18px Inter, sans-serif';
  c.textAlign = 'center';
  c.fillText('CAFÉ @ MOUNTAIN VIEW · 100% ALL-ELECTRIC KITCHEN', 384, 976);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates Photos 2 & 3's sage-green hanging architectural blade sign ("ORDER HERE" / "COFFEE BAR").
 */
function createSageBladeSignTexture(
  ctx: InteriorBuildContext,
  lines: string[],
  icon: 'order' | 'coffee',
): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 256);
  c.fillStyle = '#3c7e65';
  c.fillRect(0, 0, 512, 256);

  // Subtle cream inner border frame
  c.strokeStyle = 'rgba(255,255,255,0.28)';
  c.lineWidth = 6;
  c.strokeRect(14, 14, 484, 228);

  // Crisp minimalist white pictogram on left
  c.strokeStyle = '#ffffff';
  c.fillStyle = '#ffffff';
  c.lineWidth = 7;
  if (icon === 'order') {
    // Mobile/register tray icon matching Photo 3 green sign
    c.strokeRect(56, 72, 62, 108);
    c.beginPath();
    c.arc(87, 160, 6, 0, Math.PI * 2);
    c.fill();
    c.fillRect(72, 92, 30, 8);
    c.fillRect(72, 112, 30, 8);
  } else {
    // Minimal coffee cup icon
    c.beginPath();
    c.roundRect(54, 100, 62, 64, [4, 4, 18, 18]);
    c.stroke();
    c.beginPath();
    c.arc(118, 128, 16, -Math.PI * 0.5, Math.PI * 0.5);
    c.stroke();
    c.beginPath();
    c.moveTo(46, 174);
    c.lineTo(126, 174);
    c.stroke();
  }

  c.fillStyle = '#ffffff';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = '800 50px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  if (lines.length === 1) {
    c.fillText(lines[0], 156, 128, 326);
  } else {
    c.fillText(lines[0], 156, 98, 326);
    c.fillText(lines[1], 156, 160, 326);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates a crisp minimal architectural RESTROOMS plaque with universal pictograms.
 */
function createRestroomsSignTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(512, 180);
  c.fillStyle = '#1b3d30';
  c.fillRect(0, 0, 512, 180);

  c.strokeStyle = '#d9cfb8';
  c.lineWidth = 4;
  c.strokeRect(10, 10, 492, 160);

  // Crisp universal restroom icons on left
  c.fillStyle = '#f8f5ee';
  // Figure 1
  c.beginPath();
  c.arc(64, 58, 12, 0, Math.PI * 2);
  c.fill();
  c.fillRect(52, 76, 24, 38);
  c.fillRect(54, 114, 8, 28);
  c.fillRect(66, 114, 8, 28);
  // Divider line
  c.fillStyle = 'rgba(248,245,238,0.45)';
  c.fillRect(92, 46, 3, 96);
  // Figure 2
  c.fillStyle = '#f8f5ee';
  c.beginPath();
  c.arc(122, 58, 12, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(112, 76);
  c.lineTo(132, 76);
  c.lineTo(140, 116);
  c.lineTo(104, 116);
  c.closePath();
  c.fill();
  c.fillRect(113, 116, 7, 26);
  c.fillRect(124, 116, 7, 26);

  // Crisp typography
  c.fillStyle = '#f8f5ee';
  c.font = '700 44px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText('RESTROOMS', 172, 78);

  c.fillStyle = '#b9cfc5';
  c.font = '500 20px Inter, sans-serif';
  c.fillText('ALL-GENDER · ACCESSIBLE', 174, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Generates soft warm-bronze tinted architectural mirror reflection textures for the
 * 3 iconic circular brass-framed mirrors above the terracotta banquette (Photos 1 & 2!).
 */
function createCircularMirrorTexture(
  ctx: InteriorBuildContext,
  mirrorIdx: 0 | 1 | 2,
): THREE.CanvasTexture {
  const S = 512;
  const [canvas, c] = makeCanvas2D(S, S);

  const baseGrad = c.createLinearGradient(0, 0, S, S);
  if (mirrorIdx === 0) {
    // Left mirror: reflects colorful teal/coral Farm to Table mural & ceiling lights (Photo 2!)
    baseGrad.addColorStop(0, '#c6b394');
    baseGrad.addColorStop(0.55, '#8f988d');
    baseGrad.addColorStop(1, '#58534a');
    c.fillStyle = baseGrad;
    c.fillRect(0, 0, S, S);

    // Reflected teal mural waves & coral silhouette
    c.fillStyle = 'rgba(54, 158, 150, 0.45)';
    c.fillRect(0, 210, S, 130);
    c.fillStyle = 'rgba(218, 110, 74, 0.42)';
    c.beginPath();
    c.arc(165, 290, 76, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(232, 186, 84, 0.38)';
    c.beginPath();
    c.arc(335, 195, 58, 0, Math.PI * 2);
    c.fill();
  } else if (mirrorIdx === 1) {
    // Center mirror: reflects pale-oak coffered ceiling & dining slats (Photo 1 & 2!)
    baseGrad.addColorStop(0, '#b59469');
    baseGrad.addColorStop(0.5, '#7c6548');
    baseGrad.addColorStop(1, '#3e352b');
    c.fillStyle = baseGrad;
    c.fillRect(0, 0, S, S);

    // Perspective coffer ribs reflected across top half
    c.strokeStyle = 'rgba(28, 22, 16, 0.48)';
    c.lineWidth = 8;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(0, 65 + i * 48);
      c.lineTo(S, 38 + i * 54);
      c.stroke();
    }
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.moveTo(70 + j * 92, 0);
      c.lineTo(42 + j * 98, S * 0.65);
      c.stroke();
    }
  } else {
    // Right mirror: reflects sunlit green indoor ficus foliage & bright California window light (Photo 1 & 2!)
    baseGrad.addColorStop(0, '#d8e3dc');
    baseGrad.addColorStop(0.45, '#99a88b');
    baseGrad.addColorStop(1, '#3e4736');
    c.fillStyle = baseGrad;
    c.fillRect(0, 0, S, S);

    const rand = createRng(7033);
    for (let k = 0; k < 42; k++) {
      c.fillStyle = k % 3 === 0 ? 'rgba(255,248,225,0.45)' : 'rgba(54,84,48,0.52)';
      c.beginPath();
      c.ellipse(
        60 + rand() * 390,
        70 + rand() * 360,
        16 + rand() * 38,
        10 + rand() * 22,
        rand() * Math.PI,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  }

  // Diagonal architectural glass sheen highlight across mirror surface
  const sheen = c.createLinearGradient(40, 20, S - 40, S - 40);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.04)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.0)');
  c.fillStyle = sheen;
  c.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  ctx.registry.trackTex(tex);
  return tex;
}

/**
 * Miniature upright framed pastry display sign ("In-House Pastry Team") from Photo 4.
 */
function createPastryFeatureCardTexture(ctx: InteriorBuildContext): THREE.CanvasTexture {
  const [canvas, c] = makeCanvas2D(256, 320);
  c.fillStyle = '#3a6e63';
  c.fillRect(0, 0, 256, 320);

  // Top inset photo block depicting layered pink-glazed cake slice (Photo 4!)
  c.fillStyle = '#f2ede4';
  c.fillRect(18, 18, 220, 148);
  c.fillStyle = '#e58894';
  c.fillRect(62, 54, 132, 18);
  c.fillStyle = '#f8e6b4';
  c.fillRect(62, 72, 132, 22);
  c.fillStyle = '#fff9f0';
  c.fillRect(62, 94, 132, 16);
  c.fillStyle = '#f3d48c';
  c.fillRect(62, 110, 132, 24);

  c.fillStyle = '#ffffff';
  c.font = '700 22px "Space Grotesk", sans-serif';
  c.textAlign = 'left';
  c.fillText('In-House Pastry Team', 20, 206, 216);

  c.fillStyle = '#d4ebe4';
  c.font = '500 15px Inter, sans-serif';
  c.fillText('Fresh laminated croissants,', 20, 238, 216);
  c.fillText('dark chocolate gateau &', 20, 260, 216);
  c.fillText('seasonal Bay Area tarts.', 20, 282, 216);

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
 * Builds Photos 1, 2 & 3's signature matte-white UFO / saucer pendant lamp with a
 * wide shallow white saucer shade (LatheGeometry) and glowing milky-glass underside bulb.
 */
function buildUfoSaucerPendant(
  ctx: InteriorBuildContext,
  ceilingY: number,
  dropY: number,
): THREE.Group {
  const g = new THREE.Group();
  const cordLen = Math.max(0.25, ceilingY - dropY - 0.14);

  const canopy = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.032, 12)),
    ctx.materials.cafeWhiteTable,
  );
  canopy.position.y = ceilingY - 0.016;
  g.add(canopy);

  const cord = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, cordLen, 6)),
    ctx.materials.cafeWhiteTable,
  );
  cord.position.y = dropY + 0.12 + cordLen * 0.5;
  g.add(cord);

  // Flared shallow UFO saucer shade via LatheGeometry (Photo 3 silhouette!)
  const saucerPts = [
    new THREE.Vector2(0.018, 0.13),
    new THREE.Vector2(0.055, 0.12),
    new THREE.Vector2(0.14, 0.088),
    new THREE.Vector2(0.245, 0.036),
    new THREE.Vector2(0.262, 0.018),
    new THREE.Vector2(0.235, 0.006),
    new THREE.Vector2(0.13, 0.014),
  ];
  const saucer = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.LatheGeometry(saucerPts, 24)),
    ctx.materials.cafeWhiteTable,
  );
  saucer.position.y = dropY;
  g.add(saucer);

  // Glowing milky-glass lower dome diffuser peeking smoothly under the saucer rim
  const diffuser = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58)),
    ctx.materials.pendantGlow,
  );
  diffuser.position.y = dropY + 0.035;
  g.add(diffuser);

  return g;
}

/**
 * Builds Photo 2's mid-century multi-globe warm-brass chandelier for the hidden golden-ochre alcove.
 */
function buildMidCenturyGlobeChandelier(
  ctx: InteriorBuildContext,
  ceilingY: number,
  dropY: number,
): THREE.Group {
  const g = new THREE.Group();
  const stemLen = Math.max(0.3, ceilingY - dropY - 0.12);

  const rod = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, stemLen, 8)),
    ctx.materials.warmBrass,
  );
  rod.position.y = dropY + 0.12 + stemLen * 0.5;
  g.add(rod);

  const hub = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.SphereGeometry(0.045, 12, 10)),
    ctx.materials.warmBrass,
  );
  hub.position.y = dropY;
  g.add(hub);

  const armAngles = [0, 1.05, 2.1, 3.14, 4.19, 5.24];
  armAngles.forEach((ang, idx) => {
    const r = idx % 2 === 0 ? 0.34 : 0.24;
    const dy = idx % 2 === 0 ? -0.04 : 0.09;
    const arm = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.008, 0.008, r, 6)),
      ctx.materials.warmBrass,
    );
    arm.position.set(Math.cos(ang) * r * 0.5, dropY + dy * 0.5, Math.sin(ang) * r * 0.5);
    arm.rotation.z = Math.PI / 2 - Math.atan2(dy, r);
    arm.rotation.y = -ang;
    g.add(arm);

    const globe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.084, 14, 12)),
      ctx.materials.pendantGlow,
    );
    globe.position.set(Math.cos(ang) * r, dropY + dy, Math.sin(ang) * r);
    g.add(globe);
  });

  return g;
}

/**
 * Builds Photo 1 & 2's sleek one-color molded modern café chair (beige, white, terracotta-orange,
 * or Google blue — matching legs & wrap-around curved ergonomic backrest!).
 */
function buildMoldedCafeChair(
  ctx: InteriorBuildContext,
  colorMat: THREE.Material,
): THREE.Group {
  const chair = new THREE.Group();
  const seatY = 0.45;

  // Contoured rounded rectangular seat pan
  const seat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.45, 0.032, 0.43)),
    colorMat,
  );
  seat.position.set(0, seatY, 0);
  seat.receiveShadow = true;
  chair.add(seat);

  // Sculpted wrap-around curved backrest shell (extruded C-arc facing +Z)
  const rOut = 0.245;
  const rIn = 0.218;
  const backShape = new THREE.Shape();
  backShape.absarc(0, 0, rOut, Math.PI * 0.14, Math.PI * 0.86, false);
  backShape.absarc(0, 0, rIn, Math.PI * 0.86, Math.PI * 0.14, true);
  backShape.closePath();

  const backGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(backShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 12,
    }),
  );
  backGeo.rotateX(-Math.PI / 2);
  const back = new THREE.Mesh(backGeo, colorMat);
  back.position.set(0, seatY + 0.075, 0.01);
  back.rotation.x = -0.08;
  chair.add(back);

  // Twin molded rear posts seamlessly connecting seat pan to backrest
  for (const sx of [-0.16, 0.16]) {
    const post = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.016, 0.02, 0.16, 8)),
      colorMat,
    );
    post.position.set(sx, seatY + 0.07, -0.185);
    post.rotation.x = -0.1;
    chair.add(post);
  }

  // Four matching splayed tapered molded legs
  const legGeo = ctx.registry.trackGeo(new THREE.CylinderGeometry(0.019, 0.013, seatY, 8));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, colorMat);
      leg.position.set(sx * 0.19, seatY * 0.48, sz * 0.185);
      leg.rotation.z = sx * 0.09;
      leg.rotation.x = -sz * 0.09;
      chair.add(leg);
    }
  }

  return chair;
}

/**
 * Builds Photo 1 & 2's crisp matte-white square/rectangular café dining table on 4 slim
 * white square corner legs, dressed with optional realistic café trays, bowls & coffee cups.
 */
function buildWhiteCafeDiningTable(
  ctx: InteriorBuildContext,
  w: number,
  d: number,
  propStyle: 'coffee' | 'lunch' | 'clean',
): THREE.Group {
  const g = new THREE.Group();
  const h = 0.74;

  const top = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.036, d)),
    ctx.materials.cafeWhiteTable,
  );
  top.position.y = h;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Subtle recessed white apron frame under tabletop
  const apronW = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.12, 0.038, d - 0.12)),
    ctx.materials.cafeWhiteTable,
  );
  apronW.position.y = h - 0.034;
  g.add(apronW);

  // 4 slim white square corner legs (Photo 1 & 2!)
  const legGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.044, h - 0.018, 0.044));
  const lx = w * 0.5 - 0.045;
  const lz = d * 0.5 - 0.045;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, ctx.materials.cafeWhiteTable);
      leg.position.set(sx * lx, (h - 0.018) * 0.5, sz * lz);
      g.add(leg);
    }
  }

  // Realistic subtle tabletop dining accents (Photo 2 foreground!)
  if (propStyle === 'coffee') {
    const mug1 = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 12)),
      ctx.materials.creamCeramic,
    );
    mug1.position.set(-w * 0.2, h + 0.063, 0.08);
    g.add(mug1);

    const glass = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.038, 0.032, 0.12, 12)),
      ctx.materials.glassClear,
    );
    glass.position.set(w * 0.18, h + 0.078, -0.06);
    g.add(glass);
  } else if (propStyle === 'lunch') {
    const tray = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.42, 0.016, 0.3)),
      ctx.materials.matteCharcoalShell,
    );
    tray.position.set(-0.14, h + 0.026, 0.04);
    tray.rotation.y = 0.08;
    g.add(tray);

    const bowl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.092, 0.064, 0.056, 14)),
      ctx.materials.creamCeramic,
    );
    bowl.position.set(-0.22, h + 0.062, 0.04);
    g.add(bowl);

    const salad = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.072, 10, 8)),
      ctx.materials.oliveFoliage,
    );
    salad.scale.set(1, 0.42, 1);
    salad.position.set(-0.22, h + 0.094, 0.04);
    g.add(salad);

    const bottle = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.03, 0.032, 0.19, 10)),
      ctx.materials.cafeForestBanquette,
    );
    bottle.position.set(0.22, h + 0.113, -0.08);
    g.add(bottle);
  }

  return g;
}

/**
 * Builds Photo 1's tall sculptural indoor ficus tree in a tall cylindrical terracotta or
 * matte dark-teal ceramic planter (Photo 1 right edge!).
 */
function buildTallCafeFicusTree(
  ctx: InteriorBuildContext,
  potStyle: 'terracotta' | 'teal',
  potRadius: number,
  potHeight: number,
  treeHeight: number,
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  const rand = createRng(seed);

  const potMat =
    potStyle === 'terracotta' ? ctx.materials.terracottaCeramic : ctx.materials.cafeTealPlanter;

  const cyl = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(potRadius, potRadius * 0.92, potHeight, 24)),
    potMat,
  );
  cyl.position.y = potHeight * 0.5;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  g.add(cyl);

  const soil = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(potRadius - 0.028, potRadius - 0.028, 0.04, 16)),
    ctx.materials.acousticFeltDark,
  );
  soil.position.y = potHeight - 0.02;
  g.add(soil);

  // Multi-stem woody indoor ficus trunk fanning smoothly upward
  const branchSpecs = [
    { x: 0, z: 0, h: treeHeight * 0.72, rx: 0.05, rz: -0.06, r: 0.038 },
    { x: -0.05, z: 0.04, h: treeHeight * 0.62, rx: 0.16, rz: 0.18, r: 0.024 },
    { x: 0.05, z: -0.03, h: treeHeight * 0.58, rx: -0.14, rz: -0.2, r: 0.022 },
  ];
  for (const br of branchSpecs) {
    const stem = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(br.r * 0.6, br.r, br.h, 8)),
      ctx.materials.darkWalnutSlats,
    );
    stem.position.set(br.x, potHeight + br.h * 0.48, br.z);
    stem.rotation.set(br.rx, 0, br.rz);
    g.add(stem);
  }

  // Lush layered glossy broad-leaf ficus foliage crown (20 rich leaf clusters!)
  const leafMats = [
    ctx.materials.ficusFoliage,
    ctx.materials.trailingIvyDark,
    ctx.materials.trailingIvyBright,
  ];
  const crownBase = potHeight + treeHeight * 0.28;
  const crownSpan = treeHeight * 0.74;
  for (let i = 0; i < 20; i++) {
    const frac = i / 20;
    const ang = i * 2.39996 + rand() * 0.35; // golden angle natural phyllotaxis
    const rad = (0.14 + Math.sin(frac * Math.PI) * 0.44) * (treeHeight / 2.4);
    const puffR = (0.16 + rand() * 0.11) * (treeHeight / 2.4);
    const puff = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(puffR, 1)),
      leafMats[i % leafMats.length],
    );
    puff.scale.set(1.22, 0.72 + rand() * 0.24, 1.05);
    puff.position.set(Math.cos(ang) * rad, crownBase + frac * crownSpan, Math.sin(ang) * rad);
    puff.rotation.set(rand() * 0.5, rand() * Math.PI, rand() * 0.5);
    g.add(puff);
  }

  return g;
}

/**
 * Builds Photo 3's iconic sweeping curved blonde-oak architectural arch framing the
 * back-left corridor (Restrooms & Zero-Waste station) across X:[-7.84, -4.15],
 * complete with warm backlit inset display niches!
 */
function buildCurvedBlondeOakArch(ctx: InteriorBuildContext): THREE.Group {
  const g = new THREE.Group();
  const depthZ = 1.18;

  // 2D arch silhouette in XY plane (world X from -7.84 to -4.15, Y from 0 to 3.68)
  const archShape = new THREE.Shape();
  const cx = -5.55;
  const cy = 2.28;
  const rOut = 1.4;
  const rIn = 0.93;

  archShape.moveTo(-7.84, 3.68);
  archShape.lineTo(cx, 3.68);
  archShape.absarc(cx, cy, rOut, Math.PI * 0.5, 0, true);
  archShape.lineTo(-4.15, 0);
  archShape.lineTo(-4.62, 0);
  archShape.lineTo(-4.62, cy);
  archShape.absarc(cx, cy, rIn, 0, Math.PI * 0.5, false);
  archShape.lineTo(-7.84, 3.21);
  archShape.closePath();

  const archGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(archShape, {
      depth: depthZ,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 24,
    }),
  );
  archGeo.translate(0, 0, -depthZ * 0.5);

  const archMesh = new THREE.Mesh(archGeo, ctx.materials.cafeBlondeOakArch);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  g.add(archMesh);

  // Horizontal pale-oak ceiling slats tucked along underside of arch span (Photo 3!)
  for (let s = 0; s < 6; s++) {
    const sz = -depthZ * 0.42 + (s / 5) * (depthZ * 0.84);
    const slat = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(2.25, 0.045, 0.095)),
      ctx.materials.warmOak,
    );
    slat.position.set(-6.69, 3.185, sz);
    g.add(slat);
  }

  // Subtle dark horizontal reveal trim line across front of curved oak pier (Photo 3!)
  const trimBand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.5, 0.022, depthZ + 0.04)),
    ctx.materials.matteBlackMetal,
  );
  trimBand.position.set(-4.385, 2.28, 0);
  g.add(trimBand);

  // Two warm backlit recessed square display niches on inner right side of the oak pier (Photo 3!)
  for (const nz of [-0.28, 0.28]) {
    const glowBox = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.04, 0.48, 0.42)),
      ctx.materials.coveGlow,
    );
    glowBox.position.set(-4.14, 1.88, nz);
    g.add(glowBox);

    const vase = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.07, 0.2, 12)),
      ctx.materials.creamCeramic,
    );
    vase.position.set(-4.12, 1.78, nz);
    g.add(vase);
  }

  return g;
}

/**
 * Generates the unified 2D footprint of the sweeping 21.2m white-marble & dark forest-green
 * vertical subway-tile Café counter (curved rounded peninsula nose on left X=-2.25 extending
 * continuously all the way to the right Coffee & Beverage wing X=+18.95!).
 *
 * NOTE: After `rotateX(-Math.PI / 2)` and placing at `Z_origin = -9.90`,
 * `worldZ = -9.90 - shapeY`, so `shapeY = +0.65 -> Z = -10.55` (back) and
 * `shapeY = -0.65 -> Z = -9.25` (main front), `shapeY = -1.35 -> Z = -8.55` (left nose front).
 */
function createSweepingCounterShape(inset = 0): THREE.Shape {
  const s = new THREE.Shape();
  const xEast = 18.95 - inset;
  const yBack = 0.65 - inset;
  const yFrontMain = -0.65 + inset;
  const yFrontPen = -1.35 + inset;
  const rNose = Math.max(0.25, 1.0 - inset);
  const noseCx = -1.25;
  const noseCy = -0.35;

  s.moveTo(xEast, yFrontMain);
  s.lineTo(xEast, yBack);
  s.lineTo(noseCx, yBack);
  // 180-degree sweeping curved rounded left peninsula nose (Photos 2 & 3!)
  s.absarc(noseCx, noseCy, rNose, Math.PI * 0.5, Math.PI * 1.5, false);
  s.lineTo(0.72, yFrontPen);
  // Smooth S-curve fillet back into main straight counter front run
  s.bezierCurveTo(1.16, yFrontPen, 1.08, yFrontMain, 1.56, yFrontMain);
  s.lineTo(xEast, yFrontMain);
  s.closePath();
  return s;
}

/**
 * Builds Photo 4's signature frameless glass pastry & culinary showcase atop the white marble counter:
 * - Pink layered strawberry-cream cakes & marble pedestal cake stand with dark chocolate cake rosette
 * - Miniature framed "In-House Pastry Team" display sign & napkin stack
 * - Round warm-acacia breadboards with golden curved croissants & pastry tongs
 * - Second marble pedestal stand with golden danishes & wooden butcher-block board with brioche buns
 * - Adjacent California harvest bowls, Acme sourdough sandwiches & chilled bottled drinks!
 */
function buildCounterFoodDisplays(ctx: InteriorBuildContext, counterTopY: number): THREE.Group {
  const g = new THREE.Group();

  // Shared rich artisanal food materials (Photo 4 contrast, merged cleanly by optimizeInteriorDrawCalls!)
  const croissantMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#b5651d', roughness: 0.48 }),
  );
  const darkChocMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#2b140c', roughness: 0.34 }),
  );
  const pinkPastryMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e36d8b', roughness: 0.44 }),
  );
  const vanillaSpongeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#f4dc9e', roughness: 0.58 }),
  );
  const acaciaWoodMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#8f5c30', roughness: 0.52 }),
  );
  const briocheMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#c98132', roughness: 0.56 }),
  );
  const harvestOrangeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#df6820', roughness: 0.62 }),
  );
  const harvestGreenMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#2f6e33', roughness: 0.68 }),
  );
  const bottleAmberMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b3b1e', roughness: 0.2, metalness: 0.08 }),
  );
  const glassEdgeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#6fb5a2', roughness: 0.16, metalness: 0.22 }),
  );
  const slateMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#474b4e', roughness: 0.64 }),
  );

  // Helper to build a crystal-clear frameless glass sneeze-guard vitrine hood (Photos 3 & 4!)
  const addFramelessGlassHood = (cx: number, cz: number, w: number, h: number, d: number) => {
    const front = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, h, 0.014)),
      ctx.materials.cafeVitrineGlass,
    );
    front.position.set(cx, counterTopY + h * 0.5, cz + d * 0.5);
    g.add(front);

    const top = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.014, d)),
      ctx.materials.cafeVitrineGlass,
    );
    top.position.set(cx, counterTopY + h, cz);
    g.add(top);

    // Signature green-tinted tempered glass top edge lip + warm showcase LED light strip (Photo 4!)
    const edgeLip = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w, 0.018, 0.022)),
      glassEdgeMat,
    );
    edgeLip.position.set(cx, counterTopY + h, cz + d * 0.5);
    const ledBar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w - 0.16, 0.016, 0.024)),
      ctx.materials.coveGlow,
    );
    ledBar.position.set(cx, counterTopY + h - 0.016, cz + d * 0.34);
    g.add(edgeLip, ledBar);

    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.014, h, d)),
        ctx.materials.cafeVitrineGlass,
      );
      cheek.position.set(cx + sx * w * 0.5, counterTopY + h * 0.5, cz);
      g.add(cheek);
    }
  };

  // --- 1. LEFT CURVED PENINSULA DISPLAY (X:[-1.8, +0.6], Z = -9.45 -> local Z = +0.45, Photos 2 & 3!) ---
  addFramelessGlassHood(-0.65, 0.45, 2.1, 0.52, 0.84);
  // Decorative glass cloche domes, harvest gourds & warm orange California floral pitcher (Photo 2 & 3!)
  for (const [gx, gz, r, colMat] of [
    [-1.42, 0.48, 0.13, ctx.materials.creamCeramic],
    [-1.18, 0.58, 0.11, harvestOrangeMat],
    [-0.95, 0.36, 0.095, ctx.materials.cafeSageShell],
    [0.12, 0.48, 0.14, harvestOrangeMat],
  ] as const) {
    const gourd = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(r, 12, 10)),
      colMat,
    );
    gourd.scale.set(1.12, 0.84, 1.12);
    gourd.position.set(gx, counterTopY + r * 0.84, gz);
    g.add(gourd);
  }
  // Tall glass apothecary cloches + artisanal vase with bright terracotta florals (Photo 2 left!)
  const floralVase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.075, 0.095, 0.26, 14)),
    ctx.materials.cafeChairBlue,
  );
  floralVase.position.set(-0.36, counterTopY + 0.13, 0.42);
  g.add(floralVase);
  for (let fl = 0; fl < 6; fl++) {
    const a = (fl / 6) * Math.PI * 2;
    const bloom = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.068, 0)),
      fl % 2 === 0 ? ctx.materials.cafeChairOrange : ctx.materials.oliveFoliage,
    );
    bloom.position.set(-0.36 + Math.cos(a) * 0.11, counterTopY + 0.34 + (fl % 2) * 0.07, 0.42 + Math.sin(a) * 0.09);
    g.add(bloom);
  }

  // --- 2. PHOTO 4 SIGNATURE PASTRY & BAKERY VITRINE (X:[+1.3 -> +5.5], local Z = +0.10) ---
  addFramelessGlassHood(3.4, 0.1, 4.16, 0.56, 0.78);

  // Dark charcoal-slate display mat beneath all pastries for rich Photo 4 contrast!
  const pastryMat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.02, 0.012, 0.64)),
    slateMat,
  );
  pastryMat.position.set(3.4, counterTopY + 0.006, 0.12);
  g.add(pastryMat);

  // 2a. Pink layered strawberry-cream petit-fours on far left (Photo 4 bottom-left!)
  for (const pz of [0.04, 0.24]) {
    const sponge = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.2, 0.056, 0.088)),
      vanillaSpongeMat,
    );
    sponge.position.set(1.62, counterTopY + 0.04, pz);
    const glaze = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.204, 0.024, 0.09)),
      pinkPastryMat,
    );
    glaze.position.set(1.62, counterTopY + 0.08, pz);
    g.add(sponge, glaze);
  }

  // 2b. White-veined marble pedestal cake stand with radial ring of 8 dark chocolate cake slices (Photo 4!)
  const stand1Stem = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.095, 0.12, 14)),
    ctx.materials.honedMarble,
  );
  stand1Stem.position.set(2.12, counterTopY + 0.072, 0.1);
  const stand1Plate = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.23, 0.22, 0.024, 20)),
    ctx.materials.honedMarble,
  );
  stand1Plate.position.set(2.12, counterTopY + 0.142, 0.1);
  g.add(stand1Stem, stand1Plate);

  for (let sl = 0; sl < 8; sl++) {
    const ang = (sl / 8) * Math.PI * 2;
    const slice = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.102, 0.122, 0.054)),
      darkChocMat,
    );
    slice.position.set(2.12 + Math.cos(ang) * 0.11, counterTopY + 0.214, 0.1 + Math.sin(ang) * 0.11);
    slice.rotation.y = -ang;
    g.add(slice);
  }

  // 2c. Miniature framed upright "In-House Pastry Team" display sign card (Photo 4!)
  const cardTex = createPastryFeatureCardTexture(ctx);
  const cardFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.018)),
    ctx.materials.matteBlackMetal,
  );
  cardFrame.position.set(2.56, counterTopY + 0.15, 0.28);
  cardFrame.rotation.x = -0.18;
  const cardFace = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.21, 0.25)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.4 })),
  );
  cardFace.position.set(2.56, counterTopY + 0.152, 0.292);
  cardFace.rotation.x = -0.18;
  g.add(cardFrame, cardFace);

  // 2d. Large round warm-acacia wooden breadboard with golden laminated croissants (Photo 4 center!)
  const woodBoard1 = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.024, 24)),
    acaciaWoodMat,
  );
  woodBoard1.position.set(3.22, counterTopY + 0.024, 0.12);
  g.add(woodBoard1);

  for (const [cx, cz, ry] of [
    [3.04, 0.18, 0.2],
    [3.28, 0.22, -0.3],
    [3.34, 0.04, 0.5],
    [3.08, -0.02, -0.15],
  ] as const) {
    const cr = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.074, 0.034, 8, 12, Math.PI * 1.18)),
      croissantMat,
    );
    cr.rotation.set(Math.PI / 2, 0, ry);
    cr.position.set(cx, counterTopY + 0.072, cz);
    g.add(cr);
  }

  // 2e. Second marble pedestal cake stand stacked with golden flaky danishes & pain au chocolat (Photo 4!)
  const stand2Stem = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.052, 0.095, 0.13, 14)),
    ctx.materials.honedMarble,
  );
  stand2Stem.position.set(4.02, counterTopY + 0.075, 0.08);
  const stand2Plate = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.22, 0.21, 0.022, 20)),
    ctx.materials.honedMarble,
  );
  stand2Plate.position.set(4.02, counterTopY + 0.15, 0.08);
  g.add(stand2Stem, stand2Plate);

  for (let p = 0; p < 5; p++) {
    const px = 3.88 + (p % 3) * 0.135;
    const pz = p < 3 ? 0.13 : -0.01;
    const danish = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 0.052, 0.082)),
      croissantMat,
    );
    danish.position.set(px, counterTopY + 0.186, pz);
    danish.rotation.y = (p - 2) * 0.14;
    g.add(danish);
  }

  // 2f. Thick round butcher-block wood board with dusted brioche buns & scones (Photo 4 right!)
  const butcherBoard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.068, 22)),
    acaciaWoodMat,
  );
  butcherBoard.position.set(4.76, counterTopY + 0.046, 0.14);
  g.add(butcherBoard);

  for (const [bx, bz] of [
    [4.64, 0.18],
    [4.88, 0.2],
    [4.76, 0.04],
    [4.92, 0.06],
  ] as const) {
    const bun = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.062, 12, 10)),
      briocheMat,
    );
    bun.scale.set(1.08, 0.65, 1.08);
    bun.position.set(bx, counterTopY + 0.112, bz);
    g.add(bun);
  }

  // Crisp tiny white architectural pastry label cards lining the front lip (Photo 4!)
  for (const lx of [1.62, 2.12, 3.22, 4.02, 4.76]) {
    const labelCard = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.11, 0.058, 0.012)),
      ctx.materials.cafeWhiteTable,
    );
    labelCard.position.set(lx, counterTopY + 0.038, 0.42);
    labelCard.rotation.x = -0.35;
    g.add(labelCard);
  }

  // --- 3. SAVORY HARVEST BOWLS, SANDWICHES & CHILLED DRINKS DISPLAY (X:[+5.7 -> +9.9], Photo 3!) ---
  addFramelessGlassHood(7.8, 0.1, 4.1, 0.56, 0.78);

  // Wooden breadboards with wrapped Acme sourdough artisan sandwiches (X:[6.0, 7.5])
  const sandBoard = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.42, 0.025, 0.48)),
    ctx.materials.paleWhiteOak,
  );
  sandBoard.position.set(6.72, counterTopY + 0.015, 0.12);
  g.add(sandBoard);

  for (let s = 0; s < 5; s++) {
    const sx = 6.16 + s * 0.28;
    const sand = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.085, 0.14)),
      s % 2 === 0 ? ctx.materials.cafeChairBeige : briocheMat,
    );
    sand.position.set(sx, counterTopY + 0.07, 0.14);
    sand.rotation.y = (s % 2 === 0 ? 1 : -1) * 0.12;
    g.add(sand);
  }

  // California fresh harvest bowls & Little Gem salads (X:[7.7, 9.0])
  for (let b = 0; b < 4; b++) {
    const bx = 7.82 + b * 0.34;
    const bowl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.115, 0.078, 0.07, 14)),
      ctx.materials.creamCeramic,
    );
    bowl.position.set(bx, counterTopY + 0.04, 0.12);
    g.add(bowl);

    const fill = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.SphereGeometry(0.09, 10, 8)),
      b % 2 === 0 ? harvestGreenMat : harvestOrangeMat,
    );
    fill.scale.set(1, 0.45, 1);
    fill.position.set(bx, counterTopY + 0.082, 0.12);
    g.add(fill);
  }

  // Wooden bottle crate with chilled San Pellegrino & cold brew bottles + sleek POS terminal (X:[9.1, 9.8])
  const crate = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.46, 0.09, 0.34)),
    ctx.materials.warmOak,
  );
  crate.position.set(9.45, counterTopY + 0.048, 0.12);
  g.add(crate);
  for (let k = 0; k < 6; k++) {
    const bt = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.19, 10)),
      k % 2 === 0 ? bottleAmberMat : harvestGreenMat,
    );
    bt.position.set(9.3 + (k % 3) * 0.14, counterTopY + 0.14, 0.05 + Math.floor(k / 3) * 0.14);
    g.add(bt);
  }

  // Under-Counter Illuminated Recessed Chilled Food Showcase inset into front marble fascia (X:[5.4, 8.6])
  // Directly honors "under the counters are foods on display"!
  const ucBoxW = 3.1;
  const ucBoxH = 0.44;
  const ucBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(ucBoxW, ucBoxH, 0.06)),
    ctx.materials.coolCoolerGlow,
  );
  ucBack.position.set(7.0, 0.72, 0.56);
  g.add(ucBack);

  const ucFrameTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(ucBoxW + 0.08, 0.035, 0.14)),
    ctx.materials.matteBlackMetal,
  );
  ucFrameTop.position.set(7.0, 0.95, 0.62);
  const ucFrameBot = ucFrameTop.clone();
  ucFrameBot.position.set(7.0, 0.49, 0.62);
  g.add(ucFrameTop, ucFrameBot);

  const ucShelf = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(ucBoxW - 0.08, 0.016, 0.14)),
    ctx.materials.glassFrosted,
  );
  ucShelf.position.set(7.0, 0.72, 0.62);
  g.add(ucShelf);

  // Stocked chilled salads, fruit parfaits & cold-pressed juices visible directly behind under-counter glass!
  for (let i = 0; i < 8; i++) {
    const ux = 5.66 + i * 0.38;
    const lowerBowl = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.095, 0.072, 0.075, 12)),
      i % 2 === 0 ? harvestGreenMat : harvestOrangeMat,
    );
    lowerBowl.position.set(ux, 0.55, 0.62);
    g.add(lowerBowl);

    const upperJar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.135, 10)),
      i % 3 === 0 ? pinkPastryMat : i % 3 === 1 ? briocheMat : bottleAmberMat,
    );
    upperJar.position.set(ux, 0.805, 0.62);
    g.add(upperJar);
  }

  const ucGlass = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(ucBoxW, ucBoxH)),
    ctx.materials.cafeVitrineGlass,
  );
  ucGlass.position.set(7.0, 0.72, 0.688);
  g.add(ucGlass);

  return g;
}

/**
 * Builds Photo 3's matte-black weighted stanchion posts linked by catenary-draped
 * thick braided natural hemp ropes guiding guests smoothly along the food counter.
 */
function buildStanchionQueueLine(
  ctx: InteriorBuildContext,
  postXs: number[],
  zPos: number,
): THREE.Group {
  const g = new THREE.Group();
  const postH = 0.92;
  const ringY = 0.84;

  for (let i = 0; i < postXs.length; i++) {
    const px = postXs[i];
    // Weighted conical matte-black base
    const base = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.055, 0.165, 0.048, 18)),
      ctx.materials.matteBlackMetal,
    );
    base.position.set(px, 0.024, zPos);
    base.castShadow = true;
    g.add(base);

    // Slim matte-black stanchion column + top cap collar
    const col = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.024, 0.026, postH, 12)),
      ctx.materials.matteBlackMetal,
    );
    col.position.set(px, postH * 0.5, zPos);
    col.castShadow = true;
    g.add(col);

    const collar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.032, 0.008, 8, 14)),
      ctx.materials.brushedSteel,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(px, ringY, zPos);
    g.add(collar);

    // Draped catenary thick braided natural hemp rope linking to the next post (Photo 3!)
    if (i < postXs.length - 1) {
      const nextX = postXs[i + 1];
      const midX = (px + nextX) * 0.5;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(px + 0.03, ringY, zPos),
        new THREE.Vector3(px + (nextX - px) * 0.25, ringY - 0.25, zPos),
        new THREE.Vector3(midX, ringY - 0.36, zPos),
        new THREE.Vector3(px + (nextX - px) * 0.75, ringY - 0.25, zPos),
        new THREE.Vector3(nextX - 0.03, ringY, zPos),
      ]);
      const ropeGeo = ctx.registry.trackGeo(new THREE.TubeGeometry(curve, 18, 0.022, 8, false));
      const rope = new THREE.Mesh(ropeGeo, ctx.materials.cafeHempRope);
      rope.castShadow = true;
      g.add(rope);

      // Chrome end-clasps clipping rope neatly to each stanchion collar
      for (const cx of [px + 0.055, nextX - 0.055]) {
        const clasp = new THREE.Mesh(
          ctx.registry.trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 8)),
          ctx.materials.brushedSteel,
        );
        clasp.position.set(cx, ringY - 0.025, zPos);
        clasp.rotation.z = cx < midX ? 0.65 : -0.65;
        g.add(clasp);
      }
    }
  }

  return g;
}

/**
 * Builds one of Photo 4's warm-backlit recessed pale-oak rectangular shadow-box niches
 * set into the glossy white embossed tile wall and styled with artisanal Bay Area ceramics!
 */
function buildCeramicShadowBoxNiche(
  ctx: InteriorBuildContext,
  w: number,
  h: number,
  palette: 'celadon' | 'blue-white' | 'warm-cream' | 'blush-pink',
  warmBacklit: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const depth = 0.24;
  const frameT = 0.048;

  // Warm blonde-oak shadow-box surround (top, bottom, left, right — Photo 4!)
  const topB = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, frameT, depth)),
    ctx.materials.cafeBlondeOakArch,
  );
  topB.position.set(0, h * 0.5 - frameT * 0.5, depth * 0.5);
  const botB = topB.clone();
  botB.position.set(0, -h * 0.5 + frameT * 0.5, depth * 0.5);
  const leftB = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(frameT, h, depth)),
    ctx.materials.cafeBlondeOakArch,
  );
  leftB.position.set(-w * 0.5 + frameT * 0.5, 0, depth * 0.5);
  const rightB = leftB.clone();
  rightB.position.set(w * 0.5 - frameT * 0.5, 0, depth * 0.5);
  g.add(topB, botB, leftB, rightB);

  // Recessed warm oak interior back panel + hidden warm amber LED strip (Photo 4!)
  const backMat = warmBacklit
    ? ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({
          color: '#eac69b',
          emissive: new THREE.Color('#ffbe6e'),
          emissiveIntensity: 0.48,
          roughness: 0.68,
        }),
      )
    : ctx.materials.warmOak;
  const back = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(w - frameT * 1.8, h - frameT * 1.8)),
    backMat,
  );
  back.position.set(0, 0, 0.02);
  g.add(back);

  if (warmBacklit) {
    const led = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(w - frameT * 2.2, 0.022, 0.03)),
      ctx.materials.coveGlow,
    );
    led.position.set(0, h * 0.5 - frameT - 0.012, depth * 0.55);
    g.add(led);
  }

  // Artisanal ceramic sculptures & vessels matching Photo 4's 4 distinct niche themes!
  const shelfY = -h * 0.5 + frameT;
  const blushMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#e29092', roughness: 0.52 }),
  );
  const celadonMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#8ab09d', roughness: 0.44 }),
  );
  const cobaltPatternMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#394f6e', roughness: 0.46 }),
  );

  if (palette === 'celadon') {
    for (const [vx, vr, vh, isCup] of [
      [-0.68, 0.06, 0.11, true],
      [-0.42, 0.055, 0.09, true],
      [-0.1, 0.088, 0.25, false],
      [0.24, 0.055, 0.095, true],
      [0.48, 0.062, 0.1, true],
      [0.74, 0.095, 0.17, false],
    ] as const) {
      const pc = new THREE.Mesh(
        ctx.registry.trackGeo(
          isCup
            ? new THREE.CylinderGeometry(vr, vr * 0.85, vh, 12)
            : new THREE.SphereGeometry(vr, 12, 10),
        ),
        celadonMat,
      );
      if (!isCup) pc.scale.set(0.92, vh / (vr * 2), 0.92);
      pc.position.set(vx, shelfY + vh * 0.5, 0.13);
      g.add(pc);
    }
  } else if (palette === 'blue-white') {
    // Decorative large blue-and-white patterned ceramic platter in center + flanking sculptural vases (Photo 4 top-right!)
    const platter = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 22)),
      cobaltPatternMat,
    );
    platter.rotation.x = Math.PI / 2;
    platter.position.set(0.0, shelfY + 0.23, 0.09);
    g.add(platter);
    const platterRim = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.16, 0.02, 8, 20)),
      ctx.materials.creamCeramic,
    );
    platterRim.position.set(0.0, shelfY + 0.23, 0.108);
    g.add(platterRim);

    for (const [vx, vh, mat] of [
      [-0.68, 0.22, cobaltPatternMat],
      [-0.42, 0.18, ctx.materials.creamCeramic],
      [0.44, 0.19, cobaltPatternMat],
      [0.7, 0.21, ctx.materials.creamCeramic],
    ] as const) {
      const v = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.068, 0.088, vh, 14)),
        mat,
      );
      v.position.set(vx, shelfY + vh * 0.5, 0.13);
      g.add(v);
    }
  } else if (palette === 'warm-cream') {
    // Stacked stoneware bowls, wooden breadboards & tiny potted herb (Photo 4 bottom-left!)
    for (const [bx, r, bh] of [
      [-0.72, 0.09, 0.085],
      [-0.45, 0.11, 0.11],
      [-0.14, 0.125, 0.135],
    ] as const) {
      const bowl = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(r, r * 0.78, bh, 14)),
        ctx.materials.creamCeramic,
      );
      bowl.position.set(bx, shelfY + bh * 0.5, 0.13);
      g.add(bowl);
    }
    for (let bd = 0; bd < 3; bd++) {
      const board = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.09, 0.24 + bd * 0.03, 0.025)),
        ctx.materials.warmOak,
      );
      board.position.set(0.2 + bd * 0.13, shelfY + 0.13, 0.11);
      board.rotation.z = 0.08;
      g.add(board);
    }
    const herbPot = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.075, 0.07, 0.14, 12)),
      ctx.materials.creamCeramic,
    );
    herbPot.position.set(0.7, shelfY + 0.07, 0.13);
    const herbLeaf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.DodecahedronGeometry(0.095, 0)),
      ctx.materials.ficusFoliage,
    );
    herbLeaf.position.set(0.7, shelfY + 0.19, 0.13);
    g.add(herbPot, herbLeaf);
  } else {
    // Sculptural blush-pink & terracotta ceramic vases & low bowls (Photo 4 bottom-right!)
    for (const [vx, rTop, rBot, vh, mat] of [
      [-0.68, 0.1, 0.07, 0.09, blushMat],
      [-0.36, 0.095, 0.072, 0.28, ctx.materials.creamCeramic],
      [0.02, 0.12, 0.08, 0.1, blushMat],
      [0.36, 0.085, 0.068, 0.26, blushMat],
      [0.68, 0.105, 0.075, 0.09, ctx.materials.terracottaCeramic],
    ] as const) {
      const piece = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(rTop, rBot, vh, 14)),
        mat,
      );
      piece.position.set(vx, shelfY + vh * 0.5, 0.13);
      g.add(piece);
    }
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
  const w = 1.84;
  const h = 1.02;
  const d = 0.62;

  // Crisp matte-white cabinet carcass + honed marble top (Photo 3 back-left Zero-Waste bins!)
  const body = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(w, h, d)),
    ctx.materials.cafeWhiteTable,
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
    { x: -0.62, color: '#d9483b', round: false }, // Landfill / Compost bold coral-red badge (Photo 3!)
    { x: -0.04, color: '#2b7de9', round: true }, // Recycle (Blue)
    { x: 0.54, color: '#34A853', round: false }, // Compost (Green)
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
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.28, 0.014, 0.38)),
      t % 2 === 0 ? ctx.materials.warmOak : ctx.materials.matteCharcoalShell,
    );
    tray.position.set(0.74, h + 0.055 + t * 0.017, 0.04);
    tray.rotation.y = (t - 2) * 0.03;
    g.add(tray);
  }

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
 * Builds Café @ Mountain View (X:[-8,20], Z:[-14,4], y = 0.98m) matching all 4 real interior
 * photographs & user v5 layout, plus the Expanded Elevated Dark-Wood Café Deck (X:[-8,22], Z:[4,15.6]).
 */
export function buildCafeAndPatio(ctx: InteriorBuildContext): void {
  const cafeGroup = new THREE.Group();
  cafeGroup.name = 'venue-cafe-and-patio';
  ctx.root.add(cafeGroup);

  const floorY = INTERIOR_FLOOR_Y;

  // =========================================================================
  // 0. WARM VERTICAL WOOD-SLAT WEST DINING WALL (X = -7.85, Z:[-9.04, 3.72])
  //    Clads the solid wall-store-cafe divider along the expanded west dining wing!
  // =========================================================================
  const westWallH = 4.52; // rises flush to coffered blonde-oak dining ceiling
  const westSlatLen = 12.76; // Z: [-9.04, 3.72] — butts flush against oakArch (-9.06)!
  const westSlatMidZ = -2.66;
  const westBacking = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.05, westWallH, westSlatLen)),
    ctx.materials.acousticFeltDark,
  );
  westBacking.position.set(-7.85, floorY + westWallH * 0.5, westSlatMidZ);
  westBacking.receiveShadow = true;
  cafeGroup.add(westBacking);

  // Slim matte-black base & crown rails
  for (const ry of [0.05, westWallH - 0.04]) {
    const rail = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.085, 0.08, westSlatLen)),
      ctx.materials.matteBlackMetal,
    );
    rail.position.set(-7.82, floorY + ry, westSlatMidZ);
    cafeGroup.add(rail);
  }

  // Single InstancedMesh of vertical blonde-oak acoustic timber slats along X = -7.80
  const westSlatCount = 96;
  const westSlatGeo = ctx.registry.trackGeo(new THREE.BoxGeometry(0.042, westWallH - 0.16, 0.052));
  const westSlatsInst = new THREE.InstancedMesh(
    westSlatGeo,
    ctx.materials.cafeBlondeOakArch,
    westSlatCount,
  );
  westSlatsInst.receiveShadow = true;
  const slatDummy = new THREE.Object3D();
  for (let i = 0; i < westSlatCount; i++) {
    const sz = -8.96 + (i / (westSlatCount - 1)) * (westSlatLen - 0.16);
    slatDummy.position.set(-7.8, floorY + westWallH * 0.5, sz);
    slatDummy.rotation.set(0, 0, 0);
    slatDummy.scale.set(1, 1, 1);
    slatDummy.updateMatrix();
    westSlatsInst.setMatrixAt(i, slatDummy.matrix);
  }
  westSlatsInst.instanceMatrix.needsUpdate = true;
  cafeGroup.add(westSlatsInst);

  // =========================================================================
  // 1. PAINTED TEAL (#37a89c) & WARM CREAM (#ddd6c7) GRAPHIC CONCRETE FLOOR STRIPES (Photos 1, 2, 3!)
  // =========================================================================
  const floorStripeY = floorY + 0.009;
  const tealStripeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#37a89c', roughness: 0.36, metalness: 0.04 }),
  );
  const creamStripeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#ddd6c7', roughness: 0.38, metalness: 0.03 }),
  );

  // Dining hall parallel painted teal & warm cream stripes sweeping gracefully into the expanded west wing (Photo 1 & 2!)
  const stripeRuns: Array<{ x: number; z: number; len: number; w: number; rotY: number; mat: THREE.Material }> = [
    { x: 5.8, z: 1.55, len: 25.0, w: 0.14, rotY: 0.14, mat: tealStripeMat },
    { x: 5.8, z: 0.72, len: 25.0, w: 0.12, rotY: 0.14, mat: creamStripeMat },
    { x: 1.9, z: -2.05, len: 13.6, w: 0.13, rotY: 0.14, mat: tealStripeMat },
    { x: 1.9, z: -2.85, len: 13.6, w: 0.11, rotY: 0.14, mat: creamStripeMat },
    // Crisp straight queue-guide cream & teal stripes along front of counter stanchions (Photo 3!)
    { x: 8.6, z: -7.25, len: 19.6, w: 0.12, rotY: 0, mat: creamStripeMat },
    { x: 9.2, z: -7.62, len: 18.2, w: 0.09, rotY: 0, mat: tealStripeMat },
  ];
  for (const sr of stripeRuns) {
    const geo = ctx.registry.trackGeo(new THREE.PlaneGeometry(sr.len, sr.w));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, sr.mat);
    mesh.position.set(sr.x, floorStripeY, sr.z);
    mesh.rotation.y = sr.rotY;
    mesh.receiveShadow = true;
    cafeGroup.add(mesh);
  }

  // Sweeping curved cream guide stripe joining seamlessly into the Z=-7.25 straight queue stripe (Photo 3!)
  const noseStripeGeo = ctx.registry.trackGeo(
    new THREE.RingGeometry(2.24, 2.36, 28, 1, Math.PI * 0.85, Math.PI * 0.65),
  );
  noseStripeGeo.rotateX(-Math.PI / 2);
  const noseStripe = new THREE.Mesh(noseStripeGeo, creamStripeMat);
  noseStripe.position.set(-1.25, floorStripeY, -9.55);
  noseStripe.receiveShadow = true;
  cafeGroup.add(noseStripe);

  // =========================================================================
  // 2. BACK-LEFT ZONE: RESTROOMS ENTRANCE + ZERO-WASTE STATION + TEAL/CORAL
  //    "FARM TO TABLE ROUNDTRIP" MURAL + CURVED BLONDE-OAK ARCHITECTURAL ARCH (Photo 3!)
  // =========================================================================

  // 2a. Vibrant Teal & Coral "Farm to Table Roundtrip" Mural wrapping Back-Left & West walls
  const muralGroup = new THREE.Group();
  muralGroup.name = 'art-farm-to-table-mural';
  cafeGroup.add(muralGroup);

  const northMuralTex = createFarmToTableMuralTexture(ctx, 'north');
  const northMural = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(5.9, 3.68)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: northMuralTex, roughness: 0.72 })),
  );
  northMural.position.set(-3.35, floorY + 1.88, -13.76);
  muralGroup.add(northMural);

  const westMuralTex = createFarmToTableMuralTexture(ctx, 'west');
  const westMural = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(3.4, 3.68)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: westMuralTex, roughness: 0.72 })),
  );
  westMural.rotation.y = Math.PI / 2;
  westMural.position.set(-7.78, floorY + 1.88, -12.0);
  muralGroup.add(westMural);

  // Subtle brass mural gallery picture light washing the north Farm to Table mural
  const muralLampBar = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.2, 0.04, 0.18)),
    ctx.materials.warmBrass,
  );
  muralLampBar.position.set(-3.15, floorY + 3.82, -13.66);
  const muralLampGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.0, 0.018, 0.05)),
    ctx.materials.coveGlow,
  );
  muralLampGlow.position.set(-3.15, floorY + 3.79, -13.64);
  muralGroup.add(muralLampBar, muralLampGlow);

  ctx.interactables.push({
    id: 'art-farm-to-table',
    kind: 'art',
    label: 'Farm to Table Roundtrip',
    subtitle: 'John Patrick Thomas · California Agricultural Mural',
    promptText: 'Explore Farm to Table Roundtrip Mural',
    zone: 'cafe',
    position: [-3.2, floorY + 2.2, -13.2],
    mesh: muralGroup,
    radius: 14,
    modalType: 'art-detail',
    payloadId: 'art-farm-to-table',
  });

  // 2b. Back-Left Restrooms / Bathroom Entrance Portal (X = -7.0, directly next to Zero-Waste bins on back wall!)
  const restroomGroup = new THREE.Group();
  restroomGroup.name = 'cafe-restrooms-portal';
  restroomGroup.position.set(-7.0, floorY, -13.76);
  cafeGroup.add(restroomGroup);

  // Crisp architectural dark-walnut & cream vestibule portal framing an interior privacy L-turn
  const portalW = 1.38;
  const portalH = 2.66;
  const portalD = 0.44;
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.13, portalH, portalD)),
      ctx.materials.darkWalnutSlats,
    );
    jamb.position.set(sx * (portalW * 0.5 - 0.065), portalH * 0.5, portalD * 0.5);
    restroomGroup.add(jamb);
  }
  const lintel = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(portalW, 0.16, portalD)),
    ctx.materials.darkWalnutSlats,
  );
  lintel.position.set(0, portalH - 0.08, portalD * 0.5);
  restroomGroup.add(lintel);

  // Shadowed privacy vestibule interior backing + offset interior modesty turn wall + warm downlight glow
  const vestBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(portalW - 0.24, portalH - 0.16)),
    ctx.materials.acousticFeltDark,
  );
  vestBack.position.set(0, (portalH - 0.16) * 0.5, 0.03);
  restroomGroup.add(vestBack);

  const privacyWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.68, portalH - 0.24, 0.08)),
    ctx.materials.cafePartitionCream,
  );
  privacyWall.position.set(0.22, (portalH - 0.24) * 0.5, 0.2);
  restroomGroup.add(privacyWall);

  const vestGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(portalW - 0.34, 0.028, 0.12)),
    ctx.materials.coveGlow,
  );
  vestGlow.position.set(0, portalH - 0.17, 0.22);
  restroomGroup.add(vestGlow);

  // Crisp architectural RESTROOMS lintel plaque & projecting blade sign with universal icons
  const restroomTex = createRestroomsSignTexture(ctx);
  const restroomSignMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ map: restroomTex, roughness: 0.38 }),
  );
  const lintelPlaqueBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.16, 0.36, 0.04)),
    ctx.materials.warmBrass,
  );
  lintelPlaqueBack.position.set(0, portalH + 0.26, 0.06);
  const lintelPlaque = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(1.12, 0.33)),
    restroomSignMat,
  );
  lintelPlaque.position.set(0, portalH + 0.26, 0.084);
  restroomGroup.add(lintelPlaqueBack, lintelPlaque);

  // Projecting side blade sign so Restrooms are readable right as you look back-left!
  const rrBlade = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.036, 0.26, 0.58)),
    ctx.materials.warmBrass,
  );
  rrBlade.position.set(portalW * 0.5 + 0.018, 2.38, 0.38);
  const rrBladeFaceE = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.54, 0.23)),
    restroomSignMat,
  );
  rrBladeFaceE.rotation.y = Math.PI / 2;
  rrBladeFaceE.position.set(portalW * 0.5 + 0.039, 2.38, 0.38);
  const rrBladeFaceW = rrBladeFaceE.clone();
  rrBladeFaceW.rotation.y = -Math.PI / 2;
  rrBladeFaceW.position.set(portalW * 0.5 - 0.003, 2.38, 0.38);
  restroomGroup.add(rrBlade, rrBladeFaceE, rrBladeFaceW);

  addAABBCollider(ctx, 'cafe-restrooms-vestibule', -7.0, -13.54, 1.4, 0.46, 2.7, 'cafe-wall');

  ctx.interactables.push({
    id: 'cafe-restrooms',
    kind: 'info-kiosk',
    label: 'Café Restrooms',
    subtitle: 'All-Gender Accessible Restrooms & Water Refill',
    promptText: 'Inspect Restrooms & Amenities',
    zone: 'cafe',
    position: [-7.0, floorY + 1.85, -13.15],
    mesh: restroomGroup,
    radius: 10,
    onInteract: () => {
      useWorldStore
        .getState()
        .showToast(
          'Café @ Mountain View · Restrooms',
          'Accessible all-gender restrooms and filtered water bottle refill vestibule are tucked along the back-left wall right beside the Zero-Waste sorting bins.',
        );
    },
  });

  // 2c. Google 3-Stream Zero-Waste Sorting Station directly beside the Restrooms on back-left wall (X = -5.2, Photo 3!)
  const zeroWaste = buildZeroWasteStation(ctx);
  zeroWaste.position.set(-5.2, floorY, -13.38);
  zeroWaste.rotation.y = 0; // Facing South (+Z) into Café!
  cafeGroup.add(zeroWaste);
  addAABBCollider(ctx, 'cafe-zero-waste', -5.2, -13.38, 1.88, 0.68, 1.75, 'cafe-counter');

  // 2d. Iconic Curved Blonde-Oak Architectural Arch framing expanded left corridor (X:[-7.84, -4.15], Photo 3!)
  const oakArch = buildCurvedBlondeOakArch(ctx);
  oakArch.position.set(0, floorY, -9.65);
  cafeGroup.add(oakArch);
  // Slim collider ONLY on the grounded vertical oak pier (entire 3.22m wide left arch opening stays 100% walkable!)
  addAABBCollider(ctx, 'cafe-oak-arch-pier', -4.385, -9.65, 0.5, 1.22, 3.6, 'cafe-architecture');

  // =========================================================================
  // 3. CONTINUOUS SWEEPING WHITE-MARBLE & DARK FOREST-GREEN VERTICAL SUBWAY-TILE COUNTER
  //    Extends seamlessly from the curved left peninsula nose (X=-2.25) all the way to the
  //    rightmost Coffee & Beverage wing (X=+18.95) — Photos 2, 3 & 4!
  // =========================================================================
  const counterOriginZ = -9.9;
  const counterGroup = new THREE.Group();
  counterGroup.name = 'cafe-sweeping-counter';
  counterGroup.position.set(0, floorY, counterOriginZ);
  cafeGroup.add(counterGroup);

  // Layer 1: Recessed matte-black toe-kick plinth (0.00..0.06m)
  const kickGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createSweepingCounterShape(0.11), {
      depth: 0.06,
      bevelEnabled: false,
      curveSegments: 22,
    }),
  );
  kickGeo.rotateX(-Math.PI / 2);
  const counterKick = new THREE.Mesh(kickGeo, ctx.materials.matteBlackMetal);
  counterGroup.add(counterKick);

  // Layer 2: Glossy Dark Forest-Green Vertical Stacked Subway-Tile Base (0.06..0.44m, Photo 3!)
  const tileBaseGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createSweepingCounterShape(0.06), {
      depth: 0.38,
      bevelEnabled: false,
      curveSegments: 24,
    }),
  );
  tileBaseGeo.rotateX(-Math.PI / 2);
  const counterTileBase = new THREE.Mesh(tileBaseGeo, ctx.materials.cafeGreenSubwayTile);
  counterTileBase.position.y = 0.06;
  counterTileBase.castShadow = true;
  counterTileBase.receiveShadow = true;
  counterGroup.add(counterTileBase);

  // Layer 3: Continuous Warm Glowing Linear LED Cove Strip right beneath the overhanging marble (0.44..0.48m, Photo 3!)
  const ledStripGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createSweepingCounterShape(0.052), {
      depth: 0.04,
      bevelEnabled: false,
      curveSegments: 24,
    }),
  );
  ledStripGeo.rotateX(-Math.PI / 2);
  const counterLedStrip = new THREE.Mesh(ledStripGeo, ctx.materials.coveGlow);
  counterLedStrip.position.y = 0.44;
  counterGroup.add(counterLedStrip);

  // Layer 4: Sweeping Honed White-Veined Calacatta Marble Apron Fascia & Beveled Counter Slab (0.48..1.07m!)
  const marbleFasciaGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createSweepingCounterShape(0.0), {
      depth: 0.54,
      bevelEnabled: false,
      curveSegments: 26,
    }),
  );
  marbleFasciaGeo.rotateX(-Math.PI / 2);
  const counterMarbleFascia = new THREE.Mesh(marbleFasciaGeo, ctx.materials.honedMarble);
  counterMarbleFascia.position.y = 0.48;
  counterMarbleFascia.castShadow = true;
  counterMarbleFascia.receiveShadow = true;
  counterGroup.add(counterMarbleFascia);

  const marbleSlabGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(createSweepingCounterShape(-0.025), {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 26,
    }),
  );
  marbleSlabGeo.rotateX(-Math.PI / 2);
  const counterMarbleSlab = new THREE.Mesh(marbleSlabGeo, ctx.materials.honedMarble);
  counterMarbleSlab.position.y = 1.02;
  counterMarbleSlab.receiveShadow = true;
  counterGroup.add(counterMarbleSlab);

  const counterTopY = 1.072;

  // 3a. LEFT & CENTER COUNTER WING (X:[-1.8 -> +9.9]): FOODS ON DISPLAY (Photos 2, 3 & 4!)
  const foodDisplayGroup = buildCounterFoodDisplays(ctx, counterTopY);
  counterGroup.add(foodDisplayGroup);

  // 3b. RIGHTMOST COUNTER WING (X:[+10.4 -> +18.8]): COFFEE & SPECIALTY BEVERAGE AREA!
  const coffeeWingGroup = new THREE.Group();
  coffeeWingGroup.name = 'cafe-coffee-beverage-bar';
  counterGroup.add(coffeeWingGroup);

  // Gleaming 3-group La Marzocco stainless espresso machine
  const espresso = buildEspressoMachine(ctx);
  espresso.position.set(11.8, counterTopY, -0.05);
  coffeeWingGroup.add(espresso);

  // Twin Sightglass coffee grinders
  const grinder1 = buildCoffeeGrinder(ctx);
  grinder1.position.set(12.82, counterTopY, -0.14);
  const grinder2 = buildCoffeeGrinder(ctx);
  grinder2.position.set(13.18, counterTopY, -0.14);
  coffeeWingGroup.add(grinder1, grinder2);

  // Warm Brass Pour-Over Dripper Bar
  const pourRack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.72, 0.025, 0.18)),
    ctx.materials.warmBrass,
  );
  pourRack.position.set(14.15, counterTopY + 0.25, 0.06);
  coffeeWingGroup.add(pourRack);
  for (const px of [-0.3, 0.3]) {
    const leg = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8)),
      ctx.materials.warmBrass,
    );
    leg.position.set(14.15 + px, counterTopY + 0.125, 0.06);
    coffeeWingGroup.add(leg);
  }
  for (const dx of [-0.2, 0, 0.2]) {
    const dripper = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.ConeGeometry(0.062, 0.085, 12)),
      ctx.materials.creamCeramic,
    );
    dripper.rotation.x = Math.PI;
    dripper.position.set(14.15 + dx, counterTopY + 0.28, 0.06);
    coffeeWingGroup.add(dripper);

    const carafe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.036, 0.055, 0.13, 12)),
      ctx.materials.glassClear,
    );
    carafe.position.set(14.15 + dx, counterTopY + 0.065, 0.06);
    coffeeWingGroup.add(carafe);
  }

  // Sleek 4-Tap Cold Brew & Nitro Matcha Stainless Draft Tower + Drip Grate
  const draftGrate = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.62, 0.02, 0.24)),
    ctx.materials.brushedSteel,
  );
  draftGrate.position.set(15.35, counterTopY + 0.01, 0.1);
  const draftBar = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.54, 0.06, 0.08)),
    ctx.materials.brushedSteel,
  );
  draftBar.position.set(15.35, counterTopY + 0.34, -0.02);
  coffeeWingGroup.add(draftGrate, draftBar);
  for (const lx of [-0.21, 0.21]) {
    const post = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.34, 10)),
      ctx.materials.brushedSteel,
    );
    post.position.set(15.35 + lx, counterTopY + 0.17, -0.02);
    coffeeWingGroup.add(post);
  }
  for (let tap = 0; tap < 4; tap++) {
    const tx = 15.17 + tap * 0.12;
    const handle = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8)),
      tap % 2 === 0 ? ctx.materials.matteBlackMetal : ctx.materials.warmOak,
    );
    handle.position.set(tx, counterTopY + 0.42, 0.05);
    handle.rotation.x = 0.25;
    coffeeWingGroup.add(handle);
  }

  // Artisan Syrup Bottles, Matcha Bowls & Beverage Pickup Station (X:[16.2, 18.4])
  const syrupColors = ['#7c4622', '#d9a441', '#9c78b8', '#4f7a4b'];
  syrupColors.forEach((sc, idx) => {
    const bottle = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.23, 10)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: sc, roughness: 0.22 })),
    );
    bottle.position.set(16.25 + idx * 0.14, counterTopY + 0.115, -0.14);
    coffeeWingGroup.add(bottle);
  });

  // Stacked ceramic latte mugs, oat-milk thermal carafes & oak pickup riser
  const pickupTray = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.1, 0.032, 0.44)),
    ctx.materials.paleWhiteOak,
  );
  pickupTray.position.set(17.75, counterTopY + 0.016, 0.12);
  coffeeWingGroup.add(pickupTray);
  for (let m = 0; m < 4; m++) {
    const mug = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.095, 10)),
      m % 2 === 0 ? ctx.materials.creamCeramic : ctx.materials.cafeSageShell,
    );
    mug.position.set(17.35 + m * 0.16, counterTopY + 0.08, 0.12);
    coffeeWingGroup.add(mug);
  }
  for (const cx of [18.12, 18.32]) {
    const carafe = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CylinderGeometry(0.048, 0.06, 0.24, 12)),
      ctx.materials.brushedSteel,
    );
    carafe.position.set(cx, counterTopY + 0.15, 0.08);
    coffeeWingGroup.add(carafe);
  }

  // Built-in Chilled Grab-and-Go Beverage Cooler flush on East Wall right beside Coffee Bar (X=19.38, Z=-9.95)
  const grabCooler = buildGrabAndGoCooler(ctx);
  grabCooler.position.set(19.38, floorY, -9.95);
  grabCooler.rotation.y = -Math.PI / 2; // Facing West into Coffee Bar!
  cafeGroup.add(grabCooler);
  addAABBCollider(ctx, 'cafe-grab-and-go', 19.38, -9.95, 0.82, 2.22, 2.2, 'cafe-counter');

  // Exact sweeping counter AABB colliders (leaves barista lane Z:[-12.8, -10.6] open & walkway around left nose open!)
  addAABBCollider(ctx, 'cafe-counter-peninsula', -0.7, -9.55, 3.2, 2.1, 1.65, 'cafe-counter');
  addAABBCollider(ctx, 'cafe-counter-main', 9.92, -9.9, 18.15, 1.4, 1.65, 'cafe-counter');

  // Preserve `cafe-espresso-bar` (Coffee & Beverage Wing) + `cafe-menu-kiosk` (Food & Pastry Wing)!
  ctx.interactables.push(
    {
      id: 'cafe-espresso-bar',
      kind: 'cafe-counter',
      label: 'Coffee & Specialty Beverage Bar',
      subtitle: 'Sightglass Espresso · Pour-Over · Cold Brew & Matcha on Tap',
      promptText: 'Order Coffee & Beverages at Café @ Mountain View',
      zone: 'cafe',
      position: [13.2, floorY + 1.2, -9.2],
      mesh: coffeeWingGroup,
      radius: 12,
      modalType: 'cafe-menu',
      payloadId: 'espresso-bar',
    },
    {
      id: 'cafe-menu-kiosk',
      kind: 'cafe-counter',
      label: 'In-House Bakery & Culinary Counter',
      subtitle: 'Croissants · Dark Chocolate Cake · California Harvest Bowls & Sandwiches',
      promptText: 'Browse Café Food Displays & Order',
      zone: 'cafe',
      position: [4.2, floorY + 1.2, -9.2],
      mesh: foodDisplayGroup,
      radius: 11,
      modalType: 'cafe-menu',
      payloadId: 'food-display',
    },
  );

  // 3c. BLACK STANCHION QUEUE LINE WITH DRAPED WOVEN NATURAL HEMP ROPES (Photo 3 & Photo 2!)
  const stanchionGroup = buildStanchionQueueLine(ctx, [-0.2, 1.5, 3.2, 4.9, 6.6, 8.3], -7.95);
  stanchionGroup.position.y = floorY;
  cafeGroup.add(stanchionGroup);
  // Slim collider strictly along the rope stanchions (leaves both ends open to enter queue lane Z:[-9.15, -8.1]!)
  addAABBCollider(ctx, 'cafe-stanchion-line', 4.05, -7.95, 8.65, 0.24, 1.0, 'cafe-stanchion');

  // Sleek Freestanding Digital Order Kiosk right at queue entry (X=8.95, Z=-8.25, preserves `cafe-order-kiosk`!)
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(8.95, floorY, -8.25);
  kioskGroup.rotation.y = -0.35;
  cafeGroup.add(kioskGroup);

  const kioskStand = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.52, 1.46, 0.3)),
    ctx.materials.paleWhiteOak,
  );
  kioskStand.position.y = 0.73;
  kioskStand.castShadow = true;
  kioskGroup.add(kioskStand);

  const kioskTex = createPortraitKioskTexture(ctx, {
    badge: 'Café @ Mountain View',
    titleLines: ['Order Coffee', '& Pastries'],
    subtitle: 'Sightglass espresso, fresh croissants & California bowls',
    accentColor: '#4e8a74',
    bgTop: '#1d3028',
    bgBottom: '#131d19',
    cards: [
      { tag: 'Coffee Bar', tagColor: '#FBBC04', label: 'The Engineer · Honey Oat Brew' },
      { tag: 'Bakery Case', tagColor: '#EA4335', label: 'Croissants & Chocolate Gateau' },
      { tag: 'California Fresh', tagColor: '#34A853', label: 'Harvest Bowls & Sandwiches' },
    ],
    ctaText: 'Click or Press E · Open Menu',
  });
  const kioskScreen = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(0.44, 0.58)),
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
  kioskScreen.position.set(0, 1.1, 0.158);
  kioskGroup.add(kioskScreen);
  addAABBCollider(ctx, 'cafe-order-kiosk', 8.95, -8.25, 0.62, 0.46, 1.5, 'cafe-kiosk');

  ctx.interactables.push({
    id: 'cafe-order-kiosk',
    kind: 'cafe-counter',
    label: 'Café Digital Order Kiosk',
    subtitle: 'Customize Sightglass espresso drinks, pastries & California bowls',
    promptText: 'Open Café Menu & Place Order',
    zone: 'cafe',
    position: [8.95, floorY + 1.2, -8.05],
    mesh: kioskGroup,
    radius: 10,
    modalType: 'cafe-menu',
    payloadId: 'order-kiosk',
  });

  // 3d. COUNTER BACKWALL (Z = -13.76): DARK FOREST-GREEN VERTICAL TILE KITCHEN PASS (LEFT) +
  //     GLOSSY WHITE EMBOSSED TILE WALL WITH OAK MENU BOARDS & 4 WARM-LIT CERAMIC NICHES (RIGHT) (Photos 2, 3, 4!)
  const backwallGroup = new THREE.Group();
  backwallGroup.name = 'cafe-counter-backwall';
  cafeGroup.add(backwallGroup);

  const wallH = 3.74;

  // Left-Center Backwall (X:[-0.35 -> +6.45]): Glossy Dark Forest-Green Vertical Stacked Subway Tile (Photo 3!)
  const greenTileWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(6.8, wallH, 0.08)),
    ctx.materials.cafeGreenSubwayTile,
  );
  greenTileWall.position.set(3.05, floorY + wallH * 0.5, -13.76);
  greenTileWall.receiveShadow = true;
  backwallGroup.add(greenTileWall);

  // Recessed All-Electric Stainless-Steel Kitchen Pass Window (X:[0.3 -> 4.5], Photo 3!)
  const passFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(4.2, 1.38, 0.24)),
    ctx.materials.brushedSteel,
  );
  passFrame.position.set(2.4, floorY + 1.72, -13.66);
  const passInterior = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(3.96, 1.18)),
    ctx.materials.acousticFeltDark,
  );
  passInterior.position.set(2.4, floorY + 1.72, -13.535);
  backwallGroup.add(passFrame, passInterior);

  // Gleaming stainless commercial kitchen pass shelf, ovens & warm expediter heat-lamp strip
  for (const sy of [1.18, 1.74, 2.26]) {
    const shelf = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(3.92, 0.04, 0.28)),
      ctx.materials.brushedSteel,
    );
    shelf.position.set(2.4, floorY + sy, -13.52);
    backwallGroup.add(shelf);
  }
  const passGlow = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(3.84, 0.024, 0.05)),
    ctx.materials.coveGlow,
  );
  passGlow.position.set(2.4, floorY + 2.23, -13.48);
  backwallGroup.add(passGlow);

  // Stainless & dark-framed kitchen service door right beside kitchen pass (X = 5.55, Photo 3!)
  const kDoorFrame = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(1.06, 2.34, 0.1)),
    ctx.materials.matteBlackMetal,
  );
  kDoorFrame.position.set(5.55, floorY + 1.17, -13.71);
  const kDoorLeaf = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.94, 2.26, 0.06)),
    ctx.materials.cafePartitionCream,
  );
  kDoorLeaf.position.set(5.55, floorY + 1.14, -13.68);
  backwallGroup.add(kDoorFrame, kDoorLeaf);

  // Matte Sage-Green Vertical Architectural Divider Pilaster (X = 6.52, Photo 3 exact transition!)
  const sageDivider = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.32, wallH, 0.24)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#4d826c', roughness: 0.58 })),
  );
  sageDivider.position.set(6.52, floorY + wallH * 0.5, -13.68);
  backwallGroup.add(sageDivider);

  // Center-Right & Right Backwall (X:[6.68 -> 18.92]): Glossy White Embossed Geometric Tile Wall (Photos 2, 3, 4!)
  const whiteTileWall = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(12.24, wallH, 0.08)),
    ctx.materials.cafeEmbossedWhiteTile,
  );
  whiteTileWall.position.set(12.8, floorY + wallH * 0.5, -13.76);
  whiteTileWall.receiveShadow = true;
  backwallGroup.add(whiteTileWall);

  // Far-Right Olive/Sage Architectural Wall Return framing the end of white tile wall (Photo 4 far right!)
  const farRightSage = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.92, wallH, 0.24)),
    ctx.registry.trackMat(new THREE.MeshStandardMaterial({ color: '#587846', roughness: 0.62 })),
  );
  farRightSage.position.set(19.36, floorY + wallH * 0.5, -13.68);
  backwallGroup.add(farRightSage);

  // Twin Pale-Oak Framed Matte-White Printed Menu Boards (X=7.78 & X=9.46, Photos 2 & 3!)
  const foodMenuTex = createCafePrintedMenuTexture(ctx, 'food');
  const drinkMenuTex = createCafePrintedMenuTexture(ctx, 'drinks');
  for (const [mx, tex] of [
    [7.78, foodMenuTex],
    [9.46, drinkMenuTex],
  ] as const) {
    const mFrame = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.48, 1.92, 0.065)),
      ctx.materials.cafeBlondeOakArch,
    );
    mFrame.position.set(mx, floorY + 2.34, -13.69);
    const mFace = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.PlaneGeometry(1.38, 1.82)),
      ctx.registry.trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 })),
    );
    mFace.position.set(mx, floorY + 2.34, -13.654);
    backwallGroup.add(mFrame, mFace);
  }

  // 4 Warm-Backlit Recessed Pale-Oak Rectangular Ceramic Display Shadow-Box Niches (Photos 2 & 4!)
  const nicheSpecs: Array<{
    x: number;
    y: number;
    palette: 'celadon' | 'blue-white' | 'warm-cream' | 'blush-pink';
    warmBacklit: boolean;
  }> = [
    { x: 12.15, y: 2.74, palette: 'celadon', warmBacklit: false },
    { x: 15.15, y: 2.74, palette: 'blue-white', warmBacklit: false },
    { x: 12.15, y: 1.72, palette: 'warm-cream', warmBacklit: true },
    { x: 15.15, y: 1.72, palette: 'blush-pink', warmBacklit: true },
  ];
  for (const ns of nicheSpecs) {
    const niche = buildCeramicShadowBoxNiche(ctx, 2.32, 0.68, ns.palette, ns.warmBacklit);
    niche.position.set(ns.x, floorY + ns.y, -13.73);
    backwallGroup.add(niche);
  }

  // Flush Minimal Matte-White Back-Bar Cabinetry along North Wall (X:[6.7 -> 18.8], Z=-13.28, Photo 4!)
  const backCab = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(12.1, 0.92, 0.88)),
    ctx.materials.cafeWhiteTable,
  );
  backCab.position.set(12.75, floorY + 0.46, -13.28);
  backCab.receiveShadow = true;
  const backCabTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(12.14, 0.045, 0.92)),
    ctx.materials.honedMarble,
  );
  backCabTop.position.set(12.75, floorY + 0.942, -13.28);
  backwallGroup.add(backCab, backCabTop);
  addAABBCollider(ctx, 'cafe-backbar', 12.75, -13.28, 12.2, 0.96, 1.2, 'cafe-counter');

  // Hanging Matte Sage-Green Blade Signs: "ORDER HERE" directly beside menu boards & 4 ceramic niches (Photo 2!)
  // + "COFFEE & BEVERAGES" over rightmost Coffee Bar!
  const bladeSpecs: Array<{ x: number; lines: string[]; icon: 'order' | 'coffee' }> = [
    { x: 9.85, lines: ['ORDER', 'HERE'], icon: 'order' },
    { x: 15.35, lines: ['COFFEE &', 'BEVERAGES'], icon: 'coffee' },
  ];
  for (const bs of bladeSpecs) {
    const bTex = createSageBladeSignTexture(ctx, bs.lines, bs.icon);
    const bMat = ctx.registry.trackMat(
      new THREE.MeshStandardMaterial({
        map: bTex,
        emissiveMap: bTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.22,
        roughness: 0.4,
      }),
    );
    const bladeY = floorY + 3.06;
    const bladeBox = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(1.12, 0.54, 0.052)),
      ctx.materials.cafeForestBanquette,
    );
    bladeBox.position.set(bs.x, bladeY, -9.25);
    const frontFace = new THREE.Mesh(ctx.registry.trackGeo(new THREE.PlaneGeometry(1.09, 0.51)), bMat);
    frontFace.position.set(bs.x, bladeY, -9.222);
    const backFace = frontFace.clone();
    backFace.rotation.y = Math.PI;
    backFace.position.set(bs.x, bladeY, -9.278);
    cafeGroup.add(bladeBox, frontFace, backFace);

    for (const rx of [-0.38, 0.38]) {
      const rod = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.48, 6)),
        ctx.materials.brushedSteel,
      );
      rod.position.set(bs.x + rx, bladeY + 0.49, -9.25);
      cafeGroup.add(rod);
    }
  }

  // =========================================================================
  // 4. RIGHT-SIDE CREAM PARTITION WALL HIDING BACK-RIGHT AREA + 3 CIRCULAR MIRRORS
  //    + RIBBED TERRACOTTA BANQUETTE + HIDDEN GOLDEN-OCHRE ARCHED MURAL ALCOVE (Photos 1 & 2!)
  // =========================================================================
  const partitionGroup = new THREE.Group();
  partitionGroup.name = 'cafe-right-partition-and-alcove';
  cafeGroup.add(partitionGroup);

  // 4a. Solid Architectural Cream Partition Wall (X:[9.20, 19.82], Z=-3.20, rising flush to coffered ceiling 5.50m!)
  //     Completely hides the right-rear area & East wall from BOTH South entrances while leaving a wide open
  //     walk-around corridor west of X=9.20!
  const partMinX = 9.2;
  const partMaxX = 19.82;
  const partW = partMaxX - partMinX; // 10.62m
  const partMidX = (partMinX + partMaxX) * 0.5; // 14.51
  const partZ = -3.2;

  // Lower warm cream-plaster partition face (floor..floor+3.18m, Photos 1 & 2!)
  const partLower = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(partW, 3.18, 0.36)),
    ctx.materials.cafePartitionCream,
  );
  partLower.position.set(partMidX, floorY + 1.59, partZ);
  partLower.castShadow = true;
  partLower.receiveShadow = true;
  partitionGroup.add(partLower);

  // Signature warm blonde-oak horizontal top molding rail capping the lower cream partition (Photo 1 & 2!)
  const partOakTrim = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(partW + 0.04, 0.085, 0.42)),
    ctx.materials.cafeBlondeOakArch,
  );
  partOakTrim.position.set(partMidX, floorY + 3.2, partZ);
  partitionGroup.add(partOakTrim);

  // Upper recessed crisp off-white architectural clerestory wall rising flush to coffered ceiling (3.24..4.54m!)
  const partUpper = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(partW, 1.32, 0.24)),
    ctx.materials.storeCeilingWhite,
  );
  partUpper.position.set(partMidX, floorY + 3.88, partZ - 0.02);
  partitionGroup.add(partUpper);

  // Tiny authentic green architectural signage badges flanking the banquette ends (Photos 1 & 2!)
  const greenBadgeMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ color: '#389b4c', roughness: 0.45 }),
  );
  for (const bx of [9.52, 19.32]) {
    const badge = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.22, 0.02)),
      greenBadgeMat,
    );
    badge.position.set(bx, floorY + 1.48, partZ + 0.19);
    partitionGroup.add(badge);
  }

  addAABBCollider(ctx, 'cafe-right-partition-wall', partMidX, partZ, partW + 0.06, 0.42, 4.6, 'cafe-partition');

  // 4b. 3 Large Circular Brass-Framed Mirrors on South Face of Partition Wall (Z = -2.99, Photos 1 & 2!)
  const mirrorXs = [11.3, 14.5, 17.7];
  mirrorXs.forEach((mx, idx) => {
    const mirrorTex = createCircularMirrorTexture(ctx, idx as 0 | 1 | 2);
    const frameRing = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.TorusGeometry(0.68, 0.026, 12, 36)),
      ctx.materials.warmBrass,
    );
    frameRing.position.set(mx, floorY + 2.15, partZ + 0.195);
    partitionGroup.add(frameRing);

    const mirrorDisc = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.CircleGeometry(0.665, 36)),
      ctx.registry.trackMat(
        new THREE.MeshStandardMaterial({
          map: mirrorTex,
          roughness: 0.14,
          metalness: 0.68,
        }),
      ),
    );
    mirrorDisc.position.set(mx, floorY + 2.15, partZ + 0.192);
    partitionGroup.add(mirrorDisc);
  });

  // 4c. Long Ribbed Terracotta / Rust-Orange Upholstered Banquette directly beneath the 3 mirrors (Photos 1 & 2!)
  const banqLen = 10.2;
  const banqMidX = 14.45;
  const banqZ = -2.62;

  const banqPlinth = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(banqLen - 0.16, 0.34, 0.62)),
    ctx.materials.paleWhiteOak,
  );
  banqPlinth.position.set(banqMidX, floorY + 0.17, banqZ - 0.02);
  banqPlinth.castShadow = true;
  banqPlinth.receiveShadow = true;
  partitionGroup.add(banqPlinth);

  const banqSeatCushion = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(banqLen, 0.13, 0.7)),
    ctx.materials.cafeTerracottaBanquette,
  );
  banqSeatCushion.position.set(banqMidX, floorY + 0.405, banqZ + 0.02);
  banqSeatCushion.castShadow = true;
  banqSeatCushion.receiveShadow = true;
  partitionGroup.add(banqSeatCushion);

  // Horizontal upper & lower ribbed terracotta channel-tufted backrest cushions (3 bays matching Photos 1 & 2!)
  for (let bay = 0; bay < 3; bay++) {
    const bayX = 11.08 + bay * 3.37;
    const bayW = 3.28;
    for (const [ry, rh, rz] of [
      [0.64, 0.28, -2.92],
      [0.95, 0.28, -2.94],
      [1.19, 0.16, -2.95],
    ] as const) {
      const rib = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(bayW, rh, 0.18)),
        ctx.materials.cafeTerracottaBanquette,
      );
      rib.position.set(bayX, floorY + ry, rz);
      rib.castShadow = true;
      partitionGroup.add(rib);
    }
  }
  addAABBCollider(ctx, 'cafe-mirror-banquette', banqMidX, banqZ, banqLen + 0.06, 0.78, 1.24, 'cafe-seating');

  // Register clickable seats along Terracotta Mirror Banquette (preserving `seat-cafe-banquette-1..3`!)
  [11.3, 14.5, 17.5].forEach((bx, idx) => {
    registerClickableSeat(
      ctx,
      cafeGroup,
      `seat-cafe-banquette-${idx + 1}`,
      `Terracotta Mirror Banquette ${idx + 1}`,
      'cafe',
      [bx, floorY + 0.04, -2.42],
      [bx, floorY + 1.5, 3.5],
      [bx, floorY, -0.3],
      0.46,
    );
  });

  // 4d. HIDDEN BACK-RIGHT GOLDEN-OCHRE CURVED ARCHED MURAL ALCOVE (Behind Partition Wall, Photo 2!)
  const alcoveGroup = new THREE.Group();
  alcoveGroup.name = 'cafe-hidden-golden-alcove';
  partitionGroup.add(alcoveGroup);

  const goldenMuralTex = createGoldenAlcoveMuralTexture(ctx);
  const goldenMuralMat = ctx.registry.trackMat(
    new THREE.MeshStandardMaterial({ map: goldenMuralTex, roughness: 0.74 }),
  );

  // Golden-ochre arched mural along East Wall (X = 19.73, Z:[-8.1, -3.45], immediately glimpsed past partition corner!)
  const eastOchreMural = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(4.55, 3.45)),
    goldenMuralMat,
  );
  eastOchreMural.rotation.y = -Math.PI / 2;
  eastOchreMural.position.set(19.73, floorY + 1.88, -5.78);
  alcoveGroup.add(eastOchreMural);

  // Golden-ochre mural continuing cleanly across the hidden North face of the partition wall (Z = -3.41, X:[10.4, 19.72])
  const northOchreMural = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.PlaneGeometry(8.8, 3.12)),
    goldenMuralMat,
  );
  northOchreMural.rotation.y = Math.PI;
  northOchreMural.position.set(15.1, floorY + 1.66, partZ - 0.19);
  alcoveGroup.add(northOchreMural);

  // Sculpted curved cream-plaster arch surround framing the hidden East golden-ochre alcove (Photo 2!)
  const alcoveFrameShape = new THREE.Shape();
  alcoveFrameShape.moveTo(-2.45, 0);
  alcoveFrameShape.lineTo(2.45, 0);
  alcoveFrameShape.lineTo(2.45, 3.74);
  alcoveFrameShape.lineTo(-2.45, 3.74);
  alcoveFrameShape.closePath();

  const alcoveHole = new THREE.Path();
  alcoveHole.moveTo(-2.02, 0);
  alcoveHole.lineTo(-2.02, 2.25);
  alcoveHole.absarc(-1.12, 2.25, 0.9, Math.PI, Math.PI * 0.5, true);
  alcoveHole.lineTo(1.12, 3.15);
  alcoveHole.absarc(1.12, 2.25, 0.9, Math.PI * 0.5, 0, true);
  alcoveHole.lineTo(2.02, 0);
  alcoveHole.closePath();
  alcoveFrameShape.holes.push(alcoveHole);

  const alcoveFrameGeo = ctx.registry.trackGeo(
    new THREE.ExtrudeGeometry(alcoveFrameShape, {
      depth: 0.24,
      bevelEnabled: false,
      curveSegments: 18,
    }),
  );
  const alcoveArchFrame = new THREE.Mesh(alcoveFrameGeo, ctx.materials.cafePartitionCream);
  alcoveArchFrame.rotation.y = -Math.PI / 2;
  alcoveArchFrame.position.set(19.76, floorY, -5.78);
  alcoveGroup.add(alcoveArchFrame);

  ctx.interactables.push({
    id: 'cafe-golden-mural',
    kind: 'info-kiosk',
    label: 'Hidden Golden Harvest Alcove',
    subtitle: 'Curved Ochre California Line-Art Mural & Forest-Green Booth',
    promptText: 'Explore Hidden Golden Harvest Alcove',
    zone: 'cafe',
    position: [18.8, floorY + 2.0, -5.75],
    mesh: alcoveGroup,
    radius: 12,
    onInteract: () => {
      useWorldStore
        .getState()
        .showToast(
          'Hidden Golden Harvest Alcove',
          'Tucked discreetly behind the mirrored partition wall, this sunny ochre mural booth celebrates Santa Clara Valley agriculture right beside the Sightglass Coffee Bar.',
        );
    },
  });

  // L-Shaped Dark Forest-Green Tufted Banquette Booth inside Hidden Alcove (Photo 2!)
  // South run (against north face of partition wall, Z = -3.78, facing North -Z toward Coffee Bar)
  const alcoveBanqSouthBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.7, 0.34, 0.64)),
    ctx.materials.paleWhiteOak,
  );
  alcoveBanqSouthBase.position.set(15.2, floorY + 0.17, -3.76);
  const alcoveBanqSouthSeat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.76, 0.13, 0.7)),
    ctx.materials.cafeForestBanquette,
  );
  alcoveBanqSouthSeat.position.set(15.2, floorY + 0.405, -3.78);
  const alcoveBanqSouthBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.76, 0.7, 0.18)),
    ctx.materials.cafeForestBanquette,
  );
  alcoveBanqSouthBack.position.set(15.2, floorY + 0.82, -3.48);
  alcoveGroup.add(alcoveBanqSouthBase, alcoveBanqSouthSeat, alcoveBanqSouthBack);
  addAABBCollider(ctx, 'cafe-alcove-banq-s', 15.2, -3.76, 7.82, 0.76, 1.2, 'cafe-seating');

  // East run (against East golden-ochre arched mural wall, X = 19.22, Z:[-7.4, -4.1], facing West -X)
  const alcoveBanqEastBase = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.64, 0.34, 3.3)),
    ctx.materials.paleWhiteOak,
  );
  alcoveBanqEastBase.position.set(19.24, floorY + 0.17, -5.75);
  const alcoveBanqEastSeat = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.7, 0.13, 3.34)),
    ctx.materials.cafeForestBanquette,
  );
  alcoveBanqEastSeat.position.set(19.22, floorY + 0.405, -5.75);
  const alcoveBanqEastBack = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.18, 0.7, 3.34)),
    ctx.materials.cafeForestBanquette,
  );
  alcoveBanqEastBack.position.set(19.52, floorY + 0.82, -5.75);
  alcoveGroup.add(alcoveBanqEastBase, alcoveBanqEastSeat, alcoveBanqEastBack);
  addAABBCollider(ctx, 'cafe-alcove-banq-e', 19.24, -5.75, 0.76, 3.38, 1.2, 'cafe-seating');

  // Communal Warm-Oak Harvest Table inside Hidden Alcove (X=13.7, Z=-5.45, black steel frame legs — Photo 2!)
  const alcoveCommunalTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(2.48, 0.055, 1.04)),
    ctx.materials.warmOak,
  );
  alcoveCommunalTop.position.set(13.7, floorY + 0.75, -5.45);
  alcoveCommunalTop.castShadow = true;
  alcoveCommunalTop.receiveShadow = true;
  alcoveGroup.add(alcoveCommunalTop);
  for (const sx of [-1.08, 1.08]) {
    for (const sz of [-0.42, 0.42]) {
      const leg = new THREE.Mesh(
        ctx.registry.trackGeo(new THREE.BoxGeometry(0.05, 0.73, 0.05)),
        ctx.materials.matteBlackMetal,
      );
      leg.position.set(13.7 + sx, floorY + 0.365, -5.45 + sz);
      alcoveGroup.add(leg);
    }
    const bar = new THREE.Mesh(
      ctx.registry.trackGeo(new THREE.BoxGeometry(0.05, 0.045, 0.84)),
      ctx.materials.matteBlackMetal,
    );
    bar.position.set(13.7 + sx, floorY + 0.71, -5.45);
    alcoveGroup.add(bar);
  }
  addAABBCollider(ctx, 'cafe-alcove-communal-tbl', 13.7, -5.45, 2.54, 1.1, 0.86, 'cafe-table');

  // Molded chairs along North side of alcove communal table
  [12.95, 13.7, 14.45].forEach((cx, i) => {
    const ch = buildMoldedCafeChair(
      ctx,
      i === 1 ? ctx.materials.cafeChairWhite : ctx.materials.cafeChairBeige,
    );
    ch.position.set(cx, floorY, -6.22);
    ch.rotation.y = 0;
    alcoveGroup.add(ch);
  });

  // Cozy 2-top Oak Bistro Table in front of East Golden-Ochre Banquette (X=17.85, Z=-5.85)
  const eastBistroTop = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(0.92, 0.045, 1.24)),
    ctx.materials.paleWhiteOak,
  );
  eastBistroTop.position.set(17.85, floorY + 0.74, -5.85);
  eastBistroTop.castShadow = true;
  const eastBistroPed = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.042, 0.048, 0.72, 12)),
    ctx.materials.matteBlackMetal,
  );
  eastBistroPed.position.set(17.85, floorY + 0.36, -5.85);
  const eastBistroFoot = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.CylinderGeometry(0.28, 0.29, 0.026, 16)),
    ctx.materials.matteBlackMetal,
  );
  eastBistroFoot.position.set(17.85, floorY + 0.013, -5.85);
  alcoveGroup.add(eastBistroTop, eastBistroPed, eastBistroFoot);
  addAABBCollider(ctx, 'cafe-alcove-east-tbl', 17.85, -5.85, 0.98, 1.3, 0.85, 'cafe-table');

  const eastAlcoveChair = buildMoldedCafeChair(ctx, ctx.materials.cafeChairOrange);
  eastAlcoveChair.position.set(17.08, floorY, -5.85);
  eastAlcoveChair.rotation.y = Math.PI / 2;
  alcoveGroup.add(eastAlcoveChair);

  registerClickableSeat(
    ctx,
    cafeGroup,
    'seat-cafe-alcove-1',
    'Hidden Golden Alcove Banquette (Communal)',
    'cafe',
    [13.7, floorY + 0.04, -4.02],
    [13.7, floorY + 1.5, -9.8],
    [12.1, floorY, -5.45],
    0.46,
  );
  registerClickableSeat(
    ctx,
    cafeGroup,
    'seat-cafe-alcove-2',
    'Hidden Golden Alcove East Booth',
    'cafe',
    [18.92, floorY + 0.04, -5.85],
    [12.5, floorY + 1.5, -9.2],
    [16.8, floorY, -7.2],
    0.46,
  );

  // Mid-Century Multi-Globe Brass Chandeliers illuminating the Hidden Golden-Ochre Alcove (Photo 2!)
  for (const [cx, cz] of [
    [13.9, -5.35],
    [17.6, -5.8],
  ] as const) {
    const chand = buildMidCenturyGlobeChandelier(ctx, floorY + 4.52, floorY + 2.96);
    chand.position.set(cx, 0, cz);
    alcoveGroup.add(chand);
  }

  // =========================================================================
  // 5. ABUNDANT SUNLIT WHITE CAFÉ TABLES, COLORFUL MOLDED CHAIRS, 2 TALL INDOOR
  //    FICUS TREES & MATTE-WHITE UFO / SAUCER PENDANTS (Photos 1, 2 & 3!)
  // =========================================================================
  interface DiningChairSpec {
    dx: number;
    dz: number;
    rotY: number;
    mat: THREE.Material;
    seatId?: string;
    seatLabel?: string;
    lookAt?: [number, number, number];
    standPos?: [number, number, number];
  }

  interface DiningTableSpec {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    props: 'coffee' | 'lunch' | 'clean';
    chairs: DiningChairSpec[];
  }

  const cBeige = ctx.materials.cafeChairBeige;
  const cWhite = ctx.materials.cafeChairWhite;
  const cOrange = ctx.materials.cafeChairOrange;
  const cBlue = ctx.materials.cafeChairBlue;

  const diningTables: DiningTableSpec[] = [
    // Row A: 3 crisp white tables paired directly along the Terracotta Mirror Banquette (Photos 1 & 2!)
    {
      id: 'b1',
      x: 11.3,
      z: -1.52,
      w: 1.35,
      d: 0.82,
      props: 'coffee',
      chairs: [
        { dx: -0.34, dz: 0.68, rotY: Math.PI, mat: cWhite },
        { dx: 0.34, dz: 0.68, rotY: Math.PI, mat: cBeige },
      ],
    },
    {
      id: 'b2',
      x: 14.5,
      z: -1.52,
      w: 1.35,
      d: 0.82,
      props: 'lunch',
      chairs: [
        { dx: -0.34, dz: 0.68, rotY: Math.PI, mat: cWhite },
        { dx: 0.34, dz: 0.68, rotY: Math.PI, mat: cBlue },
      ],
    },
    {
      id: 'b3',
      x: 17.5,
      z: -1.52,
      w: 1.35,
      d: 0.82,
      props: 'coffee',
      chairs: [
        { dx: -0.34, dz: 0.68, rotY: Math.PI, mat: cWhite },
        { dx: 0.34, dz: 0.68, rotY: Math.PI, mat: cBeige },
      ],
    },
    // Row B: Sunlit South-Center & South-East tables cleanly framing East Entrance X:[11.0, 15.5]
    {
      id: 'r1',
      x: 9.2,
      z: 1.72,
      w: 1.15,
      d: 1.15,
      props: 'lunch',
      chairs: [
        {
          dx: 0,
          dz: -0.84,
          rotY: 0,
          mat: cWhite,
          seatId: 'seat-cafe-indoor-5',
          seatLabel: 'Café Sunlit Center-East Table',
          lookAt: [9.2, 2.8, 36],
          standPos: [7.9, floorY, 0.88],
        },
        { dx: 0, dz: 0.84, rotY: Math.PI, mat: cBlue },
        { dx: -0.84, dz: 0, rotY: Math.PI / 2, mat: cBeige },
        { dx: 0.84, dz: 0, rotY: -Math.PI / 2, mat: cOrange },
      ],
    },
    {
      id: 'r2',
      x: 16.4,
      z: 1.72,
      w: 1.32,
      d: 0.9,
      props: 'coffee',
      chairs: [
        {
          dx: -0.32,
          dz: -0.73,
          rotY: 0,
          mat: cBeige,
          seatId: 'seat-cafe-indoor-6',
          seatLabel: 'Café South-East Window Table',
          lookAt: [12, 2.8, 36],
          standPos: [14.8, floorY, 0.99],
        },
        { dx: 0.32, dz: -0.73, rotY: 0, mat: cWhite },
        { dx: -0.32, dz: 0.73, rotY: Math.PI, mat: cBlue },
        { dx: 0.32, dz: 0.73, rotY: Math.PI, mat: cOrange },
      ],
    },
    // Row C: Expanded Spacious West & Center sunlit dining hall (+2 cozy tables in west wing,
    //        cleanly framing West Entrance X:[-1.5, 3.5] & straight aisle to Restrooms arch!)
    {
      id: 'w1',
      x: -6.2,
      z: -4.65,
      w: 1.26,
      d: 0.88,
      props: 'coffee',
      chairs: [
        {
          dx: 0,
          dz: -0.72,
          rotY: 0,
          mat: cBeige,
          seatId: 'seat-cafe-indoor-1',
          seatLabel: 'Café West Slatted-Wall Table (North)',
          lookAt: [2, 2.6, 18],
          standPos: [-4.9, floorY, -5.35],
        },
        { dx: 0, dz: 0.72, rotY: Math.PI, mat: cWhite },
        { dx: 0.86, dz: 0, rotY: -Math.PI / 2, mat: cOrange },
      ],
    },
    {
      id: 'w2',
      x: -6.2,
      z: -1.2,
      w: 1.26,
      d: 0.88,
      props: 'lunch',
      chairs: [
        {
          dx: 0,
          dz: -0.72,
          rotY: 0,
          mat: cWhite,
          seatId: 'seat-cafe-indoor-2',
          seatLabel: 'Café West Slatted-Wall Table (Mid)',
          lookAt: [2, 2.8, 36],
          standPos: [-4.9, floorY, -1.9],
        },
        { dx: 0, dz: 0.72, rotY: Math.PI, mat: cBeige },
        { dx: 0.86, dz: 0, rotY: -Math.PI / 2, mat: cBlue },
      ],
    },
    {
      id: 'w3',
      x: -6.15,
      z: 1.65,
      w: 1.16,
      d: 0.88,
      props: 'clean',
      chairs: [
        {
          dx: 0,
          dz: -0.72,
          rotY: 0,
          mat: cOrange,
          seatId: 'seat-cafe-west-3',
          seatLabel: 'Café South-West Sunlit Corner Table',
          lookAt: [2, 2.8, 36],
          standPos: [-4.85, floorY, 0.95],
        },
        { dx: 0, dz: 0.72, rotY: Math.PI, mat: cWhite },
      ],
    },
    {
      id: 'w4',
      x: -2.95,
      z: 1.45,
      w: 1.2,
      d: 0.9,
      props: 'coffee',
      chairs: [
        {
          dx: 0,
          dz: -0.72,
          rotY: 0,
          mat: cBeige,
          seatId: 'seat-cafe-west-4',
          seatLabel: 'Café South-West Window Table',
          lookAt: [2, 2.8, 36],
          standPos: [-1.75, floorY, 0.75],
        },
        { dx: -0.32, dz: 0.72, rotY: Math.PI, mat: cBlue },
        { dx: 0.32, dz: 0.72, rotY: Math.PI, mat: cWhite },
      ],
    },
    {
      id: 'c1',
      x: -0.4,
      z: -4.65,
      w: 1.15,
      d: 1.15,
      props: 'coffee',
      chairs: [
        { dx: 0, dz: -0.84, rotY: 0, mat: cWhite },
        {
          dx: 0,
          dz: 0.84,
          rotY: Math.PI,
          mat: cOrange,
          seatId: 'seat-cafe-communal-2',
          seatLabel: 'Café Counter-View Table',
          lookAt: [3.2, floorY + 1.5, -10.5],
          standPos: [0.95, floorY, -3.8],
        },
        { dx: -0.84, dz: 0, rotY: Math.PI / 2, mat: cBeige },
        { dx: 0.84, dz: 0, rotY: -Math.PI / 2, mat: cBlue },
      ],
    },
    {
      id: 'c2',
      x: 4.1,
      z: -4.65,
      w: 1.15,
      d: 1.15,
      props: 'lunch',
      chairs: [
        { dx: 0, dz: -0.84, rotY: 0, mat: cWhite },
        { dx: 0, dz: 0.84, rotY: Math.PI, mat: cBlue },
        {
          dx: -0.84,
          dz: 0,
          rotY: Math.PI / 2,
          mat: cOrange,
          seatId: 'seat-cafe-indoor-3',
          seatLabel: 'Café Center Dining Table (West)',
          lookAt: [12.0, floorY + 1.5, -3.2],
          standPos: [2.4, floorY, -4.65],
        },
        {
          dx: 0.84,
          dz: 0,
          rotY: -Math.PI / 2,
          mat: cBeige,
          seatId: 'seat-cafe-indoor-4',
          seatLabel: 'Café Center Dining Table (East)',
          lookAt: [-2.0, floorY + 1.5, -10.0],
          standPos: [5.8, floorY, -4.65],
        },
      ],
    },
    {
      id: 'c3',
      x: -2.6,
      z: -1.75,
      w: 1.32,
      d: 0.9,
      props: 'lunch',
      chairs: [
        {
          dx: 0,
          dz: -0.71,
          rotY: 0,
          mat: cBeige,
          seatId: 'seat-cafe-communal-1',
          seatLabel: 'Café Sunlit Mid-West Table',
          lookAt: [4, floorY + 1.5, 4.0],
          standPos: [-1.1, floorY, -2.45],
        },
        { dx: -0.32, dz: 0.71, rotY: Math.PI, mat: cBeige },
        { dx: 0.32, dz: 0.71, rotY: Math.PI, mat: cOrange },
        { dx: 0.88, dz: 0, rotY: -Math.PI / 2, mat: cWhite },
      ],
    },
  ];

  for (const tbl of diningTables) {
    const tMesh = buildWhiteCafeDiningTable(ctx, tbl.w, tbl.d, tbl.props);
    tMesh.position.set(tbl.x, floorY, tbl.z);
    cafeGroup.add(tMesh);

    addAABBCollider(ctx, `cafe-tbl-${tbl.id}`, tbl.x, tbl.z, tbl.w + 0.14, tbl.d + 0.14, 0.85, 'cafe-table');

    for (const ch of tbl.chairs) {
      const chairMesh = buildMoldedCafeChair(ctx, ch.mat);
      const cx = tbl.x + ch.dx;
      const cz = tbl.z + ch.dz;
      chairMesh.position.set(cx, floorY, cz);
      chairMesh.rotation.y = ch.rotY;
      cafeGroup.add(chairMesh);

      if (ch.seatId && ch.seatLabel && ch.lookAt && ch.standPos) {
        registerClickableSeat(
          ctx,
          cafeGroup,
          ch.seatId,
          ch.seatLabel,
          'cafe',
          [cx, floorY + 0.04, cz],
          ch.lookAt,
          ch.standPos,
          0.46,
        );
      }
    }
  }

  // 5b. 2 Lush Tall Indoor Ficus Trees in Terracotta & Dark-Teal Tall Cylindrical Planters (Photo 1 right edge!)
  //     Tree 1 (Hero SE Window duo — tucked neatly into the sunlit SE window corner clear of door-cafe-huddle Z:[-1.8,1.6]!)
  const seHeroTree = buildTallCafeFicusTree(ctx, 'terracotta', 0.39, 0.88, 2.55, 319);
  seHeroTree.position.set(18.45, floorY, 2.82);
  cafeGroup.add(seHeroTree);
  addCylinderCollider(ctx, 'cafe-tree-se', 18.45, 2.82, 0.44, 2.8, 'cafe-planter');

  const seTealAccentPot = buildTallCafeFicusTree(ctx, 'teal', 0.3, 0.64, 1.35, 325);
  seTealAccentPot.position.set(19.32, floorY, 3.28);
  cafeGroup.add(seTealAccentPot);
  addCylinderCollider(ctx, 'cafe-tree-se-teal', 19.32, 3.28, 0.34, 1.8, 'cafe-planter');

  //     Tree 2 (Sunlit SW Window — balanced indoor tree framing expanded west glass corner!)
  const swHeroTree = buildTallCafeFicusTree(ctx, 'terracotta', 0.37, 0.84, 2.45, 313);
  swHeroTree.position.set(-7.1, floorY, 3.05);
  cafeGroup.add(swHeroTree);
  addCylinderCollider(ctx, 'cafe-tree-sw', -7.1, 3.05, 0.42, 2.7, 'cafe-planter');

  // 5c. Rhythmic Rows of Matte-White UFO / Saucer Pendant Lamps (Photos 1, 2 & 3!)
  const ufoPendantSpecs: Array<[number, number, number, number]> = [
    // Reveal row running cleanly in front of the sweeping counter & bulkhead (Z = -7.25)
    [-4.8, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [-2.0, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [0.8, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [3.6, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [6.4, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [9.2, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [12.4, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    [15.6, -7.25, STANDARD_CEILING_Y - 0.1, floorY + 3.55],
    // Back-left mural arch reveal pendants (Photo 3!)
    [-6.1, -11.4, STANDARD_CEILING_Y - 0.55, floorY + 3.45],
    [-3.4, -11.4, STANDARD_CEILING_Y - 0.55, floorY + 3.45],
    // Hanging in front of the cream mirror partition wall (Photos 1 & 2 exact trio!)
    [11.3, -2.1, floorY + 4.52, floorY + 3.65],
    [14.5, -2.1, floorY + 4.52, floorY + 3.65],
    [17.7, -2.1, floorY + 4.52, floorY + 3.65],
  ];
  for (const [px, pz, ceilY, dropY] of ufoPendantSpecs) {
    const ufo = buildUfoSaucerPendant(ctx, ceilY, dropY);
    ufo.position.set(px, 0, pz);
    cafeGroup.add(ufo);
  }

  // =========================================================================
  // 6. PHOTO-ACCURATE EXPANDED ELEVATED DARK-WALNUT/IPE WOODEN CAFÉ DECK (Photo 6 0ff7a326.jpg!)
  //    Footprint: X:[-8, 22], Z:[4.0, 15.6], top surface at y = PATIO_DECK_Y = 0.98m
  //    Cleanly notched around v5 stairs-cafe-deck (X:[-2.0, 5.5], Z:[14.2, 15.6]) — zero Z-fighting against 0.94m sub-slab!
  // =========================================================================
  const patioGroup = new THREE.Group();
  patioGroup.name = 'cafe-outdoor-dark-wood-deck';
  cafeGroup.add(patioGroup);

  // 6a. Rich dark espresso/walnut horizontal-slatted wooden deck floor slabs (0.036m thick: y = 0.944..0.98m, flush at 0.98m)
  const deckSlabThickness = 0.036;
  const deckSlabCenterY = PATIO_DECK_Y - deckSlabThickness * 0.5;
  const deckSections: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [
    // Main northern deck expanse (X:[-8, 22], Z:[4.0, 14.2])
    { minX: -8.0, maxX: 22.0, minZ: 4.0, maxZ: 14.2 },
    // South-West deck wing (west of stairs-cafe-deck X:[-2.0, 5.5])
    { minX: -8.0, maxX: -2.0, minZ: 14.2, maxZ: 15.6 },
    // South-East deck wing (east of stairs-cafe-deck X:[-2.0, 5.5])
    { minX: 5.5, maxX: 22.0, minZ: 14.2, maxZ: 15.6 },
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

  // Crisp dark-bronze threshold edging framing the top of stairs-cafe-deck X:[-2.0, 5.5] (Photo 6!)
  const stairLip = new THREE.Mesh(
    ctx.registry.trackGeo(new THREE.BoxGeometry(7.56, 0.042, 0.08)),
    ctx.materials.matteDarkBronze,
  );
  stairLip.position.set(1.75, deckSlabCenterY + 0.002, 14.2);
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
    // West Edge Built-In Bench (expanded west to X = -7.42, cleanly clear of mast-s2 at X = -9.8!)
    {
      id: 'patio-bench-west',
      axis: 'z',
      fixed: -7.42,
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
    // South-West Parapet Built-In Bench (clear west of stairs-cafe-deck X:[-2.0, 5.5] & stair planter!)
    {
      id: 'patio-bench-sw',
      axis: 'x',
      fixed: 15.08,
      start: -6.9,
      end: -3.22,
      faceSign: -1,
      seats: [
        {
          id: 'seat-patio-bench-3',
          label: 'Café Deck Built-In Wood Bench (South-West)',
          coord: -5.05,
          lookAt: [4, PATIO_DECK_Y + 3.2, -2],
        },
      ],
    },
    // South-East Parapet Built-In Bench (clear east of stairs-cafe-deck X:[-2.0, 5.5] & stair planter!)
    {
      id: 'patio-bench-se',
      axis: 'x',
      fixed: 15.08,
      start: 6.72,
      end: 20.6,
      faceSign: -1,
      seats: [
        {
          id: 'seat-patio-bench-4',
          label: 'Café Deck Built-In Wood Bench (South-Center)',
          coord: 10.6,
          lookAt: [8, PATIO_DECK_Y + 3.2, -2],
        },
        {
          id: 'seat-patio-bench-5',
          label: 'Café Deck Built-In Wood Bench (South-East)',
          coord: 17.4,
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

  // 6c. 9 CREAM/TAN SQUARE MARKET UMBRELLAS + WHITE PEDESTAL TABLES + MODERN OUTDOOR CHAIRS (Photo 6!)
  //     Cleanly clear of both Café doorways (X:[-1.5, 3.5], [11.0, 15.5]), stairs (X:[-2.0, 5.5], Z:[14.2, 15.6]),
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
    // Row 1 (North-Mid, 5 umbrellas — clean walk lanes straight out of doors [-1.5, 3.5] & [11.0, 15.5]!)
    { id: 'patio-w1', label: 'Café Deck West-North Table', x: -4.6, z: 7.6, wide: true, colorIdx: 0, registerSeats: true },
    { id: 'patio-c1', label: 'Café Deck Center-West Overlook Table', x: 5.6, z: 7.6, wide: true, colorIdx: 1, registerSeats: true },
    { id: 'patio-c2', label: 'Café Deck Center-East Overlook Table', x: 9.4, z: 7.6, wide: false, colorIdx: 3, registerSeats: false },
    { id: 'patio-e1', label: 'Café Deck East-Center Table', x: 14.4, z: 7.6, wide: false, colorIdx: 2, registerSeats: true },
    { id: 'patio-e2', label: 'Café Deck East-North Table', x: 18.4, z: 7.6, wide: false, colorIdx: 0, registerSeats: true },
    // Row 2 (South-Mid, 4 umbrellas — keeps stairs X:[-2.0, 5.5] & teleport (7, 12.2) 100% open!)
    { id: 'patio-w2', label: 'Café Deck West-South Table', x: -4.6, z: 12.0, wide: true, colorIdx: 2, registerSeats: true },
    { id: 'patio-se1', label: 'Café Deck Orb-View Table', x: 9.8, z: 12.0, wide: false, colorIdx: 0, registerSeats: true },
    { id: 'patio-se2', label: 'Café Deck South-Center Table', x: 14.2, z: 12.0, wide: false, colorIdx: 1, registerSeats: false },
    { id: 'patio-se3', label: 'Café Deck South-East Table', x: 18.4, z: 12.0, wide: false, colorIdx: 3, registerSeats: false },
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
    // Flanking concrete stair opening (strictly outside stairs-cafe-deck X:[-2.0, 5.5] & cheek curbs!)
    { id: 'patio-planter-stair-w', x: -2.68, z: 14.52, r: 0.42, h: 0.94, seed: 601 },
    { id: 'patio-planter-stair-e', x: 6.18, z: 14.52, r: 0.42, h: 0.94, seed: 607 },
    // Flanking west & east northern deck corners beside glass facade (expanded west to X = -8.0)
    { id: 'patio-planter-nw', x: -7.28, z: 4.68, r: 0.38, h: 0.88, seed: 613 },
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
