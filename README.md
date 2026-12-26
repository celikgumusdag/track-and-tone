<p align="center">
  <img src="public/icons/icon-192.png" alt="" width="112">
</p>

<h1 align="center">Track &amp; Tone</h1>

<p align="center">
  <a href="https://github.com/celikgumusdag/track-and-tone/blob/main/package.json"><img src="https://img.shields.io/github/package-json/v/celikgumusdag/track-and-tone?label=Version&amp;color=f59e0b&amp;style=for-the-badge" alt="Version"></a>
  <a href="#versions"><img src="https://img.shields.io/badge/Version_notes-8b5bd1?style=for-the-badge" alt="Version notes"></a>
</p>

<p align="center">
  A cozy musical train for toddlers, on a tiny round planet.<br>
  Tap an animal, it hops aboard and joins the band. No reading needed.
</p>

<p align="center">
  <a href="https://celikgumusdag.github.io/track-and-tone/"><img src="docs/play.svg" alt="Play it" width="180"></a>
</p>

<p align="center">
  <br>
  <a href="https://github.com/celikgumusdag/track-and-tone/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/celikgumusdag/track-and-tone/test.yml?branch=main&amp;label=CI&amp;logo=githubactions&amp;logoColor=white&amp;style=for-the-badge" alt="CI status"></a>
  <a href="https://github.com/celikgumusdag/track-and-tone/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/celikgumusdag/track-and-tone/deploy.yml?branch=main&amp;label=Deploy&amp;logo=githubactions&amp;logoColor=white&amp;style=for-the-badge" alt="Deploy status"></a>
  <br>
  <br>
</p>

<p align="center">
  <a href="https://threejs.org"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/track-and-tone/three?label=Three.js&amp;logo=threedotjs&amp;logoColor=white&amp;color=000000&amp;style=for-the-badge" alt="Three.js version"></a>
  <a href="https://vite.dev"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/track-and-tone/dev/vite?label=Vite&amp;logo=vite&amp;logoColor=white&amp;color=646cff&amp;style=for-the-badge" alt="Vite version"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/track-and-tone/dev/typescript?label=TypeScript&amp;logo=typescript&amp;logoColor=white&amp;color=3178c6&amp;style=for-the-badge" alt="TypeScript version"></a>
</p>

## Screenshots

<p align="center">
  <img src="public/og.jpg" alt="A red toy train full of animals playing instruments circles a tiny round planet" width="820">
</p>

| For parents | The ride | Bedtime |
| :---: | :---: | :---: |
| <img src="public/screenshots/ticket.jpg" alt="A yellow train ticket with a choice of minutes" width="250"> | <img src="public/screenshots/ride.jpg" alt="Animals playing music on the train" width="250"> | <img src="docs/locked.jpg" alt="A sleeping moon over the frozen planet" width="250"> |

### On a tablet

| Setting up | Upright |
| :---: | :---: |
| <img src="docs/tablet-ticket.jpg" alt="The ticket on a tablet, with large buttons" width="360"> | <img src="docs/tablet-ride.jpg" alt="The ride on an upright tablet" width="360"> |

<p align="center">
  <img src="docs/tablet-wide.jpg" alt="The ride on a tablet turned on its side" width="740">
</p>

## The game

- **44 animals, 24 instruments.** The bear drums, the frog plays bass, the camel plays the tuba, the alien whistles.
- **Ten worlds**, each with its own animals, scenery and song: meadow, safari, ski slopes, beach, camel desert, jungle, farm, space, under the sea and dinosaur land. Tap the balloon to travel. Animals on the train come along and play the next song too.
- **A voice for everyone.** Meows, moos, roars, hoots, clicks and bubbles, all made in code.
- **All around the planet.** Swipe to circle it. More animals wait at the sides and behind, including visitors from other worlds.
- **Made for small hands.** Touch areas are large, taps that keep missing bring the nearest animal aboard, and after 3 quiet seconds a flashing circle points at someone to tap.
- **A gentle zoom.** Pinch to look closer. The view glides back on its own, and the page itself never zooms.
- **Sharp on big screens.** Drawn at the screen's own resolution, up to the pixel count of 4K, and a little coarser only if the device cannot keep up.
- **Phones and tablets.** Buttons grow on a tablet, and on its side the ticket moves next to the planet.
- **Every mix sounds good.** Songs decide the notes and animals decide the sound, so all of them share one key and tempo.
- **It keeps changing.** Animals with the same role take turns, two melody animals call and respond, patterns change every four bars and the key rises now and then. Animals come back in new hats, scarves and glasses.
- **Every touch does something.** Grass grows flowers, the sky throws stars, the engine whistles, and five animals on board start a parade with fireworks.
- **No text, scores or ways to lose** while a child plays.

