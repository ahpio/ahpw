---
title: Settings list the trusted sites
status: done
depends: [task-02-a-site-opens-after-a-question.md]
layer: "resources host"
refs:
  - "[code://src/resources/host/Trusted.tsx](../../../../src/resources/host/Trusted.tsx) - `TrustedFolders`, the list this one copies"
  - "[code://src/resources/host/Settings.tsx#L113-L147](../../../../src/resources/host/Settings.tsx#L113-L147) - `InterfaceSettings`, where the list goes"
---

## Objective

The Interface tab of Settings lists the trusted sites, each with Forget, which asks first.

## Files

- `UPDATE: src/resources/host/Trusted.tsx` - add `TrustedSites`, beside `TrustedFolders`.
- `UPDATE: src/resources/host/Settings.tsx:113-147` - draw `TrustedSites` under the form.
- `UPDATE: src/i18n/en.json` - the list's strings.
- `UPDATE: src/i18n/es.json` - the same strings in Spanish.
- `UPDATE: src/i18n/pt.json` - the same strings in Portuguese.

## Steps

1. Write `TrustedSites`, which reads `$/sites/trusted` and draws a `Listable` with a Forget button per site.
2. Make Forget ask with `confirm` and the `danger` tone, then call `forgetSite`.
3. Draw `TrustedSites` in `InterfaceSettings`, under `PageActions`.

## Validation

- Run `pnpm typecheck`; it passes.
- Trust a site, open Settings > Interface, and check by hand that the list shows it and Forget removes it.

## Resume

Done 2026-11-30. Checked in the dev server: the list shows a trusted site, and Forget asks and removes it.

