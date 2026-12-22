# DCN Virtual Lab V5.2 — Multi-router Live Simulation

## What changed

- The Live Simulation tab now displays the complete topology generated in Experiment Setup: source, destination, all 2–8 routers, all links and alternative paths.
- The selected routing path is highlighted. Other network links remain visible as alternative routes.
- The current packet position is highlighted on the active node. Fragment indicators are shown beside the current hop when fragmentation is required.
- Start, Pause, Resume, Next hop, Reset and playback speed now control the same multi-router engine used in Experiment Setup. They no longer start the legacy single-router animation.
- Live protocol, router-count and routing-algorithm badges, route-step list, progress and route caption are updated from the shared network state.
- The legacy IPv4 parameter form remains available as a simplified entry point. Pressing Simulate synchronises its packet size, MTU and DF flag to the shared route before starting the same multi-router simulation.
- Added a regression test for Live Simulation's topology display, styles, controls and public network-engine API.

## Retained behavior

- The sticky sidebar remains at the top.
- Aim remains immediately before Theory.
- IPv4 and IPv6 remain selectable from the single Experiment Setup tab.
- IPv4 router fragmentation/re-fragmentation and IPv6 source-only fragmentation behavior remain protocol-specific.
- Existing quiz limit remains at a maximum of 8 questions.

## Verification

- JavaScript syntax checks: passed (`js/app.js`, `js/network_simulation.js`).
- Automated Node test suite: **33 passed, 0 failed**.
- Browser interaction test: not completed in this environment. Chromium page navigation is blocked by the execution environment's administrator policy; please verify the extracted ZIP in Chrome or Edge before publishing.
