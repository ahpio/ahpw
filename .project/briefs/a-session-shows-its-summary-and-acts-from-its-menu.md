---
title: The session summary has a timeline
created: 2026-11-06
refs:
  - git://ddbb8c0 - the commit of this repository the facts were checked at
  - git://58c7521 - the last commit that holds this brief as "A session shows its summary and acts from its menu", before the Summary and the menu were built
  - "[code://src/resources/sessions/Summary.tsx](../../src/resources/sessions/Summary.tsx) - `Summary`, which the header opens: KPI cards, per turn, tools, MCP servers and skills"
  - https://github.com/softov/ahpapp/blob/623fc9a44af641eaab9cf6f5d402159b2baadadb/src/components/SessionSummary.tsx#L69-L285 - ahpapp's Summary, with its timeline
---

# The session summary has a timeline

Softov wants the Summary of an open session in ahpw to show a timeline of its steps, as ahpapp does.
The Summary and the session menu are built; the timeline is what is left.

## What others do

- ahpapp's Summary has a *Timeline*: one lane each for input, tools and model, one mark per step. A tap opens Raw at that step.

## What ahpw has today

- The header opens [`Summary`](../../src/resources/sessions/Summary.tsx), with KPI cards, the newest turns, the tools, the MCP servers and the skills. It has no timeline.
- The Raw view draws the steps as a list.

## Who writes

- No open branch of ahpw changes `Summary.tsx`.

## The change

- The Summary gets ahpapp's timeline: one lane each for input, tools and model, one mark per step.
- A tap on a mark opens Raw at that step.
