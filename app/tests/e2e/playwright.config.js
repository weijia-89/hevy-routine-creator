'use strict';

const os = require('node:os');
const path = require('node:path');

const port = 4179;
const baseURL = `http://127.0.0.1:${port}/`;

module.exports = {
  testDir: __dirname,
  // Outside the repo, because Jekyll publishes everything in the workspace.
  outputDir: path.join(os.tmpdir(), 'hevy-e2e-results'),
  reporter: 'list',
  retries: 0,
  timeout: 30000,
  // A stray test.only would silently shrink the deploy gate.
  forbidOnly: !!process.env.CI,
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined }
  },
  webServer: { command: `node serve.js ${port}`, url: baseURL }
};
