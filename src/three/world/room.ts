// The window scene: one lit apartment in a tower beside the highway.
// Inside, a hooded coder sits at a desk, typing on a laptop.
// Everything is built from simple shapes (boxes, capsules, cylinders).
// The coder has no face on purpose: he is a character, not a portrait.
import * as THREE from 'three';

// Room size in metres. Local origin = floor level at the middle of the window
// wall; +x goes into the room, +z runs along the window.
export const ROOM = { depth: 6.5, height: 3.6, width: 3.6, winY0: 0.9, winY1: 3.0, winZ: 1.8 };

export interface Room {
  group: THREE.Group;
  /** The laptop's screen surface (used to aim the camera dive). */
  display: THREE.Mesh;
  /** Screen size in metres. */
  screenSize: { w: number; h: number };
  /** Show a project's folder in the laptop's editor tab. */
  setProject(id: string): void;
  /** dive: 0 = editor on screen, 1 = the contact terminal on screen. */
  update(time: number, dive: number): void;
}

const mat = (color: number, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

function box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

/** A capsule stretched between two points (used for arms, legs, torso). */
function limb(a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) {
  const len = a.distanceTo(b);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(len, 0.001), 4, 10), m);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}


// ---------- Wall and floor surfaces, painted on canvases at runtime ----------
function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** Soft mottling. Random values are made on a tiny canvas (1/16 size) and
 *  stretched with smoothing, so there are no single-pixel specks that would
 *  flicker ("pixelate") while the camera moves. */
function noise(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const sw = Math.max(4, w >> 4);
  const sh = Math.max(4, h >> 4);
  const small = document.createElement('canvas');
  small.width = sw;
  small.height = sh;
  const sctx = small.getContext('2d')!;
  const img = sctx.createImageData(sw, sh);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * amount * 2;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.6;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, w, h);
  ctx.restore();
}

/** Exposed brick: rows of slightly different bricks with dark mortar. */
const brickTexture = () =>
  canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#1c1517';
    ctx.fillRect(0, 0, 512, 512);
    const bw = 64;
    const bh = 28;
    for (let row = 0; row < 512 / bh + 1; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let x = -bw; x < 512 + bw; x += bw) {
        const r = 70 + Math.random() * 30;
        ctx.fillStyle = `rgb(${r}, ${r * 0.42}, ${r * 0.36})`;
        ctx.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
      }
    }
    noise(ctx, 512, 512, 22);
  }, [3, 2]);

const plasterTexture = () =>
  canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#262a36';
    ctx.fillRect(0, 0, 256, 256);
    noise(ctx, 256, 256, 10);
  }, [4, 4]);

const woodTexture = () =>
  canvasTexture(512, 512, (ctx) => {
    const plank = 64;
    for (let y = 0; y < 512; y += plank) {
      const r = 58 + Math.random() * 18;
      ctx.fillStyle = `rgb(${r}, ${r * 0.62}, ${r * 0.42})`;
      ctx.fillRect(0, y, 512, plank - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, y + plank - 2, 512, 2);
      // Grain lines.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + 6 + Math.random() * (plank - 12);
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(170, gy + 4, 340, gy - 4, 512, gy + 2);
        ctx.stroke();
      }
      // Plank end joints.
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(Math.random() * 512, y, 2, plank - 2);
    }
    noise(ctx, 512, 512, 8);
  }, [2, 2]);

