import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCapsule } from '@babylonjs/core/Meshes/Builders/capsuleBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { instance } from '../render/templates';

export interface Look { skin: string; shirt: string; legs: string; hair: string }
export interface Figure { root: TransformNode; legs: TransformNode[]; arms: TransformNode[]; phase: number }

/** Persona sencilla (cuerpo, cabeza, pelo, piernas y brazos articulados) con piezas instanciadas. */
export function buildPerson(s: Scene, name: string, look: Look): Figure {
  const root = new TransformNode(name, s);
  const put = (key: string, make: () => Mesh, c: string, parent: TransformNode, x: number, y: number, z: number): void => {
    const i = instance(s, key, make, c, parent); i.position.set(x, y, z);
  };
  put('cuerpo', () => CreateCapsule('c', { height: 0.75, radius: 0.24, tessellation: 10, subdivisions: 1 }, s), look.shirt, root, 0, 1.15, 0);
  put('cabeza', () => CreateSphere('c', { diameter: 0.34, segments: 8 }, s), look.skin, root, 0, 1.72, 0);
  put('pelo', () => CreateSphere('c', { diameter: 0.36, segments: 8, slice: 0.5 }, s), look.hair, root, 0, 1.75, 0);
  const f: Figure = { root, legs: [], arms: [], phase: 0 };
  for (const side of [-1, 1]) {
    const hip = new TransformNode('cadera', s); hip.parent = root; hip.position.set(side * 0.12, 0.82, 0);
    put('pierna', () => CreateBox('c', { width: 0.16, height: 0.82, depth: 0.18 }, s), look.legs, hip, 0, -0.41, 0); f.legs.push(hip);
    const sh = new TransformNode('hombro', s); sh.parent = root; sh.position.set(side * 0.31, 1.42, 0);
    put('brazo', () => CreateBox('c', { width: 0.12, height: 0.62, depth: 0.13 }, s), look.skin, sh, 0, -0.31, 0); f.arms.push(sh);
  }
  return f;
}

/** Balanceo de piernas y brazos según la velocidad (m/s). */
export function animateWalk(f: Figure, speed: number, dt: number): void {
  f.phase += dt * speed * 2.2;
  const sw = Math.sin(f.phase) * Math.min(1, speed / 4) * 0.7;
  f.legs.forEach((l, i) => (l.rotation.x = i ? sw : -sw));
  f.arms.forEach((a, i) => (a.rotation.x = i ? -sw * 0.8 : sw * 0.8));
}

const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
const SHIRTS = ['#c0392b', '#2471a3', '#f4d03f', '#27ae60', '#ecf0f1', '#8e44ad', '#34495e', '#e67e22', '#16a085'];
const LEGS = ['#2d4a7a', '#1c2833', '#5d4037', '#7f8c8d', '#283747'];
const HAIR = ['#2b1d14', '#4a2f1b', '#0f0f0f', '#a0522d', '#c9b37e', '#9e9e9e'];
export function randomLook(rnd: () => number): Look {
  const p = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)]!;
  return { skin: p(SKINS), shirt: p(SHIRTS), legs: p(LEGS), hair: p(HAIR) };
}
