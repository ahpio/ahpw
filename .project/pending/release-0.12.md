---
title: What 0.12.0-rc.1 waits for
---

The notes for `@ahpd/web 0.12.0-rc.1` are in `CHANGELOG.md`. It is for ahpd 0.18.0-rc.1, which is not on npm yet, so the version bump waits.

## Remains before the tag

1. Once `@ahpd/sdk@0.18.0-rc.1` is on npm: set the dev dependency to `0.18.0-rc.1`, the peer range to `>=0.16.0 <0.19.0-0`, set `version` to `0.12.0-rc.1`, and refresh `pnpm-lock.yaml`.
2. Add `0.18.0-rc.1` to the `@ahpd/sdk` entry of `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, as the rc.3 commit (e6f24b0) did.
3. Tag `v0.12.0-rc.1`, on Softov's word.
