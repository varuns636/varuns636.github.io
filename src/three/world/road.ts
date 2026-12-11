// Coastal highway: asphalt strip, sand, streetlights, and car light trails.
// Cars are just glowing points moving along z: red tail lights going away,
// warm headlights coming toward you. All movement runs in the shader.
import * as THREE from 'three';
import { mulberry32 } from './city';
import { SKY_GLSL } from './sky';

export interface Road {
  group: THREE.Group;
  update(time: number): void;
}

export function createRoad(cars: number, pixelRatio: number, shared: Record<string, THREE.IUniform>): Road {
  const group = new THREE.Group();
  // Asphalt drawn in a shader: lane markings, a soft sheen that picks up the
  // sunset, and warm pools of light under each streetlight.
  const asphaltMat = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uFogColor;
      varying vec3 vWorld;
      ${SKY_GLSL}
      float band(float x, float c, float w){ return smoothstep(w, w * 0.4, abs(x - c)); }
      void main(){
        float x = vWorld.x;
        float z = vWorld.z;
        vec3 col = mix(vec3(0.17, 0.13, 0.17), vec3(0.06, 0.055, 0.08), uNight);
        // Fine grain so it reads as asphalt, not plastic.
        // Smooth asphalt mottling (value noise, blended between cells) instead of
        // hard random squares, which looked blocky and flickered while moving.
        vec2 q = vWorld.xz * 1.5;
        vec2 cell = floor(q);
        vec2 f = fract(q);
        f = f * f * (3.0 - 2.0 * f);
        float a = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        float b = fract(sin(dot(cell + vec2(1.0, 0.0), vec2(12.9898, 78.233))) * 43758.5453);
        float c = fract(sin(dot(cell + vec2(0.0, 1.0), vec2(12.9898, 78.233))) * 43758.5453);
        float d = fract(sin(dot(cell + vec2(1.0, 1.0), vec2(12.9898, 78.233))) * 43758.5453);
        col *= 0.94 + 0.12 * mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        // Sheen: the road reflects the horizon at grazing angles.
        vec3 view = normalize(vWorld - cameraPosition);
        col += horizonColor() * pow(1.0 - abs(view.y), 8.0) * 0.45;
        // Markings: solid edges, double yellow centre, dashed lanes.
        float dash = step(fract(z / 9.0), 0.45);
        float paint = band(x, 0.3, 0.09) + band(x, 8.7, 0.09)
                    + band(x, 2.35, 0.07) * dash + band(x, 6.65, 0.07) * dash;
        float yellow = band(x, 4.38, 0.06) + band(x, 4.62, 0.06);
        col = mix(col, vec3(0.85, 0.82, 0.78), clamp(paint, 0.0, 1.0) * 0.8);
        col = mix(col, vec3(1.0, 0.72, 0.25), clamp(yellow, 0.0, 1.0) * 0.85);
        // Streetlight pools: lamps every 17 m, alternating sides.
        float i = floor((20.0 - z) / 17.0 + 0.5);
        vec2 lamp = vec2(mod(i, 2.0) > 0.5 ? 9.2 : 0.2, 20.0 - i * 17.0);
        float d2 = dot(vWorld.xz - lamp, vWorld.xz - lamp);
        col += vec3(1.0, 0.62, 0.3) * exp(-d2 / 14.0) * mix(0.25, 0.7, uNight);
        float dist = length(vWorld - cameraPosition);
        col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, dist));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(9, 520), asphaltMat);
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.set(4.5, 0.01, -220);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(4, 520), new THREE.MeshBasicMaterial({ color: 0x3a2730, fog: true }));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(-2, 0.005, -220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 520), new THREE.MeshBasicMaterial({ color: 0x08070c, fog: true }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(108.8, 0, -220); // overlaps the road edge: no gap
  group.add(asphalt, sand, ground);

  // Points: [x, y, z-start, speed]; one attribute array, moved in the vertex shader.
  const rnd = mulberry32(5);
  const lamps = 26;
  const total = cars * 2 + lamps;
  const pos = new Float32Array(total * 3);
  const data = new Float32Array(total * 2); // speed, kind (0 tail, 1 head, 2 lamp)
  let k = 0;
  for (let i = 0; i < cars; i++) {
    const away = i % 2 === 0;
    const lane = away ? 2.2 + (rnd() > 0.5 ? 1.6 : 0) : 6.2 + (rnd() > 0.5 ? 1.6 : 0);
    const z = rnd() * 440;
    const speed = (away ? 1 : -1) * (14 + rnd() * 10); // positive = driving away (toward -z)
    for (const dx of [-0.45, 0.45]) {
      pos.set([lane + dx, 0.6, z], k * 3);
      data.set([speed, away ? 0 : 1], k * 2);
      k++;
    }
  }
  for (let i = 0; i < lamps; i++) {
    pos.set([i % 2 ? 9.2 : 0.2, 6.5, 20 - i * 17], k * 3);
    data.set([0, 2], k * 2);
    k++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aData', new THREE.BufferAttribute(data, 2));
  const uniforms = { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute vec2 aData;
      varying vec3 vColor;
      varying float vFade;
      void main(){
        vec3 p = position;
        if (aData.y < 1.5) {
          // Wrap each car around a 440 m loop of road, from z = 20 to z = -420.
          p.z = 20.0 - mod(p.z + aData.x * uTime, 440.0);
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float size = aData.y > 1.5 ? 9.0 : 5.0;
        gl_PointSize = size * uPixelRatio * (12.0 / -mv.z) + 1.0;
        vColor = aData.y < 0.5 ? vec3(1.0, 0.16, 0.1) : (aData.y < 1.5 ? vec3(1.0, 0.86, 0.6) : vec3(1.0, 0.6, 0.28));
        vFade = smoothstep(420.0, 60.0, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vFade;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * a * 1.4, a * vFade);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);
  return { group, update: (t) => (uniforms.uTime.value = t) };
}
