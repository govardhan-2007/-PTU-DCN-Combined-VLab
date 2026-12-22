# Test report - DCN Virtual Lab V6.1

Run on 2026-11-09 in the build environment: Node v22, Python 3.12 with Playwright, **Chromium only**. Every number below comes from the command output pasted at the end; nothing is estimated.

## Summary

| Suite | Command | Result |
|---|---|---|
| Core unit + integration (Node) | `node --test tests/*.test.js` | **37 passed, 0 failed** of 37 |
| Browser (Chromium via Playwright) | `python3 tests/browser_test.py` | **164 passed, 0 failed of 164** |
| Archived V5.2 suites (in `legacy/`, unchanged) | `node --test legacy/tests/<file>` each | 33 passed, 0 failed (1+6+9+1+4+8+4) |
| Over HTTP from a sub-folder (GitHub Pages layout) | ad-hoc Playwright script | 20 requests, 0 with status >= 400, 0 JavaScript errors, no external URLs in the code |

## The 18 required scenarios

| # | Scenario | Where it is tested |
|---|---|---|
| 1-3 | Two, four, eight-router topologies | core: "topologies with 2, 4 and 8 routers..." (450 networks, both orientations); browser: "2 / 4 / 8 routers: Setup, Live Simulation and the state show exactly the same nodes and links" |
| 4 | Different topologies | core: "same seed gives the same network; different seeds give different networks"; layout test over 450 networks |
| 5 | All four routing algorithms | core: "all four algorithms return the same optimal cost" (7 sizes x 60 networks x 4 packet sizes); A* consistency; browser: algorithm selection |
| 6 | Alternative routes | core: "alternative routes are the true next-cheapest loop-free paths (checked against exhaustive search)"; "taking a link of the best route down re-routes" |
| 7 | Unreachable destination | core: "unreachable destination..." (all 4 algorithms, both protocols); browser: destination links taken down through the UI, Results say "No route" |
| 8 | IPv4 DF = 0 | core: "IPv4 DF = 0 fragmentation at the source and again at a router..."; browser: log shows source fragmentation and re-fragmentation |
| 9 | IPv4 DF = 1 | core: DF=1 router drop with ICMP Type 3 Code 4 and next-hop MTU; DF=1 at source; browser: DF drop message + ICMP stage |
| 10 | IPv4 router fragmentation | core: router fragmentation and multi-router re-fragmentation, offsets relative to the original payload; 141 cases identical to the independent V5.2 engine incl. offsets, MF, lengths, checksums and TTL (an earlier ad-hoc run over a wider grid also matched 158/158) |
| 11 | IPv6 source fragmentation | core: "only the source fragments; routers never fragment" over 120 networks; 18 cases identical to the independent V5.2 IPv6 model |
| 12 | IPv6 forwarding through several routers | core: "fragments cross 3+ routers, Hop Limit drops per router"; browser: IPv6 log has no router fragmentation |
| 13 | Out-of-order fragments | core: reversed and shuffled arrival complete correctly (both protocols); browser: reversed delivery in Reassembly completes |
| 14 | Missing fragments | core: every single missing fragment (both protocols) never completes, reports holes, times out, ICMP only if the first fragment arrived; 300-seed network-loss test; browser: lose a fragment, status stays "waiting", +5 s does not time out the 15 s timer, timeout reports FAILED |
| 15 | Packet loss | core: 0 % never loses (100 seeds), 99 % mostly loses, reproducible per seed; browser: loss produces a failed reassembly on Reassembly and Results |
| 16 | Successful reassembly | core: byte-exact coverage, one Identification, sizes; browser: "Deliver all" completes |
| 17 | Failed reassembly | core and browser as in 14 and 15 |
| 18 | Maximum eight quiz questions | core: every mode (ipv4, ipv6, mixed, invalid, undefined) x 3 runs x 80 seeds returns 6-8 questions; browser: all four UI modes answered end to end, 8 questions each |

Also covered: input validation (routers 1 and 9, bad addresses, packet size, MTU ranges), IPv6 1280-byte minimum, Path MTU Discovery rounds, TTL / Hop Limit expiry (both protocols), header checksum validity of **every** simulated IPv4 packet, exact additivity of the delay components (250 random runs), complete packet lineage, reassembler rules (duplicates, conflicting final fragment, non-multiple-of-8, IPv6 overlap discard, IPv4 overlap merge), header field descriptions, 15 IPv4 fields in the Inspector, Floyd-Warshall matrix.

