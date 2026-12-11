// The Voice Orb: a sphere of points that "breathes" with noise and pulses in
// latitude bands like an audio equaliser. Hover wakes it (red, spiky, brighter).
// All movement happens on the GPU in the vertex shader, so thousands of points
// cost almost nothing on the CPU.
import * as THREE from 'three';

// 3D simplex noise by Ian McEwan / Ashima Arts (MIT licence).
const SNOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const vertex = /* glsl */ `
uniform float uTime;
uniform float uWake;     // 0 calm .. 1 awake (hover)
uniform float uScatter;  // 0 sphere .. 1 dust (scroll exit)
uniform float uSize;
uniform float uPixelRatio;
attribute float aRand;
varying float vAlpha;
varying float vEnergy;
${SNOISE}
void main(){
  vec3 dir = normalize(position);
  float lat = dir.y;
  // Breathing: slow layered noise.
  float n = snoise(dir * 1.6 + uTime * 0.25) * 0.6 + snoise(dir * 3.2 - uTime * 0.4) * 0.3;
  // Speech: latitude bands pulsing like an equaliser.
  float band = floor((lat * 0.5 + 0.5) * 10.0);
  float level = 0.5 + 0.5 * sin(uTime * (3.0 + band * 0.7) + band * 1.9);
  level *= 0.5 + 0.5 * sin(uTime * 1.3 + band);
  float speech = level * smoothstep(0.95, 0.2, abs(lat));
  float amp = 0.06 + 0.04 * speech;
  amp *= 1.0 + 1.5 * uWake;
  // Spikes when awake.
  float spike = pow(max(n, 0.0), 3.0) * 0.9 * uWake;
  vec3 p = dir * (1.0 + n * amp + speech * 0.05 * (1.0 + uWake) + spike);
  // Scatter outward into dust.
  p += dir * uScatter * (1.5 + aRand * 4.0) + vec3(0.0, uScatter * aRand * 1.5, 0.0);
  vec4 mv = modelViewMatrix * vec4(p * 1.2, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPixelRatio * (1.0 + spike * 2.0 + speech * 0.4) * (6.0 / -mv.z);
  vEnergy = clamp(speech * 0.6 + spike * 2.0, 0.0, 1.0);
  vAlpha = (0.55 + 0.45 * aRand) * (1.0 - uScatter * 0.85);
}`;

const fragment = /* glsl */ `
uniform vec3 uCalm;
uniform vec3 uHot;
uniform float uWake;
uniform float uFlash;
varying float vAlpha;
varying float vEnergy;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float soft = smoothstep(0.5, 0.0, d);
  vec3 col = mix(uCalm, uHot, clamp(uWake * (0.55 + vEnergy), 0.0, 1.0));
  col += uFlash * 1.5;
  gl_FragColor = vec4(col * (1.0 + vEnergy * 0.8), soft * vAlpha);
}`;

export interface Orb {
  group: THREE.Group;
  collider: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  /** Target wake level; the orb eases toward it (in 0.4s, out 0.8s). */
  setHover(on: boolean): void;
  update(dt: number, time: number): void;
  dispose(): void;
}

export function createOrb(count: number, pixelRatio: number): Orb {
  // Fibonacci sphere: evenly spread points with no clumping at the poles.
  const pos = new Float32Array(count * 3);
  const rand = new Float32Array(count);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    pos.set([Math.cos(t) * r, y, Math.sin(t) * r], i * 3);
    rand[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

  const uniforms = {
    uTime: { value: 0 },
    uWake: { value: 0 },
    uScatter: { value: 0 },
    uFlash: { value: 0 },
    uSize: { value: count > 4000 ? 2.6 : 3.4 },
    uPixelRatio: { value: pixelRatio },
    uCalm: { value: new THREE.Color(0xdfe9f2) },
    uHot: { value: new THREE.Color(0xff4d2e) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  const group = new THREE.Group();
  group.add(points);

  // Invisible sphere used only for hover hit-testing.
  const collider = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(collider);

  let wakeTarget = 0;
  return {
    group,
    collider,
    uniforms,
    setHover: (on) => (wakeTarget = on ? 1 : 0),
    update(dt, time) {
      uniforms.uTime.value = time;
      const w = uniforms.uWake.value as number;
      const speed = wakeTarget > w ? 1 / 0.4 : 1 / 0.8; // in 0.4s, out 0.8s
      uniforms.uWake.value = w + Math.sign(wakeTarget - w) * Math.min(Math.abs(wakeTarget - w), dt * speed);
      points.rotation.y += dt * 0.05;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      collider.geometry.dispose();
    },
  };
}
