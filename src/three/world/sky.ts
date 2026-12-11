// Sky dome: a dusk gradient that turns into night as you scroll.
// uNight goes 0 (sunset) to 1 (night). The same GLSL sky() function is reused
// by the ocean shader for reflections, so water and sky always match.
import * as THREE from 'three';

export const SKY_GLSL = /* glsl */ `
uniform float uNight;
uniform vec3 uSunDir;
float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
vec3 horizonColor(){ return mix(vec3(1.0, 0.50, 0.30), vec3(0.16, 0.06, 0.16), uNight); }
vec3 sky(vec3 dir){
  float h = dir.y;
  vec3 top = mix(vec3(0.16, 0.10, 0.34), vec3(0.015, 0.015, 0.05), uNight);
  vec3 mid = mix(vec3(0.86, 0.27, 0.46), vec3(0.08, 0.04, 0.14), uNight);
  vec3 hor = horizonColor();
  vec3 col = mix(hor, mid, smoothstep(0.0, 0.14, h));
  col = mix(col, top, smoothstep(0.12, 0.65, h));
  // Sun: hot core + wide glow, fading as night falls.
  float d = distance(dir, uSunDir);
  float sunUp = 1.0 - uNight * 0.85;
  col += vec3(1.0, 0.72, 0.45) * smoothstep(0.045, 0.038, d) * sunUp * step(0.0, h);
  col += vec3(1.0, 0.42, 0.22) * exp(-d * 6.0) * 0.55 * sunUp;
  // Stars appear with night.
  vec3 cell = floor(dir * 420.0);
  float star = step(0.9975, hash13(cell)) * smoothstep(0.08, 0.35, h) * smoothstep(0.35, 0.9, uNight);
  col += star * (0.6 + 0.4 * hash13(cell + 7.0));
  return col;
}`;

export function createSky(uniforms: { uNight: THREE.IUniform; uSunDir: THREE.IUniform }): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww; // always at the far plane
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${SKY_GLSL}
      void main(){ gl_FragColor = vec4(sky(normalize(vDir)), 1.0); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}