### For parents

1. Solve a single-digit sum: adding, taking away or multiplying.
2. Choose 1 to 15 minutes (it starts at 5) and the volume.
3. Hand over the phone or tablet.

The sun crosses the sky as time runs out. At dusk the music softens and the animals get sleepy, so the end does not come as a surprise. When time is up, the game freezes under a sleeping moon, and only a new question starts another ride.

To change something during a ride, hold the small lock in the corner for two seconds. The clock keeps running meanwhile, and also while the phone is locked or another app is open.

> A web page cannot block the home gesture. To keep a child in the game, use **Guided Access** on iPhone and iPad, or **app pinning** on Android.

## Run it

See [REQUIREMENTS.md](REQUIREMENTS.md) for everything you need.

Needs Node 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

To try it on a phone or tablet in the same network, run `npm run dev -- --host` and open the address it prints. Installing and offline play need HTTPS, or `localhost` with a production build:

```bash
npm run build && npm run preview
```

### Tests

```bash
npm run lint && npm run typecheck
npm test                              # rules, clock, music, tuning
npx playwright install chromium       # once
npm run test:e2e                      # real browser: gate, lock, sound, offline, zoom
```

The browser tests run the game but skip the drawing, so they finish in about a minute without a graphics card.

## Versions

The version badge at the top of this page should match the one on the parents' ticket in the game.

