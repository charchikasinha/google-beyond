import * as THREE from 'three';
import type { Interactable } from '../../types/world';
import { EASTER_EGGS, type EasterEggItem } from '../../data/siteContent';
import { getGroundHeight } from '../siteLayout';
import { useWorldStore } from '../../state/useWorldStore';

export interface EasterEggsBuildResult {
  group: THREE.Group;
  interactables: Interactable[];
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const GOOGLE_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'] as const;

interface EggRuntime {
  id: string;
  baseY: number;
  phase: number;
  root: THREE.Group;
  model: THREE.Group;
  haloRing: THREE.Mesh;
  propeller?: THREE.Object3D;
  wings?: [THREE.Object3D, THREE.Object3D];
  collected: boolean;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  active: boolean;
}

/** Builds a bespoke, charming miniature 3D sculpture for each of the 10 campus Easter eggs */
function buildEggSculpture(
  egg: EasterEggItem,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): { model: THREE.Group; propeller?: THREE.Object3D; wings?: [THREE.Object3D, THREE.Object3D] } {
  const model = new THREE.Group();

  const stdMat = (color: string, metalness = 0.25, roughness = 0.35, emissiveIntensity = 0.14) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity,
        metalness,
        roughness,
      }),
    );

  const gBlue = stdMat('#4285F4', 0.25, 0.32);
  const gRed = stdMat('#EA4335', 0.25, 0.32);
  const gYellow = stdMat('#FBBC05', 0.3, 0.3);
  const gGreen = stdMat('#34A853', 0.25, 0.32);
  const whiteMat = stdMat('#f8fafc', 0.15, 0.3, 0.08);
  const darkMat = stdMat('#1f2328', 0.35, 0.4, 0.04);

  switch (egg.id) {
    case 'egg-noogler-beanie': {
      // Classic 4-color Google Noogler propeller cap!
      const quadMats = [gBlue, gRed, gYellow, gGreen];
      for (let q = 0; q < 4; q++) {
        const dome = new THREE.Mesh(
          trackGeo(
            new THREE.SphereGeometry(
              0.24,
              12,
              10,
              q * Math.PI * 0.5,
              Math.PI * 0.5,
              0,
              Math.PI * 0.52,
            ),
          ),
          quadMats[q],
        );
        dome.castShadow = true;
        model.add(dome);
      }
      // Subtle rim band
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.022, 8, 24)), whiteMat);
      rim.rotation.x = Math.PI / 2;
      model.add(rim);

      // Spinning top propeller!
      const propGroup = new THREE.Group();
      propGroup.position.y = 0.28;
      const pin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.07, 8)), gYellow);
      pin.position.y = -0.03;
      propGroup.add(pin);
      const blade1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.014, 0.055)), gYellow);
      blade1.rotation.x = 0.18;
      propGroup.add(blade1);
      const blade2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.014, 0.26)), gRed);
      blade2.rotation.z = 0.18;
      propGroup.add(blade2);
      model.add(propGroup);
      return { model, propeller: propGroup };
    }

    case 'egg-mini-dino': {
      // Iconic 8-bit blocky Chrome T-Rex Dino figurine!
      const dinoMat = stdMat('#34A853', 0.18, 0.34, 0.18);
      const blocks: Array<[number, number, number, number, number, number]> = [
        // [w, h, d, x, y, z]
        [0.20, 0.14, 0.14, 0.06, 0.24, 0], // blocky snout & head
        [0.10, 0.10, 0.12, 0.01, 0.14, 0], // neck
        [0.16, 0.16, 0.14, -0.04, 0.04, 0], // torso
        [0.16, 0.09, 0.10, -0.17, 0.02, 0], // tail
        [0.09, 0.05, 0.06, -0.26, 0.07, 0], // tail tip
        [0.08, 0.035, 0.04, 0.07, 0.05, 0.06], // tiny dino arm L
        [0.08, 0.035, 0.04, 0.07, 0.05, -0.06], // tiny dino arm R
        [0.06, 0.12, 0.05, -0.07, -0.09, 0.045], // leg L
        [0.06, 0.12, 0.05, -0.01, -0.09, -0.045], // leg R
      ];
      for (const [w, h, d, x, y, z] of blocks) {
        const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), dinoMat);
        b.position.set(x, y, z);
        b.castShadow = true;
        model.add(b);
      }
      // Crisp white pixel eyes
      for (const ez of [-0.072, 0.072]) {
        const eye = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.01)), whiteMat);
        eye.position.set(0.08, 0.27, ez);
        model.add(eye);
      }
      return { model };
    }

    case 'egg-copper-penny': {
      // Gleaming oversized 160,001st U.S. Copper Penny!
      const copperMat = stdMat('#d97d42', 0.90, 0.22, 0.14);
      const coin = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.042, 28)),
        copperMat,
      );
      coin.rotation.x = Math.PI * 0.5;
      coin.castShadow = true;
      model.add(coin);
      const rim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.23, 0.02, 8, 28)),
        stdMat('#f2aa72', 0.92, 0.18, 0.16),
      );
      model.add(rim);
      const emblem = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.085, 0)),
        stdMat('#f5ba88', 0.92, 0.2, 0.16),
      );
      emblem.scale.set(0.8, 1.15, 0.42);
      model.add(emblem);
      return { model };
    }

    case 'egg-dichroic-prism': {
      // Iridescent triangular optical soap-bubble prism (nodding to Halo!)
      const prismMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#c084fc',
          emissive: new THREE.Color('#7c3aed'),
          emissiveIntensity: 0.28,
          iridescence: 1.0,
          iridescenceIOR: 1.68,
          iridescenceThicknessRange: [180, 620],
          clearcoat: 1.0,
          roughness: 0.08,
          metalness: 0.15,
          transparent: true,
          opacity: 0.92,
        }),
      );
      const prism = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.34, 3)), prismMat);
      prism.rotation.z = 0.32;
      prism.castShadow = true;
      model.add(prism);
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.014, 8, 24)), gBlue);
      ring.rotation.x = 0.8;
      model.add(ring);
      return { model };
    }

    case 'egg-go-stone': {
      // The 601st Go Stone: sleek lenticular black/white disc with 4 Google-color pips!
      const topHalf = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        whiteMat,
      );
      topHalf.scale.set(1, 0.48, 1);
      topHalf.castShadow = true;
      model.add(topHalf);

      const botHalf = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)),
        darkMat,
      );
      botHalf.scale.set(1, 0.48, 1);
      model.add(botHalf);

      const pipMats = [gBlue, gRed, gYellow, gGreen];
      pipMats.forEach((m, i) => {
        const a = (i / 4) * Math.PI * 2;
        const pip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), m);
        pip.position.set(Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23);
        model.add(pip);
      });
      model.rotation.x = 0.55;
      return { model };
    }

    case 'egg-gbike-bell': {
      // Charming miniature four-color Google GBike brass cruiser bell!
      const base = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.20, 0.21, 0.06, 20)),
        gBlue,
      );
      base.position.y = -0.06;
      model.add(base);

      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)),
        gYellow,
      );
      dome.position.y = -0.03;
      dome.castShadow = true;
      model.add(dome);

      const button = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 12)), gRed);
      button.position.y = 0.18;
      model.add(button);

      const striker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.035, 0.05)), gGreen);
      striker.position.set(0.20, -0.04, 0);
      striker.rotation.z = -0.25;
      model.add(striker);
      return { model };
    }

    case 'egg-dragonscale-tile': {
      // Shimmering silver prismatic Dragonscale BIPV solar roof sample tile!
      const silverMat = stdMat('#cbd5e1', 0.90, 0.18, 0.14);
      const pvMat = stdMat('#64748b', 0.82, 0.22, 0.16);
      // Rhomboidal dragonscale shingle
      const tile = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.035, 0.32)), silverMat);
      tile.rotation.y = Math.PI * 0.25;
      tile.rotation.x = 0.45;
      tile.castShadow = true;
      model.add(tile);

      const pvCell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.042, 0.26)), pvMat);
      pvCell.rotation.y = Math.PI * 0.25;
      pvCell.rotation.x = 0.45;
      model.add(pvCell);

      const accent = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.27, 0.012, 8, 4)), gBlue);
      accent.rotation.x = Math.PI * 0.5 + 0.45;
      model.add(accent);
      return { model };
    }

    case 'egg-monarch-pin': {
      // Articulated Monarch Butterfly field pin with gently fluttering wings!
      const orangeMat = stdMat('#f97316', 0.25, 0.32, 0.22);
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.028, 0.18, 6, 8)), darkMat);
      body.rotation.x = Math.PI * 0.35;
      model.add(body);

      const makeWing = (side: -1 | 1): THREE.Group => {
        const pivot = new THREE.Group();
        const upper = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.16, 12)), orangeMat);
        upper.scale.set(1.25, 0.9, 1);
        upper.position.set(side * 0.15, 0.06, 0);
        upper.material = orangeMat;
        upper.material.side = THREE.DoubleSide;
        pivot.add(upper);

        const lower = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.11, 10)), orangeMat);
        lower.position.set(side * 0.11, -0.07, 0);
        pivot.add(lower);

        const border = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.135, 0.162, 12)), darkMat);
        border.scale.set(1.25, 0.9, 1);
        border.position.set(side * 0.15, 0.06, 0.004);
        border.material.side = THREE.DoubleSide;
        pivot.add(border);

        return pivot;
      };

      const leftWing = makeWing(-1);
      const rightWing = makeWing(1);
      model.add(leftWing, rightWing);
      return { model, wings: [leftWing, rightWing] };
    }

    case 'egg-espresso-card': {
      // Cute Café @ Mountain View espresso cup + saucer + 4-dot Google punch card!
      const cup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.10, 0.20, 18)),
        whiteMat,
      );
      cup.position.y = 0.06;
      cup.castShadow = true;
      model.add(cup);

      const crema = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.125, 16)),
        stdMat('#78350f', 0.1, 0.4, 0.1),
      );
      crema.rotation.x = -Math.PI / 2;
      crema.position.y = 0.162;
      model.add(crema);

      const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.018, 8, 14)), whiteMat);
      handle.position.set(0.135, 0.07, 0);
      model.add(handle);

      const saucer = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.20, 0.15, 0.025, 20)),
        gYellow,
      );
      saucer.position.y = -0.045;
      model.add(saucer);

      const sleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.132, 0.114, 0.075, 18)),
        stdMat('#c89d72', 0.1, 0.7),
      );
      sleeve.position.y = 0.05;
      model.add(sleeve);
      return { model };
    }

    case 'egg-bugdroid-mini':
    default: {
      // Classic friendly #3DDC84 Android Bugdroid miniature figurine!
      const androidMat = stdMat('#3DDC84', 0.22, 0.30, 0.18);
      const body = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.20, 18)),
        androidMat,
      );
      body.position.y = -0.02;
      body.castShadow = true;
      model.add(body);

      const head = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.135, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        androidMat,
      );
      head.position.y = 0.095;
      head.castShadow = true;
      model.add(head);

      // Iconic twin antennas
      for (const side of [-1, 1]) {
        const ant = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6)),
          androidMat,
        );
        ant.position.set(side * 0.072, 0.23, 0);
        ant.rotation.z = -side * 0.45;
        model.add(ant);

        // White gleaming eyes
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), whiteMat);
        eye.position.set(side * 0.052, 0.15, 0.112);
        model.add(eye);

        // Capsule arms & legs
        const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.028, 0.10, 6, 8)), androidMat);
        arm.position.set(side * 0.175, -0.01, 0);
        arm.rotation.z = side * 0.15;
        model.add(arm);

        const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.03, 0.07, 6, 8)), androidMat);
        leg.position.set(side * 0.058, -0.15, 0);
        model.add(leg);
      }
      return { model };
    }
  }
}

