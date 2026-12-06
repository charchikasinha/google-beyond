import * as THREE from 'three';
import type {
  PBRTextureSet,
  ProceduralTextureLibrary,
  SignageOptions,
} from '../types/world';

/** Deterministic fast PRNG so procedural materials look identical every load */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for procedural textures');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildDragonscaleRoof(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(1042);

  ctxD.fillStyle = '#53606e';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#484848';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#303030';
  ctxB.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const tileW = size / cols;
  const tileH = size / rows;

  for (let row = -1; row <= rows; row++) {
    const offsetX = row % 2 === 0 ? 0 : tileW * 0.5;
    for (let col = -1; col <= cols + 1; col++) {
      const x = col * tileW + offsetX;
      const y = row * tileH;
      const shade = Math.floor((rand() - 0.5) * 14);

      // Diffuse: silver-slate photovoltaic dragonscale shingle
      const grad = ctxD.createLinearGradient(x, y, x, y + tileH);
      grad.addColorStop(0, `rgb(${168 + shade}, ${178 + shade}, ${190 + shade})`);
      grad.addColorStop(0.55, `rgb(${132 + shade}, ${145 + shade}, ${160 + shade})`);
      grad.addColorStop(1, `rgb(${94 + shade}, ${106 + shade}, ${122 + shade})`);
      ctxD.fillStyle = grad;
      ctxD.fillRect(x + 2, y + 2, tileW - 4, tileH - 3);

      // Subtle solar cell busbar lines inside each shingle
      ctxD.strokeStyle = 'rgba(215, 228, 242, 0.28)';
      ctxD.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const bx = x + (tileW / 4) * i;
        ctxD.beginPath();
        ctxD.moveTo(bx, y + 3);
        ctxD.lineTo(bx, y + tileH - 3);
        ctxD.stroke();
      }

      // Metallic silver top lip highlight & overlapping bottom shadow
      ctxD.fillStyle = 'rgba(240, 247, 255, 0.36)';
      ctxD.fillRect(x + 2, y + 2, tileW - 4, 2.5);
      ctxD.fillStyle = 'rgba(20, 28, 36, 0.58)';
      ctxD.fillRect(x, y + tileH - 2.5, tileW, 2.5);

      // Roughness: crisp glossy PV surface with matte seams
      const rVal = 66 + Math.floor(rand() * 24);
      ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      ctxR.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      ctxR.fillStyle = 'rgb(200,200,200)';
      ctxR.fillRect(x, y + tileH - 2, tileW, 2);

      // Bump: sloped overlapping dragonscale elevation
      const bGrad = ctxB.createLinearGradient(x, y, x, y + tileH);
      bGrad.addColorStop(0, '#6a6a6a');
      bGrad.addColorStop(0.85, '#e8e8e8');
      bGrad.addColorStop(1, '#202020');
      ctxB.fillStyle = bGrad;
      ctxB.fillRect(x + 2, y + 1, tileW - 4, tileH - 2);
    }
  }

  return {
    map: finalizeTexture(cDiff, true, 12, 8),
    roughnessMap: finalizeTexture(cRough, false, 12, 8),
    bumpMap: finalizeTexture(cBump, false, 12, 8),
  };
}

function buildMassTimberSlats(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(2088);

  const slats = 12;
  const slatW = size / slats;

  ctxD.fillStyle = '#36271c';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#dcdcdc';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#181818';
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < slats; i++) {
    const x = i * slatW;
    const tone = Math.floor((rand() - 0.5) * 18);
    const r = 198 + tone;
    const g = 152 + Math.floor(tone * 0.85);
    const b = 104 + Math.floor(tone * 0.65);

    ctxD.fillStyle = `rgb(${r},${g},${b})`;
    ctxD.fillRect(x + 3, 0, slatW - 6, size);

    // Subtle organic wood grain streaks
    for (let s = 0; s < 22; s++) {
      const gx = x + 4 + rand() * (slatW - 8);
      ctxD.strokeStyle =
        rand() > 0.5 ? 'rgba(115, 76, 40, 0.16)' : 'rgba(235, 200, 158, 0.14)';
      ctxD.lineWidth = 0.8 + rand() * 1.4;
      ctxD.beginPath();
      ctxD.moveTo(gx, 0);
      ctxD.bezierCurveTo(
        gx + (rand() - 0.5) * 4,
        size * 0.33,
        gx + (rand() - 0.5) * 4,
        size * 0.66,
        gx,
        size,
      );
      ctxD.stroke();
    }

    const rVal = 148 + Math.floor(rand() * 24);
    ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    ctxR.fillRect(x + 3, 0, slatW - 6, size);

    ctxB.fillStyle = '#d4d4d4';
    ctxB.fillRect(x + 3, 0, slatW - 6, size);
  }

  return {
    map: finalizeTexture(cDiff, true, 4, 2),
    roughnessMap: finalizeTexture(cRough, false, 4, 2),
    bumpMap: finalizeTexture(cBump, false, 4, 2),
  };
}

