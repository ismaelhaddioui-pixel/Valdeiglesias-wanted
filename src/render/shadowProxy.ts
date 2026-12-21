import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';
import type { GeoBuilder } from './geoBuilder';

/** capa que la cámara no dibuja (su layerMask por defecto es 0x0FFFFFFF) */
export const SHADOW_ONLY_LAYER = 0x10000000;

/**
 * Junta varias mallas en una sola que solo se usa para el mapa de sombras: el generador de sombras
 * no mira la capa de las mallas de su lista, así que proyecta sombra sin aparecer en pantalla.
 * Una llamada de dibujo por trozo de pueblo en vez de una por material.
 */
export function shadowProxy(scene: Scene, name: string, parts: GeoBuilder[]): Mesh | null {
  const positions: number[] = [], indices: number[] = [];
  for (const g of parts) {
    const base = positions.length / 3;
    for (const v of g.positions) positions.push(v);
    for (const i of g.indices) indices.push(base + i);
  }
  if (!indices.length) return null;
  const m = new Mesh(name, scene), vd = new VertexData();
  vd.positions = positions; vd.indices = indices;
  vd.applyToMesh(m);
  m.layerMask = SHADOW_ONLY_LAYER;
  m.isPickable = false;
  m.freezeWorldMatrix();
  m.doNotSyncBoundingInfo = true;
  return m;
}
