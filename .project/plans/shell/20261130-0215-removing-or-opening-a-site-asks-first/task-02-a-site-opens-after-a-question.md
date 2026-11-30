---
title: A site opens after a question
status: done
depends: [task-01-the-question-takes-more-buttons.md]
layer: "shell sites"
refs:
  - "[code://src/resources/sessions/composer-commands.ts#L293](../../../../src/resources/sessions/composer-commands.ts#L293) - Open on GitHub"
  - "[code://src/resources/sessions/composer-commands.ts#L358](../../../../src/resources/sessions/composer-commands.ts#L358) - an artifact's Open in a tab"
  - "[code://src/resources/changes/changeset.ts#L110](../../../../src/resources/changes/changeset.ts#L110) - a follow-up link"
  - "[code://src/resources/connectors/SignInStep.tsx#L72](../../../../src/resources/connectors/SignInStep.tsx#L72) - a code sign-in page"
  - "[code://src/bridges/trust.ts#L24-L45](../../../../src/bridges/trust.ts#L24-L45) - how folder answers are kept in `localStorage`"
---

## Objective

Every site outside the page opens through `openSite`, which asks unless the site is trusted.
A listener on the document sends every outside `<a>` to `openSite`.

## Files

- `CREATE: src/shell/sites/trusted.ts` - the trusted sites: `siteOf`, `readSites`, `isTrusted`, `trustSite`, `forgetSite`.
- `CREATE: src/shell/sites/open.ts` - `openSite`, which asks and opens.
- `CREATE: src/shell/sites/guard.ts` - `guardLinks`, the document listener.
- `CREATE: src/shell/sites/index.ts` - `registerSites`, which loads the list and adds the listener.
- `CREATE: src/shell/sites/sites.dom.test.ts` - cases for the list, `openSite` and the listener, in jsdom.
- `UPDATE: src/shell/register-shell.tsx` - call `registerSites`.
- `UPDATE: src/resources/sessions/composer-commands.ts:293` - open with `openSite`.
- `UPDATE: src/resources/sessions/composer-commands.ts:358` - open with `openSite`.
- `UPDATE: src/resources/changes/changeset.ts:110` - open with `openSite`.
- `UPDATE: src/resources/connectors/SignInStep.tsx:72` - open with `openSite`.
- `UPDATE: src/i18n/en.json` - the question's title and buttons.
- `UPDATE: src/i18n/es.json` - the same strings in Spanish.
- `UPDATE: src/i18n/pt.json` - the same strings in Portuguese.

## Steps

1. Write `siteOf` in `trusted.ts`, which answers the URL's origin for `http` and `https`, else `undefined`.
2. Keep the list at `$/sites/trusted` and in `localStorage` under `ahpw.trustedSites`, starting empty.
3. Write `openSite`, which opens at once a URL with no site, on the page's origin or on a trusted site.
4. Make `openSite` ask with `ask` otherwise, with No, Copy, Trust site and Open.
5. Make Copy call `copyText`, and Trust site call `trustSite` and then open.
6. Write `guardLinks`, a capturing `click` and `auxclick` listener that stops an untrusted outside `<a>` and calls `openSite`.
7. Replace the four `window.open` calls with `openSite`.

## Validation

- `sites.dom.test.ts`: `siteOf` answers the origin, and `undefined` for `mailto:` and a bad URL.
- `sites.dom.test.ts`: `trustSite` and `forgetSite` change the store and `localStorage`.
- `sites.dom.test.ts`: `openSite` opens a trusted site at once, and asks for another.
- `sites.dom.test.ts`: each answer does what it names, and No opens nothing.
- `sites.dom.test.ts`: the listener stops an outside link and leaves a link on the page's origin.
- Run `pnpm vitest run src/shell/sites`; every case passes.

## Resume

Done 2026-11-30. The test file is `sites.dom.test.ts`, since the listener needs a document. `opensAtOnce` in `open.ts` is the one test the listener and `openSite` share.