export function buildEasterEggs(): EasterEggsBuildResult {
  const group = new THREE.Group();
  group.name = 'plaza-easter-eggs';

  const interactables: Interactable[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Pre-allocated celebration sparkle particle pool (reused whenever any egg is collected!)
  const burstPool: BurstParticle[] = [];
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const sparkMats = GOOGLE_COLORS.map((hex) =>
    trackMat(
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 1,
      }),
    ),
  );
  for (let i = 0; i < 48; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMats[i % sparkMats.length]);
    mesh.visible = false;
    group.add(mesh);
    burstPool.push({
      mesh,
      vel: new THREE.Vector3(),
      age: 0,
      maxAge: 1.25,
      active: false,
    });
  }

  const spawnCelebrationBurst = (origin: THREE.Vector3) => {
    let spawned = 0;
    for (let i = 0; i < burstPool.length && spawned < 18; i++) {
      const p = burstPool[i];
      if (p.active) continue;
      const ang = (spawned / 18) * Math.PI * 2 + (spawned % 3) * 0.15;
      const speed = 1.4 + (spawned % 4) * 0.45;
      p.active = true;
      p.age = 0;
      p.maxAge = 1.15 + (spawned % 3) * 0.18;
      p.mesh.position.copy(origin);
      p.mesh.scale.setScalar(1.0);
      p.mesh.visible = true;
      p.vel.set(Math.cos(ang) * speed, 2.2 + (spawned % 5) * 0.42, Math.sin(ang) * speed);
      spawned++;
    }
  };

  // Shared subtle glowing ground sparkle ring under each uncollected collectible
  const ringGeo = trackGeo(new THREE.RingGeometry(0.24, 0.32, 24));
  ringGeo.rotateX(-Math.PI / 2);

  const runtimes: EggRuntime[] = [];
  const alreadyCollected = new Set(useWorldStore.getState().collectedEggs);

  EASTER_EGGS.forEach((egg, idx) => {
    const root = new THREE.Group();
    root.name = egg.id;
    const groundY = getGroundHeight(egg.position[0], egg.position[2]);
    const baseY = Math.max(egg.position[1], groundY + 0.42);
    root.position.set(egg.position[0], baseY, egg.position[2]);

    const { model, propeller, wings } = buildEggSculpture(egg, trackGeo, trackMat);
    root.add(model);

    // Subtle shimmering Google-colored aura ring hovering cleanly 3cm above the local ground/terrace/deck!
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: egg.accentColor ?? GOOGLE_COLORS[idx % GOOGLE_COLORS.length],
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const haloRing = new THREE.Mesh(ringGeo, ringMat);
    haloRing.position.y = groundY + 0.03 - baseY;
    root.add(haloRing);

    // Generous invisible click sphere so small sculptures are joyful and easy to click
    const hitSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.46, 10, 8)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    root.add(hitSphere);

    const collected = alreadyCollected.has(egg.id);
    root.visible = !collected;
    group.add(root);

    const runtime: EggRuntime = {
      id: egg.id,
      baseY,
      phase: idx * 0.87,
      root,
      model,
      haloRing,
      propeller,
      wings,
      collected,
    };
    runtimes.push(runtime);

    interactables.push({
      id: egg.id,
      kind: 'easter-egg',
      label: egg.title,
      subtitle: egg.fact,
      promptText: `Collect Easter Egg · ${egg.title}`,
      zone: egg.zone,
      position: [egg.position[0], baseY, egg.position[2]],
      mesh: root,
      radius: 9.5,
      payloadId: egg.id,
      onInteract: () => {
        if (runtime.collected) return;
        runtime.collected = true;
        runtime.root.visible = false;
        spawnCelebrationBurst(runtime.root.position);
      },
    });
  });

  const update = (dt: number, elapsed: number) => {
    // Keep synced if store collects an egg externally
    const storeEggs = useWorldStore.getState().collectedEggs;

    for (let i = 0; i < runtimes.length; i++) {
      const r = runtimes[i];
      if (!r.collected && storeEggs.includes(r.id)) {
        r.collected = true;
        r.root.visible = false;
        spawnCelebrationBurst(r.root.position);
      }
      if (r.collected) continue;

      // Gentle buoyant bob + playful showcase rotation
      const bob = Math.sin(elapsed * 2.3 + r.phase) * 0.085;
      r.model.position.y = bob;
      r.model.rotation.y = elapsed * 1.15 + r.phase;

      // Subtle breathing pulse on aura ring
      const pulse = 0.92 + Math.sin(elapsed * 3.1 + r.phase) * 0.14;
      r.haloRing.scale.set(pulse, 1, pulse);

      // Special micro-animations for Noogler propeller & Monarch wings!
      if (r.propeller) {
        r.propeller.rotation.y = elapsed * 9.5;
      }
      if (r.wings) {
        const flap = Math.sin(elapsed * 6.5 + r.phase) * 0.42;
        r.wings[0].rotation.y = flap;
        r.wings[1].rotation.y = -flap;
      }
    }

    // Update celebration sparkle burst particles
    for (let i = 0; i < burstPool.length; i++) {
      const p = burstPool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 4.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += 5.0 * dt;
      p.mesh.rotation.y += 6.2 * dt;
      const frac = 1 - p.age / p.maxAge;
      p.mesh.scale.setScalar(Math.max(0.01, frac * 1.15));
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    group.clear();
  };

  return {
    group,
    interactables,
    update,
    dispose,
  };
}
