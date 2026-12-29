<p align="center">
  <img src="public/icons/icon-192.png" alt="" width="112">
</p>

<h1 align="center">Track &amp; Tone</h1>

<p align="center">
  <a href="https://github.com/celikgumusdag/track-and-tone/blob/main/package.json"><img src="docs/badges/version.svg" alt="Version"></a>
  <a href="https://github.com/celikgumusdag/track-and-tone/blob/main/VERSIONS.md"><img src="docs/badges/version-notes.svg" alt="Version notes"></a>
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
  <a href="https://github.com/celikgumusdag/track-and-tone/actions/workflows/test.yml"><img src="https://raw.githubusercontent.com/celikgumusdag/track-and-tone/badges/ci.svg" alt="CI status"></a>
  <a href="https://github.com/celikgumusdag/track-and-tone/actions/workflows/deploy.yml"><img src="https://raw.githubusercontent.com/celikgumusdag/track-and-tone/badges/deploy.svg" alt="Deploy status"></a>
  <br>
</p>

<p align="center">
  <a href="https://threejs.org"><img src="docs/badges/three.svg" alt="Three.js version"></a>
  <a href="https://vite.dev"><img src="docs/badges/vite.svg" alt="Vite version"></a>
  <a href="https://www.typescriptlang.org"><img src="docs/badges/typescript.svg" alt="TypeScript version"></a>
</p>

## Screenshots

<p align="center">
  <img src="public/og.jpg" alt="A red toy train full of animals playing instruments circles a tiny round planet" width="820">
</p>

### Phone

| For parents | The ride | Bedtime |
| :---: | :---: | :---: |
| <img src="public/screenshots/ticket.jpg" alt="A yellow train ticket with a choice of minutes" width="250"> | <img src="public/screenshots/ride.jpg" alt="Animals playing music on the train" width="250"> | <img src="docs/locked.jpg" alt="A sleeping moon over the frozen planet" width="250"> |

### Tablet

| Setting up | Upright |
| :---: | :---: |
| <img src="docs/tablet-ticket.jpg" alt="The ticket on a tablet, with large buttons" width="360"> | <img src="docs/tablet-ride.jpg" alt="The ride on an upright tablet" width="360"> |

## The game

Made for phones and tablets. It works in a desktop browser too.

- **44 animals, 24 instruments.** The bear drums, the frog plays bass, the camel plays the tuba, the alien whistles.
- **One thing at a time.** In every world a flashing circle always shows the next step without a word: an animal gets on, the whistle button sends the train to the next station, five animals give a concert, and one more whistle sends everybody to the next world. The train stops by itself, and every ride starts in the meadow.
- **Ten worlds**, each with its own animals, scenery and song: meadow, safari, ski slopes, beach, camel desert, jungle, farm, space, under the sea and dinosaur land. The next world appears in the sky, the track grows toward it piece by piece, and the train rides across with everyone on board. At the first station they hop off, and the new world starts with an empty train.
- **A voice for everyone.** Meows, moos, roars, hoots, clicks and bubbles, all made in code.
- **All around the planet.** Five stations circle each world, and the view follows the train from one to the next.
- **Made for small hands.** Touch areas are large, and whatever comes next answers from even further away. After 3 quiet seconds the circle grows and the animal calls.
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

## Local development

See [REQUIREMENTS.md](REQUIREMENTS.md) for everything you need.

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/celikgumusdag/track-and-tone.git
cd track-and-tone
npm ci
npm run dev
```

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Development server with instant reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build, including the service worker |
| `npm run lint` / `npm run format` | Check or fix style with Biome |
| `npm run typecheck` | TypeScript in strict mode |
| `npm test` | Unit tests for rules, clock, music and tuning (Vitest) |
| `npm run test:e2e` | Browser tests: gate, lock, sound, offline, zoom (Playwright; run `npx playwright install chromium` once) |
| `npm run build && npm run assets` | Redraws the icons, the share image and these screenshots |

To try it on a phone or tablet in the same network, run `npm run dev -- --host` and open the address it prints. Installing and offline play need HTTPS, or `localhost` with a production build.

## Architecture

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

### Project structure

```text
src/
├── app/       # Screens, session clock, math question, saved choices
├── music/     # Song notation, the ten songs, and the conductor that turns riders into notes
├── audio/     # Synthesis, instruments, mixer and sequencer
├── world/     # The animals, worlds and outfits as plain data
├── scene/     # Everything that is drawn
├── game/      # What happens when something is touched
├── platform/  # Gestures, fullscreen, screen wake lock, install prompt, service worker
├── ui/        # Settings, math question, whistle and hold buttons
├── styles/    # Stylesheets
└── main.ts    # Entry point
scripts/       # Icons and screenshots, versions, badges
tests/unit/    # Vitest
tests/e2e/     # Playwright
```

### Adding things

| To add | Do this |
| :--- | :--- |
| an animal | Describe it in `src/world/animals.ts`. Its looks are a mix of ears, faces, tails and extras |
| an instrument | Add its sound to `src/audio/instruments.ts` and its model to `src/scene/animals/instruments.ts`; the compiler insists on both |
| a tune | Add a line of scale degrees to `src/music/songs.ts`, such as `5 3 5 3 5 6 5 -` |
| a new logo | Change `art/icon.svg`, then run `npm run build && npm run assets` |

## Support

<p align="center">Enjoying the game? You can support its development.</p>

<p align="center">
  <a href="https://github.com/sponsors/celikgumusdag"><img src="docs/sponsor.svg" alt="Sponsor me" width="180"></a>
</p>
