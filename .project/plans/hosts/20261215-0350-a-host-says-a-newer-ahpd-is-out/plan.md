---
title: A host says a newer ahpd is out
domain: hosts
status: active
priority: high
created: 2026-12-15
revalidated: 2026-12-15
requires: []
refs:
  - "[code://src/bridges/update.ts](../../../../src/bridges/update.ts) - `x-ahpd/version`, `x-ahpd/update` and the notice"
  - "[code://src/resources/host/update.ts](../../../../src/resources/host/update.ts) - the update from the notice, the page and the palette"
  - "[code://src/resources/host/Info.tsx](../../../../src/resources/host/Info.tsx) - the Server section and its notice"
  - "[code://src/bridges/data.ts](../../../../src/bridges/data.ts) - `greet`, which reads the version on each connect"
  - "[code://src/resources/host/restart.ts](../../../../src/resources/host/restart.ts) - the restart flow this mirrors"
---

## Goal

A person sees that a newer ahpd is out, and how to take it, without leaving ahpw.
The host's own connection updates the host from ahpw, and everyone else is shown `ahpd update`.
ahpd answers `x-ahpd/version` from its plan `daemon/20261215-0347-a-client-sees-a-newer-ahpd`, in 0.17.0-rc.3.

## Reconnaissance

### Runtime path

- The host page showed the running version and offered Restart, and nothing else about versions.
- ahpd offered `x-ahpd/update`, which ahpw never sent, and kept npm's latest where no client could read it.

### Gaps

- A person had no sign in ahpw that a newer ahpd was out.

## Answers

| What | Source | Task |
| --- | --- | --- |
| It ships in this release, 0.11.0 with ahpd 0.17.0 | Softov, 2026-12-15: "I need this onto this release... otherwise user don't know how to update the system because it does not show." | 01 |
| A notice once per version on connect, and the host page's Server section | (defaulted: a notice reaches a person who never opens the host page) | 01 |
| Update checks first, says the host's `why`, and offers Update anyway, as Restart does | (defaulted: the restart flow) | 01 |
| A person who may not update is shown `ahpd update` | (defaulted: `x-ahpd/update` takes only the host's own connection) | 01 |

## Tasks

| Task | Status | Depends on |
| --- | --- | --- |
| [01 - the host page says a newer ahpd is out](task-01-the-host-page-says-a-newer-ahpd-is-out.md) | done | - |

## Risks and tradeoffs

- The news is up to six hours late, as the host's check is.
- A notice told in one browser is told again in another.

## Resume state

- **Done so far:** task 01, 2026-12-15.
- **Next action:** Softov tries it on a host with ahpd 0.17.0-rc.3, then `implemented.md` and `status: built`.
- **Open questions:** none.
