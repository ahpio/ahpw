---
title: A bot says when it is unavailable
created: 2026-11-13
refs:
  - git://ddbb8c0 - the commit of ahpw the facts were checked at
  - git://1eb903fb9 - the commit of ahpd main the facts were checked at
  - git://8d16b19 - the last commit that holds this brief as "The bot form edits every field", before plan plugins/20261125-2148-the-bot-form-sets-every-field built its fields
  - "[code://src/resources/bots/catalogue.ts#L40-L41](../../src/resources/bots/catalogue.ts#L40-L41) - `BotRecord.state`, which ahpw reads and does not show"
  - "[code://src/resources/bots/Explorer.tsx#L41-L42](../../src/resources/bots/Explorer.tsx#L41-L42) - every bot row has the `quiet` dot"
  - "[code://src/resources/bots/Page.tsx#L50-L54](../../src/resources/bots/Page.tsx#L50-L54) - the bot page's facts, with no state"
  - https://github.com/ahpio/ahpd/blob/1eb903fb9/packages/bot/src/provider.ts#L444-L445 - a read answers `state: 'unavailable'` when the host serves no agent the bot names
---

# A bot says when it is unavailable

Softov wants a person to see when a bot cannot run.
ahpd marks such a bot `unavailable`, and ahpw reads the mark but does not show it.

## What ahpw has today

- [`BotRecord`](../../src/resources/bots/catalogue.ts#L40-L41) has `state`, which is `unavailable` when the host serves no agent the bot's `preset` or `provider` names.
- Every row in the [bots list](../../src/resources/bots/Explorer.tsx#L41-L42) has the `quiet` dot, whatever the state.
- The [bot page](../../src/resources/bots/Page.tsx#L50-L54) shows the name, labels, owner and agent, and no state.
- The bot form marks an agent the host no longer lists as not available, until a person picks another.

## Who writes

- No open branch of ahpw changes the bot list or the bot page.

## The change

- A bot row whose state is `unavailable` has a warning dot, and its tooltip says why.
- The bot page shows the state when it is `unavailable`, with the agent the bot names.
