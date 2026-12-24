import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  resolve: {
    alias: {
      '@gravionlabs/helix-shell': resolve(__dirname, 'projects/shell/src/public-api.ts'),
      '@gravionlabs/helix-zod': resolve(__dirname, 'projects/zod/src/public-api.ts'),
      '@gravionlabs/helix-ag-grid': resolve(__dirname, 'projects/ag-grid/src/public-api.ts'),
      '@gravionlabs/helix-code/git': resolve(__dirname, 'projects/code/git/src/public-api.ts'),
      '@gravionlabs/helix-code': resolve(__dirname, 'projects/code/src/public-api.ts'),
      '@gravionlabs/helix-flow': resolve(__dirname, 'projects/flow/src/public-api.ts'),
      '@gravionlabs/helix-app/workbench': resolve(
        __dirname,
        'projects/app/workbench/public_api.ts',
      ),
      '@gravionlabs/helix-app/frame': resolve(__dirname, 'projects/app/frame/public_api.ts'),
      '@gravionlabs/helix-app/web': resolve(__dirname, 'projects/app/web/public_api.ts'),
      '@gravionlabs/helix-tauri/testing': resolve(
        __dirname,
        'projects/tauri/testing/public_api.ts',
      ),
      '@gravionlabs/helix-tauri': resolve(__dirname, 'projects/tauri/src/public-api.ts'),
      '@gravionlabs/helix-app': resolve(__dirname, 'projects/app/src/public-api.ts'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    // one temp root per run, removed afterwards (#1301); this config also picks up scripts/tests
    globalSetup: ['./scripts/tests/helpers/temp-dir-global.ts'],
    include: ['**/*.spec.ts'],
  },
});
