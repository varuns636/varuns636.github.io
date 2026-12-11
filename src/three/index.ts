// 3D entry point. Loaded with a dynamic import() AFTER the page has painted,
// so the text appears instantly and Three.js downloads in the background.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createRenderer, detectTier, downgrade, TIER_SETTINGS, type Tier } from './renderer';
import { createWorld } from './scene';
import { CameraRig } from './camera';
import { createOrb } from './objects/orb';
import { Interaction } from './interaction';

gsap.registerPlugin(ScrollTrigger);

export interface GL {
  tier: Tier;
  setPaused(paused: boolean): void;
  /** Resolves after the first frame has been drawn. */
  firstFrame: Promise<void>;
  /** The orb's entrance: scale 0.6 to 1 with a bright flash. */
  ignite(): void;
}

const ORB_HOME = new THREE.Vector3(2.1, 1.6, 0);

export function initGL(host: HTMLElement): GL {
  let tier = detectTier();
  const renderer = createRenderer(host, tier);
  const world = createWorld(tier, renderer.getPixelRatio());
  const { scene } = world;
  const rig = new CameraRig();
  rig.resize();

  // Aim the last camera stops at the real laptop screen, so the screen exactly
  // fills the view at the end, whatever the window shape.
  const aimDive = () => {
    const { display, screenSize } = world.room;
    scene.updateMatrixWorld(true);
    const center = display.getWorldPosition(new THREE.Vector3());
    const facing = display.getWorldDirection(new THREE.Vector3()); // the way the screen faces
    const cam = rig.camera;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    // Distance where the screen just covers the viewport (no edges showing).
    const dH = screenSize.h / 2 / tanHalf;
    const dW = screenSize.w / 2 / (tanHalf * cam.aspect);
    const d = Math.min(dH, dW) * 0.94;
    const divePos = center.clone().addScaledVector(facing, d);
    rig.setStop('dive', divePos, center);
    rig.setStop('end', divePos, center);
    // Lean in beside his head (to his right), not through it.
    const side = new THREE.Vector3().crossVectors(facing, new THREE.Vector3(0, 1, 0)).normalize();
    const leanPos = center.clone().addScaledVector(facing, 0.42).addScaledVector(side, 0.38).add(new THREE.Vector3(0, 0.08, 0));
    rig.setStop('lean', leanPos, center);
  };
  aimDive();
  addEventListener('casefile', (e) => {
    const id = (e as CustomEvent<{ id?: string }>).detail.id;
    if (id) world.room.setProject(id);
  });
  const interaction = new Interaction(rig.camera);

  // Voice orb.
  const orb = createOrb(TIER_SETTINGS[tier].orbPoints, renderer.getPixelRatio());
  orb.group.position.copy(ORB_HOME);
  scene.add(orb.group);
  interaction.add({
    object: orb.collider,
    label: 'TALK',
    enabled: () => heroP < 0.5,
    onEnter: () => orb.setHover(true),
    onLeave: () => orb.setHover(false),
  });

  // Scroll exit for the orb, tied to the pinned hero (same range as the DOM timeline).
  let heroTarget = 0;
  let heroP = 0;
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top top',
    end: () => `+=${innerHeight * 1.5}`,
    onUpdate: (self) => (heroTarget = self.progress),
  });

  // Time of day follows the whole page: sunset at the top, night at the bottom.
  let nightTarget = 0;
  let night = 0;
  // Full night by halfway down the page, before we reach the window.
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => (nightTarget = Math.min(1, self.progress / 0.5)) });

  let paused = false;
  let hidden = document.hidden;
  document.addEventListener('visibilitychange', () => (hidden = document.hidden));
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    rig.resize();
    aimDive();
  });

  // FPS watchdog: if we stay under 40 fps for 2 seconds, drop one tier.
  let slowFor = 0;
  const watch = (dt: number) => {
    if (tier === 'low' || dt <= 0) return;
    slowFor = 1 / dt < 40 ? slowFor + dt : 0;
    if (slowFor > 2) {
      tier = downgrade(tier);
      slowFor = 0;
      renderer.setPixelRatio(Math.min(devicePixelRatio, TIER_SETTINGS[tier].dpr));
      orb.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      document.documentElement.dataset.tier = tier;
    }
  };

  let resolveFirst!: () => void;
  const firstFrame = new Promise<void>((r) => (resolveFirst = r));
  let frames = 0;
  const timer = new THREE.Timer();
  let time = 0;
  const tmp = new THREE.Vector3();

  gsap.ticker.add(() => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);
    if (paused || hidden) return;
    time += dt;
    interaction.update(dt);

    // Orb: smooth toward scroll progress (like scrub: 1), then place it.
    heroP += (heroTarget - heroP) * (1 - Math.exp(-dt * 5));
    const scatter = gsap.utils.clamp(0, 1, (heroP - 0.55) / 0.45);
    orb.group.position.copy(ORB_HOME).add(tmp.set(0, heroP * 2, heroP * 1.5));
    orb.group.scale.setScalar((1 + heroP * 0.4) * igniteScale.v);
    orb.uniforms.uScatter.value = scatter * scatter;
    orb.group.visible = heroP < 0.999;
    // Mouse parallax: orb tilts up to ±3 degrees toward the cursor.
    const tilt = THREE.MathUtils.degToRad(3);
    orb.group.rotation.set(-interaction.smooth.y * tilt, interaction.smooth.x * tilt, 0);
    // Parallax fades out as we reach the laptop, so the screen never wobbles.
    const calm = 1 - rig.between('screen-hold', 'lean');
    rig.offset.set(interaction.smooth.x * 0.12 * calm, interaction.smooth.y * 0.08 * calm, 0);
    orb.update(dt, time);
    night += (nightTarget - night) * (1 - Math.exp(-dt * 3));
    world.update(time, night, rig.between('lean', 'dive'));

    rig.update(dt);
    renderer.render(scene, rig.camera);
    if (++frames === 2) resolveFirst();
    watch(dt);
  });

  const igniteScale = { v: 1 };
  document.documentElement.classList.add('has-gl');
  document.documentElement.dataset.tier = tier;

  // Debug helper: in the browser console, run __lab.stop() or __lab.tier().
  (window as unknown as { __lab: unknown }).__lab = { stop: () => rig.stopName, tier: () => tier };

  return {
    tier,
    firstFrame,
    setPaused: (p) => (paused = p),
    ignite() {
      gsap.fromTo(igniteScale, { v: 0.6 }, { v: 1, duration: 1.2, ease: 'expo.out' });
      gsap.fromTo(orb.uniforms.uFlash, { value: 1 }, { value: 0, duration: 1.4, ease: 'power2.out' });
    },
  };
}
