import { describe, expect, it, vi } from 'vitest';
import { choosePhysicsBackend, supportsWasmSimd } from '../src/engine/havokSupport';

describe('compatibilidad de Havok', () => {
  it('elige Havok cuando el navegador confirma WebAssembly SIMD', () => {
    const validator = vi.fn(() => true);
    expect(supportsWasmSimd(validator)).toBe(true);
    expect(choosePhysicsBackend(validator)).toBe('havok');
  });

  it('elige compatibilidad legacy cuando WebAssembly SIMD no está disponible', () => {
    expect(supportsWasmSimd(() => false)).toBe(false);
    expect(choosePhysicsBackend(() => false)).toBe('legacy-compat');
  });
});
