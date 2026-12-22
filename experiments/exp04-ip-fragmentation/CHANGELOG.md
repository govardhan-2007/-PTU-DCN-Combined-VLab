## V7.3.32 — Live Simulation learning support
- Added expandable objectives, control guide, packet-forwarding explanation and networking glossary.
- Existing graph and simulation logic unchanged.

## V7.3.29 — Experiment Setup visual cleanup
- Compact route summary and alternative-route details; editable link cards; simpler preview and three quick presets.
- Network graph and core simulation logic unchanged.

## V7.3.28 — Simplified Reassembly scenarios
- Reduced the scenario picker to three core cases: perfect delivery, out-of-order delivery and fragment loss.

## V7.3.27 — Simulation sub-navigation placement
- Moved the three-section Simulation switcher to the top of the Reassembly page.

## V7.3.26 — Grouped Simulation navigation
- Consolidated Live Simulation, Header Inspector and Reassembly under one Simulation navigation tab with three in-section tabs.

## V7.3.25 — Theme-aware Live Simulation
- Live Simulation canvas and activity panels now follow the selected light/dark theme.

## V7.3.24 — University banner alignment
- Matched the masthead to the DCN navy/cyan theme and corrected logo/text alignment.

## V7.3.23 — PTU institutional branding
- Added the university emblem, university name, ECE department and DCN lab title in a responsive masthead.
- No simulation logic changed.

## V7.3.22 — Procedure clarity
- Expanded the procedure into seven sequential, readable steps while retaining key protocol-specific instructions.
- No simulation logic changed.

## V7.3.18 — Remove the Overview landing page

- Removed the Overview tab and its introductory landing-page content.
- Aim is now the first navigation tab and the default page on initial load.
- Updated the brand link, reset navigation and former Overview return links to open Aim.
- Preserved the remaining experiment sections and simulation functionality.

## V7.3.17 — Separate network journey and fragment routes

- The cinematic walkthrough opens on a clean Network Journey view that matches the detailed simulator's single active route and standard alternatives.
- Added a dedicated Fragment Routes tab for per-fragment coloured route overlays and the route list.
- Kept route overlays out of the main journey view to avoid visual clutter and conflicting route colours.
- Switching tabs preserves the current playback position and fragment markers.

## V7.3.16 — Consistent route-line treatment

- Fragment route overlays are solid while fragments travel in the synchronized walkthrough.
- Dotted route overlays appear only in the final route-review/reassembly phase.
- Kept the same network topology, router positions, fragment colours and independent route assignments.

## V7.3.15 — Parallel fragment playback by default

- The main Start control now opens and plays the synchronized all-fragments route animation for fragment-multipath scenarios.
- Fragments are shown travelling simultaneously along their independently assigned routes in the visual-only cinematic view.
- Packet timing, bandwidth serialization, latency, loss, route selection, reassembly and results remain sourced from the unchanged simulator calculations.
- Next Hop and Back retain the detailed stage-by-stage teaching mode; Pause, Resume and Restart also control the cinematic playback when it is open.

## V7.3.14 — Synchronized fragment movement

- Fragments travelling across the same link now move together as a coordinated group instead of being staggered one after another.
- The automatic Start/Resume animation still advances through network hops and router processing in order.
- Manual Next Hop remains available as an optional teaching control.
- No routing, fragmentation, packet-loss, reassembly or timing calculations were changed.

## V7.3.13 — Compact Live Simulation canvas

- Capped the Live Simulation topology SVG height responsively so the network occupies less vertical space while retaining its full width and aspect ratio.
- Moved Node Activity into a collapsed-by-default disclosure below the network.
- Preserved the activity panel's existing event, packet tray and event-log element IDs for the simulation renderer.
- Kept the timing diagram disclosure and all network controls.
- No routing, topology generation, packet movement, fragmentation, reassembly or timing calculations were changed.

## V7.3.12 — Collapsible timing diagram

- Moved the timing diagram below the packet header inspection section in Live Simulation.
- The diagram is collapsed by default and expands inline when its summary is clicked.
- Preserved the existing timing-diagram element IDs and renderer hooks so live timing data continues to update.
- Added keyboard-accessible native disclosure behaviour and responsive styling.
- No packet, routing, fragmentation, reassembly, or timing calculations were changed.

## V7.3.11 — Generated network scroll behaviour

