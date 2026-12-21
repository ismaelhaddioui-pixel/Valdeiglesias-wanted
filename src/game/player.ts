import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCapsule } from '@babylonjs/core/Meshes/Builders/capsuleBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CharacterSupportedState, PhysicsCharacterController } from '@babylonjs/core/Physics/v2/characterController';
import { PhysicsRaycastResult } from '@babylonjs/core/Physics/physicsRaycastResult';
import type { Scene } from '@babylonjs/core/scene';
import type { Input } from './input';

const H = 1.8, R = 0.35;
const WALK = 4.2, RUN = 7.5, JUMP = 5.2;

/** Personaje a pie con el controlador de Havok y cámara en tercera persona. */
export class Player {
  readonly root: TransformNode;
  readonly ctl: PhysicsCharacterController;
  readonly camera: ArcRotateCamera;
  private yaw = 0;
  private phase = 0;
  private readonly legs: TransformNode[] = [];
  private readonly arms: TransformNode[] = [];
  private readonly gravity = new Vector3(0, -18, 0);
  /** distancia que quiere el jugador (rueda); la real se acorta si hay una pared en medio */
  private zoom = 7;
  private applied = 7;
  private readonly hit = new PhysicsRaycastResult();

  constructor(private readonly scene: Scene, start: Vector3, private readonly input: Input, canvas: HTMLCanvasElement) {
    this.root = new TransformNode('jugador', scene);
    this.buildFigure();
    this.ctl = new PhysicsCharacterController(start.add(new Vector3(0, H / 2 + 0.1, 0)), { capsuleHeight: H, capsuleRadius: R }, scene);
    this.camera = new ArcRotateCamera('camara', -Math.PI / 2, 1.2, 7, start.add(new Vector3(0, 1.6, 0)), scene);
    this.camera.lowerRadiusLimit = 0.6; this.camera.upperRadiusLimit = 30;
    this.camera.lowerBetaLimit = 0.25; this.camera.upperBetaLimit = 1.55;
    this.camera.minZ = 0.2; this.camera.maxZ = 9000;
    this.camera.wheelDeltaPercentage = 0.02; this.camera.panningSensibility = 0;
    this.camera.attachControl(canvas, true);
    scene.onAfterPhysicsObservable.add(() => this.step());
    scene.onBeforeRenderObservable.add(() => this.avoidWalls());
  }

  get position(): Vector3 { return this.ctl.getPosition(); }

  private buildFigure(): void {
    const s = this.scene, mat = (n: string, c: string): StandardMaterial => { const m = new StandardMaterial(n, s); m.diffuseColor = Color3.FromHexString(c); m.specularColor = Color3.Black(); return m; };
    const skin = mat('piel', '#d9a47a'), shirt = mat('camiseta', '#f2f2f2'), jeans = mat('vaqueros', '#2d4a7a'), hair = mat('pelo', '#2b1d14');
    const body = CreateCapsule('cuerpo', { height: 0.75, radius: 0.24 }, s); body.material = shirt; body.position.y = 1.15; body.parent = this.root;
    const head = CreateSphere('cabeza', { diameter: 0.34, segments: 10 }, s); head.material = skin; head.position.y = 1.72; head.parent = this.root;
    const hr = CreateSphere('pelo', { diameter: 0.36, segments: 10, slice: 0.5 }, s); hr.material = hair; hr.position.y = 1.75; hr.parent = this.root;
    for (const side of [-1, 1]) {
      const hip = new TransformNode('cadera', s); hip.parent = this.root; hip.position.set(side * 0.12, 0.82, 0);
      const leg = CreateBox('pierna', { width: 0.16, height: 0.82, depth: 0.18 }, s); leg.material = jeans; leg.position.y = -0.41; leg.parent = hip; this.legs.push(hip);
      const sh = new TransformNode('hombro', s); sh.parent = this.root; sh.position.set(side * 0.31, 1.42, 0);
      const arm = CreateBox('brazo', { width: 0.12, height: 0.62, depth: 0.13 }, s); arm.material = skin; arm.position.y = -0.31; arm.parent = sh; this.arms.push(sh);
    }
    for (const m of this.root.getChildMeshes()) m.isPickable = false;
  }