/** A real clock: shows the current time in Bengaluru (Asia/Kolkata). */
function createWallClock() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  let last = -1;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
  const draw = () => {
    const [h, m, sec] = fmt.format(new Date()).split(':').map(Number);
    if (sec === last) return;
    last = sec;
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#ededef';
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#111114';
    ctx.stroke();
    ctx.fillStyle = '#111114';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillRect(128 + Math.sin(a) * 96 - 3, 128 - Math.cos(a) * 96 - 8, 6, 16);
    }
    const hand = (angle: number, len: number, width: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.sin(angle) * len, 128 - Math.cos(angle) * len);
      ctx.stroke();
    };
    hand(((h % 12) + m / 60) * (Math.PI / 6), 58, 9, '#111114');
    hand((m + sec / 60) * (Math.PI / 30), 86, 6, '#111114');
    hand(sec * (Math.PI / 30), 92, 3, '#ff4d2e');
    tex.needsUpdate = true;
  };
  draw();
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  return { mesh, update: draw };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------- Laptop screen: a tiny code editor drawn on a canvas ----------
const CODE = [
  ['kw', 'def '], ['fn', 'triage'], ['tx', '(call):'], ['nl', ''],
  ['tx', '    '], ['cm', '# rules decide. the model only explains.'], ['nl', ''],
  ['tx', '    '], ['kw', 'if '], ['tx', 'call.fever '], ['kw', 'and '], ['tx', 'call.day < '], ['nm', '10'], ['tx', ':'], ['nl', ''],
  ['tx', '        '], ['kw', 'return '], ['tx', 'Flag.'], ['hot', 'RED'], ['nl', ''],
  ['tx', '    '], ['kw', 'if '], ['tx', 'call.missed >= '], ['nm', '2'], ['tx', ':'], ['nl', ''],
  ['tx', '        '], ['kw', 'return '], ['tx', 'Flag.'], ['st', 'AMBER'], ['nl', ''],
  ['tx', '    '], ['kw', 'return '], ['tx', 'Flag.GREEN'], ['nl', ''], ['nl', ''],
  ['kw', 'async def '], ['fn', 'ask_local'], ['tx', '(prompt):'], ['nl', ''],
  ['tx', '    reply = '], ['kw', 'await '], ['tx', 'llm.generate('], ['nl', ''],
  ['tx', '        prompt, model='], ['st', '"qwen3-1.7b"'], ['tx', ')'], ['nl', ''],
  ['tx', '    '], ['kw', 'return '], ['tx', 'guard.strict_json(reply)'], ['nl', ''],
] as const;

const TOKEN_COLORS: Record<string, string> = {
  kw: '#ff7a5c', fn: '#7fd4ff', tx: '#d7dbe3', cm: '#6b7280', nm: '#ffcf70', st: '#b9a3ff', hot: '#ff4d2e',
};

