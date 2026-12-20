---
title: What 0.12.0-rc.1 waits for
---

The notes for `@ahpd/web 0.12.0-rc.1` are in `CHANGELOG.md`. It is for ahpd 0.18.0-rc.1, approved on npm on 2026-12-20, and it builds against `@ahpd/sdk 0.18.0-rc.1`.

## Remains before the tag

1. ~~Set the dev dependency to `0.18.0-rc.1`, the peer range to `>=0.16.0 <0.19.0-0`, `version` to `0.12.0-rc.1`, and refresh `pnpm-lock.yaml`.~~ Done: `tsc -b` is clean and the 224 test files (1480 tests) pass against the new sdk.
2. ~~Add `0.18.0-rc.1` to the `@ahpd/sdk` entry of `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`.~~ Done.
3. Tag `v0.12.0-rc.1`, on Softov's word, after this merges. Pass: `npm view @ahpd/web dist-tags` gives `next: 0.12.0-rc.1`.
