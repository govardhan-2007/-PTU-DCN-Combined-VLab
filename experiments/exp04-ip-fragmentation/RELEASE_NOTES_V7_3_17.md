# DCN Virtual Lab V7.3.17

## Visual consistency update

The cinematic fragment walkthrough now separates two visual tasks:

- **Network Journey:** shows the network in the same visual language as the detailed simulator: one active route and the standard alternative links. Per-fragment coloured route overlays are hidden.
- **Fragment Routes:** a dedicated tab displays the independent coloured route for each fragment, alongside the route list and hop counts.

Switching tabs preserves the current animation time, packet markers and camera zoom. The existing packet scheduling, fragment assignments, routing calculations and reassembly logic are unchanged.

## Validation

- JavaScript syntax checks: passed.
- Automated Node tests: 81 passed, 0 failed.
