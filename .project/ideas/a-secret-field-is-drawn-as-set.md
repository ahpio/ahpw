---
title: A secret field is drawn as set
created: 2026-10-29
refs:
  - "[code://src/resources/connectors/form.ts#L205-L208](../../src/resources/connectors/form.ts#L205-L208) - the form finds secrets by `writeOnly`"
  - file:///github/ahpd/.project/plans/plugin/20261029-2033-a-secret-field-says-secret/plan.md - the ahpd plan that marks vault fields `secret`
  - "[code://src/resources/connectors/SecretInput.tsx](../../src/resources/connectors/SecretInput.tsx) - `SecretInput`, which draws a connector's secret field as saved or not set"
---

ahpd marks a field that the vault keeps `secret: true`, and a read answers `{ "$secret": "<name>" }` for it.
The connector and agent forms find secrets by `writeOnly` today, so a first-party key shows as plain text once ahpd ships the plan.
The forms can read `secret` first and `writeOnly` second, mask the input, and show a field that holds a reference as set.

The connector form and the operation form now do this.
They keep the `{ "$secret" }` reference in the form's value, so the json and yaml views show it.
The fields view draws a saved secret as an empty password with a **Saved** tag, and an unset one with a **Not set** tag.
The agent form does too, at any depth: in a map's entries and a list's items, whatever shapes its schema offers.
A view shows what the host sent, never a blanked value (Softov, 2026-12-26).
A held secret left out of a form is dropped by the host, as [the decision](../decisions/a-secret-taken-out-of-a-form-is-dropped-by-the-host.md) says.
