---
title: A refused action is not applied
created: 2026-12-02
refs:
  - git://d452be4 - the commit of ahpw the facts were checked at
  - "[code://src/bridges/data.ts#L750-L792](../../src/bridges/data.ts#L750-L792) - `watchChannels`, which runs a channel's reducer on every action envelope"
  - "[code://src/bridges/data.ts#L762-L774](../../src/bridges/data.ts#L762-L774) - the envelope readers and the echo waiter, which read `rejectionReason` before the reducer runs"
  - "[code://src/bridges/data.ts#L784-L790](../../src/bridges/data.ts#L784-L790) - the reducer, run whatever the envelope says"
  - "[code://src/bridges/data.ts#L736-L743](../../src/bridges/data.ts#L736-L743) - `ChannelEnvelope`, which carries `rejectionReason`"
  - "[code://src/resources/files/document.ts#L153-L154](../../src/resources/files/document.ts#L153-L154) - a page that reads a refusal from its own envelope reader"
  - https://github.com/microsoft/agent-host-protocol/blob/cb6ba618/docs/guide/reconciliation.md#L29-L30 - AHP's rule for a rejected action, at `cb6ba618`
  - https://github.com/ahpio/ahpc/blob/cd2faea/src/ahp/channels.ts#L268-L297 - ahpc drops a rejected envelope before any consumer, at `cd2faea`
  - https://github.com/ahpio/ahpd/blob/d64804043/.project/problems/a-refused-back-turn-stays-working-in-another-window.md - the symptom in ahpd's record, with the cause still unknown there
  - https://github.com/ahpio/ahpd/blob/d64804043/.project/plans/host/20261202-0142-a-backends-own-cancel-starts-the-queue/task-02-a-refused-start-is-its-own-end.md - the ahpd task that pins a refused start as its own end and writes the cause into the problem file
---

# A refused action is not applied

A turn that the host refused stays "Working" in ahpw when another client sent it.
The host refuses the turn's start and sends the refused action to every subscriber, marked with `rejectionReason`.
ahpw runs the channel's reducer on that action as if it had happened, so it draws a turn that the host never kept.
Softov chose on 2026-12-01 that ahpd keeps its behaviour and that ahpw fixes its own code.
ahpw stops applying a refused action, as AHP says and as ahpc already does.

## What others do

- AHP's reconciliation guide says a rejected action is removed from the client's pending actions and its optimistic effect is reverted ([`reconciliation.md`](https://github.com/microsoft/agent-host-protocol/blob/cb6ba618/docs/guide/reconciliation.md#L29-L30)).
  It is never applied to the confirmed state.
- ahpc drops an envelope with `rejectionReason` before any consumer ([`channels.ts`](https://github.com/ahpio/ahpc/blob/cd2faea/src/ahp/channels.ts#L268-L297)).
  It reports the refusal only when the refused action was its own, and it does not read `serverSeq` from it.
- ahpd sends no `chat/error` for a refused start, and its task [`a-refused-start-is-its-own-end`](https://github.com/ahpio/ahpd/blob/d64804043/.project/plans/host/20261202-0142-a-backends-own-cancel-starts-the-queue/task-02-a-refused-start-is-its-own-end.md) pins that with a test.

## What ahpw has today

- `watchChannels` reads every action envelope of every host ([`code://src/bridges/data.ts#L750-L792`](../../src/bridges/data.ts#L750-L792)).
- The envelope readers of a page get every envelope first, a refused one included ([`code://src/bridges/data.ts#L762-L766`](../../src/bridges/data.ts#L762-L766)).
- The echo waiter of ahpw's own dispatch gets the `rejectionReason` ([`code://src/bridges/data.ts#L767-L774`](../../src/bridges/data.ts#L767-L774)).
- Then the channel's reducer runs on the action, whether or not the envelope carries `rejectionReason` ([`code://src/bridges/data.ts#L784-L790`](../../src/bridges/data.ts#L784-L790)).
- So a `chat/turnStarted` that the host refused to another client still opens a turn in ahpw's state, and no end ever follows it.
- The files page reads a refusal from its own envelope reader ([`code://src/resources/files/document.ts#L153-L154`](../../src/resources/files/document.ts#L153-L154)).
  It does not depend on the reducer.
- The wire log shows a refused envelope as refused ([`code://src/resources/log/wire.ts#L94`](../../src/resources/log/wire.ts#L94)).

## Who writes

- No branch of `origin` and no worktree of ahpw changes `src/bridges/data.ts` at `d452be4`.
  The worktree `computer-mockup` holds only files that are not committed, under `src/resources/computers/mockup/`.
- ahpd's task 02 of `a-backends-own-cancel-starts-the-queue` writes this cause into ahpd's problem file.
  This brief changes no ahpd file.

## The change

- `watchChannels` does not run the reducer for an envelope that carries `rejectionReason`.
- The envelope readers and the echo waiter still get the refused envelope, in the same order as today.
- A host's facts are not scheduled for a refused action on the root channel, because nothing changed.
- A test shows that another client's refused `chat/turnStarted` leaves the chat's state as it was.

## Open points

- Not checked: whether the AHP TypeScript client that ahpw uses advances its `serverSeq` on a refused envelope.
  ahpc does not, because a refusal moves no state.