function buildTerrazzoFloor(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(3091);

  ctxD.fillStyle = '#ece8df';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#787878';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Subtle architectural tile seams (2x2 large-format terrazzo panels)
  ctxD.strokeStyle = 'rgba(162, 154, 140, 0.42)';
  ctxD.lineWidth = 2;
  ctxB.strokeStyle = '#505050';
  ctxB.lineWidth = 2;
  for (const p of [0, size / 2]) {
    ctxD.beginPath();
    ctxD.moveTo(p, 0);
    ctxD.lineTo(p, size);
    ctxD.moveTo(0, p);
    ctxD.lineTo(size, p);
    ctxD.stroke();

    ctxB.beginPath();
    ctxB.moveTo(p, 0);
    ctxB.lineTo(p, size);
    ctxB.moveTo(0, p);
    ctxB.lineTo(size, p);
    ctxB.stroke();
  }

  const chipColors = ['#d8d0c1', '#c7bfb0', '#9f988c', '#b7a896', '#f6f3ec', '#878b8e'];
  for (let i = 0; i < 650; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 1.5 + rand() * 5.2;
    const ry = 1.2 + rand() * 4.0;
    const rot = rand() * Math.PI;
    ctxD.save();
    ctxD.translate(cx, cy);
    ctxD.rotate(rot);
    ctxD.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    ctxD.beginPath();
    ctxD.moveTo(-rx, -ry * 0.4);
    ctxD.lineTo(rx * 0.4, -ry);
    ctxD.lineTo(rx, ry * 0.5);
    ctxD.lineTo(-rx * 0.3, ry);
    ctxD.closePath();
    ctxD.fill();
    ctxD.restore();

    const rv = 55 + Math.floor(rand() * 45);
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(cx - rx * 0.5, cy - ry * 0.5, rx, ry);
  }

  return {
    map: finalizeTexture(cDiff, true, 10, 10),
    roughnessMap: finalizeTexture(cRough, false, 10, 10),
    bumpMap: finalizeTexture(cBump, false, 10, 10),
  };
}

function buildPlazaConcrete(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(4117);

  ctxD.fillStyle = '#ddd8ce';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#c8c8c8';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 2;
  const pw = size / cols;
  const ph = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : pw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * pw + offset;
      const y = r * ph;
      const v = Math.floor((rand() - 0.5) * 14);
      ctxD.fillStyle = `rgb(${220 + v}, ${215 + v}, ${205 + v})`;
      ctxD.fillRect(x + 2, y + 2, pw - 4, ph - 4);

      const rv = 192 + Math.floor((rand() - 0.5) * 26);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(x + 2, y + 2, pw - 4, ph - 4);

      ctxB.fillStyle = '#a4a4a4';
      ctxB.fillRect(x + 2, y + 2, pw - 4, ph - 4);
    }
  }

  // Fine mineral sand aggregate speckle
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dark = rand() > 0.5;
    ctxD.fillStyle = dark ? 'rgba(120,115,105,0.14)' : 'rgba(255,252,245,0.16)';
    ctxD.fillRect(x, y, 1.5, 1.5);
    ctxB.fillStyle = dark ? 'rgba(70,70,70,0.22)' : 'rgba(195,195,195,0.22)';
    ctxB.fillRect(x, y, 1.5, 1.5);
  }

  return {
    map: finalizeTexture(cDiff, true, 16, 16),
    roughnessMap: finalizeTexture(cRough, false, 16, 16),
    bumpMap: finalizeTexture(cBump, false, 16, 16),
  };
}

