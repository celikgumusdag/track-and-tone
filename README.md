<p align="center">
  <img src="public/icons/icon-192.png" alt="" width="112">
</p>

<h1 align="center">Track &amp; Tone</h1>

<p align="center">
  A cozy musical train for children aged 3 to 7, on a tiny round planet.<br>
  Tap an animal, it hops aboard and joins the band. No reading needed.
</p>

<p align="center">
  <img src="public/og.jpg" alt="A red toy train full of animals playing instruments circles a tiny round planet" width="820">
</p>

| For grown-ups | The ride | Bedtime |
| :---: | :---: | :---: |
| <img src="public/screenshots/ticket.jpg" alt="A yellow train ticket with a choice of minutes" width="250"> | <img src="public/screenshots/ride.jpg" alt="Animals playing music on the train" width="250"> | <img src="docs/locked.jpg" alt="A sleeping moon over the frozen planet" width="250"> |

## The game

- **24 animals, 24 instruments.** The bear drums, the frog plays bass, the robin plays the flute, the octopus strums a ukulele.
- **Four worlds** with their own animals, scenery and song: meadow, savanna, ice and beach. Tap the balloon to travel. Animals on the train come along and play the next song too.
- **Every mix sounds good.** Songs decide the notes and animals decide the sound, so all of them share one key and tempo.
- **It keeps changing.** Animals with the same role take turns, two melody animals call and respond, patterns change every four bars and the key rises now and then. Animals come back in new hats, scarves and glasses.
- **Every touch does something.** Grass grows flowers, the sky throws stars, the engine whistles, and five animals on board start a parade with fireworks.
- **No text, scores or ways to lose** while a child plays.

### For grown-ups

1. Solve a multiplication question.
2. Choose 1 to 60 minutes and the volume.
3. Hand over the phone.

The sun crosses the sky as time runs out. At dusk the music softens and the animals get sleepy, so the end does not come as a surprise. When time is up, the game freezes under a sleeping moon, and only a new question starts another ride.

To change something during a ride, hold the small lock in the corner for a second. The clock keeps running meanwhile, and also while the phone is locked or another app is open.

> A web page cannot block the phone's home gesture. To keep a child in the game, use **Guided Access** on iPhone or **app pinning** on Android.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

To try it on a phone in the same network, run `npm run dev -- --host` and open the address it prints. Installing and offline play need HTTPS, or `localhost` with a production build:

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

The browser tests draw 3D without a graphics card, so they take several minutes.

## Versions

`package.json` holds the version, and the grown-ups' ticket shows it.

- `npm install` turns on a pre-commit hook that raises the patch number with every commit.
- `npm run bump minor` or `npm run bump major` makes a bigger step; the hook then leaves the version alone.
- `SKIP_BUMP=1 git commit` skips it once.
- On GitHub the run number is added, as in `1.2.7, build 31`, so two deployments never look the same.

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` checks every push and deploys `main`. **GitHub Free only offers Pages for public repositories**, so a private repository runs the checks and skips the deployment. Pick one:

| | Do this |
| :--- | :--- |
| Make it public | Settings → General → Change visibility |
| Keep it private | Use GitHub Pro, Team or Enterprise, and add the Actions variable `DEPLOY_PAGES` = `true` |

Then choose **GitHub Actions** as the source under Settings → Pages, and run the workflow once from the Actions tab. The published site is public either way.

For another address, set `SITE_URL` when building. Only link previews depend on it.

## How it works

TypeScript, Three.js and the Web Audio API, built with Vite. There are no image, model or audio files: animals, scenery and every sound are made in code. The whole game is under 1 MB and works offline.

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
| `src/music` | Song notation, the four songs, and the conductor that turns riders into notes |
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

## License

[MIT](LICENSE). The fonts, Bagel Fat One and Atkinson Hyperlegible Next, use the SIL Open Font License.
