import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { PhysicsMotionType } from '@babylonjs/core/Physics/v2/IPhysicsEnginePlugin';
import { PhysicsBody } from '@babylonjs/core/Physics/v2/physicsBody';
import { PhysicsShapeBox } from '@babylonjs/core/Physics/v2/physicsShape';
import type { Scene } from '@babylonjs/core/scene';
import { EntityManager, FleeBehavior, FollowPathBehavior, Path, SeparationBehavior, Vector3 as YV, Vehicle as YVehicle } from 'yuka';
import type { RoadNet, RoadSeg } from '../world/roads';
import { ROAD_V } from '../world/roads';
import { cornerPoint, defaultOffset, nextStep, sidewalkOffsets, startOn, type OffsetFn, type Step, type Who } from '../world/routes';
import type { Height } from '../world/terrain';
import { animateWalk, buildPerson, randomLook, type Figure } from './person';
import { CAR_LAYER, carLook, UTILITARIO, type Vehicle } from './vehicle';

/**
 * Tráfico y peatones alrededor del jugador, con Yuka (MIT) para el movimiento:
 * cada agente sigue una ruta por el grafo de calles (carril derecho / acera) con FollowPathBehavior,
 * los peatones se separan entre sí (SeparationBehavior) y huyen de un coche que viene rápido (FleeBehavior).
 * Yuka trabaja en el plano; la altura la pone el relieve. Los coches del tráfico son cuerpos cinemáticos
 * de Havok: empujan al coche del jugador y el personaje choca con ellos.
 */
export interface TrafficOptions { cars: number; peds: number; seed?: number; blocked?: (x: number, z: number) => boolean }

interface Agent {
  who: Who;
  yv: YVehicle;
  follow: FollowPathBehavior;
  steps: Step[];
  wps: [number, number][];
  node: TransformNode;
  body?: PhysicsBody;
  fig?: Figure;
  wheels?: TransformNode[];
  cruise: number;
  flee?: FleeBehavior;
  spin: number;
}

const COLORS = ['#c0392b', '#2e86c1', '#f4f6f7', '#1e8449', '#d4ac0d', '#2c3e50', '#a04000', '#7f8c8d', '#922b21'];

export class Traffic {
  readonly agents: Agent[] = [];
  private readonly em = new EntityManager();
  private readonly rnd: () => number;
  private readonly carSegs: RoadSeg[];
  private readonly pedSegs: RoadSeg[];
  private readonly off: OffsetFn;

  constructor(private readonly scene: Scene, private readonly net: RoadNet, private readonly h: Height,
    private readonly focus: () => { pos: Vector3; car: Vehicle | null }, private readonly opt: TrafficOptions) {
    let seed = opt.seed ?? 12345;
    this.rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    this.carSegs = net.segs.filter((s) => s.drive && s.w >= 5.5 && s.len > 8);
    this.off = opt.blocked ? sidewalkOffsets(net, opt.blocked) : defaultOffset;
    this.pedSegs = net.segs.filter((s) => s.len > 6 && s.type !== 'trunk' && s.type !== 'primary');
    scene.onBeforePhysicsObservable.add(() => this.step(1 / 60));
    scene.onBeforeRenderObservable.add(() => this.visuals(Math.min(0.1, scene.getEngine().getDeltaTime() / 1000)));
  }

  get cars(): number { return this.agents.filter((a) => a.who === 'coche').length; }
  get peds(): number { return this.agents.filter((a) => a.who === 'peaton').length; }

  // ---------- aparición y desaparición alrededor del jugador ----------
  private spawn(who: Who): void {
    const { pos } = this.focus();
    const [rMin, rMax] = who === 'coche' ? [70, 230] : [25, 120];
    const pool = who === 'coche' ? this.carSegs : this.pedSegs;
    for (let tries = 0; tries < 25; tries++) {
      const s = pool[Math.floor(this.rnd() * pool.length)]!;
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, d = Math.hypot(mx - pos.x, mz - pos.z);
      if (d < rMin || d > rMax) continue;
      if (this.agents.some((a) => a.who === who && Math.hypot(a.yv.position.x - mx, a.yv.position.z - mz) < (who === 'coche' ? 25 : 4))) continue;
      this.create(who, startOn(s, this.rnd));
      return;
    }
  }

