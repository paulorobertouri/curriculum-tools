/// <reference types="vitest" />
import path from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    pool: 'forks',
    maxWorkers: 4,
    globals: true,
    include: ['frontend/tests/**/*.test.ts', 'frontend/tests/**/*.test.tsx'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    setupFiles: ['./frontend/tests/setupTests.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      exclude: [
        'node_modules/**',
        'dist/**',
        'wwwroot/**',
        'scripts/**',
        'frontend/tests/**',
        'playwright.config.ts',
        'eslint.config.js',
      ],
      thresholds: {
        statements: 80,
        branches: 70,
        functions: 79,
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './frontend/src'),
    },
  },
});
