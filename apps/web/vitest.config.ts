/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist', 'e2e'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      // Vitest 4: `coverage.all` removed — explicit `include` surfaces untested files in scope
      include: [
        'services/**/*.{ts,tsx}',
        'store/**/*.{ts,tsx}',
        'utils/**/*.{ts,tsx}',
        'i18n/**/*.{ts,tsx}',
        'config/**/*.{ts,tsx}',
      ],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/types/**',
        '**/e2e/**',
        '**/components/**',
        '**/data/**',
        '**/constants.ts',
        '**/locales/**',
        '**/microInteractions.ts',
        // Web Worker simulation — covered via E2E / manual QA (OffscreenCanvas)
        'workers/**',
        // Integration-heavy layers — covered via E2E / dedicated mock suites
        'services/geminiService.ts',
        'services/chromeBuiltInService.ts',
        'store/api/**',
        'store/store.ts',
        'store/hooks.ts',
      ],
      thresholds: {
        lines: 85,
        functions: 85,
        branches: 65,
        statements: 85,
        'utils/**': { lines: 85, functions: 80, branches: 65, statements: 85 },
        'store/slices/**': { lines: 85, functions: 80, branches: 30, statements: 85 },
        'services/{shareService,chatRoutingService}.ts': { lines: 80, functions: 75, branches: 65, statements: 80 },
        'services/{aiGuardService,aiValidationSchemas}.ts': { lines: 75, functions: 70, branches: 55, statements: 75 },
        'services/aiCostService.ts': { lines: 90, functions: 90, branches: 65, statements: 90 },
        'services/aiProviderService.ts': { lines: 90, functions: 85, branches: 75, statements: 90 },
        'services/aiOrchestrationService.ts': { lines: 90, functions: 85, branches: 70, statements: 90 },
        'services/localFallbackService.ts': { lines: 55, functions: 50, branches: 30, statements: 55 },
        'services/pdfExportService.ts': { lines: 70, functions: 65, branches: 40, statements: 70 },
        'services/db/compression.ts': { lines: 90, functions: 90, branches: 80, statements: 90 },
        'services/db/cryptoGuard.ts': { lines: 70, functions: 75, branches: 55, statements: 70 },
        'services/{secureApiKeyService,localData}.ts': { lines: 85, functions: 85, branches: 75, statements: 85 },
        'services/keyVault/**': { lines: 90, functions: 90, branches: 80, statements: 90 },
        'services/db/databaseServiceCore.ts': { lines: 85, functions: 80, branches: 65, statements: 85 },
        'services/db/databaseService.ts': { lines: 80, functions: 80, branches: 60, statements: 80 },
        'utils/consentPolicy.ts': { lines: 90, functions: 90, branches: 80, statements: 90 },
        'store/middleware/**': { lines: 90, functions: 85, branches: 70, statements: 90 },
        'i18n/**': { lines: 90, functions: 85, branches: 70, statements: 90 },
        'config/**': { lines: 85, functions: 80, branches: 70, statements: 85 },
      },
    },
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      '@domain/ui': path.resolve(__dirname, '../../packages/ui/src'),
    },
  },
});
