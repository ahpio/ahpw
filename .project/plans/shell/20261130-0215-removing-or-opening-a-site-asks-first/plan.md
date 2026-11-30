---
title: Removing an entry or opening a site asks first
domain: shell
status: active
priority: high
created: 2026-11-30
revalidated: 2026-11-30
refs:
  - git://dc82e61 - the last commit that holds the brief `briefs/removing-an-entry-or-opening-a-site-asks-first.md`
  - "[code://src/shell/notify/confirm.ts#L74-L110](../../../../src/shell/notify/confirm.ts#L74-L110) - `confirm`, `choose` and `settle`, the page's question"
  - "[code://src/shell/notify/ConfirmDialog.tsx](../../../../src/shell/notify/ConfirmDialog.tsx) - the modal that draws the question"
  - "[code://src/resources/sessions/Composer.tsx#L177-L180](../../../../src/resources/sessions/Composer.tsx#L177-L180) - `removeArtifact`, which removes at once"
  - "[code://src/resources/sessions/composer-commands.ts#L286-L299](../../../../src/resources/sessions/composer-commands.ts#L286-L299) - `pullRequestItems`, Open on GitHub and Remove"
  - "[code://src/resources/sessions/composer-commands.ts#L351-L376](../../../../src/resources/sessions/composer-commands.ts#L351-L376) - `artifactItems`, Open in a tab and Remove"
  - "[code://src/resources/changes/changeset.ts#L107-L114](../../../../src/resources/changes/changeset.ts#L107-L114) - `follow`, which opens a follow-up link"
  - "[code://src/resources/connectors/SignInStep.tsx#L71-L74](../../../../src/resources/connectors/SignInStep.tsx#L71-L74) - a code sign-in, which opens the issuer's page"
  - "[code://src/resources/host/Trusted.tsx](../../../../src/resources/host/Trusted.tsx) - `TrustedFolders`, the list the trusted sites list copies"
  - "[code://src/resources/host/Settings.tsx#L113-L147](../../../../src/resources/host/Settings.tsx#L113-L147) - `InterfaceSettings`, the Interface tab"
  - "[code://src/ui/control/CopyButton.tsx#L28](../../../../src/ui/control/CopyButton.tsx#L28) - `copyText`, reused for Copy"
  - https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/workbench/contrib/url/browser/trustedDomainsValidator.ts - VS Code's link protection, the reference
---

## Goal

A person confirms before ahpw removes a session's pull request, artifact or reference, so a misclick cannot remove one.
A person also confirms before ahpw opens a site outside the page, unless they trusted that site before.
The link question offers No, Copy, Trust site and Open, and a click on its URL copies it.
The Interface tab of Settings lists the trusted sites, each with a Forget button.

## Reconnaissance

The files read and the patterns to reuse are the `refs` in the frontmatter, each with its note.

### Searches performed

- `rg "window.open|_blank" src` - four `window.open` calls and `Link`'s `target=_blank`.
- `rg "WEB_LINK" scena/packages/scena/src/ui/display/Markdown.tsx` - scena's Markdown links are `<a target=_blank>` with no hook.
- `rg "removeArtifact" src` - one sender in `Composer.tsx`, two callers in `composer-commands.ts`.
- `rg "TrustedFolders" src` - the folder list, drawn on the host Info page.

### Runtime path

```
click on a link or Open -> openSite -> trusted? open : ask -> No | Copy | Trust site | Open
click on Remove -> confirm -> vscode/removeSessionArtifact
Settings > Interface -> TrustedSites -> Forget -> confirm -> list without the site
```

### Gaps

- `choose` has two buttons, and the native style has no third button.
- ahpw keeps no list of trusted sites.
- No place opens a site through one function.

## Answers

| What | Source | Task |
| --- | --- | --- |
| Removal asks first; opening a site asks "Opening <url>" with No, Trust site and Open | user, 2026-11-29: "Need to show like a confirmation. Opening URL https://xxxx do you want o confirm? [No] [Trust host] [Open]" | 02, 03 |
| Trust site trusts the URL's site, as VS Code's trusted domains do | user, 2026-11-29: "The URL's site" | 02 |
| One list of trusted sites per browser, for every host | user, 2026-11-29: "Once per browser" | 02 |
| The list starts empty | user, 2026-11-29: "Start empty" | 02 |
| A click listener on the document catches every outside link, scena's Markdown among them | user, 2026-11-29: "Document click listener" | 02 |
| The link question always uses the modal, also in the native style | user, 2026-11-29: "Always use the modal" | 01 |
| The URL copies on a click, and a Copy button does the same | user, 2026-11-29: "Click the URL and a Copy button" | 01, 02 |
| The Interface tab lists the trusted sites, each with Forget | user, 2026-11-29: "A list in Settings" | 04 |
| A site is the URL's origin: scheme, host and port | (defaulted: VS Code matches scheme and exact host; `URL.origin` adds the port) | 02 |
| Only `http` and `https` links ask; a link on the page's own origin opens at once | (defaulted: VS Code asks only for `http` and `https`) | 02 |
| Copy copies the URL and closes the question; a click on the URL copies and keeps it open | (defaulted: VS Code's Copy closes its dialog) | 02 |
| Forget asks first, with the `danger` tone | [code://src/resources/host/Trusted.tsx#L21-L26](../../../../src/resources/host/Trusted.tsx#L21-L26) | 04 |
| Remove asks with the `danger` tone and names the entry | [code://src/resources/host/Trusted.tsx#L21-L26](../../../../src/resources/host/Trusted.tsx#L21-L26) | 03 |

## Proposed architecture

- **Data flow** - `openSite(url)` reads the trusted sites, asks when it must, and calls `window.open`.
- **Event flow** - a capturing `click` and `auxclick` listener on the document finds an `<a>` to another origin, stops the browser, and calls `openSite`.
- **State flow** - the trusted sites live in the store at `$/sites/trusted` and in `localStorage` under `ahpw.trustedSites`.
- **Layer responsibilities** - `src/shell/notify`: the question with any buttons · `src/shell/sites`: the list, `openSite` and the listener · `src/resources`: the callers and the Settings list.
- **Source-of-truth files** - `src/shell/sites/trusted.ts`, a new file.

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the question takes more buttons](task-01-the-question-takes-more-buttons.md) | done | - |
| [02 - a site opens after a question](task-02-a-site-opens-after-a-question.md) | done | 01 |
| [03 - remove asks first](task-03-remove-asks-first.md) | done | - |
| [04 - settings list the trusted sites](task-04-settings-list-the-trusted-sites.md) | todo | 02 |

## Risks and tradeoffs

- A popup blocker can stop `window.open` after an `await`. The Open click is a user gesture of its own, so the browser allows it.
- The document listener also catches links that a future feature means to open at once. Such a link opens through `openSite` like any other.
- An embedder such as ahp-desk handles `window.open` itself. ahpw asks first in the same way.

## Resume state

- **Done so far:** tasks 01, 02 and 03, 2026-11-30.
- **Next action:** [task-04-settings-list-the-trusted-sites.md](task-04-settings-list-the-trusted-sites.md).
- **Open questions:** none.
- **Watch out for:** `confirm` and `choose` keep their answers, `true`, `false` and `null`, for every caller they have today.

## Final verification checklist

- [ ] `pnpm typecheck` passes.
- [ ] `pnpm test` passes.
- [ ] A link in a chat to an untrusted site asks, and Trust site opens it and lists it in Settings.
- [ ] Remove on a pull request asks first.
