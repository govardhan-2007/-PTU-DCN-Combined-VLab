# V6.1 - UI improvements (on top of V6.0)

* **Live Simulation "cockpit"**: controls, status, the whole network, the route stepper and the explanation panel (what is happening, packets at the current node, event log) fit one 1440x900 screen; the side panel stays in view while packets move. Each hop now also explains the link conditions (bandwidth, latency, transmission / propagation / queueing) as simulated values.
* **Experiment Setup workspace**: a sticky configuration column (four collapsible numbered steps with live summaries) beside the network, action bar and route / link tables. A step that contains an invalid value opens itself and is flagged, so an error can never hide inside a collapsed section. The route table is no longer clipped; link status checkboxes are normal size.
* **Overview**: live preview of your current network in the hero, a progress checklist with a context-aware "Continue" button, icon feature cards; completed steps show a green dot on their navigation tab (saved in the browser).
* **Theory**: contents sidebar with scroll-spy, readable line length, formulas on separate lines, and an interactive **fragmentation explorer** (sliders for packet size and MTU, per-fragment bars, offsets) using the same fragmentation functions as the simulator; follows the selected protocol.
* **Results**: a verdict banner (Delivered / Reassembly failed / Dropped ...) with the reason and key figures before the details.
* **Floyd-Warshall** shows its all-pairs matrix; Dijkstra / A* show their settle order; Bellman-Ford its passes.
* Tests: browser suite grew from 138 to 164 checks (including one for the phone Setup layout) (explorer numbers equal the engine, contents sidebar, progress and tab ticks persist across reloads, Results banner, cockpit fits the screen, side-by-side Setup layout). The tests caught one real bug during this work (the explorer was never initialised because it checked for the network before it existed).

---

# Release notes - V6.0 "Unified Multi-Router Experiment"

Built from V5.2 (kept unmodified in `legacy/`). See `docs/TECHNICAL_AUDIT_V5_2.md` for why the application layer was rebuilt instead of patched.

## What changed

### Structure and navigation
* One unified experiment: IPv4 / IPv6 chosen in **Experiment Setup**; it drives Aim, Theory, Procedure, Live Simulation, Header Inspector, Reassembly, Results and Quiz. Persisted across tabs and reloads.
* Vertical sidebar replaced by a **sticky horizontal top navigation** with icons, in the required order. **Aim is its own tab** directly before Theory (and in the same order in the content).
* Responsive: the navigation scrolls horizontally on small screens; diagrams switch to a vertical layout on phones.

### Simulation
* **Real multi-router topologies** (2-8 routers): layered random graph, every router has an upstream and a downstream link, alternative routes, collision-free layout.
* **One shared state**: Setup and Live Simulation render the *same topology object*; the animation only moves packets along the route produced by the routing engine.
* **Routing**: Dijkstra, Bellman-Ford (negative-cycle detection), A* (consistent heuristic), Floyd-Warshall (all-pairs matrix shown), plus loop-free alternative routes (Yen's algorithm). Explanations, settle order / passes, per-link costs shown.
* **Hop-by-hop packet simulation**: real IPv4/IPv6 headers; per-link transmission, propagation, queueing and waiting delay; seeded packet loss; TTL / Hop Limit expiry; ICMP return paths drawn in the animation; optional out-of-order arrival; unreachable-destination handling; links can be taken down.
* **IPv4**: source and router fragmentation, re-fragmentation of fragments (offsets stay relative to the original payload, MF correct), DF = 0 / DF = 1, ICMP Fragmentation Needed, TTL and checksum recomputed at each router.
* **IPv6**: source-only fragmentation with the Fragment extension header, routers only forward, 1280-byte minimum MTU, optional Path MTU Discovery with ICMPv6 Packet Too Big.
* **Reassembly**: one reassembler for both protocols: out-of-order, duplicates, missing fragments (including a missing final fragment), virtual-clock timeout, ICMP only when the first fragment arrived, IPv6 overlap discard. It cannot report success while any byte range is missing.

### Tabs
* **Header Inspector**: every packet of the run, grouped by sending node; IPv4 fields, or IPv6 base header and Fragment header as separate tables; fragment-specific and changed fields highlighted; decimal/hex/binary; raw bytes; checksum verification; per-packet hop trace.
* **Reassembly**: what the destination did in your run, plus an interactive buffer (choose order, lose fragments, advance the clock).
* **Results**: KPIs, delay breakdown, per-hop chart and table, and an IPv4 vs IPv6 comparison run on the identical network with the differences stated.
* **Quiz**: at most 8 questions per attempt in every mode (single enforcement point); numeric answers computed with the simulator's own functions; a question about your last run when available.
* Settings drawer (gear): theme, text size, reduce motion, optional speech narration.

### Preserved from V5.2
Overview text, team members and references, quiz questions (reworded into the new bank), viva questions, light/dark theme, optional narration, the full V5.2 build under `legacy/`.

## Bugs fixed

### Found in V5.2 (fixed by the new architecture) - details in the audit
1. Inspector, Reassembly and Results were disconnected from the multi-router run ("Run a simulation to see results" after a run).
2. Topology layout: 37 % of networks had overlapping nodes, 70 % drew a link through another node, 48 % had a dead-end router (now 0 / 0 / 0 over 5,600 networks).
3. No per-fragment loss, delay timeline, ICMP path, TTL/checksum changes or reassembly from network data.
4. No way to create an unreachable destination.
5. Fixed Identification value; duplicate router-fragmentation implementations; no negative-cycle detection; engine and DOM code mixed in one file; 108 KB of overridden CSS.

### Found and fixed while building V6 (each caught by a test)
6. Fragment `parentUid` pointed to an unregistered internal copy after router fragmentation (broke the Inspector trace). Regression test added.
7. Quiz could ask about an IPv6 run while in IPv4 mode. Guarded and tested over 80 seeds x 5 modes x 3 runs.
8. Per-hop propagation and queueing were summed over fragments (a 10-fragment hop showed 10x the link latency).
9. "Fragment count" showed what the source sent, not what reached the destination after router re-fragmentation (both now shown).
10. Reassembly reported "nothing missing" when only the final fragment was lost; now reports the open-ended missing tail.
11. Inspector showed only one of "changed" / "fragment field" highlight per row; both now shown.
12. Packet markers piled on top of each other and covered router names; now fan out in lanes and stop short of nodes.
13. Node-count badge clipped at the diagram edge; diagram labels were below a readable size on tablet/phone; the phone layout hid the diagram below the controls.

## Known limitations
See `docs/TEST_REPORT.md`, section "Known limitations and what was not tested".
