import * as THREE from 'three';
import type { AABBCollider, Collider, CylinderCollider } from '../types/world';
import {
  CAMPUS_BOUNDS,
  getGroundHeight as layoutGroundHeight,
  type Rect2D,
} from '../scene/siteLayout';

export const PLAYER_RADIUS = 0.42;
export const PLAYER_HEIGHT = 1.75;
const MAX_STEP_HEIGHT = 0.48;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export class CollisionSystem {
  private colliders: Collider[] = [];
  private bounds: Rect2D;
  public readonly playerRadius: number;
  public readonly playerHeight: number;

  constructor(
    bounds: Rect2D = CAMPUS_BOUNDS,
    playerRadius = PLAYER_RADIUS,
    playerHeight = PLAYER_HEIGHT,
  ) {
    this.bounds = bounds;
    this.playerRadius = playerRadius;
    this.playerHeight = playerHeight;
  }

  clear(): void {
    this.colliders = [];
  }

  addCollider(collider: Collider): void {
    this.colliders.push(collider);
  }

  addColliders(list: Collider[]): void {
    for (const c of list) {
      this.colliders.push(c);
    }
  }

  getCount(): number {
    return this.colliders.length;
  }

  getAll(): readonly Collider[] {
    return this.colliders;
  }

  getGroundHeight(x: number, z: number): number {
    return layoutGroundHeight(x, z);
  }

  getGroundElevation(x: number, z: number): number {
    return layoutGroundHeight(x, z);
  }

  /**
   * Moves a player capsule from `currentPos` toward `desiredPos` with smooth
   * multi-pass sliding resolution against all AABB and Cylinder colliders,
   * outer campus bounds, and vertical step-height limits (guiding visitors cleanly
   * onto stairways & the ADA ramp instead of clipping up/down 0.96m retaining edges).
   */
  resolveHorizontalMove(
    currentPos: THREE.Vector3,
    desiredPos: THREE.Vector3,
    radius = this.playerRadius,
  ): THREE.Vector3 {
    const out = desiredPos.clone();

    // Clamp to outer campus perimeter first
    out.x = clamp(out.x, this.bounds.minX + radius, this.bounds.maxX - radius);
    out.z = clamp(out.z, this.bounds.minZ + radius, this.bounds.maxZ - radius);

    const prevGroundY = this.getGroundHeight(currentPos.x, currentPos.z);
    const probeGroundY = this.getGroundHeight(out.x, out.z);
    const footY = Math.min(currentPos.y, prevGroundY, probeGroundY);
    const headY = Math.max(currentPos.y, prevGroundY, probeGroundY) + this.playerHeight;

    // 3-pass iterative push-out guarantees smooth corner sliding with zero snagging
    for (let pass = 0; pass < 3; pass++) {
      let pushed = false;
      for (let i = 0; i < this.colliders.length; i++) {
        const col = this.colliders[i];
        // Skip colliders completely above head or below feet
        if (col.maxY <= footY + 0.08 || col.minY >= headY) continue;

        if (col.type === 'aabb') {
          if (this.pushOutAABB(out, col, radius)) pushed = true;
        } else {
          if (this.pushOutCylinder(out, col, radius)) pushed = true;
        }
      }
      if (!pushed) break;
    }

    // Re-clamp outer bounds after push-outs
    out.x = clamp(out.x, this.bounds.minX + radius, this.bounds.maxX - radius);
    out.z = clamp(out.z, this.bounds.minZ + radius, this.bounds.maxZ - radius);

    // Guard against sudden vertical drops/climbs off elevated terrace retaining edges (> MAX_STEP_HEIGHT)
    let nextGroundY = this.getGroundHeight(out.x, out.z);
    if (Math.abs(nextGroundY - prevGroundY) > MAX_STEP_HEIGHT) {
      const tryXOnlyY = this.getGroundHeight(out.x, currentPos.z);
      const tryZOnlyY = this.getGroundHeight(currentPos.x, out.z);
      const canX = Math.abs(tryXOnlyY - prevGroundY) <= MAX_STEP_HEIGHT;
      const canZ = Math.abs(tryZOnlyY - prevGroundY) <= MAX_STEP_HEIGHT;

      if (canX && (!canZ || Math.abs(out.x - currentPos.x) >= Math.abs(out.z - currentPos.z))) {
        out.z = currentPos.z;
        nextGroundY = tryXOnlyY;
      } else if (canZ) {
        out.x = currentPos.x;
        nextGroundY = tryZOnlyY;
      } else {
        out.x = currentPos.x;
        out.z = currentPos.z;
        nextGroundY = prevGroundY;
      }
    }

    out.y = nextGroundY;

    // Guard against NaN
    if (!Number.isFinite(out.x) || !Number.isFinite(out.z)) {
      return currentPos.clone();
    }

    return out;
  }

  /**
   * Resolves free-fly drone movement against campus boundaries, ground floor,
   * and altitude ceiling (keeps drone smoothly navigable without clipping under ground).
   */
  resolveDroneMove(desiredPos: THREE.Vector3, minAltitude = 0.85, maxAltitude = 55): THREE.Vector3 {
    const out = desiredPos.clone();
    out.x = clamp(out.x, this.bounds.minX - 18, this.bounds.maxX + 18);
    out.z = clamp(out.z, this.bounds.minZ - 18, this.bounds.maxZ + 18);
    const ground = this.getGroundHeight(out.x, out.z);
    out.y = clamp(out.y, ground + minAltitude, maxAltitude);
    return out;
  }

  /**
   * Ray-segment test against all AABB colliders for 3rd-person camera pull-in,
   * returning the closest parametric t in [0, 1] (or 1.0 if unobstructed).
   */
  castCameraRay(origin: THREE.Vector3, target: THREE.Vector3, padding = 0.28): number {
    const dir = target.clone().sub(origin);
    const totalLen = dir.length();
    if (totalLen < 0.001) return 1.0;

    let minT = 1.0;

    for (let i = 0; i < this.colliders.length; i++) {
      const col = this.colliders[i];
      if (col.type !== 'aabb') continue;

      const t = this.intersectSegmentAABB(origin, dir, col, padding);
      if (t !== null && t < minT) {
        minT = t;
      }
    }

    return Math.max(0.18, minT);
  }

  private pushOutAABB(pos: THREE.Vector3, box: AABBCollider, r: number): boolean {
    const closestX = clamp(pos.x, box.minX, box.maxX);
    const closestZ = clamp(pos.z, box.minZ, box.maxZ);
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq >= r * r) return false;

    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const overlap = r - dist;
      pos.x += (dx / dist) * overlap;
      pos.z += (dz / dist) * overlap;
      return true;
    }

    // Center is inside the box: eject along minimum penetration axis
    const dLeft = Math.abs(pos.x - box.minX);
    const dRight = Math.abs(box.maxX - pos.x);
    const dFront = Math.abs(pos.z - box.minZ);
    const dBack = Math.abs(box.maxZ - pos.z);
    const minPen = Math.min(dLeft, dRight, dFront, dBack);

    if (minPen === dLeft) pos.x = box.minX - r;
    else if (minPen === dRight) pos.x = box.maxX + r;
    else if (minPen === dFront) pos.z = box.minZ - r;
    else pos.z = box.maxZ + r;

    return true;
  }

  private pushOutCylinder(pos: THREE.Vector3, cyl: CylinderCollider, r: number): boolean {
    const dx = pos.x - cyl.x;
    const dz = pos.z - cyl.z;
    const minDist = cyl.radius + r;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) return false;

    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const overlap = minDist - dist;
      pos.x += (dx / dist) * overlap;
      pos.z += (dz / dist) * overlap;
    } else {
      pos.x += minDist;
    }
    return true;
  }

  private intersectSegmentAABB(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    box: AABBCollider,
    pad: number,
  ): number | null {
    const minX = box.minX - pad;
    const maxX = box.maxX + pad;
    const minY = box.minY - pad * 0.5;
    const maxY = box.maxY + pad * 0.5;
    const minZ = box.minZ - pad;
    const maxZ = box.maxZ + pad;

    let tMin = 0;
    let tMax = 1;

    const axes: Array<[number, number, number, number]> = [
      [origin.x, dir.x, minX, maxX],
      [origin.y, dir.y, minY, maxY],
      [origin.z, dir.z, minZ, maxZ],
    ];

    for (const [o, d, bMin, bMax] of axes) {
      if (Math.abs(d) < 1e-6) {
        if (o < bMin || o > bMax) return null;
      } else {
        let t1 = (bMin - o) / d;
        let t2 = (bMax - o) / d;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return null;
      }
    }

    return tMin >= 0 && tMin <= 1 ? tMin : null;
  }
}
