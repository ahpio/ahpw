---
title: The dev server keeps its socket to its own page
created: 2026-12-02
refs:
  - git://d452be4 - the commit of ahpw the facts were checked at
  - "[code://vite.config.ts#L106-L124](../../vite.config.ts#L106-L124) - the dev server's proxy: `/api` drops `Origin`, and `/ahp` passes the socket on as the page opened it"
  - "[code://cli/proxy.ts#L9-L10](../../cli/proxy.ts#L9-L10) - `HANDSHAKE`, the only headers `ahpw serve` carries to the daemon"
  - "[code://cli/proxy.ts#L28-L43](../../cli/proxy.ts#L28-L43) - `originAllowed`: the socket must come from the page this server sent"
  - "[code://cli/proxy.ts#L76-L84](../../cli/proxy.ts#L76-L84) - `ahpw serve` refuses a foreign `Origin`, then carries the handshake without it"
  - "[code://cli/server.test.ts#L140-L151](../../cli/server.test.ts#L140-L151) - the test that the daemon never sees the page's `Origin`"
  - npm://vite@8.3.2 - the dev server, whose proxy emits `proxyReqWs` for a socket
  - https://github.com/ahpio/ahpd/blob/d64804043/.project/plans/host/20261202-0142-a-web-page-cannot-open-a-socket/plan.md - ahpd's plan: the daemon refuses a socket whose `Origin` it does not serve
---

# The dev server keeps its socket to its own page

ahpd will refuse a WebSocket handshake whose `Origin` is not on its list, as its plan `a-web-page-cannot-open-a-socket` says.
ahpw's dev server at `http://127.0.0.1:5180` forwards the browser's `Origin` on its `/ahp` socket, so the daemon would refuse it.
Softov chose on 2026-12-01 that the dev proxy drops `Origin`, as `ahpw serve` does, so that ahpd's rule stays strict and development needs no flag.

## What others do

- `ahpw serve` checks the socket before it carries it ([`code://cli/proxy.ts#L76-L84`](../../cli/proxy.ts#L76-L84)).
  - It refuses with 403 when `Origin` is not the page it served, in the scheme it serves, at an address, `localhost` or its domain ([`code://cli/proxy.ts#L28-L43`](../../cli/proxy.ts#L28-L43)).
  - It refuses a request with no `Origin` too.
  - It then sends the daemon only the handshake headers, so `Origin` never reaches the daemon ([`code://cli/proxy.ts#L9-L10`](../../cli/proxy.ts#L9-L10)).
  - A test holds that last point ([`code://cli/server.test.ts#L140-L151`](../../cli/server.test.ts#L140-L151)).
- Vite 8.3.2's proxy emits `proxyReqWs` for a socket, beside `proxyReq` for a request.

## What ahpw has today

- The dev server binds `127.0.0.1:5180` and proxies two paths to the daemon ([`code://vite.config.ts#L106-L124`](../../vite.config.ts#L106-L124)).
- `/api` removes `Origin` on each request, with no check of where the request came from.
- `/ahp` carries the socket with `ws: true`, `changeOrigin` and a path rewrite.
  The browser's `Origin`, `http://127.0.0.1:5180`, reaches the daemon.
- The daemon checks no `Origin` on a socket today, so this works until ahpd's plan is built.

## Who writes

- No branch of `origin` and no worktree of ahpw changes `vite.config.ts` or `cli/proxy.ts` at `d452be4`.
- ahpd's plan `a-web-page-cannot-open-a-socket` changes the daemon's side only.

## The change

- The `/ahp` proxy refuses a socket whose `Origin` is not the dev server's own page, as `ahpw serve` does.
- It then removes `Origin` before the handshake reaches the daemon.
- The check reuses `originAllowed` from `cli/proxy.ts`, so the dev server and `ahpw serve` hold one rule.
- Dropping `Origin` alone is not the change: the daemon would then accept any web page that reaches `127.0.0.1:5180`.

## Open points

- Whether `/api` takes the same check before it drops `Origin`.
  Today any page can send a request through it to the daemon, with `Origin` removed.
- Not checked: how a `proxyReqWs` handler refuses a socket in Vite 8.3.2, before the proxy writes the upgrade.
