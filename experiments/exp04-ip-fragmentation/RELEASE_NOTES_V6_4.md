# V6.4: nothing hovers over the simulation, plus a livelier, more useful Live Simulation

## What was hovering, and the fix
- The router / source / destination card floated over the network diagram and covered nodes and packets. It is now a **docked "Node activity" panel under the network**. Nothing is ever drawn over the diagram.
- The floating Voice button (bottom-right) is now a button in the top bar next to Settings; the assistant opens as a panel under the header.

## Simulation logic
- Each hop now reports **link load** (`stage.link`): bandwidth, latency, bytes, packets, how many packets had to wait for the link (store-and-forward serialisation) and the longest wait. The panel shows it for every link, including the final hop.
- **Breakpoints**: pause automatically at fragmentation, a drop or loss, ICMP returning, or delivery.
- **What-if controls** on the simulation page: change the packet size, DF (IPv4) or Path MTU Discovery (IPv6) and the arrival order, and the run restarts instantly with the new values.
- Router processing time, structured router decisions and the time diagram from V6.2/V6.3 are kept.

## Simulation UI
- **Camera follows the packets**: the view eases in on the current hop and out again at the end (turn off in Settings; off on phones and with reduced motion).
- **Motion trails** behind moving packets; a **spinning processing ring** around a router while it works; a pop when a packet arrives at a node.
- Docked panel with a live MTU gauge, TTL change, checksum, processing time, link queue and the forward / fragment / drop verdict; the destination shows the reassembly buffer filling.
- Compact cockpit: controls in one row, what-if controls collapsed, so the network and the panel share the first screen.
- Settings: node activity panel, camera, trails, payload map, pause when hidden, keyboard shortcuts.

## Tests
44 unit tests; browser suites 166 existing + 31 new checks (docked panel, nothing overlaps the diagram, camera, trails, ring, breakpoint, what-if, plus everything from V6.3). On phones the protocol chip is hidden so the new header button does not squeeze the tab bar.


## V6.4.2 final integration notes
- Integrated into the original working folder and retained its legacy build.
- Restored the animated network background and light-mode topology contrast from the working copy.
- Added a university reference video embed to Video & References; the built-in walkthrough remains offline-capable.
- Unit tests in the final integrated package: 46/46 passing (15 November 2026). Browser tests were attempted with system Chromium, but the execution environment blocked local navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); run them on a normal local machine.


## V6.4.3 — Random multi-route delivery
- New Experiment Setup scenario: **Random multi-route delivery**.
- Choose **1–10 datagrams**. Every datagram receives a seeded-randomly selected valid loop-free route. Available routes are assigned without replacement first, then reused when the topology has fewer distinct alternatives than the requested count.
- Live Simulation shows the assigned route for each datagram in a sequential learning timeline.
- Header Inspector identifies datagram groups and compares packet headers against the correct datagram's original packet.
- Reassembly can switch between datagrams, with a separate practice buffer and guided scenario for each one.
- Results reports route, delivery outcome, fragments received and completion delay for every datagram.
- Unit tests: **52/52 passed**. Browser tests remain to be run locally because this environment blocks Chromium navigation.