function createScreen() {
  // Drawn at 2x resolution: at the end the screen fills the whole viewport.
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2); // draw in 640 x 400 units
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const total = CODE.reduce((n, [, t]) => n + t.length, 0);
  let lastDrawn = -1;
  let tab = 'flags.py';
  let project = 'jodi';

  const draw = (typed: number, cursorOn: boolean) => {
    ctx.fillStyle = '#0c0e14';
    ctx.fillRect(0, 0, 640, 400);
    // Title bar + tabs.
    ctx.fillStyle = '#151924';
    ctx.fillRect(0, 0, 640, 34);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(18 + i * 18, 17, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#d7dbe3';
    ctx.fillStyle = '#6b7280';
    ctx.fillText(`~/${project}/`, 70, 22);
    ctx.fillStyle = '#d7dbe3';
    ctx.fillText(tab, 70 + ctx.measureText(`~/${project}/`).width, 22);
    // Code.
    ctx.font = '15px "JetBrains Mono", ui-monospace, monospace';
    let x = 52;
    let y = 66;
    let line = 1;
    let left = typed;
    const lineNo = () => {
      ctx.fillStyle = '#3b4252';
      ctx.fillText(String(line).padStart(2, ' '), 12, y);
    };
    lineNo();
    for (const [kind, text] of CODE) {
      if (left <= 0) break;
      if (kind === 'nl') {
        x = 52;
        y += 22;
        line++;
        lineNo();
        continue;
      }
      const part = text.slice(0, left);
      left -= part.length;
      ctx.fillStyle = TOKEN_COLORS[kind];
      ctx.fillText(part, x, y);
      x += ctx.measureText(part).width;
    }
    if (cursorOn) {
      ctx.fillStyle = '#ff4d2e';
      ctx.fillRect(x + 1, y - 14, 8, 18);
    }
    // Status bar.
    ctx.fillStyle = '#ff4d2e';
    ctx.fillRect(0, 378, 640, 22);
    ctx.fillStyle = '#0a0a0b';
    ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('main  ●  python  ●  local model: on-device', 12, 393);
    tex.needsUpdate = true;
  };

  // While the camera dives into the screen, a terminal fades in on top of the
  // editor and "opens" the contact card. Every line here also exists in the
  // page's HTML (contact section), so nothing is canvas-only.
  const TERM = [
    ['#7fd4ff', 'varun@blr ~ % ./contact --open'],
    ['#6b7280', 'loading contact card ...'],
    ['#d7dbe3', '  email     varunsit01@gmail.com'],
    ['#d7dbe3', '  github    github.com/varuns636'],
    ['#d7dbe3', '  linkedin  linkedin.com/in/varuns636'],
    ['#ff4d2e', '  status    seeking internships'],
  ];
  const drawTerminal = (k: number, time: number) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.4);
    ctx.fillStyle = '#07080c';
    ctx.fillRect(0, 0, 640, 400);
    // Window chrome stays: the contact card will sit inside this "window".
    ctx.fillStyle = '#10121a';
    ctx.fillRect(0, 0, 640, 26);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(16 + i * 15, 13, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#6b7280';
    ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('varun@blr — contact', 320, 17);
    ctx.textAlign = 'left';
    // The command lines type in, then fade away to leave a clean screen.
    const lines = 1 - smooth(0.78, 0.98, k);
    ctx.globalAlpha = Math.min(1, k * 1.4) * lines;
    ctx.font = '15px "JetBrains Mono", ui-monospace, monospace';
    const shown = Math.floor(k * TERM.length * 1.4);
    TERM.slice(0, shown).forEach(([c, t], i) => {
      ctx.fillStyle = c;
      ctx.fillText(t, 28, 62 + i * 26);
    });
    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = '#ff4d2e';
      ctx.fillRect(28, 62 + Math.min(shown, TERM.length) * 26 - 14, 8, 18);
    }
    ctx.restore();
  };

  return {
    texture: tex,
    /** Show which project is open (follows the active case file). */
    setProject(id: string) {
      project = id;
      tab = 'main';
      lastDrawn = -1;
    },
    // Types about 14 characters a second, pauses, then starts again.
    update(time: number, dive = 0) {
      if (dive > 0.01) {
        const cycle = total / 14 + 3;
        draw(Math.min(total, Math.floor((time % cycle) * 14)), false);
        drawTerminal(Math.min(1, dive), time);
        tex.needsUpdate = true;
        lastDrawn = -1;
        return;
      }
      const cycle = total / 14 + 3;
      const t = time % cycle;
      const typed = Math.min(total, Math.floor(t * 14));
      const cursor = Math.floor(time * 2) % 2 === 0;
      const key = typed * 2 + (cursor ? 1 : 0);
      if (key !== lastDrawn) {
        lastDrawn = key;
        draw(typed, cursor);
      }
    },
  };
}

// ---------- The coder ----------
function createCoder() {
  const g = new THREE.Group();
  const hoodie = mat(0x3b4156, 0.85);
  const pants = mat(0x15161c, 0.9);
  const skin = mat(0x8a6150, 0.7);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // Torso leaning slightly toward the laptop.
  g.add(limb(v(0, 0.62, -0.02), v(0, 1.0, 0.08), 0.19, hoodie));
  // Head inside a raised hood (no face).
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), hoodie);
  hood.position.set(0, 1.27, 0.11);
  hood.scale.set(1, 1.08, 1.12);
  const head = new THREE.Group();
  head.add(hood);
  g.add(head);
  // Legs: thighs forward, shins down.
  for (const s of [-1, 1]) {
    g.add(limb(v(s * 0.1, 0.52, 0), v(s * 0.11, 0.52, 0.42), 0.075, pants));
    g.add(limb(v(s * 0.11, 0.52, 0.42), v(s * 0.11, 0.08, 0.46), 0.065, pants));
    g.add(box(0.1, 0.07, 0.22, mat(0x0d0d10), s * 0.11, 0.035, 0.52));
  }
  // Arms reaching to the keyboard. Hands bob while typing.
  const hands: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const shoulder = v(s * 0.21, 0.98, 0.08);
    const elbow = v(s * 0.25, 0.76, 0.3);
    const hand = v(s * 0.11, 0.8, 0.58);
    g.add(limb(shoulder, elbow, 0.065, hoodie));
    g.add(limb(elbow, hand, 0.055, hoodie));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin);
    h.position.copy(hand).add(v(0, -0.005, 0.03));
    h.scale.set(1, 0.6, 1.3);
    g.add(h);
    hands.push(h);
  }
  return {
    group: g,
    update(time: number) {
      hands[0].position.y = 0.795 + Math.max(0, Math.sin(time * 17)) * 0.012;
      hands[1].position.y = 0.795 + Math.max(0, Math.sin(time * 19 + 1.3)) * 0.012;
      head.rotation.x = Math.sin(time * 0.7) * 0.03;
      head.rotation.y = Math.sin(time * 0.31) * 0.05;
    },
  };
}

