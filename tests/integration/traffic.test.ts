import { readFileSync } from 'node:fs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin';
import { Scene } from '@babylonjs/core/scene';
import HavokPhysics from '@babylonjs/havok';
import '@babylonjs/core/Physics/joinedPhysicsEngineComponent';
import '@babylonjs/core/Physics/v2/physicsEngineComponent';
import { describe, expect, it } from 'vitest';
import { Traffic } from '../../src/game/traffic';
import { buildingIndex, planBuildings } from '../../src/world/catastro';
import { OLD_TOWN } from '../../src/world/geo';
import { pointInPoly } from '../../src/world/polygon';
import { buildRoadNet, onRoad } from '../../src/world/roads';
import { makeHeight } from '../../src/world/terrain';
import type { WorldDataV2 } from '../../src/world/types';

const data = JSON.parse(readFileSync('data.json', 'utf8')) as WorldDataV2;
const h = makeHeight(data.elev);
const net = buildRoadNet(data.roads);
const { plans } = planBuildings(data.cat ?? [], net, []);

describe('tráfico y peatones (Yuka)', () => {
  it('30 s de simulación: coches por la calzada, peatones fuera de los edificios, sin choques entre coches', async () => {
    const hk = await HavokPhysics({ wasmBinary: readFileSync('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm') } as never);
    const scene = new Scene(new NullEngine());
    scene.useRightHandedSystem = true;
    scene.enablePhysics(new Vector3(0, -18, 0), new HavokPlugin(true, hk));
    const focus = new Vector3(OLD_TOWN.x, 0, OLD_TOWN.z);
    const t = new Traffic(scene, net, h, () => ({ pos: focus, car: null }), { cars: 12, peds: 24, seed: 99, blocked: buildingIndex(plans) });
    const eng = scene.getPhysicsEngine()! as unknown as { _step(d: number): void };
    let carSamples = 0, carOnRoad = 0, pedSamples = 0, pedInside = 0, overlaps = 0, moved = 0;
    const start = new Map<object, { x: number; z: number }>();
    for (let i = 0; i < 60 * 30; i++) {
      scene.onBeforePhysicsObservable.notifyObservers(scene);
      eng._step(1 / 60);
      scene.onAfterPhysicsObservable.notifyObservers(scene);
      if (i === 60 * 5) for (const a of t.agents) start.set(a, { x: a.yv.position.x, z: a.yv.position.z });
      if (i % 30 !== 0 || i < 60 * 5) continue;
      const cars = t.agents.filter((a) => a.who === 'coche');
      for (const a of cars) { carSamples++; if (onRoad(net, a.yv.position.x, a.yv.position.z, 0.8)) carOnRoad++; }
      for (let x = 0; x < cars.length; x++) for (let y = x + 1; y < cars.length; y++) {
        if (Math.hypot(cars[x]!.yv.position.x - cars[y]!.yv.position.x, cars[x]!.yv.position.z - cars[y]!.yv.position.z) < 2.2) overlaps++;
      }
      for (const a of t.agents.filter((q) => q.who === 'peaton')) {
        pedSamples++;
        const { x, z } = a.yv.position;
        if (plans.some((b) => Math.abs(b.box.x - x) < 30 && Math.abs(b.box.z - z) < 30 && pointInPoly(x, z, b.pts))) pedInside++;
      }
    }
    let pedsMoved = 0, pedsKept = 0;
    for (const a of t.agents) {
      const p = start.get(a);
      if (!p) continue;
      const far = Math.hypot(a.yv.position.x - p.x, a.yv.position.z - p.z) > 5;
      if (far) moved++;
      if (a.who === 'peaton') { pedsKept++; if (far) pedsMoved++; }
    }
    expect(t.cars).toBe(12);
    expect(t.peds).toBe(24);
    expect(carOnRoad / carSamples).toBeGreaterThan(0.95);
    expect(pedInside / pedSamples, 'peatones dentro de edificios').toBeLessThan(0.01);
    expect(overlaps).toBe(0);
    expect(moved).toBeGreaterThan(20); // la mayoría se mueve (no se quedan atascados)
    expect(pedsMoved / pedsKept, 'peatones que avanzan').toBeGreaterThan(0.8);
  }, 60_000);
});
