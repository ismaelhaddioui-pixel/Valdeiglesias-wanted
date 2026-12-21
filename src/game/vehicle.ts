import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody';
import { PhysicsShapeBox } from '@babylonjs/core/Physics/v2/physicsShape';
import { PhysicsRaycastResult } from '@babylonjs/core/Physics/physicsRaycastResult';
import type { Scene } from '@babylonjs/core/scene';

/**
 * Coche con "vehículo de rayos": la carrocería es un cuerpo rígido de Havok y cada rueda es un rayo
 * hacia abajo que hace de muelle. Es el algoritmo clásico de RaycastVehicle (Bullet / cannon-es, MIT),
 * el que usan pmndrs/racing-game y Sketchbook, reescrito para Havok y simplificado.
 * Los valores de partida salen de racing-game (MIT) y están ajustados a la gravedad del juego (-18).
 */
export interface CarSpec {
  mass: number;          // kg
  size: [number, number, number]; // ancho, alto, largo de la caja de choque
  wheelX: number;        // mitad del ancho entre ruedas
  wheelFront: number;    // z de las ruedas delanteras (+z es delante)
  wheelBack: number;
  wheelY: number;        // altura del anclaje de la suspensión respecto al centro
  radius: number;
  rest: number;          // longitud de la suspensión en reposo
  stiffness: number;     // rigidez (por kg)
  damping: number;       // amortiguación (por kg)
  grip: number;          // adherencia lateral (0-1 de la velocidad lateral que se corrige en cada paso)
  frictionSlip: number;  // límite de agarre: por encima, la rueda derrapa
  force: number;         // fuerza del motor por rueda trasera (N)
  brake: number;         // fuerza de freno por rueda (N)
  maxSpeed: number;      // m/s
  steer: number;         // giro máximo de las ruedas (rad)
}

export const UTILITARIO: CarSpec = {
  mass: 900, size: [1.75, 0.7, 4.1], wheelX: 0.78, wheelFront: 1.3, wheelBack: -1.25, wheelY: -0.15,
  radius: 0.33, rest: 0.35, stiffness: 55, damping: 6, grip: 0.9, frictionSlip: 2.2,
  force: 3600, brake: 5200, maxSpeed: 33, steer: 0.55,
};

export interface DriveInput { throttle: number; steer: number; handbrake: boolean }

export const CAR_LAYER = 2; // capa de choque de los coches (para que la cámara no los atraviese con su rayo)

export class Vehicle {
  readonly root: TransformNode;
  readonly body: PhysicsBody;
  readonly wheels: TransformNode[] = [];
  /** compresión y contacto de cada rueda: 0 = delante izq, 1 = delante dcha, 2 = detrás izq, 3 = detrás dcha */
  readonly contact = [false, false, false, false];
  readonly susLen = [0, 0, 0, 0];
  private steerNow = 0;
  private spin = 0;
  private readonly ray = new PhysicsRaycastResult();
  input: DriveInput = { throttle: 0, steer: 0, handbrake: true }; // aparcado: freno de mano

  constructor(private readonly scene: Scene, pos: Vector3, yaw: number, color: string, readonly spec: CarSpec = UTILITARIO) {
    this.root = new TransformNode('coche', scene);
    this.root.position.copyFrom(pos);
    this.root.rotationQuaternion = Quaternion.FromEulerAngles(0, yaw, 0);
    this.wheels.push(...carLook(scene, this.root, color, spec));
    this.body = new PhysicsBody(this.root, PhysicsMotionType.DYNAMIC, false, scene);
    const [w, h, l] = spec.size;
    const shape = new PhysicsShapeBox(new Vector3(0, 0.1, 0), Quaternion.Identity(), new Vector3(w, h, l), scene);
    shape.filterMembershipMask = CAR_LAYER;
    shape.material = { friction: 0.4, restitution: 0.05 };
    this.body.shape = shape;
    // centro de masas bajo: el coche no vuelca en las curvas
    this.body.setMassProperties({ mass: spec.mass, centerOfMass: new Vector3(0, -0.35, 0) });
    this.body.setAngularDamping(0.6);
    this.body.setLinearDamping(0.02);
    scene.onBeforePhysicsObservable.add(() => this.physicsStep(1 / 60));
  }

  get position(): Vector3 { return this.root.position; }
  /** dirección a la que mira el coche (en el plano) */
  get forward(): Vector3 { return Vector3.TransformNormal(new Vector3(0, 0, 1), this.root.getWorldMatrix()).normalize(); }
  get heading(): number { const f = this.forward; return Math.atan2(f.x, f.z); }
  /** velocidad hacia delante en m/s (negativa marcha atrás) */
  get speed(): number { return Vector3.Dot(this.body.getLinearVelocity(), this.forward); }

