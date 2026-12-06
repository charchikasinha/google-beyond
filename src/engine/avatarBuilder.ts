import * as THREE from 'three';
import type { AvatarConfig } from '../types/world';

export class VisitorAvatar {
  public readonly root = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private headGroup = new THREE.Group();
  private leftLegPivot = new THREE.Group();
  private rightLegPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();

  private config: AvatarConfig;
  private walkPhase = 0;
  private idlePhase = 0;

  constructor(initialConfig: AvatarConfig) {
    this.config = { ...initialConfig };
    this.root.name = 'visitor-avatar';
    this.root.add(this.bodyGroup);
    this.rebuild();
  }

  applyConfig(next: AvatarConfig): void {
    this.config = { ...next };
    this.rebuild();
  }

  setVisible(visible: boolean): void {
    this.root.visible = visible;
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  }

  private rebuild(): void {
    this.clearGroup(this.bodyGroup);
    this.headGroup = new THREE.Group();
    this.leftLegPivot = new THREE.Group();
    this.rightLegPivot = new THREE.Group();
    this.leftArmPivot = new THREE.Group();
    this.rightArmPivot = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({
      color: this.config.skinTone,
      roughness: 0.65,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: this.config.hairColor,
      roughness: 0.72,
      metalness: 0.04,
    });
    const outfitMat = new THREE.MeshStandardMaterial({
      color: this.config.outfitColor,
      roughness: 0.78,
      metalness: 0.04,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: this.config.pantsColor,
      roughness: 0.82,
      metalness: 0.02,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: '#f2f3f5',
      roughness: 0.55,
      metalness: 0.05,
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: '#2c3035',
      roughness: 0.8,
    });

    // ---- LEGS (hip pivot at y = 0.84) ----
    const buildLeg = (pivot: THREE.Group, xOffset: number) => {
      pivot.position.set(xOffset, 0.84, 0);
      const legGeo = new THREE.CapsuleGeometry(0.072, 0.58, 6, 12);
      const legMesh = new THREE.Mesh(legGeo, pantsMat);
      legMesh.position.y = -0.36;
      legMesh.castShadow = true;
      legMesh.receiveShadow = true;
      pivot.add(legMesh);

      const shoeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.23), shoeMat);
      shoeMesh.position.set(0, -0.78, 0.04);
      shoeMesh.castShadow = true;
      pivot.add(shoeMesh);

