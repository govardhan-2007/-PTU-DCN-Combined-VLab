# DCN Virtual Lab V6.6.0 — Cinematic fragment multipath walkthrough

## Why this update
The detailed Live Simulation view contains stage controls, event logs, packet inspectors, router activity and the time diagram. That is useful for close analysis, but it makes it difficult to understand the whole fragment-multipath idea at a glance. V6.6 adds a separate presentation view for teaching and demonstrations.

## Watch all fragments
In a fragment-multipath experiment, open **Live Simulation** and click **🎬 Watch all fragments**. The presentation view shows:

1. **Split at the source:** the original datagram(s) appear at the source and are replaced by their fragments.
2. **Parallel route travel:** every fragment marker moves along its complete assigned route at the same time. Each route has its own colour, and the route list spells out the exact sequence of routers and the hop count.
3. **Reassembly at the destination:** the destination is highlighted and the narration explains Identification, fragment offsets and reconstruction. If a fragment did not arrive, the presentation explains why reassembly cannot complete.

The route list is available alongside the network map. For larger experiments (up to 10 original datagrams), the list scrolls while all fragment paths remain represented on the network. In the final scene, each fully delivered fragment group fades into one reconstructed datagram marker at the destination; incomplete groups remain marked as incomplete.

## Playback
- Play / Continue, Pause and Replay
- Playback speed from 0.5× to 2×
- Scrub the timeline in either direction; fragment labels and arrived/lost states reset correctly when rewinding
- **Back to detailed view** returns to the original step-by-step simulation, header panel, event log, router activity and time diagram

The launch button appears when the selected packet size actually produces fragments. This is a separate visualisation layer; it does not replace or alter the underlying simulator stages, routes, packet headers or reassembly calculations.

## Verification
- Existing Node unit suite: **59/59 passed**.
- `node --check` passed for the updated graph and simulation UI scripts.
- HTML ID/reference checks: included in final build validation.
- Chromium browser automation was attempted, but navigation is blocked in this environment (`ERR_BLOCKED_BY_ADMINISTRATOR`). Please open the extracted `index.html` locally and verify the presentation animation in a browser.
