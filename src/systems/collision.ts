import { ColliderBox, Vec3 } from '../types/world';
import { WORLD_BOUNDS } from '../config/worldLayout';

const colliderMap = new Map<string, ColliderBox>();

/**
 * Register one or more AABB colliders into the global collision registry.
 */
export function registerColliders(boxes: ColliderBox[]): void {
  for (const box of boxes) {
    colliderMap.set(box.id, box);
  }
}

/**
 * Remove colliders by their IDs (call on component unmount).
 */
export function unregisterColliders(ids: string[]): void {
  for (const id of ids) {
    colliderMap.delete(id);
  }
}

/**
 * Inspect all currently registered colliders (useful for debugging or pathing).
 */
export function getRegisteredColliders(): ColliderBox[] {
  return Array.from(colliderMap.values());
}

/**
 * Clear all colliders.
 */
export function clearColliders(): void {
  colliderMap.clear();
}

/**
 * Test if a horizontal circle at (x, z) with given radius overlaps a box in XZ
 * while the player's vertical span [feetY, headY] overlaps the box's Y span.
 */
function overlapsBox(
  x: number,
  z: number,
  radius: number,
  feetY: number,
  headY: number,
  box: ColliderBox
): boolean {
  if (headY <= box.min[1] || feetY >= box.max[1]) {
    return false;
  }
  const closestX = Math.max(box.min[0], Math.min(x, box.max[0]));
  const closestZ = Math.max(box.min[2], Math.min(z, box.max[2]));
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

/**
 * Resolve horizontal movement from `pos` to `nextPos` with sliding against AABBs
 * and clamping within WORLD_BOUNDS.
 *
 * Assumes `pos[1]` is eye or center height; feet are treated as `Math.max(0, nextPos[1] - 1.6)`.
 */
export function resolveMovement(
  pos: Vec3,
  nextPos: Vec3,
  radius = 0.45
): Vec3 {
  const margin = 2;
  let targetX = Math.max(
    WORLD_BOUNDS.minX + margin,
    Math.min(WORLD_BOUNDS.maxX - margin, nextPos[0])
  );
  let targetZ = Math.max(
    WORLD_BOUNDS.minZ + margin,
    Math.min(WORLD_BOUNDS.maxZ - margin, nextPos[2])
  );
  const targetY = nextPos[1];

  const feetY = Math.max(0, targetY - 1.6);
  const headY = feetY + 1.85;

  const boxes = Array.from(colliderMap.values());

  // Iterative circle-vs-AABB push-out for smooth wall sliding
  for (let pass = 0; pass < 3; pass++) {
    let pushed = false;
    for (const box of boxes) {
      if (!overlapsBox(targetX, targetZ, radius, feetY, headY, box)) {
        continue;
      }

      const closestX = Math.max(box.min[0], Math.min(targetX, box.max[0]));
      const closestZ = Math.max(box.min[2], Math.min(targetZ, box.max[2]));
      const dx = targetX - closestX;
      const dz = targetZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist + 0.002;
        targetX += (dx / dist) * push;
        targetZ += (dz / dist) * push;
        pushed = true;
      } else {
        // Center is inside the box; push along shallowest axis
        const penLeft = Math.abs(targetX - box.min[0]);
        const penRight = Math.abs(box.max[0] - targetX);
        const penBack = Math.abs(targetZ - box.min[2]);
        const penFront = Math.abs(box.max[2] - targetZ);
        const minPen = Math.min(penLeft, penRight, penBack, penFront);

        if (minPen === penLeft) {
          targetX = box.min[0] - radius - 0.002;
        } else if (minPen === penRight) {
          targetX = box.max[0] + radius + 0.002;
        } else if (minPen === penBack) {
          targetZ = box.min[2] - radius - 0.002;
        } else {
          targetZ = box.max[2] + radius + 0.002;
        }
        pushed = true;
      }
    }
    if (!pushed) break;
  }

  // Final safety check: if still overlapping due to tight corner, revert offending axis
  for (const box of boxes) {
    if (overlapsBox(targetX, targetZ, radius, feetY, headY, box)) {
      if (!overlapsBox(pos[0], targetZ, radius, feetY, headY, box)) {
        targetX = pos[0];
      } else if (!overlapsBox(targetX, pos[2], radius, feetY, headY, box)) {
        targetZ = pos[2];
      } else {
        targetX = pos[0];
        targetZ = pos[2];
      }
    }
  }

  return [targetX, targetY, targetZ];
}
