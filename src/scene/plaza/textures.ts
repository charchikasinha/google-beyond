import * as THREE from 'three';

/** Deterministic PRNG so all plaza procedural textures are 100% reproducible */
export function createSeededRng(seed: number): () => number {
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
    throw new Error('Unable to create 2D canvas context for plaza textures');
  }
  return [canvas, ctx];
}

export interface OrbVoronoiTextureSet {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface PlazaPBRSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export class PlazaTextureFactory {
  private readonly disposables: THREE.Texture[] = [];

  private track<T extends THREE.Texture>(tex: T): T {
    this.disposables.push(tex);
    return tex;
  }

  /**
   * High-resolution tileable cellular Voronoi / computational aluminum perforation
   * texture for Marc Fornes / THEVERYMANY's *The Orb*.
   * Produces crisp white/pearl aluminum struts + thousands of rounded porous cutouts
   * so alphaTest & customDepthMaterial cast real lacy dappled shadows on the plaza!
   */
  createOrbVoronoiTexture(): OrbVoronoiTextureSet {
    const size = 1024;
    const [cDiff, ctxD] = makeCanvas(size, size);
    const [cAlpha, ctxA] = makeCanvas(size, size);
    const [cBump, ctxB] = makeCanvas(size, size);
    const rand = createSeededRng(20231012);

    // Base pearl-silver powder-coated aluminum
    ctxD.fillStyle = '#eff2f6';
    ctxD.fillRect(0, 0, size, size);

    // Subtle organic brushed sheen variation across computational strips
    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * size;
      const shade = 234 + Math.floor((rand() - 0.5) * 14);
      ctxD.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      ctxD.fillRect(0, y, size, size / 42 + 1);
    }

    // Alpha base: opaque white aluminum skin
    ctxA.fillStyle = '#ffffff';
    ctxA.fillRect(0, 0, size, size);

    // Bump base: elevated pleated aluminum ribs
    ctxB.fillStyle = '#c8c8c8';
    ctxB.fillRect(0, 0, size, size);

    // Generate tileable jittered Voronoi-like cell centers (12x12 grid -> 144 primary cells
    // + smaller interstitial pores for THEVERYMANY's multi-scale porous branching skin)
    const gridN = 12;
    const cellW = size / gridN;
    const sites: Array<{ x: number; y: number; r: number }> = [];

    for (let gy = 0; gy < gridN; gy++) {
      for (let gx = 0; gx < gridN; gx++) {
        const cx = (gx + 0.18 + rand() * 0.64) * cellW;
        const cy = (gy + 0.18 + rand() * 0.64) * cellW;
        const radius = cellW * (0.26 + rand() * 0.15);
        sites.push({ x: cx, y: cy, r: radius });
      }
    }

    // Subtle computational seam lines connecting nearby sites (simulating 6,441 riveted strips)
    ctxD.strokeStyle = 'rgba(176, 184, 196, 0.34)';
    ctxD.lineWidth = 1.5;
    ctxB.strokeStyle = '#929292';
    ctxB.lineWidth = 2;
    for (let i = 0; i < sites.length; i++) {
      const a = sites[i];
      for (let j = i + 1; j < sites.length; j++) {
        const b = sites[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < cellW * 1.28) {
          ctxD.beginPath();
          ctxD.moveTo(a.x, a.y);
          ctxD.lineTo(b.x, b.y);
          ctxD.stroke();

          ctxB.beginPath();
          ctxB.moveTo(a.x, a.y);
          ctxB.lineTo(b.x, b.y);
          ctxB.stroke();
        }
      }
    }

