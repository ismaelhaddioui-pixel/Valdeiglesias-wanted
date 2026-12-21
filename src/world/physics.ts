import '@babylonjs/core/Physics/joinedPhysicsEngineComponent';
import '@babylonjs/core/Physics/v2/physicsEngineComponent';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody';
import { PhysicsShapeBox, PhysicsShapeContainer, PhysicsShapeMesh } from '@babylonjs/core/Physics/v2/physicsShape';
import type { Scene } from '@babylonjs/core/scene';
import type { BuiltInfo } from './buildingGeo';
import type { BuildingPlan } from './catastro';

export const PHYS_CHUNK = 200;

/** Cuerpos estáticos: el relieve (malla) y los edificios (cajas agrupadas por trozos de 200 m). */
export function addStaticWorld(scene: Scene, terrain: Mesh[], plans: BuildingPlan[], info: BuiltInfo[]): { bodies: number; boxes: number } {
  let bodies = 0, boxes = 0;
  for (const t of terrain) { const b = new PhysicsBody(t, PhysicsMotionType.STATIC, false, scene); b.shape = new PhysicsShapeMesh(t, scene); bodies++; }
  const chunks = new Map<string, PhysicsShapeContainer>();
  plans.forEach((p, i) => {
    const key = Math.floor(p.box.x / PHYS_CHUNK) + ',' + Math.floor(p.box.z / PHYS_CHUNK);
    let cont = chunks.get(key);
    if (!cont) { cont = new PhysicsShapeContainer(scene); chunks.set(key, cont); }
    const { base, top } = info[i]!;
    for (const c of p.colliders) {
      cont.addChild(
        new PhysicsShapeBox(Vector3.Zero(), Quaternion.Identity(), new Vector3(c.hw * 2, top - base, c.hd * 2), scene),
        new Vector3(c.x, (base + top) / 2, c.z),
        Quaternion.FromEulerAngles(0, -Math.atan2(c.s, c.c), 0),
      );
      boxes++;
    }
  });
  for (const [key, cont] of chunks) {
    const node = new TransformNode('fisica-' + key, scene); // solo sostiene el cuerpo: no se dibuja ni se revisa
    const b = new PhysicsBody(node, PhysicsMotionType.STATIC, false, scene); b.shape = cont; bodies++;
  }
  return { bodies, boxes };
}
