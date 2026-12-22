# V6.3: simulation, inspector, reassembly, quiz, voice assistant, video and references

Builds on V6.2 (router activity card, payload map, colour-coded fragments).

## Live Simulation (major upgrade)
- **Packet header now**: the real header (32-bit grid) of the packet in flight, updated at every stage. Fields a router changed are amber and tagged with the change (TTL 63 → 62, checksum recomputed, MF, offset). Click any packet, tray chip, or time-diagram line to inspect it.
- **Time diagram (ladder diagram)**: one lifeline per node, time downwards, one coloured line per packet and link. It draws itself in step with the animation. Pink blocks are router processing, ✂ marks fragmentation, dashed amber is ICMP, ✕ is loss or drop. The "now" line follows the simulated time.
- Live counters: packets, bytes on the wire, header overhead.
- Earlier V6.2 features kept: router/source/destination cards with MTU gauge, payload map, journey bar with link MTUs, Back and jump to any stage, shortcuts, router processing time.

## Header Inspector (rebuilt)
- Coloured fragment cards on the left; real 32-bit grid on the right (IPv4 header; IPv6 base header plus the Fragment extension header). Purple = fragmentation fields, amber = changed against the packet you compare with.
- Click a field for an explanation (decimal, hex, binary); raw bytes in hex with the selected field's bytes highlighted; checksum verification; the old field tables are still under "All fields as a table".

## Reassembly lab: 11 scenarios (IPv4 and IPv6)
Perfect delivery, reverse order, shuffled, lost middle, lost first (no ICMP), lost last (length unknown), two lost, duplicate, overlapping fragment (IPv6 discards, RFC 5722), slow but in time, late after the timeout. Each plays step by step and checks the outcome against what the standard predicts.

## Quiz
Exactly 8 questions every attempt (all modes). Progress dots, A-D option letters, read-aloud button, score ring, richer start page.

## Voice assistant (floating button, key V)
Reads the current page, explains the current simulation step, summarises your result, answers about 30 topics from a built-in knowledge base, and understands commands ("start simulation", "pause", "next", "go to reassembly", "switch to IPv6", "dark mode"). Microphone input where the browser supports it (Chrome, Edge). Voice, speed, pitch and volume settings. Also reads simulation steps aloud when enabled.

## Video & References (new tab 11)
Animated 8-scene walkthrough that works offline (with optional narration); slot for a demonstration video (`window.DCN_CONFIG.videoSrc` or `videoUrl` in `index.html`); experiment write-up, observation table, formula cheat-sheet, viva questions, glossary, 14 references with links to the RFC Editor.

## Tests
43 unit tests (new: router decisions, processing delay, exactly 8 quiz questions); browser suites: 164 existing + 26 new checks. Three existing browser tests were adjusted for the new 11th tab and longer stage times.
