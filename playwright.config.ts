import { defineConfig, devices } from '@playwright/test';

// Representative viewports from the brief (emulation only, not physical devices).
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'off' },
  webServer: { command: 'npm run preview', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop-1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'laptop-1280', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'tablet-768', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'phone-390', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'phone-360', use: { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true } },
  ],
});