function buildAcousticTimber(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(5201);

  // Dark acoustic felt backing
  ctxD.fillStyle = '#252629';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#eaeaea';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#181818';
  ctxB.fillRect(0, 0, size, size);

  const strips = 24;
  const sw = size / strips;
  for (let i = 0; i < strips; i++) {
    const x = i * sw;
    const v = Math.floor((rand() - 0.5) * 16);
    ctxD.fillStyle = `rgb(${186 + v}, ${142 + Math.floor(v * 0.8)}, ${96 + Math.floor(v * 0.6)})`;
    ctxD.fillRect(x + 2.5, 0, sw - 5, size);

    ctxR.fillStyle = 'rgb(142,142,142)';
    ctxR.fillRect(x + 2.5, 0, sw - 5, size);

    ctxB.fillStyle = '#dcdcdc';
    ctxB.fillRect(x + 2.5, 0, sw - 5, size);
  }

  return {
    map: finalizeTexture(cDiff, true, 4, 2),
    roughnessMap: finalizeTexture(cRough, false, 4, 2),
    bumpMap: finalizeTexture(cBump, false, 4, 2),
  };
}

function buildWoodDecking(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(6319);

  ctxD.fillStyle = '#2b1e15';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d8d8d8';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#222222';
  ctxB.fillRect(0, 0, size, size);

  const planks = 8;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const v = Math.floor((rand() - 0.5) * 18);
    ctxD.fillStyle = `rgb(${164 + v}, ${120 + Math.floor(v * 0.8)}, ${80 + Math.floor(v * 0.6)})`;
    ctxD.fillRect(0, y + 2.5, size, ph - 5);

    for (let g = 0; g < 18; g++) {
      const gy = y + 4 + rand() * (ph - 8);
      ctxD.strokeStyle = rand() > 0.5 ? 'rgba(92,58,32,0.18)' : 'rgba(215,176,130,0.12)';
      ctxD.lineWidth = 1 + rand() * 1.3;
      ctxD.beginPath();
      ctxD.moveTo(0, gy);
      ctxD.lineTo(size, gy + (rand() - 0.5) * 3);
      ctxD.stroke();
    }

    const rv = 158 + Math.floor(rand() * 24);
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(0, y + 2.5, size, ph - 5);

    ctxB.fillStyle = '#c8c8c8';
    ctxB.fillRect(0, y + 2.5, size, ph - 5);
  }

  return {
    map: finalizeTexture(cDiff, true, 6, 8),
    roughnessMap: finalizeTexture(cRough, false, 6, 8),
    bumpMap: finalizeTexture(cBump, false, 6, 8),
  };
}

function buildTreeBark(): PBRTextureSet {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(7443);

  ctxD.fillStyle = '#5a4e43';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#dcdcdc';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#707070';
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const w = 2 + rand() * 7;
    const h = 30 + rand() * 90;
    const y = rand() * size;
    const dark = rand() > 0.45;
    ctxD.fillStyle = dark ? 'rgba(54, 44, 36, 0.45)' : 'rgba(116, 104, 92, 0.36)';
    ctxD.fillRect(x, y, w, h);
    ctxB.fillStyle = dark ? '#343434' : '#c0c0c0';
    ctxB.fillRect(x, y, w, h);
  }

  return {
    map: finalizeTexture(cDiff, true, 2, 4),
    roughnessMap: finalizeTexture(cRough, false, 2, 4),
    bumpMap: finalizeTexture(cBump, false, 2, 4),
  };
}

function buildNativeGround(): PBRTextureSet {
  const size = 512;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(8551);

  ctxD.fillStyle = '#6c804c';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#e0e0e0';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#7c7c7c';
  ctxB.fillRect(0, 0, size, size);

  // Warm California meadow patches (sage, olive grass, decomposed granite earth)
  const patches = ['#778c52', '#5f7342', '#8a9155', '#9d8c68', '#687a49'];
  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 10 + rand() * 34;
    ctxD.fillStyle = patches[Math.floor(rand() * patches.length)];
    ctxD.globalAlpha = 0.28;
    ctxD.beginPath();
    ctxD.arc(x, y, rad, 0, Math.PI * 2);
    ctxD.fill();
  }
  ctxD.globalAlpha = 1;

  // Blades & natural mulch noise
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 6;
    const ang = (rand() - 0.5) * 0.7;
    ctxD.strokeStyle = rand() > 0.35 ? 'rgba(92,118,58,0.45)' : 'rgba(168,154,104,0.38)';
    ctxD.lineWidth = 1.1;
    ctxD.beginPath();
    ctxD.moveTo(x, y);
    ctxD.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
    ctxD.stroke();

    ctxB.fillStyle = rand() > 0.5 ? '#b4b4b4' : '#4a4a4a';
    ctxB.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(cDiff, true, 18, 18),
    roughnessMap: finalizeTexture(cRough, false, 18, 18),
    bumpMap: finalizeTexture(cBump, false, 18, 18),
  };
}

