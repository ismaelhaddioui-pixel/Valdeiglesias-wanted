// Coordenadas del juego: x hacia el este, z hacia el sur (metros), y hacia arriba.
// Son las mismas que usa game.js, para que los datos y las posiciones guardadas sirvan en los dos motores.
export const LAT0 = 40.3625;
export const LON0 = -4.39865;
export const KX = 84849;
export const KZ = 111030;

export const toXZ = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

const castillo = toXZ(40.3627772, -4.4014541);
const iglesia = toXZ(40.3614441, -4.3970256);
/** Centro del casco antiguo (entre el castillo y la iglesia). */
export const OLD_TOWN = { x: (castillo[0] + iglesia[0]) / 2, z: (castillo[1] + iglesia[1]) / 2 };
export const LANDMARKS = {
  castillo: { x: castillo[0], z: castillo[1] },
  iglesia: { x: iglesia[0], z: iglesia[1] },
};
/** Pantano de San Juan (aproximado como elipse, igual que en game.js). */
export const LAKE = { x: 3700, z: -250, rx: 900, rz: 520 };

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
