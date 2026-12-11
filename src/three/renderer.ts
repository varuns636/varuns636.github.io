// WebGL renderer + quality tiers.
// A "tier" is a quality level picked from the device's power, so slow
// laptops and phones get a lighter scene instead of a stuttering one.
import * as THREE from 'three';

export type Tier = 'high' | 'medium' | 'low';

export const TIER_SETTINGS: Record<Tier, { dpr: number; post: boolean; shadows: boolean; orbPoints: number; stars: number }> = {
  high: { dpr: 1.75, post: true, shadows: true, orbPoints: 6000, stars: 2000 },
  medium: { dpr: 1.5, post: false, shadows: false, orbPoints: 3000, stars: 1000 },
  low: { dpr: 1.25, post: false, shadows: false, orbPoints: 2000, stars: 800 },
};

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function detectTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mem = nav.deviceMemory ?? 8; // Safari doesn't report it: assume fine
  const cores = navigator.hardwareConcurrency ?? 4;
  // Phones: medium when the device is strong enough; the FPS watchdog still drops to low if needed.
  if (innerWidth < 768) return mem >= 6 && cores >= 6 ? 'medium' : 'low';
  let gpu = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    gpu = ext && gl ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  } catch {
    /* ignore */
  }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
  if (mem <= 4 || cores <= 4) return 'medium';
  if (/apple|nvidia|geforce|rtx|radeon/i.test(gpu)) return 'high';
  if (/intel|mali|adreno|powervr/i.test(gpu)) return 'medium';
  return 'high';
}

export function downgrade(t: Tier): Tier {
  return t === 'high' ? 'medium' : 'low';
}

export function createRenderer(host: HTMLElement, tier: Tier): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, TIER_SETTINGS[tier].dpr));
  renderer.setSize(innerWidth, innerHeight);
  renderer.setClearColor(0x0a0a0b, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = TIER_SETTINGS[tier].shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.append(renderer.domElement);
  return renderer;
}
