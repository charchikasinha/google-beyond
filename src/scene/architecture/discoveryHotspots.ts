import * as THREE from 'three';
import type {
  Hotspot,
  HotspotCategory,
  Interactable,
  SceneModuleContext,
  Vec3Tuple,
} from '../../types/world';
import { ARCHITECTURE_HOTSPOTS } from '../../data/siteContent';
import { CANOPY_EAVE_Y, TERRACE_Y, getGroundHeight } from '../siteLayout';
import { evaluateCanopyTopY } from './canopyMath';

export interface DiscoveryHotspotsResult {
  group: THREE.Group;
  hotspots: Hotspot[];
  interactables: Interactable[];
  setDiscoveryMode: (enabled: boolean) => void;
  update: (dt: number, elapsed: number, discoveryMode: boolean) => void;
  dispose: () => void;
}

const CATEGORY_COLORS: Record<HotspotCategory, string> = {
  solar: '#FBBC04',
  structure: '#4285F4',
  water: '#06B6D4',
  energy: '#EA4335',
  ecology: '#34A853',
  community: '#6366F1',
};

const CATEGORY_BADGES: Record<HotspotCategory, string> = {
  solar: 'SOLAR BIPV',
  structure: 'ARCHITECTURE',
  water: 'WATER STEWARDSHIP',
  energy: 'ALL-ELECTRIC',
  ecology: 'NATIVE ECOLOGY',
  community: 'LIVING BUILDING',
};

function createBeaconPillTexture(
  title: string,
  badge: string,
  statText: string,
  accentHex: string,
): THREE.CanvasTexture {
  const w = 512;
  const h = 148;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create 2D context for architecture discovery beacon label');
  }

  // Rounded dark-glass architectural pill
  const r = 34;
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(r + 6, 8);
  ctx.lineTo(w - r - 6, 8);
  ctx.quadraticCurveTo(w - 6, 8, w - 6, r + 8);
  ctx.lineTo(w - 6, h - r - 8);
  ctx.quadraticCurveTo(w - 6, h - 8, w - r - 6, h - 8);
  ctx.lineTo(r + 6, h - 8);
  ctx.quadraticCurveTo(6, h - 8, 6, h - r - 8);
  ctx.lineTo(6, r + 8);
  ctx.quadraticCurveTo(6, 8, r + 6, 8);
  ctx.closePath();

  ctx.fillStyle = 'rgba(20, 24, 31, 0.88)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Left glowing category dot
  ctx.beginPath();
  ctx.arc(38, h * 0.5, 11, 0, Math.PI * 2);
  ctx.fillStyle = accentHex;
  ctx.fill();

  // Category eyebrow badge
  ctx.fillStyle = accentHex;
  ctx.font = '700 18px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, 64, 40);

  // Main title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 26px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  const trimmedTitle = title.length > 30 ? `${title.slice(0, 29)}…` : title;
  ctx.fillText(trimmedTitle, 64, 78);

  // Key highlight stat
  if (statText) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
    ctx.font = '500 19px Inter, system-ui, sans-serif';
    ctx.fillText(statText, 64, 114);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Adjusts hotspot anchor position cleanly against our exact v3 architectural geometry
 * (`CANOPY_EAVE_Y = 13.4`, `TERRACE_Y = 0.96`) so high roof beacons float gracefully above
 * the dragonscale roof shell (never buried inside), V-column mast beacons sit cleanly in
 * front of the white V-strut fork, and terrace/interior beacons account for `getGroundHeight`.
 */