  /** Un paso de física: muelles, agarre, motor y frenos aplicados como impulsos en el punto de contacto de cada rueda. */
  physicsStep(dt: number): void {
    const eng = this.scene.getPhysicsEngine() as unknown as { raycastToRef(a: Vector3, b: Vector3, r: PhysicsRaycastResult, q?: { collideWith: number }): void } | null;
    if (!eng) return;
    const sp = this.spec, m = this.root.computeWorldMatrix(true);
    const up = Vector3.TransformNormal(Vector3.Up(), m).normalize();
    const fwdCar = Vector3.TransformNormal(new Vector3(0, 0, 1), m).normalize();
    const lin = this.body.getLinearVelocity(), ang = this.body.getAngularVelocity();
    const com = Vector3.TransformCoordinates(new Vector3(0, -0.35, 0), m);
    const vSpeed = Vector3.Dot(lin, fwdCar);
    // dirección más suave a alta velocidad
    const steerMax = sp.steer * (1 - Math.min(0.65, Math.abs(vSpeed) / sp.maxSpeed * 0.8));
    this.steerNow += (this.input.steer * steerMax - this.steerNow) * Math.min(1, dt * 8);
    const share = sp.mass / 4;
    const anchors: [number, number][] = [[-sp.wheelX, sp.wheelFront], [sp.wheelX, sp.wheelFront], [-sp.wheelX, sp.wheelBack], [sp.wheelX, sp.wheelBack]];
    anchors.forEach(([x, z], i) => {
      const front = i < 2;
      const from = Vector3.TransformCoordinates(new Vector3(x, sp.wheelY, z), m);
      const to = from.add(up.scale(-(sp.rest + sp.radius)));
      eng.raycastToRef(from, to, this.ray, { collideWith: 1 });
      if (!this.ray.hasHit) { this.contact[i] = false; this.susLen[i] = sp.rest; return; }
      this.contact[i] = true;
      const len = Math.max(0, Vector3.Distance(from, this.ray.hitPointWorld) - sp.radius);
      this.susLen[i] = len;
      const n = this.ray.hitNormalWorld, p = this.ray.hitPointWorld;
      const r = p.subtract(com), vp = lin.add(Vector3.Cross(ang, r));
      // muelle + amortiguador (solo empuja, nunca tira)
      const compression = sp.rest - len;
      const closing = Vector3.Dot(vp, n);
      const fSus = Math.max(0, (sp.stiffness * compression - sp.damping * closing) * share);
      this.body.applyImpulse(n.scale(fSus * dt), p);
      // ejes de la rueda (las delanteras giran con el volante)
      const steerQ = Quaternion.RotationAxis(up, front ? this.steerNow : 0);
      const wFwd = fwdCar.applyRotationQuaternion(steerQ);
      const fwdG = wFwd.subtract(n.scale(Vector3.Dot(wFwd, n))).normalize();
      const side = Vector3.Cross(n, fwdG).normalize();
      // agarre lateral, limitado por la carga de la rueda (por encima de eso, derrapa)
      const lat = Vector3.Dot(vp, side);
      const gripNow = this.input.handbrake && !front ? sp.grip * 0.25 : sp.grip;
      const maxImp = sp.frictionSlip * fSus * dt;
      const latImp = Math.max(-maxImp, Math.min(maxImp, -lat * share * gripNow));
      this.body.applyImpulse(side.scale(latImp), p);
      // motor (tracción trasera) y frenos
      const along = Vector3.Dot(vp, fwdG);
      let drive = 0;
      const t = this.input.throttle;
      if (t > 0 && vSpeed < -0.5) drive = -sp.brake * Math.sign(along) * t;           // frenar yendo marcha atrás
      else if (t < 0 && vSpeed > 0.5) drive = -sp.brake * Math.sign(along) * -t;     // frenar yendo hacia delante
      else if (!front && t !== 0 && Math.abs(vSpeed) < (t > 0 ? sp.maxSpeed : sp.maxSpeed * 0.35)) drive = sp.force * t;
      if (this.input.handbrake && !front) drive = -sp.brake * 0.8 * Math.sign(along) * Math.min(1, Math.abs(along));
      if (t === 0 && !this.input.handbrake) drive = -along * share * 0.15; // rodadura: se para solo poco a poco
      const maxDrive = sp.frictionSlip * fSus;
      drive = Math.max(-maxDrive, Math.min(maxDrive, drive));
      this.body.applyImpulse(fwdG.scale(drive * dt), p);
    });
    this.spin += (vSpeed / sp.radius) * dt;
  }

