// Camera rig: one smooth path through the whole lab.
// Two CatmullRom curves (smooth curves through fixed points): one for where the
// camera IS, one for where it LOOKS. Each point is tied to a scroll position
// on the page, so the camera always arrives as its section arrives.
import * as THREE from 'three';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export interface Stop {
  name: string;
  pos: THREE.Vector3;
  look: THREE.Vector3;
  /** When this stop is reached: an element + ScrollTrigger start string, or a
   *  function returning a scroll position in px (used inside pinned sections). */
  at: [string, string] | 'start' | 'end' | (() => number);
}

/** Scroll range (px) of a pinned section, read from its own ScrollTrigger. */
function pinRange(selector: string): { start: number; end: number } {
  const el = document.querySelector(selector);
  const st = ScrollTrigger.getAll().find((t) => t.pin === el);
  if (st) return { start: st.start, end: st.end };
  const top = el ? el.getBoundingClientRect().top + scrollY : 0;
  return { start: top, end: top + innerHeight };
}
const vh = (n: number) => innerHeight * n;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// World layout (metres): road runs along -z, ocean at x < -4, city at x > 15.
// The sun sets over the ocean, ahead and to the left.
export const STOPS: Stop[] = [
  { name: 'hero', pos: v(1.2, 2.1, 7), look: v(-1.2, 1.4, -40), at: 'start' },
  { name: 'hero-out', pos: v(1.5, 3.0, 12), look: v(-2, 2.2, -40), at: ['#about', 'top bottom'] },
  { name: 'ribbons', pos: v(1.5, 3.2, -8), look: v(-8, 4, -80), at: ['#about', 'top top'] },
  { name: 'about', pos: v(3, 4, -32), look: v(-6, 5, -110), at: ['#about', 'bottom bottom'] },
  { name: 'record', pos: v(5, 5, -60), look: v(26, 14, -120), at: ['#service-record', 'top center'] },
  { name: 'record-end', pos: v(6, 7, -95), look: v(24, 16, -160), at: ['#service-record', 'bottom center'] },
  // The story: fly to the lit window, slip inside, end over the coder's shoulder.
  { name: 'approach', pos: v(7, 14.8, -138), look: v(21, 14.2, -148), at: ['#case-files', 'top bottom'] },
  { name: 'window', pos: v(17.2, 14.5, -148.4), look: v(22.2, 13.7, -147.8), at: ['#case-files', 'top 15%'] },
  { name: 'inside', pos: v(21.55, 14.3, -149.5), look: v(22.25, 13.5, -147.4), at: () => pinRange('.files__stage').start + vh(1.6) },
  { name: 'screen', pos: v(21.25, 14.25, -149.35), look: v(22.75, 13.6, -147.6), at: () => pinRange('.stack').start },
  // Hold the over-shoulder view (drifting in slightly) while the Stack panel is pinned.
  { name: 'screen-hold', pos: v(21.35, 14.2, -149.15), look: v(22.7, 13.58, -147.55), at: () => pinRange('.stack').end - vh(0.2) },
  // 'lean' and 'dive' are aimed at the real laptop screen at start-up (see setStop).
  { name: 'lean', pos: v(21.8, 13.7, -147.8), look: v(22.2, 13.5, -147.4), at: () => pinRange('.contact').start },
  { name: 'dive', pos: v(22.2, 13.5, -147.6), look: v(22.2, 13.5, -147.4), at: () => pinRange('.contact').start + vh(0.75) },
  { name: 'end', pos: v(22.2, 13.5, -147.6), look: v(22.2, 13.5, -147.4), at: 'end' },
];

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private posCurve: THREE.CatmullRomCurve3;
  private lookCurve: THREE.CatmullRomCurve3;
  private keys: number[] = []; // scroll y (px) at each stop
  private target = 0; // curve parameter we are heading to (0..1)
  private current = 0;
  private look = new THREE.Vector3();
  /** Extra offsets (mouse parallax, push-ins) added on top of the path. */
  readonly offset = new THREE.Vector3();
  readonly lookOffset = new THREE.Vector3();
  instant = false;

  constructor() {
    // Near plane 0.03 m: the camera ends a few centimetres from the laptop screen.
    this.camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.03, 1200);
    this.posCurve = new THREE.CatmullRomCurve3(STOPS.map((s) => s.pos), false, 'centripetal');
    this.lookCurve = new THREE.CatmullRomCurve3(STOPS.map((s) => s.look), false, 'centripetal');
    this.measure();
    ScrollTrigger.addEventListener('refresh', () => this.measure());
    this.update(0, true);
  }

  /** Move a stop (e.g. to aim at an object whose position is only known at run time). */
  setStop(name: string, pos: THREE.Vector3, look: THREE.Vector3): void {
    const i = STOPS.findIndex((s) => s.name === name);
    if (i < 0) return;
    this.posCurve.points[i].copy(pos);
    this.lookCurve.points[i].copy(look);
  }

  /** 0..1 progress of the camera between two named stops. */
  between(from: string, to: string): number {
    const n = STOPS.length - 1;
    const a = STOPS.findIndex((s) => s.name === from) / n;
    const b = STOPS.findIndex((s) => s.name === to) / n;
    return THREE.MathUtils.clamp((this.current - a) / (b - a), 0, 1);
  }

  /** Recompute the scroll position of each stop (after layout changes). */
  measure(): void {
    const max = ScrollTrigger.maxScroll(window);
    this.keys = STOPS.map((s) => {
      if (s.at === 'start') return 0;
      if (s.at === 'end') return max;
      if (typeof s.at === 'function') return Math.min(s.at(), max);
      const st = ScrollTrigger.create({ trigger: s.at[0], start: s.at[1] });
      const y = st.start;
      st.kill();
      return Math.min(y, max);
    });
    // Keep keys strictly increasing so the mapping never runs backwards.
    for (let i = 1; i < this.keys.length; i++) this.keys[i] = Math.max(this.keys[i], this.keys[i - 1] + 1);
  }

  /** Name of the stop the camera is closest to (handy for debugging). */
  get stopName(): string {
    return STOPS[Math.round(this.current * (STOPS.length - 1))]?.name ?? '';
  }

  private scrollToT(y: number): number {
    const k = this.keys;
    const n = k.length - 1;
    if (y <= k[0]) return 0;
    if (y >= k[n]) return 1;
    let i = 0;
    while (i < n && y > k[i + 1]) i++;
    const local = (y - k[i]) / (k[i + 1] - k[i]);
    // Ease inside each segment so the camera settles at every stop.
    const eased = local * local * (3 - 2 * local);
    return (i + eased) / n;
  }

  update(dt: number, snap = false): void {
    this.target = this.scrollToT(window.scrollY);
    if (snap || this.instant) this.current = this.target;
    else this.current += (this.target - this.current) * (1 - Math.exp(-dt * 5)); // ~ scrub: 1
    this.sample(this.posCurve, this.camera.position).add(this.offset);
    this.sample(this.lookCurve, this.look).add(this.lookOffset);
    this.camera.lookAt(this.look);
  }

  /** Point on a curve; a segment between two identical stops stays perfectly still
   *  (a plain curve would drift there, e.g. after the dive into the screen). */
  private sample(curve: THREE.CatmullRomCurve3, out: THREE.Vector3): THREE.Vector3 {
    const pts = curve.points;
    const n = pts.length - 1;
    const i = Math.min(n - 1, Math.floor(this.current * n));
    if (pts[i].distanceToSquared(pts[i + 1]) < 1e-8) return out.copy(pts[i]);
    return curve.getPoint(this.current, out);
  }

  resize(): void {
    this.camera.aspect = innerWidth / innerHeight;
    // Narrow screens: widen the view so objects don't get cropped.
    this.camera.fov = innerWidth / innerHeight < 0.8 ? 60 : 45;
    this.camera.updateProjectionMatrix();
  }
}
