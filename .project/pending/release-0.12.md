---
title: What 0.12.0 waits for
---

`@ahpd/web 0.12.0-rc.1` is on npm under `next`, built against `@ahpd/sdk 0.18.0-rc.1`, approved on 2026-12-20.
Softov chose on 2026-12-23 to release ahpd 0.18.0 with no rc.2, and `@ahpd/web 0.12.0` right after it. The notes for 0.12.0 are in `CHANGELOG.md`, with #209 to #213.

## Remains before the tag

1. ~~ahpd `v0.18.0` approved on npm.~~ Done on 2026-12-23. Pass: `npm view @ahpd/sdk dist-tags` gives `latest: 0.18.0`.
2. ~~Set the dev dependency to `0.18.0`, keep the peer range `>=0.16.0 <0.19.0-0`, set `version` to `0.12.0`, add `0.18.0` to the `@ahpd/sdk` entry of `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, and refresh `pnpm-lock.yaml`.~~ Done: `tsc -b` is clean and the 226 test files (1496 tests) pass against the new sdk.
3. Tag `v0.12.0`, on Softov's word, after this merges. Pass: `npm view @ahpd/web dist-tags` gives `latest: 0.12.0`.
