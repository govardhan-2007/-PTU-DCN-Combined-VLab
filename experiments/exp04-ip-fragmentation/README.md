# DCN Virtual Lab V7.3.8 - Unified IPv4 / IPv6 Simulation Lab

A professional, technically rigorous, and interactive Computer Networks simulation laboratory. Build dynamic topologies with 1–8 routers, select routing algorithms (Dijkstra, Bellman-Ford, A*, Floyd-Warshall), transmit oversized packets over heterogeneous link MTUs, watch hop-by-hop forwarding and fragmentation with neon paths on a dedicated dark canvas, inspect real packet headers via a Wireshark-inspired 3-pane workbench, reassemble out-of-order byte streams, and analyze real-time performance analytics.

Pure static architecture: HTML5, CSS3, and modern vanilla JavaScript. Zero build steps, zero external runtime CDN dependencies, 100% compatible with GitHub Pages and offline `file://` execution.

## V7.3.1 Procedure usability update

The **Procedure** screen has larger text, spacious step cards, clearer numbered markers, and responsive styling. The Viva questions panel under Procedure has been removed; all nine experiment steps and the rest of the lab are unchanged. Navigation labels are easier to read and contain fewer decorative elements. See `RELEASE_NOTES_V7_3_1.md` for details.

## Next-Generation V7.0 Highlights

- **Redesigned Overview Page**: High-impact colorful gradient hero with live networking SVG animation, large bold title, concise description, prominent "Start Experiment" button, and 4 clean feature cards.
- **Hybrid Application Interface**: Luminous light UI for controls, forms, and educational content paired with a dedicated dark canvas (`.sim-canvas`) for high-contrast neon packet routing, glowing nodes, and illuminated transmission trails.
- **Interactive Graph Topology**: Cursor-centered mouse wheel zoom (0.4× to 3.0×), smooth pointer drag panning, floating canvas HUD tools (`+`, `−`, `⟲ Reset`, `⛶ Fit`), and interactive link property inspection popovers with real-time MTU, Bandwidth, Latency, Loss rate, and instant Link Down / Link Up toggling.
- **Wireshark-Inspired 3-Pane Header Inspector**: Complete packet analysis workbench featuring:
  1. *Packet List*: Sequential stream table with arrival timestamps, IPs, protocol, payload length, flags (DF/MF/M), and offsets.
  2. *Decoded Protocol Tree*: Collapsible field tree with bit-level flags and field explanations.
  3. *Raw Hex & ASCII Dump*: True 16-byte synchronized hex dump with bidirectional highlighting.
  - Plus quick-toggle to standard RFC 32-bit visual grid and tabular views.
- **Visual Reassembly Experience**: Progress meter (% complete, received vs missing payload bytes), Datagram Identification pill (`0x...` hex & decimal), distinct fragment color ranges with explicit byte offsets `[start – end]`, arrival sequence tags, striped hazard missing range indicators, Range Ledger, and multi-datagram picker.
- **Comprehensive Analytics Dashboard**: 10 core metrics (Datagrams generated, Fragments created, Final-link transmissions, Destination arrivals, Lost packets, Reassembled datagrams, Packet Delivery Ratio %, Average delay, Throughput), plus dedicated Router Statistics and Link Utilisation tables.
- **Complete Test Coverage**: 65 automated unit tests with 100% pass rate in ~675ms (`node --test tests/*.test.js`).

## Quick start

| Goal | Do this |
|---|---|
| Just use it | Double-click `index.html` (works from `file://`; Chrome, Edge, Firefox, Safari). |
| Local web server (recommended for demos) | `python3 -m http.server 8000` in this folder, then open <http://localhost:8000/> |
| Run unit tests | `node --test tests/*.test.js` (Node 18 or newer, no packages needed) |
| Run browser tests | `pip install playwright && playwright install chromium && npm run test:browser` |

## Deploy to GitHub Pages
1. Create a repository and copy the **contents of this folder** to its root (so `index.html` is at the top level). `.nojekyll` is included.
2. GitHub: *Settings -> Pages -> Build and deployment -> Deploy from a branch -> main / (root) -> Save*.
3. Open `https://<user>.github.io/<repo>/`. All application assets use relative paths, so the project can also live in a repository sub-folder.
4. Optional: delete `legacy/` to make the deployment smaller (see "Project structure"). Nothing links to it.

