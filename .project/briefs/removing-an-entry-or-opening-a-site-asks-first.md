---
title: Removing an entry or opening a site asks first
created: 2026-11-29
refs:
  - git://d990317 - the commit of ahpw the facts were checked at
  - git://05f739b - the commit of scena the Markdown facts were checked at
  - git://661626d0e72f - the commit of VS Code the reference facts were checked at
  - "[code://src/resources/sessions/Composer.tsx#L177-L180](../../src/resources/sessions/Composer.tsx#L177-L180) - `removeArtifact`, which sends `vscode/removeSessionArtifact` at once"
  - "[code://src/resources/sessions/composer-commands.ts#L286-L299](../../src/resources/sessions/composer-commands.ts#L286-L299) - `pullRequestItems`, with Open on GitHub and Remove"
  - "[code://src/resources/sessions/composer-commands.ts#L351-L376](../../src/resources/sessions/composer-commands.ts#L351-L376) - `artifactItems`, with Open in a tab and Remove for an artifact or a reference"
  - "[code://src/resources/changes/changeset.ts#L107-L114](../../src/resources/changes/changeset.ts#L107-L114) - `follow`, which opens a follow-up link in a new tab"
  - "[code://src/resources/connectors/SignInStep.tsx#L71-L74](../../src/resources/connectors/SignInStep.tsx#L71-L74) - a code sign-in, which opens the issuer's page"
  - "[code://src/ui/navigation/Link.tsx#L50-L56](../../src/ui/navigation/Link.tsx#L50-L56) - `Link`, which gives every web link `target=_blank`"
  - "[code://src/shell/markdown/Markdown.tsx#L17](../../src/shell/markdown/Markdown.tsx#L17) - ahpw's Markdown, which hands links to scena's"
  - file:///github/scena/packages/scena/src/ui/display/Markdown.tsx - `WEB_LINK` at line 495 gives a web link in Markdown `target=_blank`, with no hook for the host
  - "[code://src/shell/notify/confirm.ts#L74-L102](../../src/shell/notify/confirm.ts#L74-L102) - `confirm` and `choose`, the page's question with two buttons"
  - "[code://src/shell/notify/ConfirmDialog.tsx](../../src/shell/notify/ConfirmDialog.tsx) - the modal that draws the question"
  - "[code://src/bridges/trust-ask.ts#L62](../../src/bridges/trust-ask.ts#L62) - the folder trust question, which uses `choose`"
  - "[code://src/bridges/trust.ts#L24-L45](../../src/bridges/trust.ts#L24-L45) - folder trust answers, kept per host in `localStorage`"
  - https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/workbench/contrib/url/browser/trustedDomainsValidator.ts - VS Code's link protection prompt
  - https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/workbench/contrib/url/browser/trustedDomains.ts - VS Code's Configure Trusted Domains picker
  - https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/platform/url/common/trustedDomains.ts - `isURLDomainTrusted`, how a URL matches a trusted domain
  - https://github.com/microsoft/vscode/blob/661626d0e72f/src/vs/workbench/contrib/chat/browser/agentSessions/agentHost/agentHostSessionInputPills.ts#L1194-L1215 - VS Code's artifact pill remove, with no question
---

# Removing an entry or opening a site asks first

A person must confirm before ahpw removes a session's pull request, artifact or reference, and before ahpw opens a site outside the page.
Today one click does each, so a misclick removes an entry and nobody can tell what happened.
On 2026-11-29, ahpd session `700ee3d3` lost its artifact for ahpw PR #163, and no record says who removed it.
A link that opens a site also opens with no question, and it may come from an agent.
The link question offers three answers: No, Trust site and Open.
Trust site trusts the URL's site, so later links to that site open without a question.

## What others do

VS Code asks before it opens an outside site, and calls this link protection.

- It asks only for `http` and `https` links whose domain is not trusted.
- The dialog says "Do you want Code to open the external website?" and shows the URL, shortened to about 60 characters.
- The buttons are Open, Copy, Configure Trusted Domains and Cancel.
- Configure Trusted Domains opens a picker: trust the domain, trust it on all ports, trust it and its subdomains, or trust all domains.
- A trusted domain matches its scheme and its exact host. A `*.` entry matches the subdomains.
- The list is kept in the application storage, with defaults from the product.

