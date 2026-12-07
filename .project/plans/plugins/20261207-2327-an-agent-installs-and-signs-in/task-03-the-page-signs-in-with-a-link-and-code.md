---
title: The page signs in with a link and a code
status: done
depends: [task-01-a-progress-frame-is-a-notification.md, task-02-install-and-log-in-are-main-actions.md]
layer: "resources agents, resources log"
refs:
  - "[code://src/resources/connectors/SignInStep.tsx](../../../../src/resources/connectors/SignInStep.tsx) - the connector's pasted code, the pattern this follows"
  - "[code://src/resources/log/wire.ts#L177](../../../../src/resources/log/wire.ts#L177) - `masked`"
  - "[code://src/bridges/operations.ts](../../../../src/bridges/operations.ts) - `invokeOperation`"
  - "[code://src/bridges/said.ts](../../../../src/bridges/said.ts) - `hostSaid`, a refusal in the host's words"
---

## Objective

While an agent signs in, its page shows "Open sign-in page", a password field for the code with Send, and Open terminal. After a failed sign-in, the page keeps Open terminal. The code reaches only `loginCode`.

## Files

- `CREATE: src/resources/agents/sign-in.ts` - the sign-in state in memory, `signInLink`, `openSignInPage` and `sendCode`.
- `CREATE: src/resources/agents/sign-in.test.ts` - the link check, the state from frames and answers, the code send.
- `CREATE: src/resources/agents/SignIn.tsx` - the panel.
- `CREATE: src/resources/agents/CodeInput.tsx` - the uncontrolled code input, with no hooks, so its markup is tested in node.
- `UPDATE: src/resources/agents/main-actions.ts` - `runAgentOperation` keeps a `login` answer's link and terminal.
- `UPDATE: src/bridges/agents.ts` - `AgentRow` names its running `operation`.
- `CREATE: src/resources/agents/sign-in.css` - the panel's layout, which wraps on a phone.
- `CREATE: src/resources/agents/sign-in-markup.test.ts` - the field's markup.
- `UPDATE: src/resources/agents/Page.tsx` - draws the panel under the head; records a `login` answer.
- `UPDATE: src/resources/agents/index.ts` - listens to frames for the sign-in state.
- `UPDATE: src/resources/log/wire.ts:177` - masks a `loginCode` input and `code`.
- `UPDATE: src/resources/log/log.test.ts` - the mask.
- `UPDATE: src/i18n/en.json` - the panel's words.
- `UPDATE: src/i18n/es.json` - the same keys.
- `UPDATE: src/i18n/pt.json` - the same keys.

## Steps

1. Keep each agent's sign-in in memory: link, terminal and token. A store path counts changes to redraw the page.
2. Fill it from a frame whose token starts with `x-ahpd-agents/login/`, and from a `login` answer.
3. Write `signInLink` to keep a link only when `new URL(link).protocol` is `https:`.
4. Write `openSignInPage` to call `openSite(link, 'noopener,noreferrer')` only for a kept link.
5. Write `sendCode` to send the field's value with `loginCode` and clear the field in `finally`.
6. Make `sendCode` answer the host's words on a refusal.
7. Write the code input uncontrolled, `type="password"`, with `autoComplete="off"`, `autoCapitalize="none"` and `spellCheck={false}`.
8. Draw the panel while the row runs `login` or offers `loginCode`, and after a failed sign-in with a known terminal.
9. Show Send only when the person may run `loginCode`; Enter in the field sends too.
10. Mask `input` of an `x-ahpd/invokeOperation` whose `operationId` is `loginCode`, and `code` of `x-ahpd/agents/loginCode`.
11. Add the panel's strings to every locale.

## Validation

- `src/resources/agents/sign-in.test.ts`: `openSignInPage` never opens an `http:`, `javascript:` or `data:` link.
- `src/resources/agents/sign-in.test.ts`: an `https:` link opens through `openSite` with `noopener,noreferrer`.
- `src/resources/agents/sign-in.test.ts`: `sendCode` sends the code once, and empties the field after an answer or a refusal.
- `src/resources/agents/sign-in.test.ts`: a refusal answers the host's words without the code, and the store never holds it.
- `src/resources/agents/sign-in-markup.test.ts`: the field is `type="password"` with no `value` attribute.
- `src/resources/log/log.test.ts`: a `loginCode` frame's code never reaches the log.
- `pnpm typecheck`, `pnpm test` and `pnpm build` pass.

## Resume

Done 2026-12-07. The plan defaulted to `window.open` with no question, but `src/shell/sites/one-opener.test.ts` lets only `openSite` call it. The link now opens through `openSite`, which asks once about a site the browser does not trust, and the answer row says so. A sign-in this page did not start sends it no frames. The panel then only says that one runs, since the host refuses another person's code. A refusal that quotes the code has it replaced.

