import { readdirSync, readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Where the game is published. Link previews need absolute addresses. */
const SITE_URL = process.env.SITE_URL ?? 'https://celikgumusdag.github.io/track-and-tone/';

/** package.json is the only place that holds the version; CI adds its run number. */
function appVersion(): string {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  const build = process.env.GITHUB_RUN_NUMBER;
  return build ? `${version}, build ${build}` : version;
}

function siteUrl(): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL),
  };
}

/** Writes sw.js with the exact list of files in this build, so the whole game works offline. */
function serviceWorker(): Plugin {
  const onlyForSharing = /^(og\.jpg|screenshots\/)/;
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const published = readdirSync('public', { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => `${entry.parentPath}/${entry.name}`.replace(/^public\//, ''))
        .filter((file) => !onlyForSharing.test(file));
      const files = ['./', ...Object.keys(bundle), ...published].filter((f) => f !== 'index.html');
      const source = readFileSync('src/platform/service-worker.js', 'utf8')
        .replace("'__CACHE__'", JSON.stringify(`track-and-tone ${appVersion()} ${Date.now()}`))
        .replace("['__FILES__']", JSON.stringify([...new Set(files)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative addresses, so the build works under any path (GitHub Pages serves /track-and-tone/).
  base: './',
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  plugins: [siteUrl(), serviceWorker()],
  // Three.js is most of the download, and the game needs all of it before the first picture.
  build: { chunkSizeWarningLimit: 900, cssTarget: 'safari15' },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
