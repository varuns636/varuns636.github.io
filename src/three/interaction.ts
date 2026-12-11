// Pointer interaction with 3D objects: a raycaster (an invisible ray from the
// mouse into the scene) finds what is under the cursor.
// The canvas sits behind the HTML, so we listen on the window instead.
import * as THREE from 'three';

export interface Hoverable {
  object: THREE.Object3D;
  label: string; // cursor label, e.g. "TALK", "INSPECT"
  enabled?: () => boolean;
  onEnter?: () => void;
  onLeave?: () => void;
  onClick?: () => void;
}

export class Interaction {
  readonly pointer = new THREE.Vector2(9, 9); // off-screen until the mouse moves
  /** Smoothed pointer for parallax, -1..1. */
  readonly smooth = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private items: Hoverable[] = [];
  private current: Hoverable | null = null;
  private overUI = false;
  private active = matchMedia('(hover: hover) and (pointer: fine)').matches;

  constructor(private camera: THREE.Camera) {
    if (!this.active) return; // touch devices: no hover effects
    addEventListener('pointermove', (e) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      // Don't steal hover from real links and buttons on top of the canvas.
      this.overUI = Boolean((e.target as HTMLElement).closest('a, button, input, dialog, .file__card, .contact__card'));
    }, { passive: true });
    addEventListener('pointerleave', () => this.pointer.set(9, 9));
    addEventListener('click', (e) => {
      if (this.current?.onClick && !(e.target as HTMLElement).closest('a, button, dialog')) this.current.onClick();
    });
  }

  add(item: Hoverable): void {
    this.items.push(item);
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-dt * 4);
    const px = Math.abs(this.pointer.x) > 1 ? 0 : this.pointer.x;
    const py = Math.abs(this.pointer.y) > 1 ? 0 : this.pointer.y;
    this.smooth.x += (px - this.smooth.x) * k;
    this.smooth.y += (py - this.smooth.y) * k;
    if (!this.active) return;

    let hit: Hoverable | null = null;
    if (!this.overUI && Math.abs(this.pointer.x) <= 1) {
      this.ray.setFromCamera(this.pointer, this.camera);
      const live = this.items.filter((i) => i.enabled?.() ?? true);
      const hits = this.ray.intersectObjects(live.map((i) => i.object), true);
      if (hits.length) hit = live.find((i) => isInside(hits[0].object, i.object)) ?? null;
    }
    if (hit !== this.current) {
      this.current?.onLeave?.();
      hit?.onEnter?.();
      this.current = hit;
      const root = document.documentElement;
      if (hit) root.dataset.cursor = hit.label;
      else delete root.dataset.cursor;
      root.classList.toggle('is-hovering-3d', Boolean(hit?.onClick));
    }
  }
}

function isInside(child: THREE.Object3D, parent: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = child; o; o = o.parent) if (o === parent) return true;
  return false;
}
