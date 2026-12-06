import * as THREE from 'three';

/**
 * Bakes every static (non-instanced) child mesh of `root` into ONE merged mesh per
 * material, in root-local space. Collapses dozens of tiny draw calls (bike tubes,
 * bench slats, bear lobes, mirror slabs...) into a handful, for both the color
 * and the shadow pass. Only call on groups whose children never animate.
 */
export function bakeGroupByMaterial(
  root: THREE.Object3D,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): void {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const rel = new THREE.Matrix4();

  interface Bucket {
    geos: THREE.BufferGeometry[];
    cast: boolean;
    receive: boolean;
  }
  const buckets = new Map<THREE.Material, Bucket>();

  root.traverse((obj) => {
    if (obj === root) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
    if (Array.isArray(mesh.material)) return;

    rel.multiplyMatrices(inv, mesh.matrixWorld);
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    g.applyMatrix4(rel);
    if (!g.attributes.normal) g.computeVertexNormals();

    let bucket = buckets.get(mesh.material);
    if (!bucket) {
      bucket = { geos: [], cast: false, receive: false };
      buckets.set(mesh.material, bucket);
    }
    bucket.geos.push(g);
    bucket.cast = bucket.cast || mesh.castShadow;
    bucket.receive = bucket.receive || mesh.receiveShadow;
  });

  root.clear();

  for (const [material, bucket] of buckets) {
    const hasUv = bucket.geos.every((g) => Boolean(g.attributes.uv));
    let total = 0;
    for (const g of bucket.geos) total += g.attributes.position.count;

    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    const uv = hasUv ? new Float32Array(total * 2) : null;
    let off = 0;
    for (const g of bucket.geos) {
      const n = g.attributes.position.count;
      pos.set(g.attributes.position.array as Float32Array, off * 3);
      nor.set(g.attributes.normal.array as Float32Array, off * 3);
      if (uv) uv.set(g.attributes.uv.array as Float32Array, off * 2);
      off += n;
      g.dispose();
    }

    const merged = trackGeo(new THREE.BufferGeometry());
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.computeBoundingSphere();

    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = bucket.cast;
    mesh.receiveShadow = bucket.receive;
    root.add(mesh);
  }
}
