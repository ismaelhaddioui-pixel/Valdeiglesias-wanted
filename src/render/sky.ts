import { Effect } from '@babylonjs/core/Materials/effect';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';

Effect.ShadersStore['cieloVertexShader'] = `precision highp float;
attribute vec3 position; uniform mat4 worldViewProjection; varying vec3 vp;
void main(){ vp = normalize(position); gl_Position = worldViewProjection * vec4(position, 1.0); }`;
Effect.ShadersStore['cieloFragmentShader'] = `precision highp float;
varying vec3 vp; uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol;
void main(){
  float h = vp.y;
  vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bot, smoothstep(0.0, -0.15, h));
  float s = max(dot(normalize(vp), normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 600.0) * 1.6 + pow(s, 12.0) * 0.18);
  gl_FragColor = vec4(c, 1.0);
}`;

export interface Sky { mesh: Mesh; mat: ShaderMaterial }

/** Cúpula con degradado y halo del sol. Sigue a la cámara. */
export function createSky(scene: Scene, sunDir: [number, number, number]): Sky {
  const mesh = CreateSphere('cielo', { diameter: 8000, segments: 24, sideOrientation: 1 }, scene);
  const mat = new ShaderMaterial('cielo', scene, { vertex: 'cielo', fragment: 'cielo' }, { attributes: ['position'], uniforms: ['worldViewProjection', 'top', 'mid', 'bot', 'sunDir', 'sunCol'] });
  mat.setColor3('top', Color3.FromHexString('#4f8fd0'));
  mat.setColor3('mid', Color3.FromHexString('#a9cbe8'));
  mat.setColor3('bot', Color3.FromHexString('#e8e2cf'));
  mat.setVector3('sunDir', new Vector3(sunDir[0], sunDir[1], sunDir[2]));
  mat.setColor3('sunCol', Color3.FromHexString('#fff1d0'));
  mat.backFaceCulling = false; mat.disableDepthWrite = true;
  mesh.material = mat; mesh.infiniteDistance = true; mesh.isPickable = false; mesh.renderingGroupId = 0;
  mesh.applyFog = false;
  return { mesh, mat };
}
