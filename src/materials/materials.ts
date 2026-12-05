import * as THREE from 'three';

type TextureKey =
  | 'oakWood'
  | 'terrazzo'
  | 'dragonscale'
  | 'stonePavers'
  | 'grass'
  | 'bark'
  | 'brushedAluminum'
  | 'concrete'
  | 'asphalt';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for procedural texture');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic PRNG so procedural textures look consistent across reloads.
 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getProceduralTexture(
  key: TextureKey,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const cacheId = `${key}:${repeatX}:${repeatY}`;
  const cached = textureCache.get(cacheId);
  if (cached) return cached;

  const size = 512;
  const [canvas, ctx] = createCanvas(size);
  const rand = mulberry32(
    key.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17)
  );

  switch (key) {
    case 'oakWood': {
      ctx.fillStyle = '#c89e6e';
      ctx.fillRect(0, 0, size, size);
      // Warm oak planks and organic grain streaks
      const plankCount = 8;
      const plankH = size / plankCount;
      for (let p = 0; p < plankCount; p++) {
        const y0 = p * plankH;
        const toneShift = (rand() - 0.5) * 18;
        ctx.fillStyle = `rgb(${200 + toneShift}, ${158 + toneShift * 0.8}, ${110 + toneShift * 0.6})`;
        ctx.fillRect(0, y0, size, plankH);

        for (let i = 0; i < 42; i++) {
          const gy = y0 + rand() * plankH;
          ctx.strokeStyle = `rgba(110, 74, 42, ${0.07 + rand() * 0.14})`;
          ctx.lineWidth = 0.8 + rand() * 1.8;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(
            size * 0.33,
            gy + (rand() - 0.5) * 4,
            size * 0.66,
            gy + (rand() - 0.5) * 4,
            size,
            gy
          );
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(72, 48, 28, 0.28)';
        ctx.fillRect(0, y0, size, 1.5);
      }
      break;
    }

    case 'terrazzo': {
      ctx.fillStyle = '#e7e4dc';
      ctx.fillRect(0, 0, size, size);
      // Subtle mineral speckles
      const palette = ['#c9c2b6', '#a89f91', '#d8b98a', '#7c848c', '#f5f3ee', '#b59a7a'];
      for (let i = 0; i < 950; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 1.2 + rand() * 4.2;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.globalAlpha = 0.45 + rand() * 0.45;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * (0.5 + rand() * 0.7), rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Subtle expansion joint grid
      ctx.strokeStyle = 'rgba(130, 125, 118, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, size - 2, size - 2);
      break;
    }

    case 'dragonscale': {
      // Iconic Gradient Canopy solar-shingle dragonscale pattern
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(0, 0, size, size);
      const rows = 8;
      const cols = 6;
      const cellW = size / cols;
      const cellH = size / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cellW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cellW + offset;
          const y = r * cellH;
          // Brushed silver-blue photovoltaic shingle gradient
          const grad = ctx.createLinearGradient(x, y, x, y + cellH);
          grad.addColorStop(0, '#eef2f6');
          grad.addColorStop(0.28, '#9aa8b8');
          grad.addColorStop(0.75, '#46586b');
          grad.addColorStop(1, '#263442');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, cellW - 4, cellH - 4, 4);
          ctx.fill();

          // Photovoltaic cell grid lines
          ctx.strokeStyle = 'rgba(215, 232, 248, 0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + cellW * 0.5, y + 4);
          ctx.lineTo(x + cellW * 0.5, y + cellH - 4);
          ctx.stroke();

          // Clerestory daylight highlight strip at shingle edge
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(x + 4, y + 3, cellW - 8, 2.5);
        }
      }
      break;
    }

    case 'stonePavers': {
      ctx.fillStyle = '#d4cfc4';
      ctx.fillRect(0, 0, size, size);
      const rows = 6;
      const cols = 3;
      const w = size / cols;
      const h = size / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (w * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * w + offset;
          const y = r * h;
          const shade = 205 + Math.floor((rand() - 0.5) * 24);
          ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
          ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
          // Stone grain
          for (let s = 0; s < 35; s++) {
            ctx.fillStyle = `rgba(95, 88, 78, ${rand() * 0.12})`;
            ctx.fillRect(x + 3 + rand() * (w - 6), y + 3 + rand() * (h - 6), 2, 2);
          }
        }
      }
      break;
    }

    case 'grass': {
      ctx.fillStyle = '#5c7f47';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 4000; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const g = 105 + Math.floor(rand() * 55);
        const r = Math.floor(g * 0.68);
        const b = Math.floor(g * 0.44);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
        ctx.fillRect(x, y, 2, 4 + rand() * 5);
      }
      break;
    }

    case 'bark': {
      ctx.fillStyle = '#5a4636';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 220; i++) {
        const x = rand() * size;
        const w = 2 + rand() * 8;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(42, 31, 22, 0.45)' : 'rgba(116, 94, 72, 0.35)';
        ctx.fillRect(x, 0, w, size);
      }
      break;
    }

    case 'brushedAluminum': {
      ctx.fillStyle = '#cfd5dc';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 2) {
        const alpha = 0.04 + rand() * 0.08;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(80,90,105,${alpha})`;
        ctx.fillRect(0, y, size, 1);
      }
      break;
    }

    case 'concrete': {
      ctx.fillStyle = '#d9d8d4';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2400; i++) {
        const v = 185 + Math.floor((rand() - 0.5) * 38);
        ctx.fillStyle = `rgba(${v},${v},${v - 3},0.3)`;
        ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 4, 3 + rand() * 4);
      }
      break;
    }

    case 'asphalt': {
      ctx.fillStyle = '#383b40';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 6000; i++) {
        const v = 46 + Math.floor(rand() * 38);
        ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, ${0.35 + rand() * 0.45})`;
        ctx.fillRect(rand() * size, rand() * size, 1.5 + rand() * 2.5, 1.5 + rand() * 2.5);
      }
      // Subtle aggregate flecks
      for (let i = 0; i < 500; i++) {
        const v = 100 + Math.floor(rand() * 45);
        ctx.fillStyle = `rgba(${v}, ${v}, ${v + 4}, 0.28)`;
        ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
      }
      break;
    }
  }

  const tex = finalizeTexture(canvas, repeatX, repeatY, true);
  textureCache.set(cacheId, tex);
  return tex;
}