| Version | What changed | Code |
| :---: | :--- | :---: |
| **1.3.13** | Larger badges | [compare](https://github.com/celikgumusdag/track-and-tone/compare/0bfb111...main) |
| **1.3.12** | A Play button that is really bigger | [compare](https://github.com/celikgumusdag/track-and-tone/compare/1b04745...0bfb111) |
| **1.3.11** | Bigger Play button | [compare](https://github.com/celikgumusdag/track-and-tone/compare/05d7944...1b04745) |
| **1.3.10** | CI and Deploy badges under the Play button | [compare](https://github.com/celikgumusdag/track-and-tone/compare/dec1b57...05d7944) |
| **1.3.9** | Status badges on top, a Play button, contributing and requirements pages | [compare](https://github.com/celikgumusdag/track-and-tone/compare/6e91a68...dec1b57) |
| **1.3.8** | Clearer page layout and steadier browser tests. No change to the game | [compare](https://github.com/celikgumusdag/track-and-tone/compare/98fe75d...6e91a68) |
| **1.3.7** | New badges on this page. No change to the game | [compare](https://github.com/celikgumusdag/track-and-tone/compare/a4599e5...98fe75d) |
| **1.3.6** | Ten themed worlds, 12 new animals, loading screen, more favicons | [compare](https://github.com/celikgumusdag/track-and-tone/compare/f2a7e4e...a4599e5) |
| **1.3.5** | Sharper picture and shadows | [compare](https://github.com/celikgumusdag/track-and-tone/compare/1cf472e...f2a7e4e) |
| **1.3.4** | Made for toddlers: no age range | [compare](https://github.com/celikgumusdag/track-and-tone/compare/c8b5f87...1cf472e) |
| **1.3.3** | Every animal has its own voice. Bigger, nearer train | [compare](https://github.com/celikgumusdag/track-and-tone/compare/86d8275...c8b5f87) |
| **1.3.2** | Easier parent questions: single digits only | [compare](https://github.com/celikgumusdag/track-and-tone/compare/b41f030...86d8275) |
| **1.3.1** | Every change now raises the last digit of the version | [compare](https://github.com/celikgumusdag/track-and-tone/compare/af03661...b41f030) |
| **1.3.0** | Version history fix | [compare](https://github.com/celikgumusdag/track-and-tone/compare/f029a6b...af03661) |
| **1.2.0** | The game now says "Parents". Tests and deployment run separately. Version history here | [compare](https://github.com/celikgumusdag/track-and-tone/compare/94c10dd...d50751f) |
| **1.1.1** | Always loads the newest files. Faster tests. Plain version number | [compare](https://github.com/celikgumusdag/track-and-tone/compare/dfa70ed...94c10dd) |
| **1.1.0** | Tablet layout, 32 animals, sharper picture, more effects, pinch zoom, swipe around the planet, flashing hint circle, 1 to 15 minutes | [compare](https://github.com/celikgumusdag/track-and-tone/compare/f4b2474...dfa70ed) |
| **1.0.2** | Lighter graphics on slow phones | [compare](https://github.com/celikgumusdag/track-and-tone/compare/442875e...f4b2474) |
| **1.0.1** | Starts where offline storage is blocked | [compare](https://github.com/celikgumusdag/track-and-tone/compare/d87eb9f...442875e) |
| **1.0.0** | First release | [code](https://github.com/celikgumusdag/track-and-tone/tree/d87eb9f) |

`package.json` holds the version, and the badge reads it from there.

- `npm install` turns on a pre-commit hook that raises the last number with every commit, however small: 1.3.1, 1.3.2, 1.3.3.
- `npm run bump minor` or `npm run bump major` picks another step; the hook then leaves the version alone.
- `SKIP_BUMP=1 git commit` skips it once.

## Publish on GitHub Pages

Two workflows run on every push to `main`, and neither waits for the other:

| Workflow | What it does |
| :--- | :--- |
| `.github/workflows/deploy.yml` | Builds and publishes to GitHub Pages, in about a minute |
| `.github/workflows/test.yml` | Lint, types, unit and browser tests |

So a new version goes live even if a test fails. Check the badges at the top.

Pages needs a public repository, or a paid plan plus the Actions variable `DEPLOY_PAGES` = `true`, with **GitHub Actions** chosen under Settings → Pages. The published site is public either way.

For another address, set `SITE_URL` when building. Only link previews depend on it.

## How it works

TypeScript, Three.js and the Web Audio API, built with Vite. There are no image, model or audio files: animals, scenery and every sound are made in code. The whole game is under 1 MB and works offline. With a network it always loads the newest files; the saved copy is only used without one.

```mermaid
flowchart LR
  main["main.ts"] --> app["App<br>screens"]
  flow["flow<br>who may go where"] --> app
  clock["SessionClock"] -- "progress, end" --> app
  app -- "play, freeze" --> game["Game<br>rules"]
  game -- "who is on board" --> orchestra["Orchestra"]
  conductor["Conductor<br>who plays what"] --> orchestra
  orchestra -- notes --> audio["AudioEngine"]
  orchestra -- beats --> game
  game --> scene["Scene<br>planet, train, animals, sky"]
```

| Folder | What is in it |
| :--- | :--- |
| `src/app` | Screens, session clock, math question, saved choices |
| `src/music` | Song notation, the ten songs, and the conductor that turns riders into notes |
| `src/audio` | Synthesis, instruments, mixer and sequencer |
| `src/world` | The animals, worlds and outfits as plain data |
| `src/scene` | Everything that is drawn |
| `src/game` | What happens when something is touched |
| `src/platform` | Gestures, fullscreen, screen wake lock, install prompt, service worker |

### Adding things

| To add | Do this |
| :--- | :--- |
| an animal | Describe it in `src/world/animals.ts`. Its looks are a mix of ears, faces, tails and extras |
| an instrument | Add its sound to `src/audio/instruments.ts` and its model to `src/scene/animals/instruments.ts`; the compiler insists on both |
| a tune | Add a line of scale degrees to `src/music/songs.ts`, such as `5 3 5 3 5 6 5 -` |
| a new logo | Change `art/icon.svg`, then run `npm run build && npm run assets` |

## Contributing

Bug reports and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The fonts, Bagel Fat One and Atkinson Hyperlegible Next, use the SIL Open Font License.
