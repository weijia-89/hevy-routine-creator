# Tests

`app/tests/e2e/` holds Playwright browser tests. The config starts a local server. Playwright stays outside the repository.

## Run the browser tests

From the repository root:

```sh
NODE_PATH=/tmp/hevy_e2e_runner/node_modules node /tmp/hevy_e2e_runner/node_modules/playwright/cli.js test --config=app/tests/e2e/playwright.config.js
```

If Chromium is missing, set `PW_CHROMIUM` to a local Chromium binary.

`@critical` in a test title marks the hotfix checks for session and exercise reorder, and for a refused incomplete import.
