# V5.0 — Multi-router IPv4 / IPv6 network workspace

## Added
- Shared multi-router workspace inside the existing Experiment setup tab.
- Random connected, branching topologies with 2–8 routers and editable source/destination labels.
- Four routing algorithms: Dijkstra, Bellman–Ford, A* and Floyd–Warshall. All use the same non-negative estimated-delay link cost.
- Per-link bandwidth, latency, packet-loss probability, congestion and MTU properties.
- Route metrics: selected path, hop count, estimated delay, bottleneck MTU and end-to-end link reliability.
- Play, step and reset controls for packet traversal across the selected route.
- Fragment detail rows showing total length, offset and MF/M flag.
- Existing IPv4 fragmentation model integrated with DF behavior; existing IPv6 model integrated with source-only fragmentation and a 1280-byte minimum path MTU.
- Switching IPv4/IPv6 preserves the same nodes, links and non-MTU link conditions; protocol-specific MTU constraints are adjusted.
- Main mixed quizzes and the separate IPv6 mini-site quiz are capped at 8 questions. Mixed quizzes target four questions per protocol.

## Preserved
- Original IPv4 single-router experiment setup, six scenarios, animation, packet inspector, reassembly, results, voice assistant and settings.
- Existing dedicated IPv6 learning pages.

## Testing
- Added automated tests for topology connectivity, router-count bounds, routing algorithms, protocol switching, fragmentation rules, reliability calculation and the quiz question cap.
- Browser smoke tests were attempted, but this runtime's Chromium navigation is blocked by an administrator policy; the bundled browser smoke scripts therefore remain unverified in this environment.
## V5.0.1 layout refinement
- Added protocol-appropriate Aim text before Theory on the main dual-stack theory section and the dedicated IPv6 theory page.
- Confirmed the sidebar remains sticky at the top of the viewport and retained its existing navigation and controls.
- Adjusted the page-title accent selector so the Theory heading keeps its underline below the new Aim card.
