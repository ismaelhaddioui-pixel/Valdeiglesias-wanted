/**
 * Resolución automática: si los fotogramas tardan más de lo que pide el objetivo (60 fps en PC, 30 en móvil
 * con margen), dibuja a menos resolución; si va sobrado un buen rato, la vuelve a subir poco a poco.
 * Tras bajar justo después de una subida, se queda quieta un rato para no estar subiendo y bajando sin parar.
 * La lógica no toca Babylon: recibe tiempos de fotograma y devuelve el nivel de escalado (1 = nativa).
 */
export interface AutoResOptions { base: number; max: number; targetMs: number; windowMs?: number }

export class AutoRes {
  level: number;
  private frames: number[] = [];
  private acc = 0;
  private goodWindows = 0;
  private lockUntil = 0;
  private lastUp = -Infinity;
  private clock = 0;
  constructor(private o: AutoResOptions) { this.level = o.base; }

  /** frameMs: tiempo entre fotogramas. Devuelve true si el nivel cambió. */
  push(frameMs: number): boolean {
    this.clock += frameMs; this.acc += frameMs;
    this.frames.push(Math.min(frameMs, 250));
    if (this.acc < (this.o.windowMs ?? 1500)) return false;
    const f = this.frames.sort((a, b) => a - b), med = f[Math.floor(f.length / 2)]!;
    this.frames = []; this.acc = 0;
    const { base, max, targetMs } = this.o, before = this.level;
    if (med > targetMs * 1.15 && this.level < max) {
      this.level = Math.min(max, this.level * 1.2);
      this.goodWindows = 0;
      if (this.clock - this.lastUp < 6000) this.lockUntil = this.clock + 30000; // la subida no aguantó
    } else if (med <= targetMs * 1.02 && this.level > base) {
      if (++this.goodWindows >= 4 && this.clock >= this.lockUntil) {
        this.level = Math.max(base, this.level / 1.1); this.goodWindows = 0; this.lastUp = this.clock;
      }
    } else this.goodWindows = 0;
    return this.level !== before;
  }
}