export function createRoom(): Room {
  const group = new THREE.Group();
  const { depth, height, width } = ROOM;

  // Shell: plank floor, brick back wall, painted side walls, dark ceiling.
  // The window wall is the tower facade itself.
  const plaster = new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.95 });
  const brick = new THREE.MeshStandardMaterial({ map: brickTexture(), roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.6 });
  group.add(box(depth, 0.05, width, floorMat, depth / 2, -0.025, 0));
  group.add(box(depth, 0.05, width, mat(0x15161c, 0.95), depth / 2, height + 0.025, 0));
  group.add(box(0.05, height, width, brick, depth + 0.025, height / 2, 0));
  group.add(box(depth, height, 0.05, plaster, depth / 2, height / 2, -width / 2 - 0.025));
  group.add(box(depth, height, 0.05, plaster, depth / 2, height / 2, width / 2 + 0.025));
  // Skirting boards.
  const trim = mat(0x0f1015, 0.6);
  group.add(box(depth, 0.1, 0.02, trim, depth / 2, 0.05, -width / 2 + 0.01));
  group.add(box(depth, 0.1, 0.02, trim, depth / 2, 0.05, width / 2 - 0.01));
  // Rug under the chair: dark with one accent stripe.
  const rug = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#1a1b24';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#3a3d4d';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.fillStyle = '#ff4d2e';
    ctx.fillRect(14, 200, 228, 8);
    noise(ctx, 256, 256, 14);
  });
  const rugMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), new THREE.MeshStandardMaterial({ map: rug, roughness: 1 }));
  rugMesh.rotation.x = -Math.PI / 2;
  rugMesh.position.set(2.3, 0.004, 0.1);
  group.add(rugMesh);

  // Wall behind the laptop (+z): pinboard with sticky notes, a poster, the clock.
  const wallZ = width / 2 - 0.02;
  const board = box(1.1, 0.7, 0.02, mat(0x6b4b34, 0.95), 2.5, 1.75, wallZ);
  group.add(board);
  const noteColors = [0xffcf70, 0xff4d2e, 0x7fd4ff, 0xededef, 0xffcf70, 0xb9a3ff];
  noteColors.forEach((c, i) => {
    const n = box(0.16, 0.16, 0.005, mat(c, 0.9), 2.08 + (i % 3) * 0.36 + (i > 2 ? 0.1 : 0), 1.92 - Math.floor(i / 3) * 0.3, wallZ - 0.015);
    n.rotation.z = (Math.random() - 0.5) * 0.3;
    group.add(n);
  });
  const poster = canvasTexture(256, 360, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 360);
    g.addColorStop(0, '#2a1840');
    g.addColorStop(0.55, '#d0436e');
    g.addColorStop(1, '#ff8a4c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 360);
    ctx.fillStyle = '#ffe3b0';
    ctx.beginPath();
    ctx.arc(128, 220, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#120c1c';
    for (let i = 0; i < 5; i++) ctx.fillRect(0, 222 + i * 14, 256, 4 + i);
    ctx.fillRect(0, 290, 256, 70);
    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#ededef';
    ctx.fillText('SHIP IT', 22, 56);
  });
  const posterMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), new THREE.MeshStandardMaterial({ map: poster, roughness: 0.7 }));
  posterMesh.rotation.y = Math.PI;
  posterMesh.position.set(4.0, 1.85, wallZ - 0.01);
  group.add(posterMesh);
  group.add(box(0.64, 0.88, 0.015, mat(0x0c0c10), 4.0, 1.85, wallZ));
  const clock = createWallClock();
  clock.mesh.rotation.y = Math.PI;
  clock.mesh.position.set(1.4, 2.55, wallZ - 0.01);
  group.add(clock.mesh);

  // Accent LED strip along the ceiling edge (the one strong colour).
  const led = new THREE.Mesh(new THREE.BoxGeometry(depth - 0.4, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xff4d2e }));
  led.position.set(depth / 2, height - 0.08, -width / 2 + 0.08);
  group.add(led);
  const ledLight = new THREE.PointLight(0xff4d2e, 3, 6, 2);
  ledLight.position.set(depth / 2, height - 0.4, -width / 2 + 0.6);
  group.add(ledLight);

  // Desk by the window, running along z. The coder faces +z.
  const deskX = 2.2;
  const wood = mat(0x2b211b, 0.7);
  const metal = mat(0x30323a, 0.4, 0.6);
  group.add(box(1.0, 0.04, 1.6, wood, deskX, 0.75, 0.55)); // top
  group.add(box(0.04, 0.73, 0.04, metal, deskX - 0.45, 0.365, -0.2));
  group.add(box(0.04, 0.73, 0.04, metal, deskX + 0.45, 0.365, -0.2));
  group.add(box(0.04, 0.73, 0.04, metal, deskX - 0.45, 0.365, 1.3));
  group.add(box(0.04, 0.73, 0.04, metal, deskX + 0.45, 0.365, 1.3));

  // Laptop: base + hinged lid with the live code screen.
  const laptop = new THREE.Group();
  laptop.position.set(deskX, 0.77, 0.62);
  const shell = mat(0x9aa0aa, 0.35, 0.7);
  laptop.add(box(0.36, 0.015, 0.25, shell, 0, 0.0075, 0));
  laptop.add(box(0.31, 0.002, 0.1, mat(0x1a1b20), 0, 0.016, -0.02)); // keyboard
  const lid = new THREE.Group();
  lid.position.set(0, 0.015, 0.125);
  lid.rotation.x = 0.32; // opened a bit past vertical, tilted back
  lid.add(box(0.36, 0.24, 0.01, shell, 0, 0.12, 0.005));
  const screen = createScreen();
  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.206),
    new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false }),
  );
  display.rotation.y = Math.PI; // faces the coder (-z)
  display.position.set(0, 0.12, -0.001);
  lid.add(display);
  laptop.add(lid);
  group.add(laptop);
  const screenLight = new THREE.PointLight(0x8ab8ff, 2.2, 3, 2);
  screenLight.position.set(deskX, 1.0, 0.45);
  group.add(screenLight);

  // Desk lamp: warm pool of light.
  const lamp = new THREE.Group();
  lamp.position.set(deskX + 0.3, 0.77, 1.15);
  lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 16), metal));
  const arm = limb(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.05, 0.42, -0.1), 0.012, metal);
  lamp.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 16, 1, true), mat(0x30323a, 0.5, 0.4));
  shade.position.set(-0.08, 0.42, -0.18);
  shade.rotation.x = 0.9;
  lamp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  bulb.position.set(-0.08, 0.39, -0.2);
  lamp.add(bulb);
  group.add(lamp);
  const lampLight = new THREE.PointLight(0xffc27a, 4, 4, 2);
  lampLight.position.set(deskX + 0.22, 1.1, 0.95);
  group.add(lampLight);

  // Mug with a tiny steam wisp, and a plant.
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), mat(0xededef, 0.4));
  mug.position.set(deskX - 0.32, 0.82, 0.95);
  group.add(mug);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 12), mat(0x5a3a2c));
  pot.position.set(deskX - 0.3, 0.85, 1.25);
  group.add(pot);
  const leaf = mat(0x2f5a3a, 0.8);
  for (let i = 0; i < 7; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), leaf);
    const a = (i / 7) * Math.PI * 2;
    l.position.set(deskX - 0.3 + Math.cos(a) * 0.07, 1.0 + (i % 3) * 0.05, 1.25 + Math.sin(a) * 0.07);
    l.scale.set(0.45, 1.0, 0.28);
    l.rotation.set(Math.cos(a) * 0.5, a, Math.sin(a) * 0.5);
    group.add(l);
  }

  // Chair.
  const chair = new THREE.Group();
  chair.position.set(deskX, 0, -0.05);
  const fabric = mat(0x121318, 0.9);
  chair.add(box(0.5, 0.07, 0.48, fabric, 0, 0.46, 0));
  chair.add(box(0.48, 0.62, 0.06, fabric, 0, 0.84, -0.27));
  chair.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), metal).translateY(0.22));
  chair.add(box(0.5, 0.03, 0.06, metal, 0, 0.03, 0));
  chair.add(box(0.06, 0.03, 0.5, metal, 0, 0.03, 0));
  group.add(chair);

  // The coder, sitting on the chair.
  const coder = createCoder();
  coder.group.position.set(deskX, 0, -0.05);
  group.add(coder.group);

  // Back wall: shelf with books, and a neon </> sign.
  const shelf = box(0.25, 0.03, 2.2, wood, depth - 0.15, 1.9, 0.4);
  group.add(shelf);
  const bookColors = [0xff4d2e, 0x2b2f3a, 0x7fd4ff, 0xededef, 0x3a2f2b, 0x56607a];
  for (let i = 0; i < 14; i++) {
    const h = 0.2 + ((i * 37) % 10) / 60;
    group.add(box(0.18, h, 0.05, mat(bookColors[i % bookColors.length], 0.8), depth - 0.15, 1.915 + h / 2, -0.55 + i * 0.065));
  }
  const neonCanvas = document.createElement('canvas');
  neonCanvas.width = 256;
  neonCanvas.height = 128;
  const nctx = neonCanvas.getContext('2d')!;
  nctx.font = '700 88px "JetBrains Mono", ui-monospace, monospace';
  nctx.textAlign = 'center';
  nctx.textBaseline = 'middle';
  nctx.shadowColor = '#ff4d2e';
  nctx.shadowBlur = 18;
  nctx.fillStyle = '#ffb3a3';
  nctx.fillText('</>', 128, 66);
  const neonTex = new THREE.CanvasTexture(neonCanvas);
  neonTex.colorSpace = THREE.SRGBColorSpace;
  const neon = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.5),
    new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, toneMapped: false, depthWrite: false }),
  );
  neon.position.set(depth - 0.03, 2.65, 0.4);
  neon.rotation.y = -Math.PI / 2;
  group.add(neon);
  const neonLight = new THREE.PointLight(0xff4d2e, 2.5, 4, 2);
  neonLight.position.set(depth - 0.6, 2.6, 0.4);
  group.add(neonLight);

  // Window frame (thin dark bars around the opening, plus one mullion).
  const frame = mat(0x0c0c10, 0.6, 0.3);
  const { winY0, winY1, winZ } = ROOM;
  group.add(box(0.12, 0.06, winZ * 2 + 0.1, frame, 0, winY0, 0));
  group.add(box(0.12, 0.06, winZ * 2 + 0.1, frame, 0, winY1, 0));
  group.add(box(0.12, winY1 - winY0, 0.06, frame, 0, (winY0 + winY1) / 2, -winZ));
  group.add(box(0.12, winY1 - winY0, 0.06, frame, 0, (winY0 + winY1) / 2, winZ));

  group.add(new THREE.AmbientLight(0x50506a, 0.9));
  // Cool fill from the window side (city light) so the coder's outline reads.
  const fill = new THREE.PointLight(0x9fb8ff, 3, 6, 2);
  fill.position.set(0.6, 2.4, -1.2);
  group.add(fill);

  return {
    group,
    display,
    setProject: (id) => screen.setProject(id),
    screenSize: { w: 0.33, h: 0.206 },
    update(time, dive) {
      screen.update(time, dive);
      clock.update();
      coder.update(time);
      neonLight.intensity = 2.3 + Math.sin(time * 3.1) * 0.15 + (Math.sin(time * 23) > 0.97 ? -1.2 : 0); // flicker
    },
  };
}