VS Code removes a session artifact from its pill with no question.
The question on removal is ahpw's own addition, not a copy of the reference.

## What ahpw has today

- [`code://src/resources/sessions/Composer.tsx#L177-L180`](../../src/resources/sessions/Composer.tsx#L177-L180): `removeArtifact` sends `vscode/removeSessionArtifact` at once, and shows a toast only when it fails.
- [`code://src/resources/sessions/composer-commands.ts#L286-L299`](../../src/resources/sessions/composer-commands.ts#L286-L299): the pull request picker calls Remove from one row.
- [`code://src/resources/sessions/composer-commands.ts#L351-L376`](../../src/resources/sessions/composer-commands.ts#L351-L376): the artifact and reference picker calls Remove from one row.
- Five places open a site with no question:

| Where | How |
|---|---|
| [`code://src/resources/sessions/composer-commands.ts#L293`](../../src/resources/sessions/composer-commands.ts#L293) | `window.open` for Open on GitHub |
| [`code://src/resources/sessions/composer-commands.ts#L358`](../../src/resources/sessions/composer-commands.ts#L358) | `window.open` for an artifact's Open in a tab |
| [`code://src/resources/changes/changeset.ts#L110`](../../src/resources/changes/changeset.ts#L110) | `window.open` for a follow-up link |
| [`code://src/resources/connectors/SignInStep.tsx#L72`](../../src/resources/connectors/SignInStep.tsx#L72) | `window.open` for a code sign-in page |
| [`code://src/ui/navigation/Link.tsx#L55`](../../src/ui/navigation/Link.tsx#L55) and scena's `WEB_LINK` | an `<a target=_blank>`, which the browser opens itself |

- scena's Markdown draws every web link in a chat as an `<a target=_blank>`, and gives the host no hook for a click on it.
- [`code://src/shell/notify/confirm.ts#L74-L102`](../../src/shell/notify/confirm.ts#L74-L102): `choose` answers `true` for its confirm button, `false` for its cancel button and `null` for a close. It has no third button.
- With the `native` confirm style, `choose` uses `window.confirm`, which has only OK and Cancel.
- [`code://src/bridges/trust.ts#L24-L45`](../../src/bridges/trust.ts#L24-L45): folder trust answers are kept per host in `localStorage`. ahpw keeps no list of trusted sites.

## Who writes

- `agents/ce2725b1` changes `Composer.tsx` for PR #163, which is merged. The change starts from `main` after it.
- The worktrees `5384dfb9`, `tags-plan`, `reusable-components` and `computer-mockup` change none of the files in *What ahpw has today*.
- `main` holds one uncommitted brief from another session, `plugin-options-follow-the-plugin-grants.md`, which this change does not touch.
- scena is another repository. A hook for Markdown links there is a change to scena, which goes where scena keeps its proposals.

## The change

- Remove on a pull request, an artifact or a reference asks first, with `confirm` and the `danger` tone. The question names the entry.
- ahpw opens an outside site through one function, which every place in *What ahpw has today* calls.
- That function asks only for an `http` or `https` URL whose site is not trusted, as VS Code does.
- The question shows the URL and offers No, Trust site and Open.
- Trust site adds the URL's site to a list of trusted sites, then opens the URL.
- A trusted site is a scheme and an exact host, with its port. That is VS Code's match, without the `*.` form.
- The list of trusted sites is kept in the browser.
- `choose` gains a way to show a third button, so the link question uses the page's own dialog.
- A link on the page's own origin opens with no question.

## Open points

- Is the list of trusted sites kept per ahpd host, as folder trust is, or once for the browser?
- Does the list start with defaults, such as `https://github.com`?
- Does the question offer Copy, as VS Code's does?
- Where does a person see and remove a trusted site? VS Code has Manage Trusted Domains.
- An `<a target=_blank>` in scena's Markdown opens before ahpw sees it. ahpw can catch the click on the document, or scena can gain a hook. Which one?
- With the `native` confirm style, `window.confirm` cannot show three buttons. Does the link question always use the modal, or drop Trust site in that style?
