# Contributing

1. Fork the repository and create a branch.
2. Set up what is listed in [REQUIREMENTS.md](REQUIREMENTS.md), then run `npm ci` and `npm run dev`.
3. Before opening a pull request, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e`.
4. For changes you can see, try a phone and a tablet sized screen.

## Where things go

See [Adding things](README.md#adding-things) in the README.

## Conventions

- A child needs no reading: no text, scores or ways to lose during a ride.
- The pre-commit hook raises the version with every commit. Add a line for your change to [VERSIONS.md](VERSIONS.md).
- `scripts/badges.mjs` draws the README badges; no outside badge service is used. They follow new versions by themselves.