function resolveBeaconAnchor(hs: Hotspot): { pos: Vec3Tuple; isHighRoof: boolean; plumbLen: number } {
  const [x, y, z] = hs.position;
  const groundY = getGroundHeight(x, z);

  if (hs.id === 'arch-dragonscale' || hs.id === 'arch-smiles' || hs.area === 'canopy-overlook') {
    const roofY = Math.max(CANOPY_EAVE_Y, evaluateCanopyTopY(x, z));
    const hoverY = Math.max(y, roofY + 2.4);
    return { pos: [x, hoverY, z], isHighRoof: true, plumbLen: hoverY - roofY };
  }

  if (hs.id === 'arch-timber-masts') {
    // Sit cleanly in front of angled white V-column mast-s2 (-9.8, TERRACE_Y, 11)
    const mastBeaconY = Math.max(TERRACE_Y + 4.9, y);
    return {
      pos: [x, mastBeaconY, z + 1.45],
      isHighRoof: false,
      plumbLen: Math.min(2.6, Math.max(1.2, mastBeaconY - TERRACE_Y - 1.2)),
    };
  }

  const elevatedY = Math.max(groundY + 1.6, y);
  return {
    pos: [x, elevatedY, z],
    isHighRoof: false,
    plumbLen: Math.min(2.2, Math.max(0.85, elevatedY - groundY - 0.45)),
  };
}

interface AnimatedBeacon {
  root: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  pulseHalo: THREE.Mesh;
  pulseMat: THREE.MeshBasicMaterial;
  baseY: number;
  phase: number;
  baseScale: number;
}

/**
 * Creates glowing, refined floating Architectural Discovery Beacons for all 8
 * Gradient Canopy engineering & sustainability features. Toggled cleanly via
 * `state.discoveryMode` and registered as clickable `'hotspot'` `Interactable`s.
 */
