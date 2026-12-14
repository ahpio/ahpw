---
title: What 0.11.0 needs before its tag
---

`@ahpd/web 0.11.0-rc.1` is on npm under `next`, built against `@ahpd/sdk 0.17.0-rc.1`. Status at 2026-12-14.
`0.11.0-rc.2` builds against `@ahpd/sdk 0.17.0-rc.2` and holds the fix of #195.
ahpd's own steps are in `.project/pending/release.md` in the ahpd repository, and 0.11.0 follows ahpd 0.17.0 there.

## Before 0.11.0

1. ahpd `0.17.0-rc.2` is on npm under `next`, approved on 2026-12-14.
   The tag `v0.11.0-rc.2` goes on Softov's word, then his approval of the staged package.
   Pass: `npm view @ahpd/web dist-tags` gives `next: 0.11.0-rc.2`.
2. Softov's working day on ahpd rc.2 with ahpw rc.2 covers the plugin grants, Update and Change version, the agent sign-in, and the moved views.
3. [plugins/20261207-2327-an-agent-installs-and-signs-in](../plans/plugins/20261207-2327-an-agent-installs-and-signs-in/plan.md) gets `implemented.md` and `status: built` after that day. It is the one active plan.
4. A fault from that day gets a fix and an entry under `[Unreleased]`, and another rc when it changes what a person sees.
5. After ahpd `0.17.0` is on npm under `latest`, the bump:
   - `@ahpd/sdk` in `devDependencies` goes to `0.17.0`.
   - The peer becomes `>=0.16.0 <0.18.0-0`, and drops the clause for the 0.17 candidates.
   - `package.json` goes to `0.11.0`.
   - `[Unreleased]` and the rc sections fold into a dated `[0.11.0]` section, and its first line no longer says candidate.
   - The typecheck, the tests and the build pass.
6. The tag `v0.11.0` on Softov's word, then his approval of the staged package. Pass: `npm view @ahpd/web dist-tags` gives `latest: 0.11.0`, and `ahpd plugin install @ahpd/web` installs it beside sdk 0.17.0.

## After 0.11.0

- The dev dependencies behind are patch versions of CodeMirror, React and `@vitejs/plugin-react`. `pnpm audit` finds nothing, so they wait for after the release.
- `@cofold/bood` 0.3, `@cofold/remote` 0.6 and `@cofold/terminal` 0.5 are minor moves on 0.x. ahpd still runs `@cofold/remote` 0.5, so they wait for ahpd to move first.
- TypeScript 7, Vitest 5 and `@types/node` 26 are major versions, each its own change.