    // Draw organic rounded polygonal / elliptical Voronoi pores (wrapped across tile seams)
    const drawPore = (cx: number, cy: number, rx: number, ry: number, rot: number) => {
      const drawAt = (ox: number, oy: number) => {
        // Subtle chamfered rim shadow on diffuse & raised flange on bump
        ctxD.save();
        ctxD.translate(ox, oy);
        ctxD.rotate(rot);
        ctxD.strokeStyle = 'rgba(195, 204, 214, 0.72)';
        ctxD.lineWidth = 4.2;
        ctxD.beginPath();
        ctxD.ellipse(0, 0, rx + 2.2, ry + 2.2, 0, 0, Math.PI * 2);
        ctxD.stroke();
        ctxD.restore();

        ctxB.save();
        ctxB.translate(ox, oy);
        ctxB.rotate(rot);
        ctxB.strokeStyle = '#f4f4f4';
        ctxB.lineWidth = 4.5;
        ctxB.beginPath();
        ctxB.ellipse(0, 0, rx + 2.5, ry + 2.5, 0, 0, Math.PI * 2);
        ctxB.stroke();
        ctxB.fillStyle = '#000000';
        ctxB.beginPath();
        ctxB.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxB.fill();
        ctxB.restore();

        // Alpha hole (black = transparent cutout)
        ctxA.save();
        ctxA.translate(ox, oy);
        ctxA.rotate(rot);
        ctxA.fillStyle = '#000000';
        ctxA.beginPath();
        ctxA.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxA.fill();
        ctxA.restore();
      };

      for (const tx of [-size, 0, size]) {
        for (const ty of [-size, 0, size]) {
          const px = cx + tx;
          const py = cy + ty;
          if (px > -rx * 2 && px < size + rx * 2 && py > -ry * 2 && py < size + ry * 2) {
            drawAt(px, py);
          }
        }
      }
    };

    // Primary cellular openings
    for (const s of sites) {
      const aspect = 0.76 + rand() * 0.44;
      const rot = rand() * Math.PI;
      drawPore(s.x, s.y, s.r, s.r * aspect, rot);
    }

    // Secondary delicate filigree perforations along thicker ribs
    for (let i = 0; i < 190; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = 4.5 + rand() * 8.5;
      drawPore(px, py, r, r * (0.7 + rand() * 0.5), rand() * Math.PI);
    }

