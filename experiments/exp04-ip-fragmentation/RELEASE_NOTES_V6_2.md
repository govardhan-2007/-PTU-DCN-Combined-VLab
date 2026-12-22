# V6.2: Live Simulation upgrade (IPv4 router fragmentation made visible)

Yes: in IPv4 a router fragments a datagram when it is larger than the next link MTU and DF = 0. With DF = 1 it drops the datagram and returns ICMP "Fragmentation Needed". IPv6 routers never fragment (Packet Too Big). The engine already did this; V6.2 makes it visible and adds router processing time.

## Simulation logic
- Router processing time (simulated): 0.05 ms per packet plus 0.03 ms for every fragment a router creates. It is a new part of the delay breakdown (`processing`), included in totals and in the Results chart.
- Every router stage now carries a structured decision (`stage.router`): per packet the action (forward / fragment / drop-df / drop-ttl / drop-too-big), TTL / Hop Limit before and after, the new pieces with their byte ranges, and the processing time. The source stage carries `sourceInfo` (first-link MTU, action, pieces).
- A datagram fragmented by a router is labelled F1, F2, ... (it was "OriginalF1").

## Live Simulation UI
- Router / source / destination activity card: TTL change, header checksum, MTU gauge (packet size against the next-link MTU), and the verdict FORWARD / FRAGMENT / DROP. The destination card shows the reassembly buffer filling by byte position.
- Fragments are colour coded everywhere (canvas, payload map, tray); pieces of a fragment are lighter shades of its colour. Spark burst when a packet is split or dropped.
- Payload map above the network: which bytes of the original payload each packet carries, updated after every stage.
- Journey bar: link MTU on every hop, a scissors mark where fragmentation happened, click any node to jump there.
- Back button, jump to any stage (earlier stages are replayed instantly), keyboard shortcuts Space, left/right arrow, R.
- Node icons and status LEDs, flowing route animation, amber MTU chips where the link is smaller than the packet, stage-kind pill (In transit / Router fragments / Dropped / ICMP returns / Reassembled).
- Settings: show the activity card, show the payload map, pause when the tab is hidden, keyboard shortcuts.
- Performance: no SVG filters inside the canvas (they dropped the animation to about 1 frame/s while anything animated).

## Tests
- tests/sim_router.test.js (new, 5 tests), tests/browser_sim_test.py (new, 12 checks), core test updated for the processing delay, one browser test now waits for the stage to finish instead of a fixed 2.6 s.
- 42 unit tests and 164 + 12 browser checks pass.