  private create(who: Who, first: Step): void {
    const yv = new YVehicle();
    const steps = [first];
    while (steps.length < 5) { const n = nextStep(this.net, steps.at(-1)!.to, steps.at(-1)!.seg, who, this.rnd); if (!n) break; steps.push(n); }
    // empezar en medio del primer tramo, en su carril
    const s = first.seg, fromN = this.net.nodes[first.from]!, toN = this.net.nodes[first.to]!;
    const [cx, cz] = cornerPoint(this.net, first, null, who, this.off), ox = cx - toN.x, oz = cz - toN.z;
    yv.position.set((fromN.x + toN.x) / 2 + ox, 0, (fromN.z + toN.z) / 2 + oz);
    const cruise = who === 'coche' ? Math.min(11, Math.max(5, (ROAD_V[s.type] ?? 8) * 0.9)) : 1.1 + this.rnd() * 0.6;
    yv.maxSpeed = cruise;
    yv.maxForce = who === 'coche' ? 9 : 4;
    yv.mass = 1;
    yv.boundingRadius = who === 'coche' ? 2.2 : 0.4;
    const dir = new YV(toN.x - fromN.x, 0, toN.z - fromN.z).normalize();
    yv.velocity.copy(dir).multiplyScalar(cruise * 0.6);
    yv.rotation.lookAt(new YV(0, 0, 1), dir, new YV(0, 1, 0));
    const follow = new FollowPathBehavior(new Path(), who === 'coche' ? 4.5 : 1.2);
    yv.steering.add(follow);
    const a: Agent = { who, yv, follow, steps, wps: [], node: new TransformNode(who, this.scene), cruise, spin: 0 };
    if (who === 'peaton') {
      yv.updateNeighborhood = true; yv.neighborhoodRadius = 2;
      const sep = new SeparationBehavior(); sep.weight = 1.5; yv.steering.add(sep);
      a.flee = new FleeBehavior(new YV(), 9); a.flee.active = false; a.flee.weight = 3; yv.steering.add(a.flee);
      const f = buildPerson(this.scene, 'peaton', randomLook(this.rnd)); f.root.parent = a.node; a.fig = f;
    } else {
      a.wheels = carLook(this.scene, a.node, COLORS[Math.floor(this.rnd() * COLORS.length)]!, UTILITARIO);
      a.node.position.set(yv.position.x, this.h(yv.position.x, yv.position.z) + 0.6, yv.position.z);
      a.node.rotationQuaternion = Quaternion.Identity();
      a.body = new PhysicsBody(a.node, PhysicsMotionType.ANIMATED, false, this.scene);
      const [w, hh, l] = UTILITARIO.size;
      const sh = new PhysicsShapeBox(new Vector3(0, 0.1, 0), Quaternion.Identity(), new Vector3(w, hh, l), this.scene);
      sh.filterMembershipMask = CAR_LAYER;
      a.body.shape = sh;
      a.body.disablePreStep = false;
      const body = a.body;
      this.scene.onAfterPhysicsObservable.addOnce(() => { body.disablePreStep = true; }); // desde aquí lo mueve setTargetTransform
    }
    this.rebuild(a);
    this.em.add(yv);
    this.agents.push(a);
  }

  /** recalcula los puntos de paso a partir de los tramos pendientes */
  private rebuild(a: Agent): void {
    while (a.steps.length < 5) { const n = nextStep(this.net, a.steps.at(-1)!.to, a.steps.at(-1)!.seg, a.who, this.rnd); if (!n) break; a.steps.push(n); }
    a.wps = a.steps.map((st, i) => cornerPoint(this.net, st, a.steps[i + 1] ?? null, a.who, this.off));
    const p = new Path();
    for (const [x, z] of a.wps) p.add(new YV(x, 0, z));
    a.follow.path = p;
  }

  private remove(a: Agent): void {
    this.em.remove(a.yv);
    a.body?.dispose();
    a.node.dispose(false, false); // los materiales se comparten
    this.agents.splice(this.agents.indexOf(a), 1);
  }

  // ---------- simulación ----------
  private step(dt: number): void {
    const { pos, car } = this.focus();
    // mantener el número de agentes y quitar los lejanos
    for (const a of [...this.agents]) {
      const d = Math.hypot(a.yv.position.x - pos.x, a.yv.position.z - pos.z);
      if (d > (a.who === 'coche' ? 320 : 170)) this.remove(a);
    }
    if (this.cars < this.opt.cars) this.spawn('coche');
    if (this.peds < this.opt.peds) this.spawn('peaton');

    for (const a of this.agents) {
      // ¿ha llegado al primer punto? avanzar la ruta
      const [wx, wz] = a.wps[0] ?? [a.yv.position.x, a.yv.position.z];
      if (Math.hypot(wx - a.yv.position.x, wz - a.yv.position.z) < (a.who === 'coche' ? 4.5 : 1.2)) { a.steps.shift(); this.rebuild(a); }
      if (a.who === 'coche') this.carRules(a, pos, car);
      else this.pedRules(a, car);
    }
    const prev = this.agents.map((a) => [a.yv.position.x, a.yv.position.z] as const);
    this.em.update(dt);
    // red de seguridad: un peatón nunca entra en un edificio (vuelve atrás y se aparta hacia el centro de la calle)
    if (this.opt.blocked) this.agents.forEach((a, i) => {
      if (a.who !== 'peaton' || !this.opt.blocked!(a.yv.position.x, a.yv.position.z)) return;
      const [px, pz] = prev[i]!, st = a.steps[0];
      let x = px, z = pz;
      if (st) {
        const s = st.seg, t = Math.max(0, Math.min(s.len, (px - s.ax) * s.dx + (pz - s.az) * s.dz));
        x += (s.ax + s.dx * t - px) * 0.15; z += (s.az + s.dz * t - pz) * 0.15;
      }
      a.yv.position.set(x, 0, z);
    });
    for (const a of this.agents) {
      if (!a.body) continue;
      const y = this.h(a.yv.position.x, a.yv.position.z) + 0.62;
      a.body.setTargetTransform(new Vector3(a.yv.position.x, y, a.yv.position.z), this.orient(a));
    }
  }

