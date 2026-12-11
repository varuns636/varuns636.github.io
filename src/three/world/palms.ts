// Palm trees as dark silhouettes against the sunset. One palm shape is built
// from a bent trunk (tube) and drooping fronds (bent planes), then repeated
// with InstancedMesh: 60 palms, one draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from './city';

function palmGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const trunkPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.25, 3, 0),
    new THREE.Vector3(0.9, 6, 0),
    new THREE.Vector3(1.6, 8.5, 0),
  ]);
  const trunk = new THREE.TubeGeometry(trunkPath, 12, 0.16, 5, false);
  parts.push(trunk.toNonIndexed());
  const top = trunkPath.getPoint(1);
  const fronds = 9;
  for (let i = 0; i < fronds; i++) {
    const len = 3.2 + (i % 3) * 0.5;
    const leaf = new THREE.PlaneGeometry(len, 0.7, 10, 1);
    const p = leaf.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v) + len / 2; // 0..len along the leaf
      const t = x / len;
      p.setY(v, p.getY(v) * (1 - t) * 1.1); // taper to a point
      p.setZ(v, -(t * t) * 1.6 + Math.sin(t * Math.PI) * 0.5); // droop
      p.setX(v, x);
    }
    leaf.rotateX(-Math.PI / 2);
    leaf.rotateZ(0.25);
    leaf.rotateY((i / fronds) * Math.PI * 2 + (i % 2) * 0.2);
    leaf.translate(top.x, top.y, top.z);
    parts.push(leaf.toNonIndexed());
  }
  const merged = mergeGeometries(parts.map((g) => {
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    return g;
  }));
  parts.forEach((g) => g.dispose());
  return merged;
}

export function createPalms(count: number): THREE.InstancedMesh {
  const mat = new THREE.MeshBasicMaterial({ color: 0x07050b, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.InstancedMesh(palmGeometry(), mat, count);
  const rnd = mulberry32(21);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    // Two rows: the beach side (x ≈ -2) and the city side of the road (x ≈ 10).
    const side = i % 2 ? 10 + rnd() * 3 : -2.5 - rnd() * 1.5;
    p.set(side, 0, 18 - (i / count) * 400 + rnd() * 6);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2);
    s.setScalar(0.8 + rnd() * 0.6);
    mesh.setMatrixAt(i, m.compose(p, q, s));
  }
  mesh.frustumCulled = false;
  return mesh;
}