## Browser coverage
V6.1 additions: Theory explorer (numbers equal the fragmentation engine, follows the protocol), contents sidebar, formula layout, Overview preview = shared network, progress and tab ticks (incl. persistence), Results verdict banner, side-by-side Setup layout, accordion error auto-open, simulation cockpit fits one screen.
Page load, navigation order and "Aim before Theory", sticky navigation not overlapping content (all 10 tabs), protocol selection and persistence after reload, network generation for 2/4/8 routers, same nodes/links in Setup, Live Simulation and state, highlighted route equals the routing engine's route, packet markers stay on the routed link and move, all six simulation controls, **no duplicate animation loops** (rapid Restart clicks and Pause/Resume cycling: at most one frame scheduled), no DOM growth after 28 restarts and 25 protocol switches, no extra window/document listeners, Header Inspector (IPv4 and IPv6), interactive reassembly, Results values equal the run statistics, IPv4/IPv6 comparison, quiz, settings drawer, and responsive layouts at 1440, 1024, 768 and 390 px (no horizontal overflow on any of the 10 tabs, all 10 nodes of an 8-router network visible, inside the diagram, not overlapping, labels at least 9.5 px on screen).

## Measurements made during development (ad-hoc scripts, not part of the committed suite)
* Old V5.2 generator over 10,500 networks: 37 % overlapping nodes, 70 % links through another node, 48 % dead-end routers.
* New generator over 5,600 networks (11,200 layouts): 0 invalid, 0 without an alternative route, 0 node overlaps, 0 links through a node, 0 label collisions, minimum router degree 2. (The same properties are asserted on 450 networks in the committed suite.)

## Known limitations and what was not tested
* **Only Chromium was tested.** Firefox and WebKit/Safari are not installed in the build environment, so cross-browser behaviour is untested. The code uses plain scripts, SVG, CSS variables and ResizeObserver, which current Firefox and Safari support, but this is not verified.
* Mobile was tested by viewport emulation in Chromium, not on physical phones or tablets. Screen-reader use was not tested (semantic landmarks, labels and `aria-live` regions are present).
* **Source and destination are fixed end points** (name and address are editable; you cannot pick a router as the source or destination).
* The network is generated randomly; individual links can be edited or taken down, but links cannot be added or removed manually (generate a new network instead).
* One packet flow per run; no TCP, retransmission, jumbo packets or IP options. IPv4 header is always 20 bytes (IHL 5). Packet size 100-9000 B; at most 256 fragments.
* IPv6 assumes the source already knows the Path MTU unless "Simulate Path MTU Discovery" is ticked; the discovery model sends one probe per round and does not model ICMP rate limiting.
* Congestion is an illustrative queueing formula and loss is an independent per-link probability; they are teaching models, not measurements of real networks.
* The reassembly timeouts (15 s IPv4, 60 s IPv6) use a virtual clock (the Reassembly tab has buttons to advance it).
* The V5.2 voice-recognition assistant and the V5.2 settings tab (sidebar modes, accent colours) are not ported; speech narration, theme, text size and reduced motion are. The demo video file is not included (placeholder section in Overview).
* You mentioned a screenshot of the V5.2 Live Simulation; none was attached to the message, so I captured the V5.2 page myself for the audit.

## Raw output