    // Tiny metallic rivet dots along struts (nodding to the 217,847 hand-installed rivets)
    ctxD.fillStyle = 'rgba(160, 170, 184, 0.55)';
    ctxB.fillStyle = '#ffffff';
    for (let i = 0; i < 620; i++) {
      const rx = rand() * size;
      const ry = rand() * size;
      ctxD.beginPath();
      ctxD.arc(rx, ry, 1.4, 0, Math.PI * 2);
      ctxD.fill();
      ctxB.beginPath();
      ctxB.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctxB.fill();
    }

    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 3);
      tex.anisotropy = 8;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
      return this.track(tex);
    };

    return {
      map: wrap(cDiff, true),
      alphaMap: wrap(cAlpha, false),
      bumpMap: wrap(cBump, false),
    };
  }

  /**
   * Dense edge-set overlapping copper penny fur texture for Mr. & Mrs. Ferguson's
   * *Curious* (>160,000 real U.S. pennies standing edge-on in furry rows).
   */
  createCopperPennyTexture(): PlazaPBRSet {
    const size = 512;
    const [cDiff, ctxD] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);
    const [cBump, ctxB] = makeCanvas(size, size);
    const rand = createSeededRng(160000);

    ctxD.fillStyle = '#5c311a';
    ctxD.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#888888';
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#202020';
    ctxB.fillRect(0, 0, size, size);

    const copperPalette = [
      '#c86f3e',
      '#d88552',
      '#b55b2e',
      '#e29864',
      '#9c4e29',
      '#cd7948',
      '#a8623d',
      '#7d4c32', // aged dark penny
      '#bf7a4b',
    ];

    const rows = 44;
    const cols = 32;
    const rowH = size / rows;
    const colW = size / cols;

    for (let r = 0; r < rows; r++) {
      const offsetX = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const cx = c * colW + offsetX + (rand() - 0.5) * 2.5;
        const cy = r * rowH + (rand() - 0.5) * 1.8;
        const w = colW * (0.76 + rand() * 0.2);
        const h = rowH * (0.68 + rand() * 0.25);
        const tilt = (rand() - 0.5) * 0.22;

        const baseColor = copperPalette[Math.floor(rand() * copperPalette.length)];

        // Edge-on penny crescent/pill glint
        ctxD.save();
        ctxD.translate(cx, cy);
        ctxD.rotate(tilt);
        const grad = ctxD.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
        grad.addColorStop(0, '#f3b685');
        grad.addColorStop(0.45, baseColor);
        grad.addColorStop(1, '#582c16');
        ctxD.fillStyle = grad;
        ctxD.beginPath();
        ctxD.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
        ctxD.fill();
        ctxD.restore();

        // Varied roughness: bright newly minted pennies vs weathered bronze pennies
        const rVal = 52 + Math.floor(rand() * 88);
        ctxR.save();
        ctxR.translate(cx, cy);
        ctxR.rotate(tilt);
        ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        ctxR.beginPath();
        ctxR.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
        ctxR.fill();
        ctxR.restore();

        // Strong tactile edge ridge bump
        ctxB.save();
        ctxB.translate(cx, cy);
        ctxB.rotate(tilt);
        const bGrad = ctxB.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
        bGrad.addColorStop(0, '#f8f8f8');
        bGrad.addColorStop(0.5, '#a8a8a8');
        bGrad.addColorStop(1, '#262626');
        ctxB.fillStyle = bGrad;
        ctxB.beginPath();
        ctxB.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.45);
        ctxB.fill();
        ctxB.restore();
      }
    }

    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 3);
      tex.anisotropy = 8;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
      return this.track(tex);
    };

    return {
      map: wrap(cDiff, true),
      roughnessMap: wrap(cRough, false),
      bumpMap: wrap(cBump, false),
    };
  }

  /**
   * Rough-hewn Sierra Nevada speckled granite texture for Zachary Coffin's *Rockspinner*.
   */
  createGraniteTexture(): PlazaPBRSet {
    const size = 512;
    const [cDiff, ctxD] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);
    const [cBump, ctxB] = makeCanvas(size, size);
    const rand = createSeededRng(1869);

    ctxD.fillStyle = '#928c83';
    ctxD.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#d4d4d4';
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    // Broad warm mineral & lichen patches
    const patches = ['#a79f92', '#7e7971', '#b4a58f', '#6d6963', '#9d8f7d'];
    for (let i = 0; i < 160; i++) {
      ctxD.globalAlpha = 0.25;
      ctxD.fillStyle = patches[Math.floor(rand() * patches.length)];
      ctxD.beginPath();
      ctxD.arc(rand() * size, rand() * size, 14 + rand() * 44, 0, Math.PI * 2);
      ctxD.fill();
    }
    ctxD.globalAlpha = 1;

    // Quartz, feldspar, and dark biotite mineral speckles
    const grains = ['#ece9e2', '#d7d2c8', '#3c3a37', '#55524d', '#baa78c', '#c9c4ba'];
    for (let i = 0; i < 7500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.9 + rand() * 2.6;
      const c = grains[Math.floor(rand() * grains.length)];
      ctxD.fillStyle = c;
      ctxD.fillRect(x, y, r, r);

      const isQuartz = c === '#ece9e2';
      const rv = isQuartz ? 110 : 205 + Math.floor(rand() * 35);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(x, y, r, r);

      const bv = 75 + Math.floor(rand() * 110);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, r + 0.5, r + 0.5);
    }

    // Subtle rock fracture seams
    ctxD.strokeStyle = 'rgba(48, 44, 40, 0.35)';
    ctxB.strokeStyle = '#252525';
    for (let i = 0; i < 16; i++) {
      let fx = rand() * size;
      let fy = rand() * size;
      ctxD.lineWidth = 1 + rand() * 1.5;
      ctxB.lineWidth = 2;
      ctxD.beginPath();
      ctxB.beginPath();
      ctxD.moveTo(fx, fy);
      ctxB.moveTo(fx, fy);
      for (let s = 0; s < 5; s++) {
        fx += (rand() - 0.5) * 60;
        fy += (rand() - 0.5) * 60;
        ctxD.lineTo(fx, fy);
        ctxB.lineTo(fx, fy);
      }
      ctxD.stroke();
      ctxB.stroke();
    }

    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.anisotropy = 8;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
      return this.track(tex);
    };

    return {
      map: wrap(cDiff, true),
      roughnessMap: wrap(cRough, false),
      bumpMap: wrap(cBump, false),
    };
  }

  /**
   * Smooth California river-cobble bed texture for rainwater bioswales.
   */
  createRiverCobbleTexture(): PlazaPBRSet {
    const size = 512;
    const [cDiff, ctxD] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);
    const [cBump, ctxB] = makeCanvas(size, size);
    const rand = createSeededRng(721000);

    ctxD.fillStyle = '#4c463f';
    ctxD.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#d0d0d0';
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#222222';
    ctxB.fillRect(0, 0, size, size);

    const cobbleColors = [
      '#8e8982',
      '#767470',
      '#a89d8e',
      '#64676b',
      '#b5ada0',
      '#5b5854',
      '#9c9284',
    ];

    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = 8 + rand() * 14;
      const ry = 6 + rand() * 11;
      const rot = rand() * Math.PI;
      const col = cobbleColors[Math.floor(rand() * cobbleColors.length)];

      const drawCobble = (ox: number, oy: number) => {
        ctxD.save();
        ctxD.translate(ox, oy);
        ctxD.rotate(rot);
        const grad = ctxD.createRadialGradient(-rx * 0.25, -ry * 0.25, 1, 0, 0, Math.max(rx, ry));
        grad.addColorStop(0, '#cfc8be');
        grad.addColorStop(0.4, col);
        grad.addColorStop(1, '#3e3a36');
        ctxD.fillStyle = grad;
        ctxD.beginPath();
        ctxD.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxD.fill();
        ctxD.restore();

        const rv = 115 + Math.floor(rand() * 65);
        ctxR.save();
        ctxR.translate(ox, oy);
        ctxR.rotate(rot);
        ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
        ctxR.beginPath();
        ctxR.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxR.fill();
        ctxR.restore();

        ctxB.save();
        ctxB.translate(ox, oy);
        ctxB.rotate(rot);
        const bg = ctxB.createRadialGradient(0, 0, 1, 0, 0, Math.max(rx, ry));
        bg.addColorStop(0, '#f2f2f2');
        bg.addColorStop(0.75, '#969696');
        bg.addColorStop(1, '#262626');
        ctxB.fillStyle = bg;
        ctxB.beginPath();
        ctxB.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctxB.fill();
        ctxB.restore();
      };

      drawCobble(x, y);
      if (x < rx * 2) drawCobble(x + size, y);
      if (x > size - rx * 2) drawCobble(x - size, y);
      if (y < ry * 2) drawCobble(x, y + size);
      if (y > size - ry * 2) drawCobble(x, y - size);
    }

    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 10);
      tex.anisotropy = 8;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
      return this.track(tex);
    };

    return {
      map: wrap(cDiff, true),
      roughnessMap: wrap(cRough, false),
      bumpMap: wrap(cBump, false),
    };
  }

  /**
   * Warm sunlit California decomposed-granite (DG) garden path texture.
   */
  createDecomposedGraniteTexture(): THREE.CanvasTexture {
    const size = 256;
    const [canvas, ctx] = makeCanvas(size, size);
    const rand = createSeededRng(4242);

    ctx.fillStyle = '#cfc1a9';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 4800; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 1.8;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(155, 138, 112, 0.34)' : 'rgba(242, 232, 212, 0.34)';
      ctx.fillRect(x, y, r, r);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 12);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  /**
   * Crisp California green & white painted bikeway stripe + stencil texture.
   */
  createBikewayTexture(repeatU = 1, repeatV = 14): THREE.CanvasTexture {
    const w = 512;
    const h = 512;
    const [canvas, ctx] = makeCanvas(w, h);
    const rand = createSeededRng(9012);

    // Asphalt base
    ctx.fillStyle = '#474c52';
    ctx.fillRect(0, 0, w, h);

    // Fine aggregate speckle
    for (let i = 0; i < 3600; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Dual California emerald-green painted bike lane strips (two-way cycle track)
    ctx.fillStyle = 'rgba(42, 148, 86, 0.86)';
    ctx.fillRect(36, 0, 206, h);
    ctx.fillRect(270, 0, 206, h);

    // Solid white outer buffer lines
    ctx.fillStyle = '#f2f4f5';
    ctx.fillRect(24, 0, 12, h);
    ctx.fillRect(w - 36, 0, 12, h);

    // Dashed yellow/white centerline divider
    ctx.fillStyle = '#f7e074';
    for (let y = 18; y < h; y += 96) {
      ctx.fillRect(w / 2 - 5, y, 10, 52);
    }

    // Minimalist white bicycle lane glyph & directional arrows
    const drawBikeGlyph = (cx: number, cy: number, flipY: boolean) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (flipY) ctx.scale(1, -1);
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 6;
      // Wheels
      ctx.beginPath();
      ctx.arc(-26, 18, 16, 0, Math.PI * 2);
      ctx.arc(26, 18, 16, 0, Math.PI * 2);
      ctx.stroke();
      // Frame diamond
      ctx.beginPath();
      ctx.moveTo(-26, 18);
      ctx.lineTo(-4, -10);
      ctx.lineTo(18, -10);
      ctx.lineTo(26, 18);
      ctx.moveTo(-4, -10);
      ctx.lineTo(4, 18);
      ctx.lineTo(-26, 18);
      ctx.stroke();
      // Direction chevron ahead
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(-18, -42);
      ctx.lineTo(-7, -42);
      ctx.lineTo(-7, -26);
      ctx.lineTo(7, -26);
      ctx.lineTo(7, -42);
      ctx.lineTo(18, -42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawBikeGlyph(139, 256, false);
    drawBikeGlyph(373, 256, true);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatU, repeatV);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  /**
   * ADA accessible passenger drop-off bay pavement marking texture.
   */
  createAdaBayTexture(): THREE.CanvasTexture {
    const w = 256;
    const h = 512;
    const [canvas, ctx] = makeCanvas(w, h);

    ctx.fillStyle = '#4e545b';
    ctx.fillRect(0, 0, w, h);

    // Crisp blue-white diagonal access aisle hatching
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.78)';
    ctx.lineWidth = 6;
    for (let y = -w; y < h + w; y += 36) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(86, y + 64);
      ctx.stroke();
    }

    // Blue accessibility badge center
    ctx.fillStyle = '#1d6ce0';
    ctx.beginPath();
    ctx.roundRect(108, h / 2 - 58, 116, 116, 14);
    ctx.fill();

    // Minimal crisp ADA symbol
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(166, h / 2 - 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(160, h / 2 + 16, 22, 0.25 * Math.PI, 1.45 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(164, h / 2 - 14);
    ctx.lineTo(164, h / 2 + 10);
    ctx.lineTo(190, h / 2 + 10);
    ctx.lineTo(198, h / 2 + 34);
    ctx.stroke();

    // Label
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText('ADA DROP-OFF', 166, 72);
    ctx.fillText('VISITOR ENTRY', 166, h - 52);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  /**
   * Subtle micro-inscribed face texture for *Go*'s black & white question discs.
   */
  createGoDiscTexture(isWhite: boolean): THREE.CanvasTexture {
    const size = 128;
    const [canvas, ctx] = makeCanvas(size, size);

    ctx.fillStyle = isWhite ? '#f4f5f7' : '#1c1e21';
    ctx.fillRect(0, 0, size, size);

    // Subtle circular bevel ring
    ctx.strokeStyle = isWhite ? 'rgba(28,30,33,0.14)' : 'rgba(244,245,247,0.18)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle inscribed question motif
    ctx.fillStyle = isWhite ? 'rgba(32,33,36,0.42)' : 'rgba(240,242,245,0.45)';
    ctx.font = '600 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', size / 2, size / 2 - 12);
    ctx.fillRect(size * 0.28, size * 0.62, size * 0.44, 3);
    ctx.fillRect(size * 0.34, size * 0.72, size * 0.32, 3);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  /**
   * Architectural brushed charcoal-bronze museum ground plaque for each artwork.
   */
  createArtPlaqueTexture(
    title: string,
    artist: string,
    year: string,
    subtitle: string,
  ): THREE.CanvasTexture {
    const w = 768;
    const h = 448;
    const [canvas, ctx] = makeCanvas(w, h);

    // Matte dark anodized architectural bronze-slate plaque face
    ctx.fillStyle = '#23262b';
    ctx.fillRect(0, 0, w, h);

    // Subtle brushed metal horizontal grain
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }

    // Crisp hairline border
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Subtle 4-color Google curation bar at top-left
    const googleColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
    googleColors.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.fillRect(54 + idx * 34, 52, 28, 6);
    });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#9aa0a6';
    ctx.fillText('PUBLIC ART · BURNING MAN PROJECT CURATION', 54, 74);

    ctx.font = '700 54px "Space Grotesk", Inter, sans-serif';
    ctx.fillStyle = '#f8f9fa';
    ctx.fillText(title, 54, 124);

    ctx.font = '500 30px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#e8eaed';
    ctx.fillText(`${artist}  ·  ${year}`, 54, 200);

    ctx.font = '400 23px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#bdc1c6';
    // Simple 2-line wrap
    const words = subtitle.split(' ');
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      if (ctx.measureText(line1 ? `${line1} ${word}` : word).width < w - 108) {
        line1 = line1 ? `${line1} ${word}` : word;
      } else {
        line2 = line2 ? `${line2} ${word}` : word;
      }
    }
    ctx.fillText(line1, 54, 266);
    if (line2) ctx.fillText(line2, 54, 300);

    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#8ab4f8';
    ctx.fillText('CLICK OR PRESS [E] TO EXPLORE ARTIST STORY', 54, 372);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  /**
   * Architectural board-formed / cast light-grey concrete PBR texture for the
   * elevated Visitor Experience terrace retaining wall, low parapet, and stairs
   * (matches real Google Visitor Experience architectural concrete).
   */
  createBoardFormedConcreteTexture(): PlazaPBRSet {
    const size = 512;
    const [cDiff, ctxD] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);
    const [cBump, ctxB] = makeCanvas(size, size);
    const rand = createSeededRng(20001600);

    // Crisp cool light-grey cast architectural concrete base
    ctxD.fillStyle = '#c4c6c8';
    ctxD.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#c8c8c8';
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    // Subtle horizontal board-formed concrete lifts & gentle tonal variation
    const boardRows = 8;
    const rowH = size / boardRows;
    for (let r = 0; r < boardRows; r++) {
      const y = r * rowH;
      const shade = 192 + Math.floor((rand() - 0.5) * 14);
      ctxD.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade})`;
      ctxD.fillRect(0, y, size, rowH);

      const roughV = 190 + Math.floor((rand() - 0.5) * 24);
      ctxR.fillStyle = `rgb(${roughV}, ${roughV}, ${roughV})`;
      ctxR.fillRect(0, y, size, rowH);

      // Subtle wood-form grain striations along each concrete lift
      for (let g = 0; g < 6; g++) {
        const gy = y + rand() * rowH;
        ctxD.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(65,70,74,0.05)';
        ctxD.fillRect(0, gy, size, 1.5);
        ctxB.fillStyle = rand() > 0.5 ? '#8e8e8e' : '#737373';
        ctxB.fillRect(0, gy, size, 1.5);
      }

      // Faint horizontal formwork seam line
      ctxD.fillStyle = 'rgba(72, 76, 80, 0.22)';
      ctxD.fillRect(0, y, size, 2);
      ctxB.fillStyle = '#484848';
      ctxB.fillRect(0, y, size, 2);
    }

    // Broad subtle water-cured concrete tonal mottling
    for (let i = 0; i < 95; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 18 + rand() * 54;
      ctxD.fillStyle = rand() > 0.5 ? 'rgba(235,237,238,0.09)' : 'rgba(110,115,120,0.08)';
      ctxD.beginPath();
      ctxD.arc(x, y, rad, 0, Math.PI * 2);
      ctxD.fill();
    }

    // Fine mineral sand & cement aggregate micro-speckle
    for (let i = 0; i < 6200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const s = 1 + rand() * 1.4;
      ctxD.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(60,64,68,0.08)';
      ctxD.fillRect(x, y, s, s);
      const bv = 112 + Math.floor(rand() * 34);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, s, s);
    }

    // Crisp architectural vertical pour-panel joint seam + circular snap-tie dimples
    const jointXs = [0, size * 0.5];
    for (const jx of jointXs) {
      ctxD.fillStyle = 'rgba(68, 72, 76, 0.34)';
      ctxD.fillRect(jx, 0, 2.5, size);
      ctxB.fillStyle = '#383838';
      ctxB.fillRect(jx, 0, 2.5, size);
    }
    const tieCoords: Array<[number, number]> = [
      [size * 0.25, size * 0.25],
      [size * 0.75, size * 0.25],
      [size * 0.25, size * 0.75],
      [size * 0.75, size * 0.75],
    ];
    for (const [tx, ty] of tieCoords) {
      ctxD.fillStyle = 'rgba(78, 82, 86, 0.42)';
      ctxD.beginPath();
      ctxD.arc(tx, ty, 4.2, 0, Math.PI * 2);
      ctxD.fill();
      ctxD.fillStyle = 'rgba(182, 186, 190, 0.65)';
      ctxD.beginPath();
      ctxD.arc(tx, ty, 2.1, 0, Math.PI * 2);
      ctxD.fill();
      ctxB.fillStyle = '#323232';
      ctxB.beginPath();
      ctxB.arc(tx, ty, 4.2, 0, Math.PI * 2);
      ctxB.fill();
    }

    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, 1);
      tex.anisotropy = 8;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
      return this.track(tex);
    };

    return {
      map: wrap(cDiff, true),
      roughnessMap: wrap(cRough, false),
      bumpMap: wrap(cBump, false),
    };
  }

  /**
   * Authentic California asphalt street PBR texture for Visitor Drive / Joaquin Rd.
   */
  createVisitorDriveAsphaltTexture(): PlazaPBRSet {
    const size = 512;
    const [cDiff, ctxD] = makeCanvas(size, size);
    const [cRough, ctxR] = makeCanvas(size, size);
    const [cBump, ctxB] = makeCanvas(size, size);
    const rand = createSeededRng(172400);

    // Weathered dark charcoal-slate asphalt base
    ctxD.fillStyle = '#3d4147';
    ctxD.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#d6d6d6';
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#7e7e7e';
    ctxB.fillRect(0, 0, size, size);

    // Subtle longitudinal traffic tire-wear sheen lanes
    for (const laneY of [size * 0.24, size * 0.36, size * 0.64, size * 0.76]) {
      const grad = ctxD.createLinearGradient(0, laneY - 26, 0, laneY + 26);
      grad.addColorStop(0, 'rgba(38,41,46,0)');
      grad.addColorStop(0.5, 'rgba(28,31,36,0.22)');
      grad.addColorStop(1, 'rgba(38,41,46,0)');
      ctxD.fillStyle = grad;
      ctxD.fillRect(0, laneY - 26, size, 52);

      const rGrad = ctxR.createLinearGradient(0, laneY - 24, 0, laneY + 24);
      rGrad.addColorStop(0, 'rgba(180,180,180,0)');
      rGrad.addColorStop(0.5, 'rgba(155,155,155,0.45)');
      rGrad.addColorStop(1, 'rgba(180,180,180,0)');
      ctxR.fillStyle = rGrad;
      ctxR.fillRect(0, laneY - 24, size, 48);
    }

    // Crisp stone-chip aggregate grain
    const chips = ['#5b6068', '#4e5259', '#2b2e33', '#6b7078', '#35383e'];
    for (let i = 0; i < 11000; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 1.9;
      ctxD.fillStyle = chips[Math.floor(rand() * chips.length)];
      ctxD.fillRect(x, y, r, r);

      const bv = 92 + Math.floor(rand() * 76);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, r, r);
    }

    const wrap = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(16, 1.4);
      tex.anisotropy = 8;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
      return this.track(tex);
    };

    return {
      map: wrap(cDiff, true),
      roughnessMap: wrap(cRough, false),
      bumpMap: wrap(cBump, false),
    };
  }

  /**
   * Iconic California blue & white MUTCD "PASSENGER LOADING ZONE ONLY" ADA sign
   * mounted at the street drop-off curb right in front of Google Store stairs.
   */
  createPassengerLoadingSignTexture(): THREE.CanvasTexture {
    const w = 384;
    const h = 576;
    const [canvas, ctx] = makeCanvas(w, h);

    // Official California highway-sign blue aluminum plate
    ctx.fillStyle = '#0d56a6';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 26);
    ctx.fill();

    // Crisp reflective white rounded perimeter border
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.roundRect(18, 18, w - 36, h - 36, 18);
    ctx.stroke();

    // Upper international ADA wheelchair symbol (crisp white)
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Head
    ctx.beginPath();
    ctx.arc(178, 96, 22, 0, Math.PI * 2);
    ctx.fill();
    // Wheel arc
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(172, 222, 62, 0.18 * Math.PI, 1.44 * Math.PI);
    ctx.stroke();
    // Torso, arm, thigh & lower leg
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(176, 126);
    ctx.lineTo(182, 196);
    ctx.lineTo(246, 196);
    ctx.lineTo(270, 264);
    ctx.lineTo(294, 256);
    ctx.stroke();
    // Arm forward bar
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(180, 158);
    ctx.lineTo(238, 158);
    ctx.stroke();

    // Bold condensed highway lettering
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 50px Inter, system-ui, sans-serif';
    ctx.fillText('PASSENGER', w * 0.5, 356);
    ctx.font = '800 52px Inter, system-ui, sans-serif';
    ctx.fillText('LOADING', w * 0.5, 424);
    ctx.font = '800 46px Inter, system-ui, sans-serif';
    ctx.fillText('ZONE ONLY', w * 0.5, 492);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  /**
   * Compact blue-and-white ADA route plaque mounted on the board-formed concrete
   * terrace retaining wall beside the Google Store West concrete stairs.
   */
  createAdaWallPlaqueTexture(): THREE.CanvasTexture {
    const w = 128;
    const h = 192;
    const [canvas, ctx] = makeCanvas(w, h);

    ctx.fillStyle = '#0d56a6';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 10);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(7, 7, w - 14, h - 14, 6);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(62, 46, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(58, 96, 23, 0.2 * Math.PI, 1.45 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(60, 58);
    ctx.lineTo(62, 86);
    ctx.lineTo(86, 86);
    ctx.lineTo(95, 114);
    ctx.stroke();

    // Left arrow pointing toward West ADA Ramp
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('← RAMP', w * 0.5, 156);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return this.track(tex);
  }

  dispose(): void {
    for (const t of this.disposables) {
      t.dispose();
    }
    this.disposables.length = 0;
  }
}
