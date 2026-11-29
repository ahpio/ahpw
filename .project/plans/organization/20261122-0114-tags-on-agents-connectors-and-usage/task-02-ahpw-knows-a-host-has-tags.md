---
title: ahpw knows a host has tags
status: done
depends: [task-01-a-mockup-of-tags.md]
layer: "bridges"
refs:
  - "[code://src/bridges/offers.ts#L42](../../../../src/bridges/offers.ts#L42) - `removesArtifacts`, the flag to copy"
  - "[code://src/bridges/offers.ts#L125](../../../../src/bridges/offers.ts#L125) - where the flag is read from `_meta`"
  - "[code://src/bridges/usage.ts#L13-L18](../../../../src/bridges/usage.ts#L13-L18) - the usage types ahpw takes from the sdk"
  - "[code://package.json#L59-L68](../../../../package.json#L59-L68) - the sdk's peer range and dev dependency"
  - npm://@ahpd/sdk@0.16.0-rc.1 - the sdk with `tag` and `tags`
  - "[code://src/bridges/agents.ts#L63](../../../../src/bridges/agents.ts#L63) - `AgentRow`"
  - "[code://src/bridges/connectors.ts#L110](../../../../src/bridges/connectors.ts#L110) - `ConnectorRow`"
---

## Objective

`Offers.tags` is `true` on a host whose `initialize` `_meta` has `'ahpd.tags'` as an object.
ahpw builds against `@ahpd/sdk` 0.16.0-rc.1, so its usage types carry `tag` and `tags`.
`AgentRow`, `AgentWanted`, `ConnectorRow` and `ConnectorWanted` carry `tags`.

## Files

- `UPDATE: src/bridges/offers.ts:42` - `tags?: true` beside `removesArtifacts`, with its comment.
- `UPDATE: src/bridges/offers.ts:125` - read `_meta['ahpd.tags']`, and set `tags` when it is an object.
- `UPDATE: package.json:59-68` - the dev dependency `@ahpd/sdk` at `0.16.0-rc.1`, and the peer range `>=0.15.0 <0.17.0-0`.
- `UPDATE: pnpm-lock.yaml` - from `pnpm install`.
- `UPDATE: src/bridges/agents.ts:63` - `tags?: string[]` on `AgentRow` and `AgentWanted`.
- `UPDATE: src/bridges/connectors.ts:110` - `tags?: string[]` on `ConnectorRow` and `ConnectorWanted`.
- `UPDATE: src/bridges/offers.test.ts` - cases for the flag.
- `UPDATE: src/bridges/agents.ts:148` and `src/bridges/connectors.ts:174` - `putAgent` and `putParams` send `tags` when the wanted record has them.
- `UPDATE: src/bridges/agents.test.ts` and `src/bridges/connectors.test.ts` - a case each for the tags of a put.

## Steps

1. Add `tags?: true` to `Offers`, with a comment that names `_meta['ahpd.tags']`.
2. Set `tags: true` where `_meta['ahpd.tags']` is an object that is not an array, as for `removesArtifacts`.
3. Set the dev dependency `@ahpd/sdk` to `0.16.0-rc.1` and the peer range to `>=0.15.0 <0.17.0-0`, and run `pnpm install`. `bridges/usage.ts` then takes `UsageKey` with `'tag'` from the sdk.
4. Add `tags?: string[]` to `AgentRow`, `AgentWanted`, `ConnectorRow` and `ConnectorWanted`.
5. Add cases: an object sets the flag; `true`, an array and an absent key do not.

## Validation

- `src/bridges/offers.test.ts` passes, with the four cases.
- `pnpm typecheck` passes, and the full suite passes.

## Resume

Done on 2026-11-29.
The puts send `tags` too, since each put lists its params one by one and would drop them.
The bridge tests pass 220 of 220.