function buildAsphaltPath(): PBRTextureSet {
  const size = 256;
  const [cDiff, ctxD] = makeCanvas(size, size);
  const [cRough, ctxR] = makeCanvas(size, size);
  const [cBump, ctxB] = makeCanvas(size, size);
  const rand = createRng(9661);

  ctxD.fillStyle = '#484d52';
  ctxD.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#c4c4c4';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const light = rand() > 0.5;
    ctxD.fillStyle = light ? 'rgba(130,136,142,0.22)' : 'rgba(38,41,45,0.28)';
    ctxD.fillRect(x, y, 1.5, 1.5);
    ctxB.fillStyle = light ? '#b0b0b0' : '#555555';
    ctxB.fillRect(x, y, 1.5, 1.5);
  }

  return {
    map: finalizeTexture(cDiff, true, 24, 3),
    roughnessMap: finalizeTexture(cRough, false, 24, 3),
    bumpMap: finalizeTexture(cBump, false, 24, 3),
  };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

class ProceduralTexturesImpl implements ProceduralTextureLibrary {
  private cache = new Map<string, PBRTextureSet>();
  private extraTextures: THREE.CanvasTexture[] = [];

  private getOrBuild(key: string, builder: () => PBRTextureSet): PBRTextureSet {
    const existing = this.cache.get(key);
    if (existing) return existing;
    const built = builder();
    this.cache.set(key, built);
    return built;
  }

  getDragonscaleRoof(): PBRTextureSet {
    return this.getOrBuild('dragonscale', buildDragonscaleRoof);
  }

  getMassTimberSlats(): PBRTextureSet {
    return this.getOrBuild('massTimber', buildMassTimberSlats);
  }

  getTerrazzoFloor(): PBRTextureSet {
    return this.getOrBuild('terrazzo', buildTerrazzoFloor);
  }

  getPlazaConcrete(): PBRTextureSet {
    return this.getOrBuild('plazaConcrete', buildPlazaConcrete);
  }

  getAcousticTimber(): PBRTextureSet {
    return this.getOrBuild('acousticTimber', buildAcousticTimber);
  }

  getWoodDecking(): PBRTextureSet {
    return this.getOrBuild('woodDecking', buildWoodDecking);
  }

  getTreeBark(): PBRTextureSet {
    return this.getOrBuild('treeBark', buildTreeBark);
  }

  getNativeGround(): PBRTextureSet {
    return this.getOrBuild('nativeGround', buildNativeGround);
  }

  getAsphaltPath(): PBRTextureSet {
    return this.getOrBuild('asphaltPath', buildAsphaltPath);
  }

