---
title: Remove asks first
status: done
depends: []
layer: "resources sessions"
refs:
  - "[code://src/resources/sessions/Composer.tsx#L177-L180](../../../../src/resources/sessions/Composer.tsx#L177-L180) - `removeArtifact`, which removes at once"
  - "[code://src/resources/sessions/composer-commands.ts#L296-L298](../../../../src/resources/sessions/composer-commands.ts#L296-L298) - the pull request's Remove"
---

## Objective

Remove on a pull request, an artifact or a reference asks first, and names the entry.
No answers remove nothing.

## Files

- `UPDATE: src/resources/sessions/Composer.tsx:177-180` - ask with `confirm` before the request.
- `UPDATE: src/resources/sessions/composer-commands.ts:296-298` - give the pull request's name to `remove`.
- `UPDATE: src/resources/sessions/composer-commands.test.ts` - the pull request's name reaches `remove`.
- `UPDATE: src/i18n/en.json` - the removal question.
- `UPDATE: src/i18n/es.json` - the same strings in Spanish.
- `UPDATE: src/i18n/pt.json` - the same strings in Portuguese.

## Steps

1. Make `pullRequestItems` call `remove` with the artifact id and the pull request's title or URL.
2. Make `removeArtifact` ask with `confirm`, the `danger` tone and the entry's name.
3. Send `vscode/removeSessionArtifact` only when `confirm` answers `true`.

## Validation

- `composer-commands.test.ts`: Remove gives the id and the name.
- Run `pnpm vitest run src/resources/sessions/composer-commands.test.ts`; every case passes.

## Resume

Done 2026-11-30. A pull request is named by its title, else its URL.