- Normal mouse-wheel scrolling over the generated network now scrolls the page instead of zooming the topology.
- Ctrl + mouse-wheel (or Cmd + mouse-wheel on macOS) remains available for cursor-centred zoom.
- The on-canvas +, −, Reset and Fit controls are unchanged.
- No topology layout, routing, packet, or simulation logic was changed.

## V7.3.10 — Full-width Network MTU slider

- Moved the Set all link MTUs control into its own full-width row in the Network section.
- The slider and its explanatory text now use the full available panel width instead of sharing a row with the router-count input.
- Preserved the immediate MTU update behaviour and all existing configuration/simulation logic.

## V7.3.9 — Live packet-size and MTU sliders

- Replaced the original datagram size number input with a 100–9000 byte range slider and live numeric output.
- Replaced the network MTU dropdown with a range slider and live numeric output.
- Moving the MTU slider immediately applies the chosen MTU to every existing link and recomputes the route/simulation; it does not require Generate Network.
- The MTU slider starts at the lowest effective MTU in the current mixed network and enforces the IPv6 minimum of 1280 bytes.
- Kept the existing experiment controls, topology, and simulator logic otherwise unchanged.

## V7.3.8 — Experiment Setup live preview redesign

- Reworked the Experiment Setup workspace with a live fragmentation preview and quick scenario presets.
- Preview responds to the selected protocol, packet size, DF setting, current route and effective path MTU.
- Added quick presets for normal fragmentation, no fragmentation needed, small MTU and out-of-order delivery.
- Preserved existing configuration controls, topology graph, routing algorithm selection and simulation engine.
- Styling is scoped to the Experiment Setup view.

## V7.3.7 — Allow one-router topologies

- Changed the supported router-count range from 2–8 to 1–8 in the Experiment Setup control and validation.
- Updated core topology generation and validation to accept a single intermediate router.
- Added regression coverage for single-router topology generation, layout, route calculation, and IPv4/IPv6 packet delivery.
- Preserved the existing 2–8 router topology generation and behaviour.

## Theory TOC interaction fix

- Removed competing scroll-spy updates that could highlight a neighbouring topic during smooth scrolling.
- Clicking a Theory navigation item now opens and scrolls to that exact section and keeps that same item highlighted.
- Initial highlight follows a valid Theory topic hash, otherwise the first menu item.
- No other application modules or visual layout were changed.

## V7.3.1 Theory layout correction

- Fixed the Theory page content column to use the available page width instead of stopping at a narrow fixed width.
- Added the Fragmentation Explorer to the Theory "On this page" navigation.
- Corrected scroll-spy selection so only the section nearest the reading position is active.
- Added deterministic initial active state, accessible current-location indication, and consistent anchor scrolling.
- Scoped all visual changes to the Theory page; no simulation, packet, reassembly, or other page modules were changed.

# Changelog

## V7.3.1 — Larger Procedure text and simplified header

- Larger, more legible Procedure step cards, numbering, links, and button bar.
- Removed Viva questions directly beneath the Procedure steps.
- Simplified navigation typography and reduced visual clutter while preserving all tabs.
- Added adaptive styles for smaller screens and new regression tests.
- The simulation logic and student workflow remain unchanged.

## V7.3.0 — Packet Inspector experience refinement

- Made the 32-bit header visualizer the default Packet Header Inspector view.
- Reframed the inspector around selecting a real packet and understanding its header.
- Kept the Wireshark-style three-pane interface as an optional advanced analysis view.
- Kept the field table as an optional technical view.
- Preserved existing packet decoding, comparison, byte mapping, and simulation data paths.

## V7.1.0 — Visual quality and responsive polish

- Refined the Overview hero with a richer gradient treatment, clearer typography, a shorter description and more concise feature summaries.
- Improved responsive spacing and layout for the Overview and feature cards.
- Added consistent interaction polish for cards, buttons and form controls.
- Improved visual separation and hierarchy while preserving the existing simulation UI and application structure.
- Added reduced-motion handling for users who prefer less animation.
- Preserved the existing networking engine and its tested behaviour; no protocol algorithm was silently replaced.
- Corrected the package version metadata to `7.1.0`.

### Validation

- Node test suite: 65 tests passed, 0 failed.
- Browser-based visual testing has not yet been run for this release.
