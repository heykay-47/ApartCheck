import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'
import { apiPort, webPort } from './e2e/support/browser-run.ts'

const repositoryRoot = path.resolve(import.meta.dirname, '..')
const apiUrl = `http://127.0.0.1:${apiPort}`
const webUrl = `http://127.0.0.1:${webPort}`

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 120_000,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: webUrl,
    trace: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  webServer: [
    {
      command: `E2E_SERVER_PORT=${apiPort} npm run dev:e2e -w server`,
      cwd: repositoryRoot,
      url: `${apiUrl}/api/health/ready`,
      reuseExistingServer: false,
      timeout: 120_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
    {
      command: `VITE_API_TARGET=${apiUrl} npm run dev -w client -- --host 127.0.0.1`,
      cwd: repositoryRoot,
      url: webUrl,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
  projects: [
    { name: 'bootstrap', testMatch: 'bootstrap.setup.ts' },
    {
      name: 'chromium',
      testMatch: '*.spec.ts',
      dependencies: ['bootstrap'],
    },
  ],
})
