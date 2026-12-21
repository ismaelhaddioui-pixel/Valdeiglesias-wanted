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
import type { Vehicle } from './vehicle';

const H = 1.8, R = 0.35;
const WALK = 4.2, RUN = 7.5, JUMP = 5.2;
/** a qué distancia se puede subir a un coche */
export const ENTER_DIST = 4;
const FIXED = 1 / 60;

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Personaje con el controlador de Havok, cámara en tercera persona y coches.
 * La física avanza en pasos fijos de 1/60 s (scene.getPhysicsEngine().setSubTimeStep), así que
 * simulate() siempre recibe el mismo dt, vaya el juego a 10 fps o a 144 fps.
 */
export class Player {
  readonly root: TransformNode;
  readonly ctl: PhysicsCharacterController;
  readonly camera: ArcRotateCamera;
  /** coches a los que se puede subir */
  cars: Vehicle[] = [];
  vehicle: Vehicle | null = null;
  private yaw = 0;
  private phase = 0;
  private readonly legs: TransformNode[] = [];
  private readonly arms: TransformNode[] = [];
  private readonly gravity = new Vector3(0, -18, 0);
  private lastVel = Vector3.Zero();
  /** distancia que quiere el jugador (rueda); la real se acorta si hay una pared en medio */
  private zoom = 7;
  private applied = 7;
  /** momento en que el jugador movió la cámara por última vez (para no pelearse con él al conducir) */
  private lastLook = -1e9;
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
    canvas.addEventListener('pointermove', (e) => { if (e.buttons) this.lastLook = performance.now(); });
    scene.onAfterPhysicsObservable.add(() => { if (!this.vehicle) this.simulate(FIXED); else this.drive(); });
    scene.onBeforeRenderObservable.add(() => this.frame());
  }

  /** posición del jugador (o del coche si va conduciendo) */
  get position(): Vector3 { return this.vehicle ? this.vehicle.position : this.ctl.getPosition(); }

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

  /** el coche más cercano al que se puede subir, o null */
  nearestCar(): Vehicle | null {
    const p = this.ctl.getPosition();
    let best: Vehicle | null = null, bd = ENTER_DIST;
    for (const c of this.cars) { const d = Vector3.Distance(p, c.position); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  enter(car: Vehicle): void {
    this.vehicle = car;
    this.root.setEnabled(false);
    this.zoom = Math.max(this.zoom, 9);
    this.lastLook = -1e9;
  }

  exit(): void {
    const car = this.vehicle;
    if (!car) return;
    car.input = { throttle: 0, steer: 0, handbrake: true };
    const f = car.forward, left = new Vector3(f.z, 0, -f.x).normalize(); // lado del conductor
    const out = car.position.add(left.scale(1.7)).add(new Vector3(0, 0.6, 0));
    this.ctl.setPosition(out);
    this.ctl.setVelocity(Vector3.Zero());
    this.yaw = Math.atan2(f.x, f.z);
    this.vehicle = null;
    this.root.setEnabled(true);
    this.zoom = 7;
  }

  /** Un paso a pie (dt fijo). */
  private simulate(dt: number): void {
    if (this.input.take('KeyE')) { const c = this.nearestCar(); if (c) { this.enter(c); return; } }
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

  /** Mandos del coche (se leen en cada paso de física). */
  private drive(): void {
    const car = this.vehicle!;
    if (this.input.take('KeyE') && Math.abs(car.speed) < 6) { this.exit(); return; }
    if (this.input.take('KeyR') && car.flipped) car.place(car.position.add(new Vector3(0, 1.2, 0)), car.heading);
    const { x, y } = this.input.axes();
    car.input = { throttle: y, steer: -x, handbrake: this.input.jump }; // volante positivo = izquierda
  }

  /** Lo que se hace una vez por fotograma: figura, ruedas y cámara. */
  private frame(): void {
    const dt = Math.min(0.1, this.scene.getEngine().getDeltaTime() / 1000);
    for (const c of this.cars) c.updateVisuals();
    const cam = this.camera;
    if (this.vehicle) {
      const car = this.vehicle, p = car.position;
      cam.target.copyFromFloats(p.x, p.y + 1.3, p.z);
      // la cámara se pone sola detrás del coche si el jugador no la está moviendo
      if (performance.now() - this.lastLook > 1500 && Math.abs(car.speed) > 1) {
        const f = car.forward, behind = Math.atan2(-f.z, -f.x) + (car.speed < -1 ? Math.PI : 0);
        cam.alpha += wrapAngle(behind - cam.alpha) * Math.min(1, dt * 2.5);
        cam.beta += (1.25 - cam.beta) * Math.min(1, dt * 1.5);
      }
    } else {
      const p = this.ctl.getPosition();
      this.root.position.set(p.x, p.y - H / 2, p.z);
      this.root.rotationQuaternion = Quaternion.FromEulerAngles(0, this.yaw, 0);
      const v = Math.hypot(this.lastVel.x, this.lastVel.z);
      this.phase += dt * v * 2.2;
      const sw = Math.sin(this.phase) * Math.min(1, v / 4) * 0.7;
      this.legs.forEach((l, i) => (l.rotation.x = i ? sw : -sw));
      this.arms.forEach((a, i) => (a.rotation.x = i ? -sw * 0.8 : sw * 0.8));
      cam.target.copyFromFloats(p.x, p.y + 0.75, p.z);
    }
    this.avoidWalls(dt);
  }

  /** Cámara que no atraviesa paredes: rayo de física del jugador a la cámara (ignora los coches). */
  private avoidWalls(dt: number): void {
    const cam = this.camera, eng = this.scene.getPhysicsEngine();
    if (Math.abs(cam.radius - this.applied) > 1e-3) this.zoom = Math.max(2.5, cam.radius); // el jugador ha usado la rueda
    if (!eng) return;
    const dir = cam.position.subtract(cam.target); const len = dir.length();
    if (len < 1e-3) return;
    dir.scaleInPlace(1 / len);
    const to = cam.target.add(dir.scale(this.zoom));
    (eng as unknown as { raycastToRef(a: Vector3, b: Vector3, r: PhysicsRaycastResult, q?: { collideWith: number }): void }).raycastToRef(cam.target, to, this.hit, { collideWith: 1 });
    const want = this.hit.hasHit ? Math.max(0.6, this.hit.hitDistance - 0.35) : this.zoom;
    // acercar de golpe, alejar suave
    const r = want < cam.radius ? want : cam.radius + (want - cam.radius) * Math.min(1, dt * 4);
    cam.radius = this.applied = r;
  }
}
