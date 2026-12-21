export function normalizeAccountName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/[\s.-]+/g, '_');
}

export function isValidAccountName(value: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(value);
}
