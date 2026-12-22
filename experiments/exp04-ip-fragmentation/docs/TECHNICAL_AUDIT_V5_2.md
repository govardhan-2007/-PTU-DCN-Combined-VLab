# Technical audit of DCN Virtual Lab V5.2

Method: the V5.2 ZIP was extracted into a separate folder (the uploaded ZIP and a second backup copy were not modified),
every file was read or grepped, the Node test suites were run, the page was loaded in real Chromium (Playwright), and the
topology generator was measured over 10,500 generated networks. Numbers below are measurements, not estimates.

## 1. What exists (architecture of V5.2)

| Layer | Files | Role |
|---|---|---|
| Legacy IPv4 single-router lab (V1-V4) | `fragmentation.js`, `reassembly.js`, `checksum.js`, `network_animation.js`, `packet_inspector.js`, `app.js` (1,499 lines, 77 functions), `quiz.js` | Source -> one router -> destination. Drives the Inspector, Reassembly lab and Results. |
| Legacy IPv6 mini-site | `ipv6/*.html`, `ipv6/js/*` (own CSS, own shell, own quiz) | Separate 8-page IPv6 lab; only `ipv6/js/model.js` is loaded by the main page. |
| V5.0-5.2 multi-router layer | `network_simulation.js` (engine **and** DOM rendering in one file) | Random graph, 4 routing algorithms, path-only fragmentation maths, graph drawing. |
| Shell | `index.html` (66 KB), `style.css` (108 KB), `settings.js`, `ui_enhancements.js`, `voice_assistant.js` | Vertical sidebar, settings tab, command palette, narration. |

Two experiments therefore live in one page: a legacy single-router experiment and a multi-router experiment bolted on top.

## 2. Findings

### Critical (violate the brief)
1. **Disconnected simulation state.** After running the multi-router experiment with 7 fragments, the Results tab still says
   "Run a simulation to see results" and `VLab.App.getState().result` is `null`. The Header Inspector, Reassembly lab and Results
   read the legacy single-router result, not the shared network. (Measured in Chromium.)
2. **Vertical sidebar**, not a horizontal top navigation; **Aim is not a navigation item** (it is a card inside Theory); nav order differs from the required order.
3. **Topology layout is not collision-safe.** Over 10,500 generated networks: 3,840 (37%) had two nodes closer than 80 px
   (cards overlap), 7,349 (70%) drew a link through a third node, 5,078 (48%) contained a leaf (dead-end) router. Positions come from
   8 fixed slots plus random jitter.
4. **Simulation is a path calculation, not a packet simulation.** Loss is only a static end-to-end reliability percentage; no
   per-fragment loss, no per-hop transmission/propagation/queueing timeline, no arrival order, no ICMP return path, no TTL/Hop Limit or
   checksum change at routers, no reassembly fed from the network.
5. **No way to test an unreachable destination** (the generator always returns a connected graph and offers no link failure).
6. Fragmentation across hops is only computed for the *route*, then shown as a text table; fragments never travel link by link.

### Major
7. Engine and DOM rendering share one file (`network_simulation.js`), so the routing and fragmentation code cannot be tested independently of the UI.
8. Fixed Identification (2718 / 271828) for every run; header-checksum recomputation after router fragmentation is not modelled in the multi-router path.
9. IPv4 router fragmentation implemented twice (engine call for the first split, an inline copy for re-fragmentation).
10. Bellman-Ford has no negative-cycle detection (the brief asks for it "where applicable").
11. A* heuristic is valid (straight-line distance x minimum cost-per-distance is consistent) but this is not explained to the user.
12. Quiz cap (8) is respected by `quiz.js` and by the IPv6 mini-site (4 generated + 4 static), but the cap logic exists in two places and no test exercises every mode.
13. Dead or superseded code is still loaded: `network_animation.js`, `ipv6.js`, legacy `Inspector`, legacy reassembly UI.
14. ~108 KB `style.css` layered with `settings.css` and `network_simulation.css`: many overridden rules (e.g. `.sidebar` is redefined 6 times).

### Verified OK (kept as reference / test oracle)
* IPv4 fragmentation maths (43 legacy tests), IPv6 fragment maths (`model.js`), checksum maths.
* All four routing algorithms return identical costs on 10,500 random graphs (0 disagreements).
* No duplicate IDs, no console errors on load, relative paths suitable for GitHub Pages.
* Aim/Theory/Procedure text, quiz questions, team/video content: reusable.

## 3. Decision

A patch of V5.2 cannot satisfy "one shared state" because the experiment logic lives in two incompatible models.
Plan (the verified maths is reused as an independent *test oracle*; nothing is deleted):

* `legacy/` keeps the complete, runnable V5.2 build (including the `ipv6/` mini-site and its tests) for reference and regression.
* New layered architecture, classic scripts only (no build step, works from `file://` and GitHub Pages):
  `core/` (pure logic, Node-testable) -> `ui/` (DOM). One state object, one deterministic seeded simulation run.
* Topology: layered layout with adjacent-layer links only (a straight link can never cross a third node), every router has at least one
  upstream and one downstream link, orientation switches to vertical on narrow screens.
* Simulation: a stage timeline is computed once from (topology, config, seed); animation, inspector, reassembly, results and quiz
  all read that same run object.
