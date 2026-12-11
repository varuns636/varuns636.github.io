// Ocean: a flat plane whose surface normal is wobbled by moving waves.
// Each pixel reflects the sky in its own direction, which creates the sun's
// glittering path on the water for free.
import * as THREE from 'three';
import { SKY_GLSL } from './sky';

export function createOcean(shared: Record<string, THREE.IUniform>): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: shared,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec3 vWorld;
      ${SKY_GLSL}
      void main(){
        vec2 p = vWorld.xz;
        float t = uTime;
        // Sum of a few travelling waves = slope of the water.
        float dx = sin(p.x * 0.35 + t * 0.9) * 0.5 + sin(p.x * 1.7 + p.y * 0.6 + t * 1.6) * 0.25 + sin(p.x * 4.3 - p.y * 2.1 + t * 2.7) * 0.12;
        float dz = sin(p.y * 0.42 - t * 0.7) * 0.5 + sin(p.y * 1.9 - p.x * 0.5 + t * 1.3) * 0.25 + sin(p.y * 5.1 + p.x * 1.7 - t * 2.2) * 0.12;
        vec3 n = normalize(vec3(dx * 0.06, 1.0, dz * 0.06));
        vec3 view = normalize(vWorld - cameraPosition);
        vec3 r = reflect(view, n);
        r.y = abs(r.y);
        float fres = pow(1.0 - max(dot(-view, n), 0.0), 3.0);
        vec3 deep = mix(vec3(0.05, 0.04, 0.10), vec3(0.01, 0.01, 0.03), uNight);
        vec3 col = mix(deep, sky(r), 0.25 + 0.75 * fres);
        float dist = length(vWorld - cameraPosition);
        col = mix(col, horizonColor(), smoothstep(uFogNear, uFogFar, dist));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-1200 - 4, 0, -300); // everything left of the beach (x < -4)
  return mesh;
}
