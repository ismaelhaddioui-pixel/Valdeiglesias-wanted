import { readFileSync } from 'node:fs';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody';
import { PhysicsShapeBox } from '@babylonjs/core/Physics/v2/physicsShape';
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin';
import { Scene } from '@babylonjs/core/scene';
import HavokPhysics from '@babylonjs/havok';
import '@babylonjs/core/Physics/joinedPhysicsEngineComponent';
import '@babylonjs/core/Physics/v2/physicsEngineComponent';
import { beforeEach, describe, expect, it } from 'vitest';
import { Vehicle } from '../../src/game/vehicle';

const hkP = HavokPhysics({ wasmBinary: readFileSync('node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm') } as never);

let scene: Scene;
let car: Vehicle;
function step(seconds: number, each?: () => void): void {
  const eng = scene.getPhysicsEngine()! as unknown as { _step(d: number): void };
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    scene.onBeforePhysicsObservable.notifyObservers(scene);
    eng._step(1 / 60);
    scene.onAfterPhysicsObservable.notifyObservers(scene);
    each?.();
  }
}

beforeEach(async () => {
  scene = new Scene(new NullEngine());
  scene.useRightHandedSystem = true;
  scene.enablePhysics(new Vector3(0, -18, 0), new HavokPlugin(true, await hkP));
  const ground = new Mesh('suelo', scene);
  const gb = new PhysicsBody(ground, PhysicsMotionType.STATIC, false, scene);
  gb.shape = new PhysicsShapeBox(new Vector3(0, -0.5, 0), Quaternion.Identity(), new Vector3(2000, 1, 2000), scene);
  car = new Vehicle(scene, new Vector3(0, 1.2, 0), 0, '#c0392b');
});

describe('coche (vehículo de rayos sobre Havok)', () => {
  it('cae, se asienta sobre las cuatro ruedas y se queda quieto', () => {
    step(3);
    expect(car.contact.every(Boolean)).toBe(true);
    expect(car.flipped).toBe(false);
    expect(car.body.getLinearVelocity().length()).toBeLessThan(0.15);
    // ni hundido ni flotando: la parte baja de la carrocería a unos 15-45 cm del suelo
    const bottom = car.position.y + 0.1 - car.spec.size[1] / 2;
    expect(bottom).toBeGreaterThan(0.1);
    expect(bottom).toBeLessThan(0.6);
  });

  it('acelera de forma creíble y respeta la velocidad máxima', () => {
    step(2);
    car.input = { throttle: 1, steer: 0, handbrake: false };
    step(4);
    const v4 = car.speed;
    expect(v4).toBeGreaterThan(12);           // 0-50 km/h en ~4 s
    step(12);
    expect(car.speed).toBeLessThan(car.spec.maxSpeed + 1.5);
    expect(car.speed).toBeGreaterThan(25);
    expect(Math.abs(car.position.x)).toBeLessThan(3); // va recto
    expect(car.flipped).toBe(false);
  });

  it('gira con el volante sin volcar y frena hasta pararse', () => {
    step(2);
    car.input = { throttle: 1, steer: 0, handbrake: false };
    step(3);
    car.input = { throttle: 0.6, steer: 1, handbrake: false };
    let minUp = 1;
    step(3, () => { minUp = Math.min(minUp, car.root.computeWorldMatrix(true).getRow(1)!.y); });
    expect(Math.abs(car.heading)).toBeGreaterThan(1); // ha girado más de 57°
    expect(minUp).toBeGreaterThan(0.85);               // sin inclinarse demasiado
    // frenar con "atrás": se para en menos de 3 s (y después, si sigues, iría marcha atrás)
    car.input = { throttle: -1, steer: 0, handbrake: false };
    let stopAt = -1, t = 0;
    step(3, () => { t += 1 / 60; if (stopAt < 0 && car.speed < 0.5) stopAt = t; });
    expect(stopAt).toBeGreaterThan(0);
    expect(stopAt).toBeLessThan(3);
  });

  it('marcha atrás', () => {
    step(2);
    car.input = { throttle: -1, steer: 0, handbrake: false };
    step(3);
    expect(car.speed).toBeLessThan(-3);
  });
});
