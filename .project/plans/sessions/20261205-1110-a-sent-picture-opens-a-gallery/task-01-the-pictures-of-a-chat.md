---
title: The pictures of a chat
status: done
depends: []
layer: "ahpw sessions"
refs:
  - "[code://src/resources/sessions/attachments.ts](../../../../src/resources/sessions/attachments.ts) - how an attachment carries its type and bytes"
---

## Objective

A function tells a picture among a message's attachments, and another lists every picture of a chat in order.

## Files

- `CREATE: src/resources/sessions/pictures.ts` - `pictureOf` and `picturesOf`.
- `CREATE: src/resources/sessions/pictures.test.ts` - tests for both.

## Steps

1. Write `pictureOf`, which returns a picture's key, label, type and its file or its bytes.
2. Write `picturesOf`, which lists the pictures of a chat's turns in order.

## Validation

- `AHPW_SCENA=/github/scena pnpm test` passes, with `pictures.test.ts`.

## Resume

Done 2026-12-05.