/**
 * Reusable PBR material builders for consistent visual harmony across all modules.
 */
export function createOakWoodMaterial(repeatX = 2, repeatY = 2): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('oakWood', repeatX, repeatY),
    roughness: 0.62,
    metalness: 0.04,
  });
}

export function createTerrazzoMaterial(repeatX = 10, repeatY = 10): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('terrazzo', repeatX, repeatY),
    roughness: 0.32,
    metalness: 0.06,
  });
}

export function createDragonscaleMaterial(repeatX = 12, repeatY = 8): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('dragonscale', repeatX, repeatY),
    roughness: 0.28,
    metalness: 0.68,
    side: THREE.DoubleSide,
  });
}

export function createStonePaverMaterial(repeatX = 14, repeatY = 10): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('stonePavers', repeatX, repeatY),
    roughness: 0.78,
    metalness: 0.02,
  });
}

export function createGlassFacadeMaterial(opacity = 0.28): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#d8ecf8',
    transparent: true,
    opacity,
    roughness: 0.08,
    metalness: 0.12,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    side: THREE.DoubleSide,
  });
}

export function createGrassMaterial(repeatX = 20, repeatY = 20): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('grass', repeatX, repeatY),
    roughness: 0.92,
    metalness: 0.0,
  });
}

export function createBarkMaterial(repeatX = 2, repeatY = 4): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('bark', repeatX, repeatY),
    roughness: 0.9,
    metalness: 0.0,
  });
}

export function createBrushedAluminumMaterial(repeatX = 2, repeatY = 2): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('brushedAluminum', repeatX, repeatY),
    roughness: 0.3,
    metalness: 0.82,
  });
}

export function createConcreteMaterial(repeatX = 6, repeatY = 6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('concrete', repeatX, repeatY),
    roughness: 0.75,
    metalness: 0.05,
  });
}

export function createAsphaltMaterial(repeatX = 16, repeatY = 3): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getProceduralTexture('asphalt', repeatX, repeatY),
    roughness: 0.88,
    metalness: 0.04,
  });
}