## The eleven tabs (exact order)
Overview · Experiment Setup · **Aim** · Theory · Procedure · Live Simulation · Header Inspector · Reassembly · Results · Quiz · Video & References

The protocol chosen in **Experiment Setup** (IPv4 or IPv6) drives all of them, is saved in the browser and survives reloads.

### Multi-route delivery modes
In **Experiment Setup → Packet → Delivery scenario**, there are two multi-route modes. Both expose **Number of original datagrams** from **1 to 10**.

- **Multiple datagrams · one route per datagram**: each original datagram gets its own randomly selected, valid loop-free route. Distinct routes are used first; routes are reused only when the topology has fewer alternatives than the requested count.
- **Different route for each fragment (same datagram)**: this is fragment-level multipath. The source first splits each original datagram according to the path MTU, then assigns a separate randomly selected loop-free route to every fragment. For example, D1/F1 can travel `Source → R1 → R4 → Destination` while D1/F2 travels `Source → R1 → R2 → R3 → R5 → Destination`. All fragments of the same original datagram retain the same Identification and byte-offset relationship; the destination reassembles them after arrival, even if they arrive out of order.

To demonstrate fragment-level multipath, use **4000 B** packet size, **1500 B** links, and IPv4 **DF unchecked**; then select 1–10 original datagrams. IPv6 also source-fragments, subject to its 1280 B minimum link MTU. The Live Simulation animates the assigned fragment paths, highlights the current path in cyan and keeps the other assigned paths visible in violet. A seed reproduces the same path assignment; starting a new run changes the random assignment.

### Watch all fragments (presentation mode)
For an easier demonstration of fragment-level multipath, open **Live Simulation → 🎬 Watch all fragments**. This view shows every fragment travelling along its complete, independently assigned route at the same time, with colour-coded route traces and an explicit router-by-router path list. The narration follows three stages: source fragmentation, parallel forwarding and destination reassembly. At the end, delivered fragment groups visibly merge into reconstructed datagram markers; incomplete datagrams remain flagged. Use Play/Pause/Replay, 0.5×–2× speed and scrub the timeline in either direction. The launch button appears only when the current packet size actually creates fragments. **Back to detailed view** returns to the full stage-by-stage simulator and its packet/header diagnostics.

## V6.4 upgrades included

- Live Simulation with a docked node-activity panel below the network (no overlay hides routers or packets).
- Live packet-header view and time/ladder diagram linked to packet selection.
- Breakpoints for fragmentation, loss/drop, ICMP return and delivery; what-if controls for size, DF/PMTUD and arrival order.
- Camera follow, packet trails, router-processing ring and arrival pulse (all respect reduced-motion settings).
- Rebuilt Header Inspector: selectable IPv4/IPv6 bit fields (including separate DSCP/ECN and all three IPv4 flag bits), field explanations, hex/binary/decimal values, raw header bytes and checksum verification.
- Guided reassembly scenarios, a unified, randomized IPv4/IPv6 quiz with questions shown immediately, browser voice assistant, offline animated walkthrough, video and RFC/book references.
- Preserved the original working project's animated background and legacy V5.2-era application under `legacy/`.

## How the pieces share one state
```
Experiment Setup  ->  DCN.State.S { protocol, net, cfg, topology, run }  <-  every other tab
                          topology = js/core/topology.js   (one generated network)
                          run      = js/core/simulator.js  (one deterministic simulation of that network)
```
* Live Simulation draws the same `topology` object as Setup. In a normal run, packets follow `run.route`; in fragment-level multipath, each fragment stage carries its own `routeData`, so each fragment follows its assigned path.
* Header Inspector, Reassembly, Results and Quiz read the packet identities, arrivals and statistics of that same run, keeping fragments grouped with their original datagram.
* The run is deterministic for (topology, settings, seed): the same seed repeats route assignments, losses and arrival order. "Start Experiment" and "Run again" draw a new seed. For a fixed router count, router cards retain the same coordinates when Generate Network is pressed; the seed changes link connections and link properties.

