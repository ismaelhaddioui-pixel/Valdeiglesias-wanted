import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Material } from '@babylonjs/core/Materials/material';
import type { Scene } from '@babylonjs/core/scene';

export type V3 = [number, number, number];
export type RGB = [number, number, number];

/**
 * Acumula caras (posiciones, UV, color por vértice) para crear una sola malla.
 * Cada cara tiene sus propios vértices: así las normales quedan planas (aspecto de fachada).
 */
export class GeoBuilder {
  readonly positions: number[] = [];
  readonly uvs: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];

  get empty(): boolean { return this.indices.length === 0; }

  /** Cara convexa (triángulo o cuadrilátero) en orden antihorario vista desde fuera. */
  face(v: V3[], uv: [number, number][], color: RGB = [1, 1, 1]): void {
    const base = this.positions.length / 3;
    v.forEach((p, i) => { this.positions.push(p[0], p[1], p[2]); this.uvs.push(uv[i]![0], uv[i]![1]); this.colors.push(color[0], color[1], color[2], 1); });
    for (let i = 1; i + 1 < v.length; i++) this.indices.push(base, base + i, base + i + 1);
  }

  /** Triángulos ya indexados (por ejemplo, una azotea triangulada). */
  tris(v: V3[], uv: [number, number][], idx: number[], color: RGB = [1, 1, 1]): void {
    const base = this.positions.length / 3;
    v.forEach((p, i) => { this.positions.push(p[0], p[1], p[2]); this.uvs.push(uv[i]![0], uv[i]![1]); this.colors.push(color[0], color[1], color[2], 1); });
    for (const i of idx) this.indices.push(base + i);
  }

  toVertexData(): VertexData {
    const vd = new VertexData();
    vd.positions = this.positions; vd.indices = this.indices; vd.uvs = this.uvs; vd.colors = this.colors;
    const normals: number[] = [];
    VertexData.ComputeNormals(this.positions, this.indices, normals, { useRightHandedSystem: true });
    vd.normals = normals;
    return vd;
  }

  toMesh(name: string, scene: Scene, material: Material | null): Mesh | null {
    if (this.empty) return null;
    const m = new Mesh(name, scene);
    this.toVertexData().applyToMesh(m, false);
    m.material = material;
    m.useVertexColors = true;
    m.isPickable = false;
    m.freezeWorldMatrix();
    return m;
  }
}