      const soleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.24), soleMat);
      soleMesh.position.set(0, -0.82, 0.04);
      pivot.add(soleMesh);

      this.bodyGroup.add(pivot);
    };

    buildLeg(this.leftLegPivot, -0.105);
    buildLeg(this.rightLegPivot, 0.105);

    // ---- PELVIS & TORSO ----
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.16, 0.16, 14), pantsMat);
    pelvis.position.y = 0.88;
    pelvis.castShadow = true;
    this.bodyGroup.add(pelvis);

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.168, 0.48, 16),
      outfitMat,
    );
    torso.position.y = 1.18;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyGroup.add(torso);

    // Outfit style details
    if (this.config.outfitStyle === 'smart-jacket') {
      const shirtMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
      const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.08), shirtMat);
      innerShirt.position.set(0, 1.19, 0.145);
      this.bodyGroup.add(innerShirt);
    } else if (this.config.outfitStyle === 'casual-hoodie') {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.045, 8, 16), outfitMat);
      hood.rotation.x = Math.PI * 0.46;
      hood.position.set(0, 1.42, -0.02);
      this.bodyGroup.add(hood);
    } else if (this.config.outfitStyle === 'google-tee') {
      const dots = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
      dots.forEach((col, i) => {
        const dot = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.018, 0.015),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
        );
        dot.position.set(-0.06 + i * 0.04, 1.24, 0.185);
        this.bodyGroup.add(dot);
      });
    } else if (this.config.outfitStyle === 'sweater') {
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.115, 0.07, 14),
        outfitMat,
      );
      collar.position.set(0, 1.43, 0);
      this.bodyGroup.add(collar);
    }

    // ---- ARMS (shoulder pivot at y = 1.38) ----
    const buildArm = (pivot: THREE.Group, xOffset: number, side: 'left' | 'right') => {
      pivot.position.set(xOffset, 1.38, 0);
      const sleeveLen = this.config.outfitStyle === 'google-tee' ? 0.18 : 0.42;
      const sleeve = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.056, sleeveLen, 6, 10),
        outfitMat,
      );
      sleeve.position.y = -sleeveLen * 0.5 - 0.04;
      sleeve.castShadow = true;
      pivot.add(sleeve);

      if (this.config.outfitStyle === 'google-tee') {
        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.24, 6, 10), skinMat);
        forearm.position.y = -0.34;
        forearm.castShadow = true;
        pivot.add(forearm);
      }

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), skinMat);
      hand.position.y = -0.5;
      hand.castShadow = true;
      pivot.add(hand);

      // Accessories
      const hasCup =
        this.config.accessory === 'coffee-cup' || this.config.accessory === 'both';
      const hasTote =
        this.config.accessory === 'google-tote' || this.config.accessory === 'both';

      if (side === 'right' && hasCup) {
        const cupGroup = new THREE.Group();
        cupGroup.position.set(0, -0.52, 0.06);
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.03, 0.125, 12),
          new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.5 }),
        );
        const sleeveBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.039, 0.035, 0.046, 12),
          new THREE.MeshStandardMaterial({ color: '#c49668', roughness: 0.8 }),
        );
        const lid = new THREE.Mesh(
          new THREE.CylinderGeometry(0.043, 0.042, 0.018, 12),
          new THREE.MeshStandardMaterial({ color: '#26282b', roughness: 0.4 }),
        );
        lid.position.y = 0.068;
        cupGroup.add(cup, sleeveBand, lid);
        pivot.add(cupGroup);
      }

      if (side === 'left' && hasTote) {
        const toteGroup = new THREE.Group();
        toteGroup.position.set(-0.07, -0.56, 0.01);
        const bagMat = new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.85 });
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.26), bagMat);
        bag.castShadow = true;
        toteGroup.add(bag);

        const stripeColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
        stripeColors.forEach((col, i) => {
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.094, 0.022, 0.038),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }),
          );
          stripe.position.set(0, 0.02, -0.07 + i * 0.047);
          toteGroup.add(stripe);
        });

        const strap = new THREE.Mesh(
          new THREE.TorusGeometry(0.09, 0.01, 6, 14, Math.PI),
          bagMat,
        );
        strap.position.set(0, 0.14, 0);
        strap.rotation.y = Math.PI / 2;
        toteGroup.add(strap);
        pivot.add(toteGroup);
      }

      this.bodyGroup.add(pivot);
    };

    buildArm(this.leftArmPivot, -0.255, 'left');
    buildArm(this.rightArmPivot, 0.255, 'right');

    // ---- NECK & HEAD ----
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.1, 12), skinMat);
    neck.position.y = 1.46;
    this.bodyGroup.add(neck);

    this.headGroup.position.set(0, 1.6, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), skinMat);
    head.scale.set(0.95, 1.06, 0.98);
    head.castShadow = true;
    this.headGroup.add(head);

    // Subtle facial features (facing +Z in local avatar space)
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#1e1f22', roughness: 0.2 });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), eyeMat);
    leftEye.position.set(-0.042, 0.015, 0.112);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.042;
    this.headGroup.add(leftEye, rightEye);

    // Hair styles
    this.buildHair(hairMat);

    this.bodyGroup.add(this.headGroup);
  }

  private buildHair(hairMat: THREE.MeshStandardMaterial): void {
    const style = this.config.hairStyle;

    if (style === 'short') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        hairMat,
      );
      cap.position.y = 0.015;
      cap.castShadow = true;
      this.headGroup.add(cap);
    } else if (style === 'wavy') {
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.138, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65),
        hairMat,
      );
      top.position.y = 0.018;
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.14, 6, 12), hairMat);
      back.position.set(0, -0.045, -0.045);
      top.castShadow = true;
      back.castShadow = true;
      this.headGroup.add(top, back);
    } else if (style === 'bun') {
      const base = new THREE.Mesh(
        new THREE.SphereGeometry(0.133, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
        hairMat,
      );
      base.position.y = 0.012;
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), hairMat);
      bun.position.set(0, 0.11, -0.095);
      base.castShadow = true;
      bun.castShadow = true;
      this.headGroup.add(base, bun);
    } else if (style === 'curly') {
      for (let i = 0; i < 11; i++) {
        const ang = (i / 11) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), hairMat);
        puff.position.set(
          Math.cos(ang) * 0.105,
          0.06 + (i % 2) * 0.04,
          Math.sin(ang) * 0.095 - 0.02,
        );
        puff.castShadow = true;
        this.headGroup.add(puff);
      }
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), hairMat);
      crown.position.set(0, 0.125, -0.01);
      this.headGroup.add(crown);
    } else if (style === 'cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: '#4285F4', roughness: 0.65 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        capMat,
      );
      dome.position.y = 0.025;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.018, 0.14), capMat);
      brim.position.set(0, 0.032, 0.11);
      brim.rotation.x = 0.08;
      dome.castShadow = true;
      this.headGroup.add(dome, brim);
    }
  }

  /**
   * Animates walking limb cycle, idle breathing, and seated posture.
   */
  update(dt: number, horizontalSpeed: number, isSeated: boolean): void {
    this.idlePhase += dt * 1.8;

    if (isSeated) {
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, -0.34, Math.min(1, dt * 10));
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, -1.25, Math.min(1, dt * 10));
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, -1.25, Math.min(1, dt * 10));
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, -0.45, Math.min(1, dt * 10));
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.x,
        this.config.accessory === 'coffee-cup' || this.config.accessory === 'both' ? -0.78 : -0.45,
        Math.min(1, dt * 10),
      );
      this.headGroup.rotation.y = Math.sin(this.idlePhase * 0.45) * 0.08;
      return;
    }

    const moving = horizontalSpeed > 0.12;
    const speedFactor = Math.min(1.6, horizontalSpeed / 3.8);

    if (moving) {
      this.walkPhase += dt * (6.2 + horizontalSpeed * 1.15);
      const swing = Math.sin(this.walkPhase) * 0.62 * Math.min(1, speedFactor);
      const bob = Math.abs(Math.cos(this.walkPhase)) * 0.045 * Math.min(1, speedFactor);

      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, bob, Math.min(1, dt * 14));
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;
      this.leftArmPivot.rotation.x = -swing * 0.72;
      const holdingCup =
        this.config.accessory === 'coffee-cup' || this.config.accessory === 'both';
      this.rightArmPivot.rotation.x = holdingCup ? -0.62 + swing * 0.15 : swing * 0.72;
      this.headGroup.rotation.y = THREE.MathUtils.lerp(this.headGroup.rotation.y, 0, Math.min(1, dt * 8));
    } else {
      const breath = Math.sin(this.idlePhase) * 0.008;
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, breath, Math.min(1, dt * 10));
      this.leftLegPivot.rotation.x = THREE.MathUtils.lerp(this.leftLegPivot.rotation.x, 0, Math.min(1, dt * 10));
      this.rightLegPivot.rotation.x = THREE.MathUtils.lerp(this.rightLegPivot.rotation.x, 0, Math.min(1, dt * 10));
      this.leftArmPivot.rotation.x = THREE.MathUtils.lerp(this.leftArmPivot.rotation.x, 0.04, Math.min(1, dt * 10));
      const holdingCup =
        this.config.accessory === 'coffee-cup' || this.config.accessory === 'both';
      this.rightArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.rightArmPivot.rotation.x,
        holdingCup ? -0.64 : 0.04,
        Math.min(1, dt * 10),
      );
      this.headGroup.rotation.y = Math.sin(this.idlePhase * 0.5) * 0.06;
    }
  }

  dispose(): void {
    this.clearGroup(this.bodyGroup);
  }
}