## Project structure
```
index.html              all views; scripts loaded as plain <script> tags (no modules, so file:// works)
css/app.css             one stylesheet (sticky top navigation, light/dark, responsive)
js/core/                pure logic, no DOM, unit-tested in Node
    util.js             seeded random numbers, formatting
    topology.js         connected random links, validation, collision-free diagram layout with stable router positions
    routing.js          Dijkstra, Bellman-Ford, A*, Floyd-Warshall, Yen's alternative routes
    packets.js          IPv4/IPv6 packets, real header bytes, IPv4 checksum, field descriptions
    fragmentation.js    IPv4 source/router fragmentation, DF/ICMP; IPv6 source-only fragmentation, Packet Too Big
    reassembler.js      destination reassembly (both protocols), timeouts, overlap rules
    simulator.js        hop-by-hop simulation: delays, loss, TTL/Hop Limit, ICMP, Path MTU Discovery, per-fragment multipath and reassembly
    quiz.js             question bank and attempt builder (hard limit of 8 questions)
js/ui/                  DOM code: state, graph renderer, one file per view (plus explorer.js for Theory), app shell
tests/                  core.test.js (Node), browser_test.py + browser_sim_test.py (Playwright/Chromium)
docs/                   TECHNICAL_AUDIT_V5_2.md, TEST_REPORT.md
legacy/                 the complete, unmodified V5.2 build (runs on its own: legacy/index.html), kept for reference and as test oracle
assets/                 optional demo video folder
```

## What each protocol does in the simulation
| | IPv4 | IPv6 |
|---|---|---|
| Who fragments | Source **and** routers (DF = 0); fragments can be fragmented again | **Source only** (Fragment extension header, Next Header 44); routers never fragment |
| Fragment size | `floor((MTU - 20) / 8) x 8` | `floor((MTU - 40 - 8) / 8) x 8` |
| Too big, cannot fragment | DF = 1: drop + ICMP Type 3 Code 4 (with next-hop MTU) | Router drops + ICMPv6 Packet Too Big (Type 2); optional Path MTU Discovery |
| Per-router change | TTL - 1 and header checksum recomputed | Hop Limit - 1 |
| Minimum MTU | 68 B | 1280 B (links below it are raised to 1280 and flagged `*`; the stored value is unchanged) |
| Reassembly timeout | 15 s (lab value) | 60 s (RFC 8200) |
| Overlapping fragments | merged | whole packet discarded (RFC 5722) |

## Important notes
* **All delays are simulated.** Link cost / delay = latency + transmission (bytes x 8 / bandwidth) + queueing, where queueing = 3 x latency x (congestion %)². The queueing formula is an illustrative teaching model, not a measurement. Packet loss is a per-link probability drawn from a seeded generator.
* All four routing algorithms use the same graph and cost model and return the same optimal cost. The A* heuristic (straight-line distance in the diagram x the cheapest cost per unit length) is admissible and consistent, so A* is exact here; the Theory tab explains the difference between an exact algorithm and a heuristic.
* Reset Configuration keeps the selected protocol. "Reset all saved data" is in the settings drawer (gear icon).

See `RELEASE_NOTES_V6_5.md` for the fragment-level multipath and stable-layout upgrade, `RELEASE_NOTES_V6_4.md` for the V6.4 simulation/UI upgrades, and `CHANGELOG.md` for earlier changes. Run `npm test` for the bundled unit tests (59 tests). Browser tests require Playwright and its Chromium browser (`python3 -m playwright install chromium`). You may set `CHROMIUM=/path/to/chromium` and `DCN_TEST_URL=http://localhost:8000/index.html` to use a system browser and a local server.


## Integration notes

This build extends the V6.4 simulation and UI foundation with fragment-level multipath and deterministic router placement. The Node unit suite validates source and router fragmentation, independent fragment routes, router forwarding, TTL/Hop Limit handling, packet timing, reassembly, packet headers and routing behavior together. The original `legacy/` application and its source files have been retained unchanged for reference. The animated network background from the working copy is also retained as a decorative layer; it does not read or modify simulation state.

The Video & References page starts with a University of Valencia (UPV) IPv4 fragmentation lesson. It is an optional external embed; the built-in eight-scene walkthrough works without a network connection.

### Packet Inspector (V7.3)
The default Packet Header Inspector opens in the visual 32-bit header view for a clearer student workflow. The Wireshark-style three-pane analysis and field table remain available as optional advanced views.
