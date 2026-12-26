/** Runs after `npm install`: lets git use the hooks in this repository. */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (!process.env.CI && existsSync('.git')) {
  execFileSync('git', ['config', 'core.hooksPath', '.githooks']);
}
