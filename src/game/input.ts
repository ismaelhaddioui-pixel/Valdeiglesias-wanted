/** Teclado: WASD / flechas para moverse, Shift para correr, Espacio para saltar. */
export class Input {
  private readonly down = new Set<string>();
  private readonly hits = new Set<string>();
  /** joystick táctil: x a la derecha, y hacia delante, entre -1 y 1 */
  readonly stick = { x: 0, y: 0 };
  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (!e.repeat) this.hits.add(e.code);
      this.down.add(e.code);
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }
  key(code: string): boolean { return this.down.has(code); }
  /** true una sola vez por pulsación (para acciones como subir al coche) */
  take(code: string): boolean { const h = this.hits.has(code); this.hits.delete(code); return h; }
  /** pulsaciones virtuales (botones táctiles y pruebas) */
  press(code: string, on: boolean): void { if (on) { if (!this.down.has(code)) this.hits.add(code); this.down.add(code); } else this.down.delete(code); }
  /** Ejes de movimiento: x a la derecha, y hacia delante, entre -1 y 1. */
  axes(): { x: number; y: number } {
    const k = (...c: string[]): number => (c.some((q) => this.down.has(q)) ? 1 : 0);
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x, y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + this.stick.y;
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
  }
  get run(): boolean { return this.key('ShiftLeft') || this.key('ShiftRight'); }
  get jump(): boolean { return this.key('Space'); }
}
