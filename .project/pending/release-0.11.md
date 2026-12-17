---
title: What 0.11.0 left
---

`@ahpd/web 0.11.0` is on npm under `latest`, built against `@ahpd/sdk 0.17.0`, and approved on 2026-12-16. ahpd 0.17.0 went out the same day.

## Waiting for Softov

Softov tagged ahpd 0.17.0 after rc.3, so the working day on a 0.17 rc did not happen. Two plans wait for his check on a host with ahpd 0.17.0:

1. [plugins/20261207-2327-an-agent-installs-and-signs-in](../plans/plugins/20261207-2327-an-agent-installs-and-signs-in/plan.md): an agent installs and signs in from its page.
2. [hosts/20261215-0350-a-host-says-a-newer-ahpd-is-out](../plans/hosts/20261215-0350-a-host-says-a-newer-ahpd-is-out/plan.md): the notice, the host page and Update. Until a version after 0.17.0 is out, a test needs `~/.config/ahpd/update.json` to name a newer `latest`.

Each gets `implemented.md` and `status: built` once it passes. A fault gets a fix and an entry under `[Unreleased]`.

## Done

- **0.11.0.** ahpw #199 merged, `v0.11.0` was pushed on Softov's word, and release run 49755582654 passed. `@ahpd/web 0.11.0` installs beside `@ahpd/sdk 0.17.0` with no peer warning.
- **The rcs.** `0.11.0-rc.1` on 2026-12-13, `rc.2` on 2026-12-14 with the fix of #195, and `rc.3` on 2026-12-15 with the newer-ahpd notice of #197.

## After 0.11.0

- The dev dependencies behind are patch versions of CodeMirror, React and `@vitejs/plugin-react`. `pnpm audit` finds nothing, so they wait for after the release.
- `@cofold/bood` 0.3, `@cofold/remote` 0.6 and `@cofold/terminal` 0.5 are minor moves on 0.x. ahpd still runs `@cofold/remote` 0.5, so they wait for ahpd to move first.
- TypeScript 7, Vitest 5 and `@types/node` 26 are major versions, each its own change.
