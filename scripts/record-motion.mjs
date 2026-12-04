import { spawnSync } from 'node:child_process';

const run = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', 'tests/browser/design-motion.spec.ts', '--workers=1'], { stdio: 'inherit' });
if (run.error) throw run.error;
process.exit(run.status ?? 1);
