export interface SavedPosition {
  x: number;
  z: number;
  yaw: number;
}

export type GameSave = Record<string, unknown> & {
  money?: number;
  done?: Record<string, boolean>;
  pos?: SavedPosition;
  ts?: number;
};

export function readGameSave(raw: string | null): GameSave | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;

  const save = value as GameSave;
  if (save.pos && (!Number.isFinite(save.pos.x) || !Number.isFinite(save.pos.z) || !Number.isFinite(save.pos.yaw))) {
    delete save.pos;
  }
  return save;
}

export function writeGameSave(save: GameSave, position: SavedPosition, timestamp = Date.now()): string {
  if (![position.x, position.z, position.yaw, timestamp].every(Number.isFinite)) {
    throw new Error('No se puede guardar una posición o fecha inválida.');
  }
  return JSON.stringify({ ...save, pos: position, ts: timestamp });
}