  private acc = 0;
  private lastVel = Vector3.Zero();

  /** Paso fijo de 1/60 s: el jugador va igual de rápido a 60 fps que a 10 fps (hasta 8 pasos por fotograma). */
  private step(): void {
    const FIXED = 1 / 60;
    this.acc += Math.min(0.25, this.scene.getEngine().getDeltaTime() / 1000 || FIXED);
    let n = 0;
    while (this.acc >= FIXED && n < 8) { this.simulate(FIXED); this.acc -= FIXED; n++; }
    if (n === 8) this.acc = 0; // demasiado lento: se pierde tiempo en vez de acumularlo
    const dt = n * FIXED, vel = this.lastVel;
    // figura y cámara
    const p = this.ctl.getPosition();
    this.root.position.set(p.x, p.y - H / 2, p.z);
    this.root.rotationQuaternion = Quaternion.FromEulerAngles(0, this.yaw, 0);
    const v = Math.hypot(vel.x, vel.z);
    this.phase += dt * v * 2.2;
    const sw = Math.sin(this.phase) * Math.min(1, v / 4) * 0.7;
    this.legs.forEach((l, i) => (l.rotation.x = i ? sw : -sw));
    this.arms.forEach((a, i) => (a.rotation.x = i ? -sw * 0.8 : sw * 0.8));
    this.camera.target.copyFromFloats(p.x, p.y + 0.75, p.z);
  }

  private simulate(dt: number): void {
    const { x, y } = this.input.axes();
    // dirección respecto a la cámara (en el plano)
    const fwd = this.camera.target.subtract(this.camera.position); fwd.y = 0; fwd.normalize();
    const right = new Vector3(-fwd.z, 0, fwd.x); // fwd × arriba (sistema diestro)
    const wish = fwd.scale(y).add(right.scale(x));
    const moving = wish.lengthSquared() > 0.01;
    if (moving) { wish.normalize(); this.yaw = Math.atan2(wish.x, wish.z); }
    const speed = moving ? (this.input.run ? RUN : WALK) : 0;
    const support = this.ctl.checkSupport(dt, new Vector3(0, -1, 0));
    const cur = this.ctl.getVelocity();
    let vel: Vector3;
    if (support.supportedState === CharacterSupportedState.SUPPORTED) {
      const desired = wish.scale(speed);
      vel = this.ctl.calculateMovement(dt, fwd, support.averageSurfaceNormal, cur, support.averageSurfaceVelocity, desired, Vector3.Up());
      vel.subtractInPlace(support.averageSurfaceVelocity);
      if (this.input.jump) vel.y = JUMP;
    } else {
      vel = cur.add(this.gravity.scale(dt));
      vel.x = vel.x * 0.98 + wish.x * speed * 0.02; vel.z = vel.z * 0.98 + wish.z * speed * 0.02;
    }
    this.ctl.setVelocity(vel);
    this.ctl.integrate(dt, support, this.gravity);
    this.lastVel = vel;
  }

  /** Cámara que no atraviesa paredes: rayo de física del jugador a la cámara. */
  private avoidWalls(): void {
    const cam = this.camera, eng = this.scene.getPhysicsEngine();
    if (Math.abs(cam.radius - this.applied) > 1e-3) this.zoom = Math.max(2.5, cam.radius); // el jugador ha usado la rueda
    if (!eng) return;
    const dir = cam.position.subtract(cam.target); const len = dir.length();
    if (len < 1e-3) return;
    dir.scaleInPlace(1 / len);
    const to = cam.target.add(dir.scale(this.zoom));
    (eng as unknown as { raycastToRef(a: Vector3, b: Vector3, r: PhysicsRaycastResult): void }).raycastToRef(cam.target, to, this.hit);
    const want = this.hit.hasHit ? Math.max(0.6, this.hit.hitDistance - 0.35) : this.zoom;
    // acercar de golpe, alejar suave
    const r = want < cam.radius ? want : cam.radius + (want - cam.radius) * Math.min(1, this.scene.getEngine().getDeltaTime() / 250 || 0.1);
    cam.radius = this.applied = r;
  }
}
