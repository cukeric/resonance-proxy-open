import { defineConfig } from 'vitest/config'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname)

export default defineConfig({
  resolve: {
    alias: [
      // Named aliases for @shared and @proxy imports
      { find: '@shared', replacement: path.resolve(ROOT, 'packages/shared/src') },
      { find: '@proxy', replacement: path.resolve(ROOT, 'packages/proxy/src') },
      // Regex alias: rewrite any relative .js import that resolves to a known .ts source.
      // This handles ESM convention where TypeScript sources are imported as .js
      // per NodeNext moduleResolution, but .ts files are the actual sources.
      {
        find: /^(\.\.\/)+packages\/(.+)\.js$/,
        replacement: path.resolve(ROOT, 'packages/$2.ts'),
      },
    ],
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      thresholds: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
    },
  },
})
