// City skyline: ~220 boxes drawn in ONE draw call (InstancedMesh).
// Windows are drawn in the shader as a grid; more of them light up as night falls.
import * as THREE from 'three';

export function cityMaterial(shared: Record<string, THREE.IUniform>, litScale = 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uLitScale: { value: litScale } },
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vSeed;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vNormal = normalize(mat3(instanceMatrix) * normal);
        vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform float uLitScale;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uFogColor;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vSeed;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        // Silhouette, lit softly by the sky from above and the sunset from the front.
        vec3 body = mix(vec3(0.10, 0.06, 0.14), vec3(0.025, 0.02, 0.045), uNight);
        body += vec3(0.25, 0.08, 0.10) * max(vNormal.z, 0.0) * (1.0 - uNight) * 0.4;
        vec3 col = body;
        if (abs(vNormal.y) < 0.5) {
          vec2 uv = abs(vNormal.x) > 0.5 ? vWorld.zy : vWorld.xy;
          vec2 cell = floor(uv / vec2(1.4, 1.8));
          vec2 f = fract(uv / vec2(1.4, 1.8));
          float win = step(0.18, f.x) * step(f.x, 0.82) * step(0.25, f.y) * step(f.y, 0.75);
          float r = hash(cell + vSeed * 91.0);
          float litRatio = mix(0.12, 0.5, uNight) * uLitScale;
          float lit = step(1.0 - litRatio, r) * win * step(2.0, vWorld.y);
          vec3 warm = mix(vec3(1.0, 0.78, 0.48), vec3(0.6, 0.85, 1.0), step(0.85, hash(cell + 3.0)));
          col += warm * lit * (0.55 + 0.45 * uNight);
        }
        float dist = length(vWorld - cameraPosition);
        col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, dist));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/** Keep-out box: no generated buildings here (the story tower stands there). */
export const KEEP_OUT = { x0: 12, x1: 40, z0: -175, z1: -120 };

export function createCity(shared: Record<string, THREE.IUniform>, count: number): THREE.InstancedMesh {
  const mat = cityMaterial(shared);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0); // grow from the ground up
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  const rnd = mulberry32(7);
  for (let i = 0; i < count; i++) {
    // Rows of blocks right of the road; taller towers cluster downtown (z ≈ -180).
    const row = i % 4;
    const z = 30 - (Math.floor(i / 4) / (count / 4)) * 420 + (rnd() - 0.5) * 6;
    const x = 26 + row * 16 + (rnd() - 0.5) * 6;
    const downtown = Math.exp(-(((z + 180) / 90) ** 2));
    const h = 6 + rnd() * 18 + downtown * (30 + rnd() * 50) + row * 4;
    const w = 6 + rnd() * 6;
    const d = 6 + rnd() * 6;
    const blocked = x > KEEP_OUT.x0 && x < KEEP_OUT.x1 && z > KEEP_OUT.z0 && z < KEEP_OUT.z1;
    m.makeScale(w, blocked ? 0 : h, d).setPosition(x, 0, z);
    mesh.setMatrixAt(i, m);
  }
  mesh.frustumCulled = false;
  return mesh;
}

/** Small seeded random generator: the same city every visit. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