### Core suite
```
ok | topologies with 2, 4 and 8 routers are valid, connected, collision-free and have an alternative route
ok | router count outside 2-8 is rejected; invalid network parameters are rejected
ok | same seed gives the same network; different seeds give different networks
ok | validate() catches isolated nodes, duplicate links and out-of-range link values; IPv6 minimum MTU is enforced non-destructively
ok | all four algorithms return the same optimal cost and a valid path on every router count
ok | A* heuristic is consistent (so A* is exact) and Bellman-Ford detects a negative cycle
ok | alternative routes are the true next-cheapest loop-free paths (checked against exhaustive search)
ok | taking a link of the best route down re-routes over an alternative (or reports unreachable)
ok | unreachable destination: every algorithm reports no route and the simulator never sends
ok | IPv4 DF = 0 fragmentation at the source and again at a router; delivered and reassembled byte-exact
ok | IPv4 re-fragmentation at several routers keeps offsets relative to the original payload
ok | IPv4 DF = 1: fits first link but not a later one -> dropped at that router, ICMP Type 3 Code 4 returns to the source
ok | IPv4 DF = 1 and datagram larger than the first link: the source refuses to send
ok | IPv4: every packet in a run has a valid header checksum, TTL falls by one per router, and checksum changes with TTL
ok | TTL / Hop Limit expiry drops the packet and returns ICMP Time Exceeded
ok | IPv6: only the source fragments; routers never fragment; fragments are forwarded through every router
ok | IPv6 fragments cross 3+ routers, Hop Limit drops per router, Fragment header fields are correct
ok | IPv6 never uses a link MTU below 1280, and the lab says so
ok | IPv6 Path MTU Discovery: oversize probe is dropped by a router, Packet Too Big returns, source then fragments for the learned MTU
ok | IPv6 router forwarding unit: Packet Too Big instead of fragmenting
ok | out-of-order arrival: reversed and shuffled delivery still reassembles correctly (IPv4 and IPv6)
ok | missing fragments: the destination never reports success; reassembly times out; ICMP only if the first fragment arrived
ok | packet loss: 0 % never loses, very high loss usually delivers nothing, loss is reproducible per seed
ok | an unfragmented packet that is lost is reported as lost (nothing to reassemble)
ok | simulated delay components add up exactly to the total delay (many random runs)
ok | stats describe the real run: protocol, sizes, overhead, hops, routers, route, algorithm
ok | reassembler rules: duplicates, wrong Identification, non-multiple-of-8, conflicting final, IPv6 overlap discard, IPv4 overlap merge
ok | header field description: IPv4 has all required fields; IPv6 shows base header and Fragment header separately; changed fields are detected
ok | simulator validates its inputs instead of crashing
ok | IPv4 fragment limits: MTU too small and too many fragments are reported, not looped over
ok | oracle: IPv4 router fragmentation equals the legacy V5.2 engine (offsets, MF, lengths, checksums, TTL)
ok | oracle: IPv6 source fragmentation equals the legacy IPv6 model
ok | quiz: every mode returns at most 8 questions (6-8 typical), all well-formed, with a single correct option
ok | quiz numeric answers equal the simulator engine (IPv4 and IPv6), and both question types and areas are covered
ok | every packet's parent chain resolves inside the run (lineage is complete) for IPv4 and IPv6, with and without router fragmentation
ok | Floyd-Warshall exposes the all-pairs matrix (symmetric, zero diagonal, source-destination equals the route cost); other algorithms report how they searched
ok | every hop stage explains the link conditions (bandwidth, latency, transmission, propagation, queueing) as simulated values
```

