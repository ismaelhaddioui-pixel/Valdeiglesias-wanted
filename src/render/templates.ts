import '@babylonjs/core/Meshes/instancedMesh';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { InstancedMesh } from '@babylonjs/core/Meshes/instancedMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Scene } from '@babylonjs/core/scene';

/**
 * Plantillas con instancias: cada pieza (carrocería, rueda, cabeza…) existe una sola vez y todas las
 * copias se dibujan en una llamada, cada una con su color (instancedBuffers.color). Así 12 coches y
 * 24 peatones cuestan lo mismo que uno de cada en llamadas de dibujo, también en el mapa de sombras.
 */
const cache = new WeakMap<Scene, Map<string, Mesh>>();

export function templates(scene: Scene): Mesh[] { return [...(cache.get(scene)?.values() ?? [])]; }

export function instance(scene: Scene, key: string, make: () => Mesh, color: string, parent: TransformNode, gloss = 0.05): InstancedMesh {
  let map = cache.get(scene);
  if (!map) { map = new Map(); cache.set(scene, map); }
  let src = map.get(key);
  if (!src) {
    src = make();
    src.name = 'plantilla-' + key;
    const m = new StandardMaterial('mat-' + key, scene);
    m.diffuseColor = Color3.White(); m.specularColor = new Color3(gloss, gloss, gloss);
    src.material = m;
    src.registerInstancedBuffer('color', 4);
    src.instancedBuffers.color = new Color4(1, 1, 1, 1);
    src.position.y = -10000; // la plantilla no se ve; solo sus copias
    src.isPickable = false;
    src.alwaysSelectAsActiveMesh = false;
    map.set(key, src);
  }
  const i = src.createInstance(key);
  i.instancedBuffers.color = Color4.FromHexString(color.length === 7 ? color + 'ff' : color);
  i.parent = parent;
  i.isPickable = false;
  return i;
}

/** Pinta una malla de un color fijo (colores por vértice) para poder juntarla con otras de colores distintos. */
export function painted(m: Mesh, color: string): Mesh {
  const c = Color4.FromHexString(color.length === 7 ? color + 'ff' : color), n = m.getTotalVertices(), col = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b, 1], i * 4);
  m.setVerticesData(VertexBuffer.ColorKind, col);
  return m;
}

/** Junta piezas ya pintadas en una malla (una plantilla de colores fijos). */
export function merged(parts: Mesh[]): Mesh {
  return Mesh.MergeMeshes(parts, true, true)!;
}

/** Copia de una plantilla de colores fijos (colores por vértice, sin color por copia). */
export function instanceFixed(scene: Scene, key: string, make: () => Mesh, parent: TransformNode, gloss = 0.3): InstancedMesh {
  let map = cache.get(scene);
  if (!map) { map = new Map(); cache.set(scene, map); }
  let src = map.get(key);
  if (!src) {
    src = make();
    src.name = 'plantilla-' + key;
    const m = new StandardMaterial('mat-' + key, scene);
    m.diffuseColor = Color3.White(); m.specularColor = new Color3(gloss, gloss, gloss);
    src.material = m; src.useVertexColors = true;
    src.position.y = -10000; src.isPickable = false;
    map.set(key, src);
  }
  const i = src.createInstance(key);
  i.parent = parent; i.isPickable = false;
  return i;
}
