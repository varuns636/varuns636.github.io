// The world: an original coastal city at sunset. Ocean on the left, a palm-lined
// highway in the middle, the skyline on the right. As you scroll, the sun sets
// and the city switches on its lights (uNight goes 0 to 1).
// Everything is generated in code: no downloaded models or textures.
import * as THREE from 'three';
import type { Tier } from './renderer';
import { createSky } from './world/sky';
import { createOcean } from './world/ocean';
import { createCity, cityMaterial } from './world/city';
import { createRoom, ROOM, type Room } from './world/room';
import { createPalms } from './world/palms';
import { createRoad } from './world/road';

export const COLORS = {
  bg: 0x0a0a0b,
  text: 0xededef,
  accent: 0xff4d2e,
};

export interface World {
  scene: THREE.Scene;
  room: Room;
  /** night: 0 = sunset, 1 = full night. dive: 0..1 into the laptop screen. */
  update(time: number, night: number, dive: number): void;
}

/** World position of the room: floor level, middle of the window wall. */
export const ROOM_ORIGIN = new THREE.Vector3(20, 12.6, -148);

/** Tower blocks around the room, leaving the window opening and room space empty. */
function createTower(material: THREE.ShaderMaterial): THREE.InstancedMesh {
  const o = ROOM_ORIGIN;
  const { depth, height, winY0, winY1, winZ } = ROOM;
  const T = 14; // tower depth (x)
  const F = 0.3; // facade thickness around the window
  const back = depth + 0.05;
  const z0 = o.z - winZ;
  const w = 2 * winZ;
  // [sizeX, sizeY, sizeZ, minX, minY, minZ] in world units.
  const blocks: number[][] = [
    [T, o.y, w, o.x, 0, z0], // under the room
    [F, winY0, w, o.x, o.y, z0], // window sill
    [F, height - winY1, w, o.x, o.y + winY1, z0], // above the window
    [T, 70 - (o.y + height), w, o.x, o.y + height, z0], // above the room
    [T - back, height, w, o.x + back, o.y, z0], // behind the room
    [T, 70, 12, o.x, 0, z0 - 12], // left part of the tower
    [T, 70, 12, o.x, 0, o.z + winZ], // right part of the tower
  ];
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0.5, 0.5, 0.5); // grow from the min corner
  const mesh = new THREE.InstancedMesh(geo, material, blocks.length);
  const m = new THREE.Matrix4();
  blocks.forEach(([sx, sy, sz, x, y, z], i) => mesh.setMatrixAt(i, m.makeScale(sx, sy, sz).setPosition(x, y, z)));
  mesh.frustumCulled = false;
  return mesh;
}

const FOG_NEAR = 40;
const FOG_FAR = 380;

export function createWorld(tier: Tier, pixelRatio: number): World {
  const scene = new THREE.Scene();
  const fogColor = new THREE.Color();
  scene.fog = new THREE.Fog(0x000000, FOG_NEAR, FOG_FAR);

  // Uniforms shared by every custom shader, so they all agree on time of day.
  const shared = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSunDir: { value: new THREE.Vector3() },
    uFogNear: { value: FOG_NEAR },
    uFogFar: { value: FOG_FAR },
    uFogColor: { value: new THREE.Color() },
  };

  scene.add(createSky(shared));
  scene.add(createOcean(shared));
  scene.add(createCity(shared, tier === 'low' ? 120 : 220));
  scene.add(createPalms(tier === 'low' ? 30 : 60));
  // The story tower: a facade with one real window, and the room behind it.
  const room = createRoom();
  room.group.position.copy(ROOM_ORIGIN);
  scene.add(room.group);
  // Fewer lit windows on the story tower, so the one real window stands out.
  scene.add(createTower(cityMaterial(shared, 0.25)));

  const road = createRoad(tier === 'low' ? 40 : 90, pixelRatio, shared);
  scene.add(road.group);

  // Soft light for any standard materials added later (project objects etc.).
  const hemi = new THREE.HemisphereLight(0xff9a7a, 0x120a1a, 0.6);
  scene.add(hemi);

  const sun = shared.uSunDir.value as THREE.Vector3;
  return {
    scene,
    room,
    update(time, night, dive) {
      shared.uTime.value = time;
      shared.uNight.value = night;
      // The sun sinks below the horizon by the time we are 60% of the way to night.
      const elev = THREE.MathUtils.lerp(0.075, -0.06, Math.min(1, night / 0.6));
      sun.set(-0.32, elev, -1).normalize();
      // Fog = the colour of the horizon, so distant things melt into the sky.
      fogColor.setRGB(
        THREE.MathUtils.lerp(1.0, 0.16, night),
        THREE.MathUtils.lerp(0.5, 0.06, night),
        THREE.MathUtils.lerp(0.3, 0.16, night),
        THREE.SRGBColorSpace,
      );
      (scene.fog as THREE.Fog).color.copy(fogColor);
      (shared.uFogColor.value as THREE.Color).setRGB(
        THREE.MathUtils.lerp(1.0, 0.16, night),
        THREE.MathUtils.lerp(0.5, 0.06, night),
        THREE.MathUtils.lerp(0.3, 0.16, night),
      );
      hemi.intensity = THREE.MathUtils.lerp(0.6, 0.15, night);
      road.update(time);
      room.update(time, dive);
    },
  };
}