### Browser suite
```
PASS page loads with the correct title
PASS top navigation has the exact required order
PASS Aim is a separate nav item immediately before Theory
PASS navigation is a horizontal bar at the top (no sidebar)
PASS nav is sticky: still visible after scrolling a long page
PASS clicking Overview opens its own section and marks the tab current
PASS Overview: content does not sit under the navigation
PASS clicking Experiment Setup opens its own section and marks the tab current
PASS Experiment Setup: content does not sit under the navigation
PASS clicking Aim opens its own section and marks the tab current
PASS Aim: content does not sit under the navigation
PASS clicking Theory opens its own section and marks the tab current
PASS Theory: content does not sit under the navigation
PASS clicking Procedure opens its own section and marks the tab current
PASS Procedure: content does not sit under the navigation
PASS clicking Live Simulation opens its own section and marks the tab current
PASS Live Simulation: content does not sit under the navigation
PASS clicking Header Inspector opens its own section and marks the tab current
PASS Header Inspector: content does not sit under the navigation
PASS clicking Reassembly opens its own section and marks the tab current
PASS Reassembly: content does not sit under the navigation
PASS clicking Results opens its own section and marks the tab current
PASS Results: content does not sit under the navigation
PASS clicking Quiz opens its own section and marks the tab current
PASS Quiz: content does not sit under the navigation
PASS hash navigation and reload keep the section
PASS Aim section shows Aim content before Theory section in the DOM
PASS selecting IPv6 updates shared state and chip
PASS Aim text follows the protocol (IPv6 wording visible, IPv4 hidden)
PASS Theory/Procedure follow the protocol
PASS Header Inspector shows IPv6 base + Fragment extension headers
PASS protocol persists across reload
PASS IPv6 pre-fills IPv6 addresses
PASS switching back to IPv4 restores IPv4 addresses and hides DF-less wording
PASS 2 routers: Setup, Live Simulation and the state show exactly the same nodes and links
PASS 2 routers: highlighted route in the live graph equals the routing engine route
PASS 4 routers: Setup, Live Simulation and the state show exactly the same nodes and links
PASS 4 routers: highlighted route in the live graph equals the routing engine route
PASS 8 routers: Setup, Live Simulation and the state show exactly the same nodes and links
PASS 8 routers: highlighted route in the live graph equals the routing engine route
PASS router count 1 is rejected with a message and Start disabled
PASS router count 9 is rejected
PASS valid router count clears the error and re-enables the buttons
PASS an error inside a collapsed step opens it and flags it
PASS invalid packet size is rejected
PASS invalid IPv4 address is rejected
PASS Routing step is collapsed by default and opens on click
PASS algorithm selection changes the explanation text (all four)
PASS Floyd-Warshall shows its all-pairs matrix (one row per node)
PASS Dijkstra shows the order in which nodes were settled
PASS initial state: idle, Start enabled, Pause/Resume disabled
PASS Start: playing, the source shows the packets it created (fragments) before they move
PASS packet markers stay on the routed link while moving (within the lane offset)
PASS packet markers actually move over time
PASS Pause: paused and the animation loop is stopped
PASS Pause really freezes the clock
PASS Resume: playing again
PASS Next Hop while paused finishes exactly the current stage and stays paused
PASS Next Hop at a stage boundary plays exactly one more stage then pauses
PASS Reset restores the initial state (idle, no markers, clock 0, hop 0)
PASS Reset: source node is the highlighted current node and no packets are drawn
PASS rapid Restart clicks never leave more than one animation frame scheduled
PASS Pause/Resume cycling keeps a single loop
PASS simulation runs to completion at 3x speed
PASS finished: Start/Pause/Resume/Next disabled, Reset/Restart enabled
PASS finished: no animation frame is scheduled any more
PASS current hop equals total hops at the end
PASS Restart after finishing plays again
PASS IPv4 DF=0: log shows source fragmentation and router re-fragmentation
PASS IPv4 DF=1: simulation ends with the DF drop message and an ICMP marker stage
PASS IPv6: fragmentation happens only at the source; no router fragments
PASS IPv6: every router forwards without fragmenting ("never fragment" message)
PASS Inspector lists every packet and fragment of the run
PASS selecting another fragment changes the displayed header
PASS IPv6 Inspector: fragment-specific rows are highlighted and explained
PASS format switch hides hex/binary columns
PASS IPv4 Inspector: has all 15 IPv4 fields incl. checksum and fragment fields
PASS IPv4 Inspector: changed fields vs parent are highlighted
PASS IPv4 Inspector: header checksum verifies
PASS Reassembly shows the simulation result and arrival table
PASS interactive: delivering all fragments completes reassembly
PASS interactive: reversed (out-of-order) delivery also completes
PASS missing fragment: status stays "waiting", never complete, holes reported
PASS +5 s is not enough to time out the 15 s timer
PASS advance to timeout: buffer timed out and reassembly reported as FAILED
PASS network loss can produce a failed reassembly in the real simulation
PASS Reassembly page reports FAILED with missing byte ranges
PASS Results page agrees: "Reassembly failed"
PASS Results: KPIs equal the run statistics (fragments, algorithm, hops, routers, size)
PASS Results: total delay shown equals simulated total
PASS Results: IPv4 and IPv6 comparison on the same network with the differences stated
PASS Results: charts are drawn
PASS Results: simulated values are labelled as simulated
PASS Run again draws a new random seed
PASS taking the destination links down: UI reports no route
PASS unreachable: Live Simulation explains it and finishes without sending
PASS unreachable: Results say "No route"
PASS quiz (selected, ipv4): 8 questions (<= 8), all answered, summary shown
PASS quiz (selected, ipv4): summary shows score, per-area table and explanations
PASS quiz (selected, ipv6): 8 questions (<= 8), all answered, summary shown
PASS quiz (selected, ipv6): summary shows score, per-area table and explanations
PASS quiz (mixed, ipv4): 8 questions (<= 8), all answered, summary shown
PASS quiz (mixed, ipv4): summary shows score, per-area table and explanations
PASS quiz (mixed, ipv6): 8 questions (<= 8), all answered, summary shown
PASS quiz (mixed, ipv6): summary shows score, per-area table and explanations
PASS answering shows right/wrong marking and an explanation
PASS theme toggle switches to dark
PASS settings drawer opens and Escape closes it
PASS drawer closed after Escape
PASS reduce motion applies
PASS Theory explorer (IPv4 4000 B / MTU 1500) shows the same numbers as the fragmentation engine
PASS Theory explorer draws one bar per fragment plus the original
PASS Theory explorer follows the protocol (IPv6: Fragment header, MTU slider min 1280)
PASS explorer: packet smaller than MTU says no fragmentation is needed
PASS Theory contents sidebar: clicking a topic opens it
PASS Theory formulas keep their line breaks
PASS Theory reading width is limited (no 150-character lines)
PASS Overview preview shows the same network as the shared state
PASS Overview preview highlights the engine route
PASS Overview shows a progress checklist with a Continue action
PASS fresh visitor: no step is done and the button says Start
PASS finishing the simulation ticks the step and the Live Simulation tab
PASS the Continue button points to the next unfinished step
PASS progress persists after reload
PASS Results verdict banner states Delivered with hops and delay
PASS Results banner turns red when the packet is not delivered
PASS link-table status checkboxes are normal size
PASS Setup: configuration column and graph are side by side on desktop
PASS Setup: accordion summaries show current values
PASS Live Simulation cockpit: controls, whole diagram and explanation panel fit one 1440x900 screen
PASS no DOM growth in the diagram after 28 restarts and 25 protocol switches
PASS no packet markers or log rows accumulate across restarts
PASS no window/document listeners are added by repeated use (no duplicate listeners)
PASS no animation frame left scheduled after finishing
PASS no JavaScript errors or console warnings during all of the above
PASS desktop 1440px: no horizontal page overflow on any of the 10 tabs
PASS desktop 1440px: navigation bar stays one row (height 61px)
PASS desktop 1440px setup: all 10 nodes visible, inside the diagram, no overlaps (horizontal, label font 13.5px)
PASS desktop 1440px simulation: all 10 nodes visible, inside the diagram, no overlaps (horizontal, label font 14.2px)
PASS desktop 1440px: results charts and tables fit
PASS desktop 1440px: no JavaScript errors
PASS laptop/tablet landscape 1024px: no horizontal page overflow on any of the 10 tabs
PASS laptop/tablet landscape 1024px: navigation bar stays one row (height 61px)
PASS laptop/tablet landscape 1024px: nav scrolls horizontally and the active tab is reachable
PASS laptop/tablet landscape 1024px setup: all 10 nodes visible, inside the diagram, no overlaps (horizontal, label font 12.9px)
PASS laptop/tablet landscape 1024px simulation: all 10 nodes visible, inside the diagram, no overlaps (horizontal, label font 13.5px)
PASS laptop/tablet landscape 1024px: results charts and tables fit
PASS laptop/tablet landscape 1024px: no JavaScript errors
PASS tablet 768px: no horizontal page overflow on any of the 10 tabs
PASS tablet 768px: navigation bar stays one row (height 61px)
PASS tablet 768px: nav scrolls horizontally and the active tab is reachable
PASS tablet 768px setup: all 10 nodes visible, inside the diagram, no overlaps (horizontal, label font 9.9px)
PASS tablet 768px simulation: all 10 nodes visible, inside the diagram, no overlaps (horizontal, label font 10.2px)
PASS tablet 768px: Setup steps start collapsed so the network is near the top
PASS tablet 768px: results charts and tables fit
PASS tablet 768px: no JavaScript errors
PASS mobile 390px: no horizontal page overflow on any of the 10 tabs
PASS mobile 390px: navigation bar stays one row (height 57px)
PASS mobile 390px: nav scrolls horizontally and the active tab is reachable
PASS mobile 390px setup: all 10 nodes visible, inside the diagram, no overlaps (vertical, label font 9.8px)
PASS mobile 390px simulation: all 10 nodes visible, inside the diagram, no overlaps (vertical, label font 10.5px)
PASS mobile 390px: Setup steps start collapsed so the network is near the top
PASS mobile 390px: results charts and tables fit
PASS mobile 390px: no JavaScript errors

164 passed, 0 failed of 164
```

## V6.6.0 cinematic fragment walkthrough (2026-11-15)

| Check | Result |
|---|---|
| Node unit + integration suite (`npm test`) | **59 passed, 0 failed** |
| JavaScript syntax (`node --check` for every `js/**/*.js`) | **Passed** |
| Browser test script syntax (`python3 -Werror -m py_compile tests/browser_sim_test.py`) | **Passed** |
| HTML IDs | **256 total, 256 unique** |
| Local HTML script/style/link references | **No missing references** |
| Local CSS `url()` assets | **No missing assets** |
| Playwright/Chromium live browser run | **Blocked before page load**: `net::ERR_BLOCKED_BY_ADMINISTRATOR` even when opened via the local HTTP server. The animation and responsive presentation still require a visual check in the user's browser. |

The V6.6 browser script now includes checks for story-mode route rows and fragment markers, replacing the crowded detailed cockpit, playback and pause, destination reassembly markers, bidirectional timeline scrubbing, and restoration of the detailed view. These browser assertions were authored and syntax-checked but could not execute in this environment because Chromium navigation was blocked.