  /** frenar si hay alguien delante (otro coche, el jugador o su coche) y en las curvas cerradas */
  private carRules(a: Agent, playerPos: Vector3, playerCar: Vehicle | null): void {
    const v = a.yv, sp = v.getSpeed();
    const fx = sp > 0.3 ? v.velocity.x / sp : 0, fz = sp > 0.3 ? v.velocity.z / sp : 0;
    let free = 40;
    const look = (x: number, z: number, r: number): void => {
      const dx = x - v.position.x, dz = z - v.position.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * -fz + dz * fx);
      if (ahead > 0 && side < r) free = Math.min(free, ahead);
    };
    for (const o of this.agents) if (o !== a && o.who === 'coche') look(o.yv.position.x, o.yv.position.z, 2.2);
    for (const o of this.agents) if (o.who === 'peaton') look(o.yv.position.x, o.yv.position.z, 1.6);
    look(playerPos.x, playerPos.z, playerCar ? 2.4 : 1.8);
    // curva: cuánto gira la ruta en los próximos puntos
    let turn = 0;
    if (a.wps.length >= 2) {
      const [x0, z0] = a.wps[0]!, [x1, z1] = a.wps[1]!;
      const ax = x0 - v.position.x, az = z0 - v.position.z, bx = x1 - x0, bz = z1 - z0;
      const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      turn = 1 - (ax * bx + az * bz) / (la * lb); // 0 recto, 2 media vuelta
    }
    const target = Math.min(a.cruise * (1 - Math.min(0.75, turn * 0.6)), Math.max(0, (free - 6) * 0.9));
    v.maxSpeed += (target - v.maxSpeed) * 0.08;
    if (free < 5) v.velocity.multiplyScalar(0.85); // frenazo
  }

  private pedRules(a: Agent, car: Vehicle | null): void {
    const fl = a.flee!;
    if (car && Math.abs(car.speed) > 4 && Vector3.Distance(car.position, new Vector3(a.yv.position.x, car.position.y, a.yv.position.z)) < 10) {
      fl.active = true; fl.target.set(car.position.x, 0, car.position.z); a.yv.maxSpeed = 4.5;
    } else if (fl.active) { fl.active = false; a.yv.maxSpeed = a.cruise; }
  }

  private orient(a: Agent): Quaternion {
    const v = a.yv.velocity, sp = Math.hypot(v.x, v.z);
    if (sp > 0.2) a.spin = Math.atan2(v.x, v.z);
    // inclinar con la cuesta (solo coches)
    if (a.who !== 'coche') return Quaternion.FromEulerAngles(0, a.spin, 0);
    const x = a.yv.position.x, z = a.yv.position.z, fx = Math.sin(a.spin), fz = Math.cos(a.spin);
    const pitch = -Math.atan2(this.h(x + fx * 1.5, z + fz * 1.5) - this.h(x - fx * 1.5, z - fz * 1.5), 3);
    return Quaternion.FromEulerAngles(pitch, a.spin, 0);
  }

  private visuals(dt: number): void {
    for (const a of this.agents) {
      const sp = a.yv.getSpeed();
      if (a.fig) {
        a.node.position.set(a.yv.position.x, this.h(a.yv.position.x, a.yv.position.z), a.yv.position.z);
        a.node.rotationQuaternion = this.orient(a);
        animateWalk(a.fig, sp, dt);
      } else if (a.wheels) {
        const roll = (sp / UTILITARIO.radius) * dt;
        for (const w of a.wheels) { w.position.y = UTILITARIO.wheelY - UTILITARIO.rest * 0.6; w.rotation.x += roll; }
      }
    }
  }
}
