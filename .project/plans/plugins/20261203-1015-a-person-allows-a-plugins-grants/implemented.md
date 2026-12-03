---
title: A person allows a plugin's grants - implemented
date: 2026-12-03
refs:
  - "[code://src/resources/plugins/PermissionsList.tsx](../../../../src/resources/plugins/PermissionsList.tsx)"
  - "[code://src/resources/plugins/actions.ts](../../../../src/resources/plugins/actions.ts)"
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts)"
---

The plugin page's *Permissions* lists what the plugin asks for, marks what its entry lacks, and offers *Allow*. An install and a reimport that lack a grant ask for it at once.

## What was built

- [`code://src/bridges/plugins.ts`](../../../../src/bridges/plugins.ts) - `grantPlugin`, and `ungranted` on the row and the install and reload answers.
- [`code://src/resources/plugins/actions.ts`](../../../../src/resources/plugins/actions.ts) - `grantOne` asks, grants and reads again. `installListed` and `reloadOne` call it when their answer lacks a grant.
- [`code://src/resources/plugins/PermissionsList.tsx`](../../../../src/resources/plugins/PermissionsList.tsx) - *Asks for*, and *Allow* for a reader `mayGrant` lets in.

## Verified

- `plugins.test.ts` and `actions.test.ts` hold the new cases. `npx vitest run` passes 202 files, and `npx tsc -b` passes.

## Left for later

- A check in a browser, against an ahpd that serves `ungranted`.
