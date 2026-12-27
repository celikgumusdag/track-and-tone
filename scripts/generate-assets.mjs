#!/usr/bin/env node
/**
 * Draws every icon from art/icon.svg and photographs the real game for the
 * share image, the install dialog and the README. Run it after changing the
 * logo or the look of the game:
 *
 *   npm run build && npm run assets
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const logo = readFileSync('art/icon.svg', 'utf8');
/** Android crops maskable icons to a circle, so the picture gets more sky around it. */
const roomy = logo.replace('viewBox="0 0 512 512"', 'viewBox="-36 -54 584 584"');
const rounded = logo
  .replace('<rect x="-100"', '<g clip-path="url(#corners)"><rect x="-100"')
  .replace(
    '</defs>',
    '<clipPath id="corners"><rect width="512" height="512" rx="112" /></clipPath></defs>',
  )
  .replace(/<\/svg>\s*$/, '</g></svg>\n');

for (const folder of ['public/icons', 'public/screenshots', 'docs'])
  mkdirSync(folder, { recursive: true });
writeFileSync('public/icons/favicon.svg', rounded);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});

const page = await browser.newPage();
for (const [file, svg, size] of [
  ['icon-512', rounded, 512],
  ['icon-192', rounded, 192],
  ['maskable-512', roomy, 512],
  ['maskable-192', roomy, 192],
  // iPhones round the corners themselves.
  ['apple-touch-icon', logo, 180],
  ['favicon-48', rounded, 48],
  ['favicon-32', rounded, 32],
  ['favicon-16', rounded, 16],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px}</style>${svg}`);
  await page.screenshot({ path: `public/icons/${file}.png`, omitBackground: true });
}
await page.close();

/** An .ico file is a short table of contents followed by ordinary PNG files. */
function ico(sizes) {
  const images = sizes.map((size) => readFileSync(`public/icons/favicon-${size}.png`));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  for (const [i, size] of sizes.entries()) {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(images[i].length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += images[i].length;
  }
  return Buffer.concat([head, ...images]);
}
writeFileSync('public/favicon.ico', ico([16, 32, 48]));

const server = await preview({ preview: { port: 4179, strictPort: true } });

/** Opens the game on a screen of the given size. */
async function open(width, height, scale) {
  const game = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
    hasTouch: true,
  });
  // Software rendering draws this many animals slowly.
  game.setDefaultTimeout(150_000);
  await game.addInitScript(() => {
    // The same animals, clothes and world on every run.
    let state = 20;
    Math.random = () => {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
      return state / 2 ** 32;
    };
  });
  // Without a graphics card drawing is slow, so a ride is only drawn for its photo.
  await game.addInitScript(() => {
    window.skipDrawing = false;
    const gl = WebGL2RenderingContext.prototype;
    for (const call of [
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
    ]) {
      const draw = gl[call];
      gl[call] = function (...values) {
        if (!window.skipDrawing) draw.apply(this, values);
      };
    }
  });
  await game.goto('http://localhost:4179/');
  await game.waitForTimeout(2500);
  return game;
}

async function solve(game) {
  const [, left, sign, right] = /(\d+) (.) (\d+)/.exec(
    await game.locator('#sum-question').innerText(),
  );
  const [a, b] = [Number(left), Number(right)];
  await game.keyboard.type(String(sign === '+' ? a + b : sign === '−' ? a - b : a * b));
  await game.locator('.enter').tap();
  await game.locator('#settings').waitFor();
}

/** Rides along until this many animals are on board, or until the ride ends. */
async function ride(game, animals, { solved = false } = {}) {
  if (!solved) await solve(game);
  await game.evaluate(() => {
    window.skipDrawing = true;
  });
  await game.locator('#start').tap();
  await game.waitForTimeout(2500);
  for (;;) {
    const { mode, step, riders, waiting } = await game.evaluate(() =>
      window.trackAndTone.inspect(),
    );
    if (mode !== 'play' || riders.length >= animals) break;
    if (step === 'board' && waiting[0]) await game.touchscreen.tap(waiting[0].x, waiting[0].y);
    if (step === 'whistle') await game.evaluate(() => document.querySelector('#whistle').click());
    await game.waitForTimeout(1000);
  }
  await game.evaluate(() => {
    window.skipDrawing = false;
  });
}

const photo = (game, path) => game.screenshot({ path, type: 'jpeg', quality: 86 });

const phone = await open(390, 844, 2);
await solve(phone);
await phone.waitForTimeout(1500);
await photo(phone, 'public/screenshots/ticket.jpg');
await phone.close();

const bedtime = await open(390, 844, 2);
await solve(bedtime);
await bedtime.locator('#minutes').fill('1');
await ride(bedtime, 4, { solved: true });
await bedtime.locator('body[data-screen="locked"]').waitFor({ timeout: 90_000 });
await bedtime.waitForTimeout(1000);
await photo(bedtime, 'docs/locked.jpg');
await bedtime.close();

const riding = await open(390, 844, 2);
await ride(riding, 4);
await riding.waitForTimeout(3500);
await photo(riding, 'public/screenshots/ride.jpg');
await riding.close();

const wide = await open(1280, 720, 1);
await ride(wide, 4);
await wide.waitForTimeout(3500);
await photo(wide, 'public/screenshots/wide.jpg');
await wide.close();

// Tablets, upright and on their side, for the README.
const tabletTicket = await open(834, 1194, 1.25);
await solve(tabletTicket);
await tabletTicket.waitForTimeout(2000);
await photo(tabletTicket, 'docs/tablet-ticket.jpg');
await tabletTicket.close();

for (const [name, width, height] of [
  ['tablet-ride', 834, 1194],
  ['tablet-wide', 1194, 834],
]) {
  const tablet = await open(width, height, 1.25);
  await ride(tablet, 4);
  await tablet.waitForTimeout(3500);
  await photo(tablet, `docs/${name}.jpg`);
  await tablet.close();
}

// The share image: the live game with the name on top.
const share = await open(1200, 630, 1);
await ride(share, 4);
await share.waitForTimeout(3500);
await share.addStyleTag({
  content: `
    #grownups { display: none !important }
    .brand { display: block !important; right: auto !important; left: 56px !important; top: auto !important; bottom: 52px !important; text-align: left !important }
    .brand h1 { font-size: 86px !important; line-height: .98 !important; -webkit-text-stroke-width: 16px !important; width: 3.2em }
  `,
});
await share.evaluate((svg) => {
  const badge = document.createElement('div');
  badge.innerHTML = svg;
  badge.style.cssText =
    'position:fixed;left:56px;top:48px;width:150px;filter:drop-shadow(0 8px 18px #17324d55)';
  badge.firstElementChild.style.cssText = 'display:block;width:150px;height:150px';
  document.body.append(badge);
}, rounded);
await share.waitForTimeout(400);
await photo(share, 'public/og.jpg');

await browser.close();
await server.close();
console.log('Icons, screenshots and share image are up to date.');