  /** Coloca las ruedas en pantalla (giro del volante, giro de la rueda y suspensión). */
  updateVisuals(): void {
    const sp = this.spec;
    this.wheels.forEach((w, i) => {
      w.position.y = sp.wheelY - this.susLen[i]!;
      w.rotationQuaternion = Quaternion.RotationYawPitchRoll(i < 2 ? this.steerNow : 0, this.spin, 0);
    });
  }

  /** Para tests y para resetear: dejar el coche quieto y recto en un punto. */
  place(pos: Vector3, yaw: number): void {
    this.body.disablePreStep = false;
    this.root.position.copyFrom(pos);
    this.root.rotationQuaternion = Quaternion.FromEulerAngles(0, yaw, 0);
    this.body.setLinearVelocity(Vector3.Zero()); this.body.setAngularVelocity(Vector3.Zero());
    this.scene.onAfterPhysicsObservable.addOnce(() => { this.body.disablePreStep = true; });
  }

  /** ¿Está volcado? (para darle la vuelta) */
  get flipped(): boolean { return Vector3.TransformNormal(Vector3.Up(), this.root.getWorldMatrix()).y < 0.3; }

}

/** Aspecto del coche (carrocería, cabina, luces y ruedas); devuelve los ejes de las 4 ruedas. Materiales compartidos por color. */
export function carLook(s: Scene, parent: TransformNode, color: string, spec: CarSpec): TransformNode[] {
  const [w, h, l] = spec.size, wheels: TransformNode[] = [];
  const mat = (n: string, c: string, sp = 0.05): StandardMaterial => {
    const name = `${n}-${c}`, old = s.getMaterialByName(name) as StandardMaterial | null;
    if (old) return old;
    const m = new StandardMaterial(name, s); m.diffuseColor = Color3.FromHexString(c); m.specularColor = new Color3(sp, sp, sp); return m;
  };
  const paint = mat('pintura-coche', color, 0.5), glass = mat('cristal', '#1c2a36', 0.8), dark = mat('goma', '#1a1a1a'), rim = mat('llanta', '#b9bec4', 0.4);
  const add = (m: Mesh, mt: StandardMaterial, x: number, y: number, z: number): Mesh => { m.material = mt; m.position.set(x, y, z); m.parent = parent; m.isPickable = false; return m; };
  add(CreateBox('carroceria', { width: w, height: h * 0.75, depth: l }, s), paint, 0, 0, 0);
  add(CreateBox('cabina', { width: w * 0.86, height: h * 0.62, depth: l * 0.5 }, s), glass, 0, h * 0.62, -l * 0.06);
  add(CreateBox('techo', { width: w * 0.84, height: 0.06, depth: l * 0.46 }, s), paint, 0, h * 0.95, -l * 0.07);
  for (const [x, z] of [[-w * 0.3, l / 2], [w * 0.3, l / 2]] as const) add(CreateBox('faro', { width: 0.3, height: 0.12, depth: 0.04 }, s), mat('faro', '#fff6d8', 0.9), x, 0.05, z + 0.01);
  for (const [x, z] of [[-w * 0.3, -l / 2], [w * 0.3, -l / 2]] as const) add(CreateBox('piloto', { width: 0.3, height: 0.1, depth: 0.04 }, s), mat('piloto', '#b3121b', 0.3), x, 0.08, z - 0.01);
  const { wheelX, wheelFront, wheelBack, radius } = spec;
  for (const [x, z] of [[-wheelX, wheelFront], [wheelX, wheelFront], [-wheelX, wheelBack], [wheelX, wheelBack]] as const) {
    const pivot = new TransformNode('rueda', s); pivot.parent = parent; pivot.position.set(x, 0, z);
    const tyre = CreateCylinder('neumatico', { diameter: radius * 2, height: 0.22, tessellation: 16 }, s);
    tyre.rotation.z = Math.PI / 2; tyre.material = dark; tyre.parent = pivot; tyre.isPickable = false;
    const cap = CreateCylinder('tapacubos', { diameter: radius * 1.1, height: 0.24, tessellation: 12 }, s);
    cap.rotation.z = Math.PI / 2; cap.material = rim; cap.parent = pivot; cap.isPickable = false;
    wheels.push(pivot);
  }
  return wheels;
}
