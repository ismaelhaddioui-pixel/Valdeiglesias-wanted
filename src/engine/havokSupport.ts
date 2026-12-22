const SIMD_PROBE = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7b,
  0x03, 0x02, 0x01, 0x00,
  0x0a, 0x0a, 0x01, 0x08, 0x00, 0xfd, 0x0c, 0x00, 0x0b,
]);

export type PhysicsBackend = 'havok' | 'legacy-compat';

export function supportsWasmSimd(validate: (module: BufferSource) => boolean = WebAssembly.validate): boolean {
  try {
    return validate(SIMD_PROBE);
  } catch {
    return false;
  }
}

export function choosePhysicsBackend(validate?: (module: BufferSource) => boolean): PhysicsBackend {
  return supportsWasmSimd(validate) ? 'havok' : 'legacy-compat';
}
