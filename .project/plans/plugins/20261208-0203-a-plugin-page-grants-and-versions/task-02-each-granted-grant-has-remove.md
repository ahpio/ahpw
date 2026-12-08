---
title: Each granted grant has Remove
status: done
depends: [task-01-a-waiting-grant-shows-on-page-and-list.md]
layer: "bridges, resources plugins, i18n"
refs:
  - "[code://src/bridges/plugins.ts](../../../../src/bridges/plugins.ts) - `grantPlugin`, the sibling of `revokePlugin`"
  - "[code://src/resources/plugins/actions.ts](../../../../src/resources/plugins/actions.ts) - `grantOne`, the sibling of `revokeOne`"
  - "[code://src/resources/plugins/PermissionsList.tsx](../../../../src/resources/plugins/PermissionsList.tsx) - *Granted to it*"
---

## Objective

Each grant under *Granted to it* has Remove, for a reader holding `plugin:install`. Remove asks, sends `x-ahpd/plugins/revoke` with that one grant, and says a restart or a refusal in words. A grant the manifest still asks for brings the notice back with the next row.

## Files

- `UPDATE: src/bridges/plugins.ts` - `PLUGINS.revoke` and `revokePlugin`.
- `UPDATE: src/bridges/plugins.test.ts` - the wire of `revokePlugin`.
- `UPDATE: src/resources/plugins/actions.ts` - `mayRevoke`, `revokeOne` and `sayRestart`.
- `UPDATE: src/resources/plugins/PermissionsList.tsx` - Remove beside each granted operation.
- `UPDATE: src/resources/plugins/PermissionsList.css` - the operation and its Remove.
- `UPDATE: src/resources/plugins/actions.test.ts` - ask, send, restart, refusal, gate and the notice coming back.
- `UPDATE: src/resources/plugins/permissions.ts` - `grantNotice`, what the notice says or nothing.
- `UPDATE: src/resources/plugins/GrantNotice.tsx` - the notice reads `grantNotice`.
- `UPDATE: src/i18n/en.json` - the Remove words.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Add `PLUGINS.revoke` and `revokePlugin(host, id, grants)`, answering `{ id, revoked, restart, ungranted }`.
2. Write `sayRestart(host, title, what, restartable)`, a `warn` with Restart when offered.
3. Write `revokeOne`, which asks in the danger tone, sends, reads again and says the answer.
4. Name in the question whether the manifest asks for the grant.
5. Write `mayRevoke` over `mayManage` with `PLUGINS.revoke`.
6. Map each granted operation back to the grant as the entry writes it.
7. Draw Remove beside each operation of *Granted to it* for a reader `mayRevoke` admits.
8. Add the words in en, es and pt.
9. Write the tests.

## Validation

- `plugins.test.ts`: `revokePlugin` sends `{ id, grants: [one] }` and reads `restart` and `ungranted`.
- `actions.test.ts`: a no sends nothing, and a yes sends one grant and reads again.
- `actions.test.ts`: `restart` warns, a refusal is the host's words, and the gate needs `plugin:install`.
- `pnpm typecheck` and `pnpm test` pass.

## Resume

- **Done 2026-12-08:** `revokePlugin` sends `{ id, grants: [one] }`. `revokeOne` asks in the danger tone, sends, reads again, and says done, the restart, or the host's refusal. Remove is an icon button beside each operation of *Granted to it*, for a reader `mayRevoke` admits.
- **Departure:** `grantNotice` moved out of `GrantNotice`, so a test reads the notice before and after a revoke. ahpw has no component tests.
