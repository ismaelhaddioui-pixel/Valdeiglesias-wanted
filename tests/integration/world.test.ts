import { readFileSync } from 'node:fs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CharacterSupportedState, PhysicsCharacterController } from '@babylonjs/core/Physics/v2/characterController';
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin';
import { Scene } from '@babylonjs/core/scene';
import HavokPhysics from '@babylonjs/havok';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildChunks } from '../../src/world/buildingGeo';
import { planBuildings, type BuildingPlan } from '../../src/world/catastro';
import { LANDMARKS, OLD_TOWN } from '../../src/world/geo';
import { addStaticWorld } from '../../src/world/physics';
import { pointInPoly } from '../../src/world/polygon';
import { buildRoadNet } from '../../src/world/roads';
import { makeHeight, terrainTile } from '../../src/world/terrain';
import type { WorldDataV2 } from '../../src/world/types';

const data = JSON.parse(readFileSync('data.json', 'utf8')) as WorldDataV2;
const h = makeHeight(data.elev);
const net = buildRoadNet(data.roads);
const { plans } = planBuildings(data.cat ?? [], net, [{ ...LANDMARKS.castillo, r: 26 }, { ...LANDMARKS.iglesia, r: 22 }]);
const { chunks, info } = buildChunks(plans, h);

describe('geometría del pueblo', () => {
  it('todas las mallas tienen números válidos e índices dentro de rango', () => {
    let tris = 0;
    for (const ch of chunks.values()) {
      for (const g of [...Object.values(ch.walls), ch.roof, ch.plain]) {
        expect(g.positions.every(Number.isFinite)).toBe(true);
        const nv = g.positions.length / 3;
        expect(g.indices.every((i) => i >= 0 && i < nv)).toBe(true);
        tris += g.indices.length / 3;
      }
    }
    expect(tris).toBeGreaterThan(100_000);
  });

  it('los tejados miran hacia arriba (orientación de caras correcta)', () => {
    let up = 0, total = 0;
    for (const ch of chunks.values()) {
      const g = ch.roof, p = g.positions, idx = g.indices;
      for (let t = 0; t < idx.length; t += 3) {
        const [a, b, c] = [idx[t]! * 3, idx[t + 1]! * 3, idx[t + 2]! * 3];
        const e1 = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
        const e2 = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
        const ny = e1[2]! * e2[0]! - e1[0]! * e2[2]!; // componente y de e1 × e2
        if (Math.abs(ny) < 1e-6) continue;
        total++; if (ny > 0) up++;
      }
    }
    expect(total).toBeGreaterThan(1000);
    expect(up / total).toBeGreaterThan(0.97);
  });

  it('cada edificio tiene suelo por debajo del techo y de altura razonable', () => {
    for (const i of info) {
      expect(i.top).toBeGreaterThan(i.ground + 2.5);
      expect(i.top - i.ground).toBeLessThan(40);
      expect(i.base).toBeLessThanOrEqual(i.ground);
    }
  });
});

describe('física con Havok', () => {
  let scene: Scene;
  let target: BuildingPlan;
  let origin: Vector3;

  beforeAll(async () => {
    const hk = await HavokPhysics({ wasmBinary: readFileSync('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm') } as never);
    scene = new Scene(new NullEngine());
    scene.useRightHandedSystem = true;
    scene.enablePhysics(new Vector3(0, -18, 0), new HavokPlugin(false, hk));
    // un punto de calle del casco viejo y el edificio más cercano a él
    let best = { d: Infinity, x: 0, z: 0 };
    net.grid.near(OLD_TOWN.x, OLD_TOWN.z, 150, (sg) => {
      if (!sg.drive) return;
      const mx = sg.ax + sg.dx * 0.5, mz = sg.az + sg.dz * 0.5, d = Math.hypot(mx - OLD_TOWN.x, mz - OLD_TOWN.z);
      if (d < best.d && !plans.some((p) => pointInPoly(mx, mz, p.pts))) best = { d, x: mx, z: mz };
    });
    target = plans.slice().sort((a, b) => Math.hypot(a.box.x - best.x, a.box.z - best.z) - Math.hypot(b.box.x - best.x, b.box.z - best.z))[0]!;
    const near = plans.filter((p) => Math.hypot(p.box.x - target.box.x, p.box.z - target.box.z) < 120);
    const terrain: Mesh[] = [];
    for (const [dx, dz] of [[-60, -60], [60, -60], [-60, 60], [60, 60]] as const) {
      const t = terrainTile(h, target.box.x + dx, target.box.z + dz, 120, 24), m = new Mesh('t', scene), vd = new VertexData();
      Object.assign(vd, t); vd.applyToMesh(m); terrain.push(m);
    }
    addStaticWorld(scene, terrain, near, near.map((p) => info[plans.indexOf(p)]!));
    origin = new Vector3(best.x, 0, best.z);
    origin.y = h(origin.x, origin.z) + 1.2;
  });

  it('un personaje que anda contra un edificio no lo atraviesa', () => {
    const ctl = new PhysicsCharacterController(origin, { capsuleHeight: 1.8, capsuleRadius: 0.35 }, scene);
    const dir = new Vector3(target.box.x - origin.x, 0, target.box.z - origin.z).normalize();
    const g = new Vector3(0, -18, 0), dt = 1 / 60;
    const eng = scene.getPhysicsEngine()!;
    for (let i = 0; i < 60 * 5; i++) {
      const sup = ctl.checkSupport(dt, new Vector3(0, -1, 0));
      let vel = ctl.getVelocity();
      if (sup.supportedState === CharacterSupportedState.SUPPORTED) {
        vel = ctl.calculateMovement(dt, dir, sup.averageSurfaceNormal, vel, sup.averageSurfaceVelocity, dir.scale(5), Vector3.Up());
      } else vel = vel.add(g.scale(dt));
      ctl.setVelocity(vel); ctl.integrate(dt, sup, g);
      (eng as unknown as { _step(d: number): void })._step(dt);
      const p = ctl.getPosition();
      expect(pointInPoly(p.x, p.z, target.pts)).toBe(false);
    }
    const end = ctl.getPosition();
    // ha avanzado hasta la pared (no se ha quedado quieto ni ha caído por el suelo)
    expect(Math.hypot(end.x - origin.x, end.z - origin.z)).toBeGreaterThan(1);
    expect(end.y).toBeGreaterThan(h(end.x, end.z) - 0.5);
    // y se ha quedado pegado a la fachada (a menos de un metro del contorno, contando el radio)
    let edge = Infinity;
    const pts = target.pts;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, az] = pts[j]!, [bx, bz] = pts[i]!, dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((end.x - ax) * dx + (end.z - az) * dz) / (dx * dx + dz * dz || 1)));
      edge = Math.min(edge, Math.hypot(end.x - ax - dx * t, end.z - az - dz * t));
    }
    expect(edge).toBeLessThan(1.2);
  });

  it('un rayo hacia abajo encuentra el suelo a la altura del relieve', () => {
    const eng = scene.getPhysicsEngine()! as unknown as { raycast(a: Vector3, b: Vector3): { hasHit: boolean; hitPointWorld: Vector3 } };
    const r = eng.raycast(new Vector3(origin.x, 2000, origin.z), new Vector3(origin.x, -100, origin.z));
    expect(r.hasHit).toBe(true);
    expect(Math.abs(r.hitPointWorld.y - h(origin.x, origin.z))).toBeLessThan(1.5);
  });
});
