import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Physics/joinedPhysicsEngineComponent';
import '@babylonjs/core/Physics/v2/physicsEngineComponent';
import '@babylonjs/core/Culling/Octrees/octreeSceneComponent';
import { Engine } from '@babylonjs/core/Engines/engine';
import { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { CascadedShadowGenerator } from '@babylonjs/core/Lights/Shadows/cascadedShadowGenerator';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { Material } from '@babylonjs/core/Materials/material';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { HavokPlugin } from '@babylonjs/core/Physics/v2/Plugins/havokPlugin';
import { Scene } from '@babylonjs/core/scene';
import HavokPhysics from '@babylonjs/havok';
import havokWasm from '@babylonjs/havok/lib/esm/HavokPhysics.wasm?url';
import { Input } from './game/input';
import { Player } from './game/player';
import { Traffic } from './game/traffic';
import { Vehicle } from './game/vehicle';
import { touchControls } from './ui/touch';
import type { GeoBuilder } from './render/geoBuilder';
import { shadowProxy } from './render/shadowProxy';
import { AutoRes } from './render/autoRes';
import { createSky } from './render/sky';
import { templates } from './render/templates';
import { asphalt, cobbles, facadeGround, facadeUpper, groundNoise, roofTiles, sidewalk, canvasTexture, noise } from './render/textures';
import { buildChunks } from './world/buildingGeo';
import { buildingIndex, planBuildings, type Facade } from './world/catastro';
import { LAKE, LANDMARKS, toXZ } from './world/geo';
import { buildRoadGeo } from './world/roadGeo';
import { buildRoadNet, segDist } from './world/roads';
import { addStaticWorld } from './world/physics';
import { pointInPoly } from './world/polygon';
import { lakeLevel, makeHeight, terrainTile } from './world/terrain';
import type { WorldDataV2 } from './world/types';

const TOUCH = matchMedia('(pointer: coarse)').matches;
/** ?calidad=baja: sin sombras y a media resolución (móviles flojos y pruebas automáticas) */
const PARAMS = new URLSearchParams(location.search);
const LOW = PARAMS.get('calidad') === 'baja';
/** ?trafico=0: sin coches ni peatones (capturas de referencia deterministas) */
const NO_TRAFFIC = PARAMS.get('trafico') === '0';
/** ?debug: contadores de rendimiento en el HUD */
const DEBUG = PARAMS.has('debug');
const $ = (id: string): HTMLElement => document.getElementById(id)!;
let phase = 'inicio', phaseT = performance.now();
/** texto de la pantalla de carga + medida de cuánto tardó la fase anterior (performance.measure) */
const status = (t: string): void => {
  const now = performance.now();
  performance.measure('carga:' + phase, { start: phaseT, end: now });
  phase = t || 'fin'; phaseT = now;
  $('estado').textContent = t;
};

declare global { interface Window { __motor?: Record<string, unknown> } }

async function main(): Promise<void> {
  const canvas = $('lienzo') as HTMLCanvasElement;
  const engine = new Engine(canvas, !TOUCH, { stencil: true, powerPreference: 'high-performance' }, true);
  engine.setHardwareScalingLevel(LOW ? 2 : 1 / Math.min(devicePixelRatio, TOUCH ? 1.5 : 1.75));
  addEventListener('resize', () => engine.resize());

  status('Cargando el pueblo…');
  const [data, havok] = await Promise.all([
    fetch('data.json').then((r) => r.json() as Promise<WorldDataV2>),
    HavokPhysics({ locateFile: () => havokWasm }),
  ]);

  const scene = new Scene(engine);
  scene.useRightHandedSystem = true; // mismas coordenadas que game.js (Three.js)
  scene.clearColor = new Color4(0.66, 0.8, 0.91, 1);
  // no buscar objetos bajo el puntero cada vez que se mueve (no se usa). Ojo: ScenePerformancePriority.Intermediate
  // se midió (scripts/perf.mjs) y va PEOR aquí: de ~33 a ~25 fps con la CPU x4.
  scene.skipPointerMovePicking = true;
  scene.enablePhysics(new Vector3(0, -18, 0), new HavokPlugin(true, havok));
  // física en pasos fijos de 1/60 s: igual de estable a 10 fps que a 144 fps
  scene.getPhysicsEngine()!.setSubTimeStep(1000 / 60);
  // si la pestaña vuelve de segundo plano, no recuperar minutos de simulación de golpe (máx. 6 pasos)
  engine.onBeginFrameObservable.add(() => {
    const sc = scene as unknown as { _physicsTimeAccumulator: number };
    sc._physicsTimeAccumulator = Math.min(sc._physicsTimeAccumulator || 0, 100);
  });
  scene.fogMode = Scene.FOGMODE_LINEAR; scene.fogColor = Color3.FromHexString('#c7d9e6'); scene.fogStart = 350; scene.fogEnd = TOUCH ? 1400 : 2200;
  const ip = scene.imageProcessingConfiguration; ip.contrast = 1.12; ip.exposure = 1.05;
  ip.vignetteEnabled = true; ip.vignetteWeight = 0.6; ip.vignetteColor = new Color4(0.1, 0.08, 0.06, 0);

  // luz: cielo + sol de tarde de Castilla
  const SUN: [number, number, number] = [-0.55, 0.75, 0.38];
  const hemi = new HemisphericLight('cielo-luz', new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.62; hemi.diffuse = Color3.FromHexString('#dfeaff'); hemi.groundColor = Color3.FromHexString('#7d6a4c'); hemi.specular = Color3.Black();
  const sun = new DirectionalLight('sol', new Vector3(-SUN[0], -SUN[1], -SUN[2]), scene);
  sun.intensity = 1.25; sun.diffuse = Color3.FromHexString('#fff1d8'); sun.specular = Color3.FromHexString('#fff1d8');
  createSky(scene, SUN);

  const h = makeHeight(data.elev);
  status('Calles…');
  const net = buildRoadNet(data.roads);

  // ---------- materiales ----------
  const std = (name: string, tex?: Texture, scale = 1): StandardMaterial => {
    const m = new StandardMaterial(name, scene);
    if (tex) { m.diffuseTexture = tex; (tex as Texture).uScale = (tex as Texture).vScale = scale; }
    m.specularColor = new Color3(0.04, 0.04, 0.04);
    // la geometría propia va en sentido antihorario; con useRightHandedSystem Babylon espera esta orientación
    m.sideOrientation = Material.CounterClockWiseSideOrientation;
    return m;
  };
  const mTerrain = std('terreno', groundNoise(scene)); mTerrain.specularColor = Color3.Black();
  const roadMat = (n: string, t: Texture, z: number): StandardMaterial => { const m = std(n, t); m.zOffset = z; return m; };
  const mAsphalt = roadMat('asfalto', asphalt(scene), -3), mCobble = roadMat('adoquin', cobbles(scene), -3), mWalk = roadMat('acera', sidewalk(scene), -2);
  const mShoulder = roadMat('arcen', canvasTexture(scene, 'arcen', 128, 128, (g) => { g.fillStyle = '#8b8576'; g.fillRect(0, 0, 128, 128); noise(g, 128, 128, 1800, 0.12, 2); }), -2);
  const mPaint = std('pintura'); mPaint.zOffset = -5; mPaint.emissiveColor = new Color3(0.08, 0.08, 0.08);
  const mRoof = std('tejado', roofTiles(scene));
  const mPlain = std('liso');
  const mWalls: Record<string, StandardMaterial> = {};
  for (const f of ['cal', 'ocre', 'granito', 'ladrillo'] as Facade[]) { mWalls[`${f}:up`] = std('fachada-' + f, facadeUpper(scene, f)); mWalls[`${f}:gr`] = std('bajo-' + f, facadeGround(scene, f)); }

  // ---------- terreno ----------
  status('Relieve…');
  const toMesh = (name: string, t: { positions: number[]; normals: number[]; colors: number[]; uvs: number[]; indices: number[] }, mat: StandardMaterial): Mesh => {
    const m = new Mesh(name, scene), vd = new VertexData();
    Object.assign(vd, t); vd.applyToMesh(m); m.material = mat; m.useVertexColors = true; m.isPickable = false; m.receiveShadows = true; m.freezeWorldMatrix();
    return m;
  };
  const NT = 8, TILE = 600, SUB = TOUCH ? 24 : 48, terrainMeshes: Mesh[] = [];
  for (let i = 0; i < NT; i++) for (let j = 0; j < NT; j++) {
    const cx = (i - NT / 2 + 0.5) * TILE, cz = (j - NT / 2 + 0.5) * TILE + 200;
    terrainMeshes.push(toMesh(`terreno-${i}-${j}`, terrainTile(h, cx, cz, TILE, SUB), mTerrain));
  }
  toMesh('terreno-lejos', terrainTile(h, 1000, 0, 12000, 120, 2.5), mTerrain).receiveShadows = false;

  // pantano de San Juan
  const water = CreateDisc('pantano', { radius: 1, tessellation: 96 }, scene);
  water.rotation.x = Math.PI / 2; water.scaling.set(LAKE.rx * 1.08, LAKE.rz * 1.08, 1); water.position.set(LAKE.x, lakeLevel(h), LAKE.z);
  const mWater = new StandardMaterial('agua', scene); mWater.diffuseColor = Color3.FromHexString('#2f6f8f'); mWater.specularColor = new Color3(0.55, 0.65, 0.8); mWater.specularPower = 90; mWater.alpha = 0.93;
  water.material = mWater;

  // ---------- calles ----------
  const roads = buildRoadGeo(net, h);
  const addB = (g: GeoBuilder, name: string, mat: StandardMaterial): Mesh | null => { const m = g.toMesh(name, scene, mat); if (m) m.receiveShadows = true; return m; };
  addB(roads.asphalt, 'calzada', mAsphalt); addB(roads.cobble, 'empedrado', mCobble); addB(roads.walk, 'aceras', mWalk); addB(roads.shoulder, 'arcenes', mShoulder); addB(roads.paint, 'marcas', mPaint);

  // ---------- edificios del Catastro ----------
  status('Edificios del Catastro…');
  const excl = [{ ...LANDMARKS.castillo, r: 26 }, { ...LANDMARKS.iglesia, r: 22 }];
  const { plans, stats } = planBuildings(data.cat ?? [], net, excl);
  const { chunks, info } = buildChunks(plans, h);
  const casters: Mesh[] = [];
  for (const ch of chunks.values()) {
    const parts: GeoBuilder[] = [];
    for (const k in ch.walls) { const g = ch.walls[k as keyof typeof ch.walls]; if (addB(g, `muros-${k}-${ch.key}`, mWalls[k]!)) parts.push(g); }
    if (addB(ch.roof, 'tejados-' + ch.key, mRoof)) parts.push(ch.roof);
    const det = addB(ch.plain, 'detalles-' + ch.key, mPlain);
    if (det) parts.push(ch.plain);
    // una sola malla por trozo para el mapa de sombras (la cámara no la ve: otra capa)
    const proxy = shadowProxy(scene, 'sombra-' + ch.key, parts);
    if (proxy) casters.push(proxy);
  }

  // ---------- física: terreno y edificios estáticos ----------
  status('Física…');
  addStaticWorld(scene, terrainMeshes, plans, info);


  // ---------- jugador ----------
  const input = new Input();
  // salida: plaza del Ayuntamiento, en el punto de calle más cercano
  const [ax, az] = toXZ(40.3617524, -4.3975684), ayto = { x: ax, z: az };
  let best = { d: Infinity, x: ayto.x, z: ayto.z, dx: 1, dz: 0 };
  net.grid.near(ayto.x, ayto.z, 80, (sg) => {
    if (!sg.drive) return;
    const { d, t } = segDist(sg, ayto.x, ayto.z);
    if (d < best.d) best = { d, x: sg.ax + sg.dx * t, z: sg.az + sg.dz * t, dx: sg.dx, dz: sg.dz };
  });
  const start = new Vector3(best.x, h(best.x, best.z) + 0.3, best.z);
  const player = new Player(scene, start, input, canvas);
  player.camera.alpha = Math.atan2(-best.dz, -best.dx); // mirando a lo largo de la calle

  // ---------- coches aparcados ----------
  const COLORS = ['#c0392b', '#2e86c1', '#f4f6f7', '#1e8449', '#7d3c98', '#d4ac0d', '#2c3e50', '#a04000'];
  const cars: Vehicle[] = [];
  const spots: { x: number; z: number; yaw: number }[] = [];
  net.grid.near(start.x, start.z, 160, (sg) => {
    if (!sg.drive || sg.w < 6) return;
    const len = Math.hypot(sg.dx, sg.dz) || 1;
    for (const t of [0.3, 0.7]) {
      const nx = -sg.dz / len, nz = sg.dx / len, off = sg.w / 2 - 1.1;
      const x = sg.ax + sg.dx * t + nx * off, z = sg.az + sg.dz * t + nz * off;
      if (Math.hypot(x - start.x, z - start.z) < 7) continue;
      if (spots.some((q) => Math.hypot(q.x - x, q.z - z) < 14)) continue;
      if (plans.some((b) => Math.abs(b.box.x - x) < 40 && Math.abs(b.box.z - z) < 40 && pointInPoly(x, z, b.pts))) continue;
      spots.push({ x, z, yaw: Math.atan2(sg.dx, sg.dz) });
    }
  });
  spots.sort((a, b) => Math.hypot(a.x - start.x, a.z - start.z) - Math.hypot(b.x - start.x, b.z - start.z));
  for (const [i, q] of spots.slice(0, TOUCH || LOW ? 5 : 8).entries()) {
    cars.push(new Vehicle(scene, new Vector3(q.x, h(q.x, q.z) + 0.9, q.z), q.yaw, COLORS[i % COLORS.length]!));
  }
  player.cars = cars;
  const traffic = new Traffic(scene, net, h, () => ({ pos: player.position, car: player.vehicle }), { cars: NO_TRAFFIC ? 0 : TOUCH || LOW ? 6 : 12, peds: NO_TRAFFIC ? 0 : TOUCH || LOW ? 12 : 24, blocked: buildingIndex(plans) });
  const touch = TOUCH ? touchControls(input) : null;
  if (TOUCH) $('ayuda').hidden = true;

  // ---------- sombras ----------
  let shadows: ShadowGenerator | null = null;
  if (LOW) {
    // sin sombras
  } else if (engine.webGLVersion >= 2 && !TOUCH) {
    const csm = new CascadedShadowGenerator(2048, sun); csm.numCascades = 2; csm.shadowMaxZ = 260; csm.lambda = 0.85; csm.stabilizeCascades = true; csm.autoCalcDepthBounds = false;
    csm.usePercentageCloserFiltering = true; csm.filteringQuality = ShadowGenerator.QUALITY_MEDIUM; csm.bias = 0.004; csm.normalBias = 0.02;
    shadows = csm;
  } else {
    const sg = new ShadowGenerator(1024, sun); sg.usePoissonSampling = true; sg.bias = 0.002; shadows = sg;
    sun.autoUpdateExtends = false; sun.shadowMinZ = -300; sun.shadowMaxZ = 300; sun.orthoLeft = sun.orthoBottom = -60; sun.orthoRight = sun.orthoTop = 60;
    scene.onBeforeRenderObservable.add(() => { const p = player.position; sun.position.set(p.x - sun.direction.x * 150, p.y - sun.direction.y * 150, p.z - sun.direction.z * 150); });
  }
  if (shadows) {
    for (const m of casters) shadows.addShadowCaster(m, false);
    // coches, peatones y jugador: basta con añadir las plantillas (sus copias se dibujan con ellas)
    for (const m of templates(scene)) { shadows.addShadowCaster(m, false); m.receiveShadows = true; }
  }

  scene.activeCamera = player.camera;
  // ---------- HUD de prueba ----------
  const inst = DEBUG ? new SceneInstrumentation(scene) : null;
  if (inst) { inst.captureFrameTime = true; inst.captureActiveMeshesEvaluationTime = true; inst.captureRenderTime = true; }
  let acc = 0, frames = 0;
  scene.onAfterRenderObservable.add(() => {
    frames++; acc += engine.getDeltaTime();
    if (acc > 500) {
      const p = player.position;
      const v = player.vehicle;
      touch?.setDriving(!!v); touch?.setCanEnter(!!v || !!player.nearestCar());
      const extra = v ? ` · ${Math.round(Math.abs(v.speed) * 3.6)} km/h` : player.nearestCar() ? ' · E: subir al coche' : '';
      const dbg = inst ? ` · res ×${(1 / engine.getHardwareScalingLevel()).toFixed(2)} · ${inst.drawCallsCounter.current} draws · ${scene.getActiveMeshes().length} mallas · cpu ${inst.frameTimeCounter.lastSecAverage.toFixed(1)} ms (eval ${inst.activeMeshesEvaluationTimeCounter.lastSecAverage.toFixed(1)}, render ${inst.renderTimeCounter.lastSecAverage.toFixed(1)})` : '';
      $('hud').textContent = `${Math.round((frames * 1000) / acc)} fps${dbg} · ${Math.round(p.x)}, ${Math.round(p.z)} · ${stats.ok} edificios del Catastro${extra}`;
      acc = 0; frames = 0;
    }
  });
  // empezar a dibujar ya, pero no quitar la pantalla de carga hasta que todos los materiales estén compilados
  // resolución automática (?res=fija para desactivarla, p. ej. en las capturas de referencia)
  const base = engine.getHardwareScalingLevel();
  const auto = PARAMS.get('res') === 'fija' ? null
    : new AutoRes({ base, max: Math.max(base, TOUCH ? 2 : 1.6), targetMs: 1000 / (TOUCH ? 30 : 60) });
  engine.runRenderLoop(() => {
    scene.render();
    if (auto?.push(engine.getDeltaTime())) engine.setHardwareScalingLevel(auto.level);
  });
  status('Preparando gráficos…');
  await scene.whenReadyAsync();
  // materiales que ya no cambian: congelados (Babylon deja de revisarlos en cada fotograma)
  for (const m of scene.materials) if (m.name !== 'cielo') m.freeze();
  status('');
  $('carga').classList.add('oculto');
  window.__motor = { engine, scene, player, stats, ready: true, plans, input, cars, traffic };
}

main().catch((e: unknown) => { console.error(e); status('No se pudo cargar: ' + (e instanceof Error ? e.message : String(e))); });
