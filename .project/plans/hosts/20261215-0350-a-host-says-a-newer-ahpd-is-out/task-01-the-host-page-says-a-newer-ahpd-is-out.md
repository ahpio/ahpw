---
title: The host page says a newer ahpd is out
status: done
depends: []
layer: "src"
refs:
  - "[code://src/bridges/update.dom.test.ts](../../../../src/bridges/update.dom.test.ts) - the bridge and the notice"
  - "[code://src/resources/host/update.test.ts](../../../../src/resources/host/update.test.ts) - the update flow"
---

## Objective

ahpw reads `x-ahpd/version` on each connect and each hour, tells a person once per version, and updates from the notice, the page and the palette.

## Files

- `CREATE: src/bridges/update.ts` - the methods, the store path's answer and the notice.
- `CREATE: src/resources/host/update.ts` - check, ask, update, and Update anyway.
- `UPDATE: src/bridges/data.ts` - the `version` path, and the read on connect.
- `UPDATE: src/resources/host/index.ts` - the `ahp.updateHost` command.
- `UPDATE: src/resources/host/Info.tsx` - *Latest version* and the notice.
- `UPDATE: src/i18n/en.json`, `es.json` and `pt.json` - the words.
- `UPDATE: docs/subjects/HOST.md` - *A newer ahpd*.

## Steps

1. Read the version on connect when the host offers it, and each hour.
2. Tell once per version, with Update or the command.
3. Check, ask and update, as Restart does.

## Validation

- The bridge's 9 cases and the flow's 4 cases pass, and the full suite passes.

## Resume

Done.
