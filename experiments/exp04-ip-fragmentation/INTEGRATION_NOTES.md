# Integration notes — DCN Virtual Lab 6.5.0

## Project baseline
The working folder (`ALL work on this folder`) was used as the project baseline. Its `legacy/` directory was retained as supplied.

## Integrated from V6.4
The V6.4 app shell, updated test suite, simulator, topology and quiz engines, simulation graph/animation, header inspector, reassembly scenarios, voice assistant, video/reference modules and their styles were integrated as a matched set.

## Preserved from the working folder
- The legacy application and prior reference material.
- The decorative network background (`css/bgfx.css`, `js/ui/bgfx.js`), loaded independently after the application shell.
- The improved light-mode graph styling.

## Final refinement (15 November 2026)
- The IPv4 visual header now separates DSCP (6 bits) and ECN (2 bits) and shows the reserved, DF and MF flag bits independently.
- Corrected a routing-algorithm typo in the apparatus list (BFS → Floyd-Warshall).

## Validation (15 November 2026)
- Node unit tests: **46/46 passed** (`npm test`).
- JavaScript syntax: all root `js/**/*.js` files passed `node --check`; the two new header-view layout tests verify 32-bit row widths and the IPv4 DSCP/ECN/flag fields.
- HTML structure: 227 unique element IDs, no duplicate IDs, and no missing local script/style references; all 75 app navigation targets resolve to a view or page anchor.
- Local in-page navigation targets and local CSS URL assets were checked; no broken targets/assets were found.
- Browser tests: attempted with the installed system Chromium, but the execution environment blocked both `file://` and localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`. Browser-level checks therefore remain unverified here; run `npm run test:browser` on a normal local machine with Playwright/Chromium.

## Video configuration
The Video & References tab embeds the Universitat Politècnica de València (UPV) lesson on IPv4 segmentation/fragmentation. Replace `window.DCN_CONFIG.videoUrl` in `index.html` with an approved embed URL, or set `videoSrc` to a local file under `assets/videos/`. The offline walkthrough remains available either way.


## Random multi-route delivery (15 November 2026)
- Added a selectable `Random multi-route delivery` experiment scenario with a datagram-count input constrained to 1–10.
- Every datagram is assigned a seeded-randomly shuffled valid loop-free path. The path pool is exhausted before reuse; when there are fewer paths than datagrams, a different available route is preferred over the immediately previous assignment.
- Each datagram is simulated independently with its own packet identifiers, fragments, arrivals, packet lineage and reassembly object. The Live Simulation timeline lays the datagrams out sequentially so each route can be studied clearly.
- The Header Inspector groups packets by datagram and compares fragments with that datagram's original packet. Reassembly offers a datagram picker, and Results reports per-datagram paths, delivery status, fragment arrivals and completion delay.

## Validation (15 November 2026, updated)
- Node unit tests: **52/52 passed** (`npm test`), including the new 1–10 datagram, seeded route selection, route reuse, IPv4/IPv6 isolation and lineage tests.
- JavaScript syntax: all files under `js/` and `tests/` pass `node --check`.
- Browser UI suite: attempted with system Chromium over both `file://` and `http://127.0.0.1`; both navigations were blocked by the environment with `ERR_BLOCKED_BY_ADMINISTRATOR`. Run `npm run test:browser` on a normal local machine with Playwright/Chromium.


## Fragment-level multipath and fixed router layout (15 November 2026)
- Added `fragment-multipath`, where each original datagram is fragmented at the source and **each source fragment receives its own randomly selected loop-free route**. Fragments from the same datagram therefore may follow different router sequences, while retaining their common Identification and correct byte offsets for destination reassembly.
- Added/retained the 1–10 original datagram control for this scenario. Each datagram receives independent packet IDs, packet lineage, fragment assignments, arrivals and reassembly state.
- The Experiment Setup route assignment table now shows Datagram, Fragment, selected path, hop count and cost. Live Simulation highlights the active fragment's route in cyan and the other assigned fragment routes in violet; the source split and destination reassembly are shown as explicit stages.
- Router coordinates are now deterministic based only on router count. Regenerating a network with the same router count changes the randomly generated links and their properties but leaves source, router and destination positions fixed.

## Validation (15 November 2026, V6.5.0)
- Node unit tests: **59/59 passed** (`npm test`), including 1–10 original datagrams for IPv4 and IPv6, per-fragment path independence, byte-range coverage, out-of-order reassembly, packet loss, seed reproducibility, and fixed router coordinates across 2–8 routers.
- JavaScript syntax and static asset/HTML integrity checks are included in the final release pass.
- Browser automation was attempted with `npm run test:browser`, but Playwright could not launch because its Chromium headless-shell executable is not installed in this environment. Browser-level testing remains to be run locally after installing Playwright Chromium.


## V6.6.0 presentation-mode integration
The story-mode visualiser is an optional UI layer in Live Simulation. It reads the current `fragmentAssignments`, packet objects and arrivals from `DCN.State.S.run`; it does not call the routing engine or mutate the run. `Graph.drawRoutes()` adds independently coloured SVG route traces behind the node cards and above the base links. `SimView` owns a separate animation clock and graph instance, so the existing detailed stage player can be paused and resumed independently. The ending fades each delivered fragment group into one reconstructed datagram marker at the destination; missing-fragment groups remain marked as incomplete. Rewinding clears terminal styles and restores the original labels. The close action clears presentation markers and restores the original detailed graph.