export function buildArchitecturalDiscoveryHotspots(
  ctx: SceneModuleContext,
): DiscoveryHotspotsResult {
  const group = new THREE.Group();
  group.name = 'architecture-discovery-hotspots';
  const disposables: Array<{ dispose: () => void }> = [];

  const hotspots: Hotspot[] = ARCHITECTURE_HOTSPOTS.map((hs) => ({
    ...hs,
    position: [...hs.position] as Vec3Tuple,
  }));
  const interactables: Interactable[] = [];
  const beacons: AnimatedBeacon[] = [];

  // Shared beacon primitive geometries
  const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
  const ringAGeo = new THREE.TorusGeometry(0.68, 0.032, 10, 32);
  const ringBGeo = new THREE.TorusGeometry(0.86, 0.022, 8, 32);
  const pulseGeo = new THREE.RingGeometry(0.66, 0.82, 32);
  pulseGeo.rotateX(-Math.PI * 0.5);
  const hitSphereGeo = new THREE.SphereGeometry(1.15, 10, 10);
  const hitSphereMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(coreGeo, ringAGeo, ringBGeo, pulseGeo, hitSphereGeo, hitSphereMat);

  hotspots.forEach((hs, idx) => {
    const accentHex = CATEGORY_COLORS[hs.category] ?? '#4285F4';
    const badge = CATEGORY_BADGES[hs.category] ?? 'ARCHITECTURE';
    const { pos, isHighRoof, plumbLen } = resolveBeaconAnchor(hs);
    const scaleFactor = isHighRoof ? 1.55 : 0.92;

    // Update hotspot position to match exact placed beacon coordinate
    hs.position = [pos[0], pos[1], pos[2]];

    const beaconRoot = new THREE.Group();
    beaconRoot.name = `hotspot-beacon-${hs.id}`;
    beaconRoot.position.set(pos[0], pos[1], pos[2]);

    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.35,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.85,
    });
    const pulseMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const plumbMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    disposables.push(coreMat, ringMat, pulseMat, plumbMat);

    // 1. Luminous crystal diamond core
    const core = new THREE.Mesh(coreGeo, coreMat);
    beaconRoot.add(core);

    // 2. Twin precision counter-rotating orbital rings
    const ringA = new THREE.Mesh(ringAGeo, ringMat);
    ringA.rotation.x = Math.PI * 0.32;
    beaconRoot.add(ringA);

    const ringB = new THREE.Mesh(ringBGeo, ringMat);
    ringB.rotation.x = -Math.PI * 0.25;
    ringB.rotation.y = Math.PI * 0.4;
    beaconRoot.add(ringB);

    // 3. Breathing horizontal pulse ring
    const pulseHalo = new THREE.Mesh(pulseGeo, pulseMat);
    pulseHalo.position.y = -0.35;
    beaconRoot.add(pulseHalo);

    // 4. Delicate vertical plumb anchor beam connecting beacon to architectural element
    const plumbGeo = new THREE.CylinderGeometry(0.022, 0.022, plumbLen / scaleFactor, 8);
    disposables.push(plumbGeo);
    const plumb = new THREE.Mesh(plumbGeo, plumbMat);
    plumb.position.y = -(plumbLen / scaleFactor) * 0.5 - 0.32;
    beaconRoot.add(plumb);

    // 5. Crisp floating Material-3 glass pill sprite label
    const firstStat = hs.stats[0] ? `${hs.stats[0].label}: ${hs.stats[0].value}` : '';
    const pillTex = createBeaconPillTexture(hs.title, badge, firstStat, accentHex);
    const spriteMat = new THREE.SpriteMaterial({
      map: pillTex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    disposables.push(pillTex, spriteMat);
    const labelSprite = new THREE.Sprite(spriteMat);
    labelSprite.position.set(0, 1.38, 0);
    labelSprite.scale.set(4.1, 1.18, 1);
    beaconRoot.add(labelSprite);

    // 6. Invisible generous raycast target so clicking from plaza or orbit feels effortless
    const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
    beaconRoot.add(hitMesh);

    const enabledInit = ctx.getDiscoveryMode();
    beaconRoot.visible = enabledInit;
    beaconRoot.scale.setScalar(enabledInit ? scaleFactor : 0.001);
    group.add(beaconRoot);

    beacons.push({
      root: beaconRoot,
      core,
      ringA,
      ringB,
      pulseHalo,
      pulseMat,
      baseY: pos[1],
      phase: idx * 0.85,
      baseScale: scaleFactor,
    });

    interactables.push({
      id: hs.id,
      kind: 'hotspot',
      label: hs.title,
      subtitle: badge,
      promptText: `Inspect ${hs.title}`,
      zone: hs.area,
      position: [pos[0], pos[1], pos[2]],
      mesh: beaconRoot,
      radius: isHighRoof ? 125 : 58,
      modalType: 'architecture-hotspot',
      payloadId: hs.id,
    });
  });

  let targetActive = ctx.getDiscoveryMode();
  let revealProgress = targetActive ? 1 : 0;

  function setDiscoveryMode(enabled: boolean): void {
    targetActive = enabled;
    if (enabled) {
      group.visible = true;
      for (let i = 0; i < beacons.length; i++) {
        beacons[i].root.visible = true;
      }
    }
  }

  function update(dt: number, elapsed: number, discoveryMode: boolean): void {
    if (discoveryMode !== targetActive) {
      setDiscoveryMode(discoveryMode);
    }

    const goal = targetActive ? 1 : 0;
    const step = Math.min(1, 1 - Math.exp(-Math.max(0.001, dt) * 7.5));
    revealProgress += (goal - revealProgress) * step;

    if (!targetActive && revealProgress < 0.015) {
      revealProgress = 0;
      if (group.visible) {
        group.visible = false;
        for (let i = 0; i < beacons.length; i++) {
          beacons[i].root.visible = false;
        }
      }
      return;
    }

    group.visible = true;
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      b.root.visible = true;

      // Gentle vertical hover bobbing & smooth scale-in reveal
      const bob = Math.sin(elapsed * 2.1 + b.phase) * 0.22;
      b.root.position.y = b.baseY + bob;
      b.root.scale.setScalar(Math.max(0.001, b.baseScale * revealProgress));

      // Sleek continuous crystal & orbital ring motion
      b.core.rotation.y = elapsed * 1.15 + b.phase;
      b.ringA.rotation.z = elapsed * 0.9 + b.phase;
      b.ringB.rotation.y = -elapsed * 0.72 + b.phase;

      // Subtle breathing pulse halo
      const pulsePhase = (elapsed * 0.65 + b.phase * 0.3) % 1;
      const haloScale = 0.85 + pulsePhase * 1.15;
      b.pulseHalo.scale.setScalar(haloScale);
      b.pulseMat.opacity = (1 - pulsePhase) * 0.55 * revealProgress;
    }
  }

  group.visible = targetActive;

  return {
    group,
    hotspots,
    interactables,
    setDiscoveryMode,
    update,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      group.clear();
    },
  };
}
