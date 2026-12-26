#!/usr/bin/env node
/**
 * Raises the version in package.json, the single source of truth, and keeps
 * package-lock.json in step.
 *
 *   npm run bump            1.4.2 -> 1.4.3
 *   npm run bump minor      1.4.2 -> 1.5.0
 *   npm run bump major      1.4.2 -> 2.0.0
 *
 * The pre-commit hook runs it for every commit, so the patch number counts
 * commits without anyone thinking about it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function bump(version, part = 'patch') {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) throw new Error(`"${version}" is not a version like 1.2.3`);
  const [major, minor, patch] = match.slice(1).map(Number);
  switch (part) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
      return `${major}.${minor}.${patch + 1}`;
    default:
      throw new Error(`Unknown part "${part}". Use major, minor or patch.`);
  }
}

/** Writes the version between the two markers in the README. */
export function showVersion(readme, version) {
  return readme.replace(
    /(<!-- version -->).*?(<!-- \/version -->)/,
    (_, open, close) => `${open}${version}${close}`,
  );
}

function edit(file, change) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  change(data);
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const next = bump(version, process.argv[2]);
  edit('package.json', (data) => {
    data.version = next;
  });
  edit('package-lock.json', (data) => {
    data.version = next;
    data.packages[''].version = next;
  });
  const readme = readFileSync('README.md', 'utf8');
  writeFileSync('README.md', showVersion(readme, next));
  console.log(`${version} -> ${next}`);
}
