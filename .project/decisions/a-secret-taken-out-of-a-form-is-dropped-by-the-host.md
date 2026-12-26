---
title: A secret taken out of a form is dropped by the host
status: accepted
date: 2026-12-26
refs:
  - "[code://src/resources/connectors/form.ts#L325-L336](../../src/resources/connectors/form.ts#L325-L336) - `configForPut`, which leaves a held secret out of the put when the form no longer holds it"
  - "[code://src/resources/operations/Dialog.tsx](../../src/resources/operations/Dialog.tsx) - the operation form, which sends its secrets by the same rule"
  - https://github.com/ahpio/ahpd/blob/main/packages/sdk/src/channels/owners.ts - "`moveSecrets`: a field sent empty keeps its secret, and a field left out drops it"
---

## Context

A connector's form keeps each saved secret as its `{ "$secret" }` reference, so the json and yaml views show it.
A person can take that key out of the json or yaml text, and *Reset setting* in a field's menu takes it out too.
Before this, ahpw sent every missing secret as `""`, so the host kept the secret and the form could not remove one.
The host drops the secret from the record and the vault when a put leaves its field out.

## Decision

A held secret that the form no longer holds is left out of the put, so the host drops it.
Softov chose this on 2026-12-26: the form follows the host's put.
A secret that the record does not hold is still sent as `""` when it is missing, which the host reads as unset.

## Consequences

A deleted line in the json or yaml text and *Reset setting* both remove a saved secret on save.
The fields view then shows the field as *Not set*, and the form's *Reset* brings the secret back before a save.
The operation form follows the same rule, which matches a tunnel's `update` and a list's `create` and `update` on the host.

## Options

- Send a missing secret as `""`, as before: lost, because a person could never remove a saved secret from ahpw.
  A deleted line would then not do what it shows.