  createSignageTexture(options: SignageOptions): THREE.CanvasTexture {
    const width = options.width ?? 1024;
    const height = options.height ?? 384;
    const bgColor = options.bgColor ?? '#f7f5f0';
    const textColor = options.textColor ?? '#141619';
    const accentColor = options.accentColor ?? '#4285F4';
    const align = options.align ?? 'center';

    const [canvas, ctx] = makeCanvas(width, height);

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    const barH = Math.max(8, Math.round(Math.min(height, width) * 0.032));
    // Top subtle Google color strip or accent bar
    if (options.googleDots) {
      const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
      const segW = width / colors.length;
      colors.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(i * segW, 0, segW, barH);
      });
    } else {
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 0, width, barH);
    }

    const padX = Math.round(width * 0.075);
    const maxTextW = width - padX * 2;
    const anchorX = align === 'center' ? width / 2 : padX;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    // Aspect-aware base scale: prevents portrait overflow & boosts crispness on wide banners
    const aspect = width / height;
    const refH = Math.min(height, width * 0.55);
    const wideBoost = aspect >= 3.2 ? 1.32 : aspect >= 2.2 ? 1.14 : 1.0;

    const fitTextLines = (
      text: string,
      weight: number,
      family: string,
      initialSize: number,
      minSize: number,
      maxLines: number,
    ): { size: number; lines: string[] } => {
      let size = Math.max(minSize, Math.round(initialSize));
      let lines: string[] = [text];
      while (size > minSize) {
        ctx.font = `${weight} ${size}px ${family}`;
        const wrapped = wrapLines(ctx, text, maxTextW);
        const maxLineWidth = wrapped.reduce(
          (acc, line) => Math.max(acc, ctx.measureText(line).width),
          0,
        );
        if (wrapped.length <= maxLines && maxLineWidth <= maxTextW) {
          lines = wrapped;
          break;
        }
        size = Math.max(minSize, Math.floor(size * 0.92));
        lines = wrapped.slice(0, maxLines);
      }
      ctx.font = `${weight} ${size}px ${family}`;
      // Final safety pass in case minSize was hit
      lines = wrapLines(ctx, text, maxTextW).slice(0, maxLines);
      return { size, lines };
    };

    const badgeFont = '"Plus Jakarta Sans", Inter, sans-serif';
    const titleFont = '"Space Grotesk", "Plus Jakarta Sans", sans-serif';
    const subFont = 'Inter, system-ui, sans-serif';

    const badgeFit = options.badge
      ? fitTextLines(
          options.badge.toUpperCase(),
          700,
          badgeFont,
          refH * 0.088 * wideBoost,
          14,
          1,
        )
      : null;

    const titleMaxLines = aspect < 1.2 ? 3 : 2;
    const titleFit = fitTextLines(
      options.title,
      700,
      titleFont,
      refH * 0.215 * wideBoost,
      18,
      titleMaxLines,
    );

    const subMaxLines = aspect < 1.2 ? 3 : 2;
    const subFit = options.subtitle
      ? fitTextLines(
          options.subtitle,
          500,
          subFont,
          refH * 0.11 * wideBoost,
          13,
          subMaxLines,
        )
      : null;

    // Compute balanced vertical layout within safe top/bottom bounds
    const badgeH = badgeFit ? badgeFit.size * 1.35 : 0;
    const titleLineH = titleFit.size * 1.15;
    const titleH = titleFit.lines.length * titleLineH;
    const subLineH = subFit ? subFit.size * 1.25 : 0;
    const subH = subFit ? subFit.lines.length * subLineH : 0;
    const gap1 = badgeFit ? refH * 0.045 : 0;
    const gap2 = subFit ? refH * 0.05 : 0;
    const totalH = badgeH + gap1 + titleH + gap2 + subH;

    const usableTop = barH + height * 0.06;
    const usableBottom = height - (options.googleDots ? Math.max(24, height * 0.12) : height * 0.06);
    const centerY = (usableTop + usableBottom) * 0.5;
    let cursorY = Math.max(usableTop, centerY - totalH * 0.5);

    if (badgeFit) {
      ctx.font = `700 ${badgeFit.size}px ${badgeFont}`;
      ctx.fillStyle = accentColor;
      ctx.fillText(badgeFit.lines[0], anchorX, cursorY + badgeH * 0.5, maxTextW);
      cursorY += badgeH + gap1;
    }

    // Main title
    ctx.font = `700 ${titleFit.size}px ${titleFont}`;
    ctx.fillStyle = textColor;
    titleFit.lines.forEach((line, idx) => {
      ctx.fillText(line, anchorX, cursorY + (idx + 0.5) * titleLineH, maxTextW);
    });
    cursorY += titleH + gap2;

    // Subtitle
    if (subFit) {
      ctx.font = `500 ${subFit.size}px ${subFont}`;
      ctx.fillStyle = textColor;
      ctx.globalAlpha = 0.84;
      subFit.lines.forEach((line, idx) => {
        ctx.fillText(line, anchorX, cursorY + (idx + 0.5) * subLineH, maxTextW);
      });
      ctx.globalAlpha = 1;
    }

    // Google 4-color dots motif in lower corner
    if (options.googleDots) {
      const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
      const r = Math.max(5, Math.round(refH * 0.028));
      const startX = width - padX - colors.length * (r * 3);
      const cy = height - Math.round(Math.max(18, height * 0.095));
      colors.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(startX + idx * (r * 3), cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    this.extraTextures.push(tex);
    return tex;
  }

  dispose(): void {
    for (const set of this.cache.values()) {
      set.map.dispose();
      set.roughnessMap.dispose();
      set.bumpMap.dispose();
    }
    this.cache.clear();
    for (const t of this.extraTextures) {
      t.dispose();
    }
    this.extraTextures = [];
  }
}

export function createProceduralTextureLibrary(): ProceduralTextureLibrary {
  return new ProceduralTexturesImpl();
}
