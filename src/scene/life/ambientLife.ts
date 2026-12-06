import * as THREE from 'three';
import type { GraphicsQuality, TimeOfDay } from '../../types/world';

interface BirdAgent {
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  swoopAmp: number;
  angularSpeed: number;
  phase: number;
  figure8Ratio: number;
  scale: number;
  flapSeed: number;
  direction: 1 | -1;
}

interface ButterflyAgent {
  anchorX: number;
  anchorZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
  flapSpeed: number;
  scale: number;
}

const MOTE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    vec3 p = position;
    // Gentle lazy California Bay breeze drift
    float t = uTime * aSpeed + aPhase;
    p.x += sin(t * 0.73 + p.z * 0.12) * 1.85 + cos(t * 0.31) * 0.9;
    p.y += sin(t * 0.91 + p.x * 0.15) * 0.65;
    p.z += cos(t * 0.62 - p.x * 0.11) * 1.65;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    float dist = max(1.0, -mvPosition.z);

    // Gentle sunlit twinkle + smooth near/far distance fade
    float shimmer = 0.52 + 0.48 * sin(uTime * 1.9 + aPhase * 3.7);
    float distFade = smoothstep(58.0, 14.0, dist) * smoothstep(1.2, 4.0, dist);
    vAlpha = shimmer * distFade;

    gl_PointSize = clamp((aSize * uPixelRatio * 48.0) / dist, 1.5, 11.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const MOTE_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform vec3 uColor;
  uniform float uOpacity;

  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float r = length(uv);
    if (r > 0.5) discard;
    float soft = pow(max(0.0, 1.0 - r * 2.0), 2.1);
    float alpha = soft * vAlpha * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

function createBirdWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  // Swept graceful gull wing attached at shoulder (x = 0)
  const s = side;
  const vertices = new Float32Array([
    // Inner wing panel (root -> elbow)
    0.0, 0.0, 0.12,
    s * 0.42, 0.04, 0.08,
    0.0, 0.0, -0.11,

    0.0, 0.0, -0.11,
    s * 0.42, 0.04, 0.08,
    s * 0.38, 0.02, -0.09,

    // Outer swept wingtip panel (elbow -> tapered tip)
    s * 0.42, 0.04, 0.08,
    s * 0.86, -0.02, -0.08,
    s * 0.38, 0.02, -0.09,

    s * 0.38, 0.02, -0.09,
    s * 0.86, -0.02, -0.08,
    s * 0.74, -0.03, -0.16,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

function createButterflyWingGeometry(side: -1 | 1): THREE.BufferGeometry {
  const s = side;
  const vertices = new Float32Array([
    // Forewing
    0, 0, 0.01,
    s * 0.068, 0.012, 0.045,
    s * 0.056, 0.004, -0.008,
    // Hindwing
    0, 0, 0.005,
    s * 0.052, 0.002, -0.008,
    s * 0.034, -0.004, -0.052,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface AmbientLifeHandle {
  group: THREE.Group;
  setQuality(quality: GraphicsQuality): void;
  update(dt: number, elapsed: number, timeOfDay: TimeOfDay): void;
  dispose(): void;
}

/**
 * Builds flocking California birds soaring above Gradient Canopy, sunlit pollen
 * & golden dust motes drifting across the plaza, and native Monarch butterflies
 * fluttering above the pollinator gardens — all instanced/GPU-animated with
 * zero per-frame allocations.
 */
export function createAmbientLife(): AmbientLifeHandle {
  const group = new THREE.Group();
  group.name = 'campus-ambient-life';

  const rng = mulberry32(9404308);

  // =========================================================================
  // 1. 16 GRACEFUL FLOCKING CALIFORNIA BIRDS (3 InstancedMeshes total)
  // =========================================================================
  const birdCount = 16;
  const birds: BirdAgent[] = [];

  for (let i = 0; i < birdCount; i++) {
    const isPlazaSwooper = i >= 12;
    birds.push({
      centerX: isPlazaSwooper ? (rng() - 0.5) * 28 : (rng() - 0.5) * 32,
      centerZ: isPlazaSwooper ? 28 + (rng() - 0.5) * 14 : -6 + (rng() - 0.5) * 24,
      radiusX: isPlazaSwooper ? 20 + rng() * 14 : 30 + rng() * 34,
      radiusZ: isPlazaSwooper ? 13 + rng() * 9 : 24 + rng() * 28,
      baseY: isPlazaSwooper ? 16.5 + rng() * 5.0 : 30.5 + rng() * 15.5,
      swoopAmp: isPlazaSwooper ? 3.2 + rng() * 1.4 : 2.2 + rng() * 2.4,
      angularSpeed: (isPlazaSwooper ? 0.24 : 0.14) + rng() * 0.11,
      phase: rng() * Math.PI * 2,
      figure8Ratio: i % 3 === 0 ? 2 : 1,
      scale: isPlazaSwooper ? 0.72 + rng() * 0.18 : 0.85 + rng() * 0.34,
      flapSeed: rng() * 100,
      direction: i % 2 === 0 ? 1 : -1,
    });
  }

  const birdBodyGeo = new THREE.ConeGeometry(0.085, 0.56, 6);
  birdBodyGeo.rotateX(Math.PI / 2); // nose toward +Z
  const leftWingGeo = createBirdWingGeometry(-1);
  const rightWingGeo = createBirdWingGeometry(1);

  const birdBodyMat = new THREE.MeshStandardMaterial({
    color: '#eceff3',
    roughness: 0.72,
    metalness: 0.04,
  });
  const birdWingMat = new THREE.MeshStandardMaterial({
    color: '#d8dee6',
    roughness: 0.76,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const birdBodyMesh = new THREE.InstancedMesh(birdBodyGeo, birdBodyMat, birdCount);
  const birdLeftWingMesh = new THREE.InstancedMesh(leftWingGeo, birdWingMat, birdCount);
  const birdRightWingMesh = new THREE.InstancedMesh(rightWingGeo, birdWingMat, birdCount);
  birdBodyMesh.frustumCulled = false;
  birdLeftWingMesh.frustumCulled = false;
  birdRightWingMesh.frustumCulled = false;
  birdBodyMesh.castShadow = false;

  // Natural California coastal bird plumage variety (gull pearl-white, soft slate, warm hawk taupe)
  const plumagePalette = ['#f2f4f7', '#dfe5ec', '#c9d1dc', '#b8afa4', '#e8e4dc'];
  const tmpCol = new THREE.Color();
  for (let i = 0; i < birdCount; i++) {
    tmpCol.set(plumagePalette[i % plumagePalette.length]);
    birdBodyMesh.setColorAt(i, tmpCol);
    tmpCol.offsetHSL(0, 0, -0.05);
    birdLeftWingMesh.setColorAt(i, tmpCol);
    birdRightWingMesh.setColorAt(i, tmpCol);
  }
  if (birdBodyMesh.instanceColor) birdBodyMesh.instanceColor.needsUpdate = true;
  if (birdLeftWingMesh.instanceColor) birdLeftWingMesh.instanceColor.needsUpdate = true;
  if (birdRightWingMesh.instanceColor) birdRightWingMesh.instanceColor.needsUpdate = true;

  group.add(birdBodyMesh, birdLeftWingMesh, birdRightWingMesh);

  // =========================================================================
  // 2. 10 NATIVE CALIFORNIA MONARCH BUTTERFLIES (Pollinator Gardens)
  // =========================================================================
  const butterflyCount = 10;
  const butterflies: ButterflyAgent[] = [
    { anchorX: -40, anchorZ: 48, baseY: 1.35, radius: 3.8, speed: 0.85, phase: 0.3, flapSpeed: 13.5, scale: 1.0 },
    { anchorX: -28, anchorZ: 51, baseY: 1.2, radius: 3.2, speed: 0.92, phase: 1.7, flapSpeed: 14.2, scale: 0.95 },
    { anchorX: -12, anchorZ: 52, baseY: 1.45, radius: 4.1, speed: 0.78, phase: 2.9, flapSpeed: 12.8, scale: 1.05 },
    { anchorX: 10, anchorZ: 52, baseY: 1.3, radius: 3.6, speed: 0.88, phase: 4.1, flapSpeed: 13.9, scale: 0.92 },
    { anchorX: 28, anchorZ: 50, baseY: 1.5, radius: 3.9, speed: 0.81, phase: 5.2, flapSpeed: 13.1, scale: 1.0 },
    { anchorX: 44, anchorZ: 46, baseY: 1.4, radius: 3.4, speed: 0.95, phase: 0.9, flapSpeed: 14.5, scale: 0.98 },
    { anchorX: 48, anchorZ: 28, baseY: 1.55, radius: 3.5, speed: 0.84, phase: 2.2, flapSpeed: 13.3, scale: 1.02 },
    { anchorX: -48, anchorZ: 30, baseY: 1.4, radius: 3.5, speed: 0.9, phase: 3.6, flapSpeed: 14.0, scale: 0.94 },
    { anchorX: 22, anchorZ: 36, baseY: 1.65, radius: 3.1, speed: 0.86, phase: 4.8, flapSpeed: 13.7, scale: 0.9 },
    { anchorX: -22, anchorZ: 34, baseY: 1.5, radius: 3.2, speed: 0.79, phase: 5.8, flapSpeed: 12.9, scale: 0.96 },
  ];

  const bLeftGeo = createButterflyWingGeometry(-1);
  const bRightGeo = createButterflyWingGeometry(1);
  const monarchMat = new THREE.MeshStandardMaterial({
    color: '#f27d16',
    emissive: '#3d1900',
    emissiveIntensity: 0.25,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  const butterflyLeftMesh = new THREE.InstancedMesh(bLeftGeo, monarchMat, butterflyCount);
  const butterflyRightMesh = new THREE.InstancedMesh(bRightGeo, monarchMat, butterflyCount);
  butterflyLeftMesh.frustumCulled = false;
  butterflyRightMesh.frustumCulled = false;

  // Monarch orange & subtle golden-yellow native swallowtail variety
  const butterflyPalette = ['#f27a18', '#f58c24', '#e86e14', '#f2b82e', '#f27a18'];
  for (let i = 0; i < butterflyCount; i++) {
    tmpCol.set(butterflyPalette[i % butterflyPalette.length]);
    butterflyLeftMesh.setColorAt(i, tmpCol);
    butterflyRightMesh.setColorAt(i, tmpCol);
  }
  if (butterflyLeftMesh.instanceColor) butterflyLeftMesh.instanceColor.needsUpdate = true;
  if (butterflyRightMesh.instanceColor) butterflyRightMesh.instanceColor.needsUpdate = true;
  group.add(butterflyLeftMesh, butterflyRightMesh);

  // =========================================================================
  // 3. SUNLIT POLLEN & GOLDEN DUST MOTES (GPU Shader Points)
  // =========================================================================
  const maxMotes = 240;
  const motePositions = new Float32Array(maxMotes * 3);
  const moteSizes = new Float32Array(maxMotes);
  const motePhases = new Float32Array(maxMotes);
  const moteSpeeds = new Float32Array(maxMotes);

  for (let i = 0; i < maxMotes; i++) {
    motePositions[i * 3] = (rng() - 0.5) * 102;
    motePositions[i * 3 + 1] = 0.7 + rng() * 10.5;
    motePositions[i * 3 + 2] = 4 + rng() * 52;
    moteSizes[i] = 0.65 + rng() * 1.15;
    motePhases[i] = rng() * Math.PI * 2;
    moteSpeeds[i] = 0.25 + rng() * 0.4;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(moteSizes, 1));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(motePhases, 1));
  moteGeo.setAttribute('aSpeed', new THREE.BufferAttribute(moteSpeeds, 1));

  const moteUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uColor: { value: new THREE.Color('#fff1cc') },
    uOpacity: { value: 0.46 },
  };

  const moteMat = new THREE.ShaderMaterial({
    vertexShader: MOTE_VERTEX_SHADER,
    fragmentShader: MOTE_FRAGMENT_SHADER,
    uniforms: moteUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  motes.name = 'sunlit-pollen-motes';
  motes.frustumCulled = false;
  group.add(motes);

  // Pre-allocated scratch math objects (zero allocations per frame)
  const _pos = new THREE.Vector3();
  const _nextPos = new THREE.Vector3();
  const _fwd = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);
  const _basis = new THREE.Matrix4();
  const _bodyMat = new THREE.Matrix4();
  const _wingRot = new THREE.Matrix4();
  const _wingMat = new THREE.Matrix4();
  const _scaleVec = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _rollQuat = new THREE.Quaternion();
  const _targetMoteColor = new THREE.Color();

  let qualityScale = 1.0;

  function evalBirdPos(bird: BirdAgent, t: number, out: THREE.Vector3): void {
    const theta = bird.phase + t * bird.angularSpeed * bird.direction;
    const x = bird.centerX + Math.cos(theta) * bird.radiusX;
    const z = bird.centerZ + Math.sin(theta * bird.figure8Ratio) * bird.radiusZ;
    const y = bird.baseY + Math.sin(theta * 1.5 + bird.flapSeed) * bird.swoopAmp;
    out.set(x, y, z);
  }

  const setQuality = (quality: GraphicsQuality) => {
    if (quality === 'low') {
      qualityScale = 0.45;
      moteGeo.setDrawRange(0, 72);
    } else if (quality === 'medium') {
      qualityScale = 0.75;
      moteGeo.setDrawRange(0, 150);
    } else {
      qualityScale = 1.0;
      moteGeo.setDrawRange(0, maxMotes);
    }
  };

  const update = (dt: number, elapsed: number, timeOfDay: TimeOfDay) => {
    // 1. Update birds
    const activeBirds =
      timeOfDay === 'night'
        ? Math.max(2, Math.round(3 * qualityScale))
        : Math.max(4, Math.round(birdCount * qualityScale));
    birdBodyMesh.count = activeBirds;
    birdLeftWingMesh.count = activeBirds;
    birdRightWingMesh.count = activeBirds;

    const dtProbe = 0.08;
    for (let i = 0; i < activeBirds; i++) {
      const bird = birds[i];
      evalBirdPos(bird, elapsed, _pos);
      evalBirdPos(bird, elapsed + dtProbe, _nextPos);

      _fwd.subVectors(_nextPos, _pos).normalize();
      _right.crossVectors(_worldUp, _fwd);
      if (_right.lengthSq() < 0.0001) {
        _right.set(1, 0, 0);
      } else {
        _right.normalize();
      }
      _up.crossVectors(_fwd, _right).normalize();

      // Bank angle into turn
      const turnBank = Math.sin(bird.phase + elapsed * bird.angularSpeed * bird.direction) * 0.28 * bird.direction;
      _basis.makeBasis(_right, _up, _fwd);
      _quat.setFromRotationMatrix(_basis);
      _rollQuat.setFromAxisAngle(_fwd, turnBank);
      _quat.premultiply(_rollQuat);

      _scaleVec.setScalar(bird.scale);
      _bodyMat.compose(_pos, _quat, _scaleVec);
      birdBodyMesh.setMatrixAt(i, _bodyMat);

      // Authentic flap-burst & thermal-glide cycle
      const cycle = Math.sin(elapsed * 0.62 + bird.flapSeed);
      const isFlapping = THREE.MathUtils.smoothstep(cycle, -0.15, 0.35);
      const flapAngle = isFlapping * Math.sin(elapsed * 7.8 + bird.flapSeed * 3.1) * 0.52 + (1 - isFlapping) * 0.09;

      // Left wing (-X side): positive Z rotation lifts left tip down, negative lifts up
      _wingRot.makeRotationZ(-flapAngle);
      _wingMat.multiplyMatrices(_bodyMat, _wingRot);
      birdLeftWingMesh.setMatrixAt(i, _wingMat);

      // Right wing (+X side)
      _wingRot.makeRotationZ(flapAngle);
      _wingMat.multiplyMatrices(_bodyMat, _wingRot);
      birdRightWingMesh.setMatrixAt(i, _wingMat);
    }

    birdBodyMesh.instanceMatrix.needsUpdate = true;
    birdLeftWingMesh.instanceMatrix.needsUpdate = true;
    birdRightWingMesh.instanceMatrix.needsUpdate = true;

    // 2. Update Monarch butterflies (active in daytime & golden hour; resting at sunset/night)
    const activeButterflies =
      timeOfDay === 'night' || timeOfDay === 'sunset'
        ? 0
        : Math.max(3, Math.round(butterflyCount * qualityScale));
    butterflyLeftMesh.count = activeButterflies;
    butterflyRightMesh.count = activeButterflies;

    for (let i = 0; i < activeButterflies; i++) {
      const b = butterflies[i];
      const t = elapsed * b.speed + b.phase;
      const x = b.anchorX + Math.sin(t) * b.radius;
      const z = b.anchorZ + Math.sin(t * 2.0) * (b.radius * 0.55);
      const y = b.baseY + Math.sin(t * 3.1) * 0.38;

      const nx = b.anchorX + Math.sin(t + 0.08) * b.radius;
      const nz = b.anchorZ + Math.sin((t + 0.08) * 2.0) * (b.radius * 0.55);
      const ny = b.baseY + Math.sin((t + 0.08) * 3.1) * 0.38;

      _pos.set(x, y, z);
      _fwd.set(nx - x, ny - y, nz - z).normalize();
      _right.crossVectors(_worldUp, _fwd);
      if (_right.lengthSq() < 0.0001) _right.set(1, 0, 0);
      else _right.normalize();
      _up.crossVectors(_fwd, _right).normalize();

      _basis.makeBasis(_right, _up, _fwd);
      _quat.setFromRotationMatrix(_basis);
      _scaleVec.setScalar(b.scale);
      _bodyMat.compose(_pos, _quat, _scaleVec);

      const flutter = Math.sin(elapsed * b.flapSpeed + b.phase * 5.0) * 0.92 + 0.15;
      _wingRot.makeRotationZ(-flutter);
      _wingMat.multiplyMatrices(_bodyMat, _wingRot);
      butterflyLeftMesh.setMatrixAt(i, _wingMat);

      _wingRot.makeRotationZ(flutter);
      _wingMat.multiplyMatrices(_bodyMat, _wingRot);
      butterflyRightMesh.setMatrixAt(i, _wingMat);
    }

    if (activeButterflies > 0) {
      butterflyLeftMesh.instanceMatrix.needsUpdate = true;
      butterflyRightMesh.instanceMatrix.needsUpdate = true;
    }

    // 3. Update sunlit pollen / golden dust motes
    moteUniforms.uTime.value = elapsed;
    let targetOpacity = 0.44;
    if (timeOfDay === 'golden-hour') {
      _targetMoteColor.set('#ffd27d');
      targetOpacity = 0.68;
    } else if (timeOfDay === 'sunset') {
      _targetMoteColor.set('#ffa370');
      targetOpacity = 0.45;
    } else if (timeOfDay === 'night') {
      _targetMoteColor.set('#ffe2a6');
      targetOpacity = 0.24;
    } else if (timeOfDay === 'morning') {
      _targetMoteColor.set('#fff3d4');
      targetOpacity = 0.48;
    } else {
      _targetMoteColor.set('#fff6dc');
      targetOpacity = 0.42;
    }
    const alpha = 1 - Math.exp(-Math.max(0.001, dt) * 3.0);
    moteUniforms.uColor.value.lerp(_targetMoteColor, alpha);
    moteUniforms.uOpacity.value = THREE.MathUtils.lerp(moteUniforms.uOpacity.value, targetOpacity, alpha);
  };

  setQuality('high');
  update(0.016, 0, 'afternoon');

  return {
    group,
    setQuality,
    update,
    dispose() {
      birdBodyGeo.dispose();
      leftWingGeo.dispose();
      rightWingGeo.dispose();
      birdBodyMat.dispose();
      birdWingMat.dispose();
      bLeftGeo.dispose();
      bRightGeo.dispose();
      monarchMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      group.clear();
    },
  };
}
