import eslint from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'lib/**', 'voz/**'] },
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  // Valdeiglesias Next (módulos que se cargan encima del juego)
  {
    files: ['next/*.js'],
    extends: [eslint.configs.recommended],
    languageOptions: { ecmaVersion: 2025, sourceType: 'module', globals: { ...globals.browser, THREE: 'readonly' } },
    rules: { 'no-unused-vars': ['error', { args: 'none', varsIgnorePattern: '^_' }] },
  },
  // El juego (JavaScript clásico): caza nombres mal escritos y código que ya no usa nadie.
  {
    files: ['game.js', 'errores.js', 'sw.js'],
    extends: [eslint.configs.recommended],
    languageOptions: { ecmaVersion: 2025, sourceType: 'script', globals: { ...globals.browser, ...globals.serviceworker, THREE: 'readonly', jsyaml: 'readonly', ico: 'readonly' } },
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-func-assign': 'off', // los bloques amplían funciones de otros: const antes = f; f = () => { antes(); … }
      'no-empty': 'off',
      'no-useless-assignment': 'off',
    },
  },
);
