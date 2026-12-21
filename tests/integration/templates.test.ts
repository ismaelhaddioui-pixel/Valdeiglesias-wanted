import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Scene } from '@babylonjs/core/scene';
import { describe, expect, it } from 'vitest';
import { buildPerson } from '../../src/game/person';
import { carLook, UTILITARIO } from '../../src/game/vehicle';
import { templates } from '../../src/render/templates';

describe('plantillas con instancias', () => {
  it('muchos coches y personas comparten pocas mallas, cada uno con su color', () => {
    const scene = new Scene(new NullEngine());
    for (let i = 0; i < 10; i++) carLook(scene, new TransformNode('c', scene), i % 2 ? '#ff0000' : '#00ff00', UTILITARIO);
    for (let i = 0; i < 20; i++) buildPerson(scene, 'p', { skin: '#f1c27d', shirt: '#2471a3', legs: '#1c2833', hair: '#2b1d14' });
    const t = templates(scene);
    expect(t.length).toBeLessThanOrEqual(12);                       // 7 piezas de coche + 5 de persona
    const body = t.find((m) => m.name.startsWith('plantilla-carroceria'))!;
    expect(body.instances.length).toBe(10);
    expect(body.instances[1]!.instancedBuffers.color.r).toBeCloseTo(1); // rojo
    expect(body.instances[0]!.instancedBuffers.color.g).toBeCloseTo(1); // verde
    expect(scene.meshes.length).toBe(t.length + 10 * 15 + 20 * 7); // copias ligeras + plantillas
  });
});
