/** Teclado: WASD / flechas para moverse, Shift para correr, Espacio para saltar. */
export class Input {
  private readonly down = new Set<string>();
  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => { if (!(e.target instanceof HTMLInputElement)) this.down.add(e.code); });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }
  key(code: string): boolean { return this.down.has(code); }
  /** Ejes de movimiento: x a la derecha, y hacia delante, entre -1 y 1. */
  axes(): { x: number; y: number } {
    const k = (...c: string[]): number => (c.some((q) => this.down.has(q)) ? 1 : 0);
    return { x: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y: k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') };
  }
  get run(): boolean { return this.key('ShiftLeft') || this.key('ShiftRight'); }
  get jump(): boolean { return this.key('Space'); }
}
