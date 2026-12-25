# Tests

- `app/tests/test-engine.js`: engine rules, no browser. Run `node app/tests/test-engine.js`.
- `app/tests/e2e/`: Playwright browser tests. The config starts its own local server and needs no network.

## Run the browser tests

Playwright 1.66.1 stays outside the repository. Replace `<node_modules>` with the full path of the folder that holds `playwright`, and run from the repository root.

Critical set:

```sh
NODE_PATH=<node_modules> node <node_modules>/playwright/cli.js test --config=app/tests/e2e/playwright.config.js --grep @critical
```

For everything, leave out `--grep @critical`.

If Playwright's own Chromium is not downloaded, set `PW_CHROMIUM` to the path of a Chromium binary.

## What goes where

- `@critical` in a test title marks the small set that CI runs before each deploy. A failure blocks the deploy.
- Every other test is for the QA pass. Later QA passes add their specs to `app/tests/e2e/`.
- `test.fixme` marks a known app bug. When the bug is fixed, change it to `test`.
