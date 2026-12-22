# DCN V-Lab · Version 7.3.4 — Live Simulation Organization

This release updates **only the Live Simulation page layout** and fixes two existing network canvas usability glitches. It is built on V7.3.3, preserving the reorganized Results page and animated background.

## What changed

- The network diagram now spans the entire content width. The previous narrow 380 px right sidebar no longer leaves an empty column beside the diagram.
- Controls, status, diagram, route stepper, live observations, and header/timing information are displayed in a consistent reading order.
- Live explanation, current-node packets, and the event log appear in three balanced cards below the diagram (2+1 columns on tablets; stacked on phones).
- Empty packet and log cards now explain what will appear when the simulation starts, rather than looking broken.
- The packet map and experiment chips are easier to read.
- The simulation introduction is shorter, especially on mobile screens.
- **Link inspection fixed**: clicking an MTU label or network link now keeps its details popover open.
- **Page scrolling fixed**: ordinary mouse-wheel scrolling over the simulation no longer accidentally zooms the network. Use the +/−/fit buttons or Ctrl/Cmd + wheel to zoom. Setup's original scroll behavior is unchanged.
- The follow-camera effect is **off by default** so students can see the whole route throughout playback. It remains available in Settings. Existing saved preferences are respected.
- Header inspector preview and time diagram now each use the full width to remove the large empty area under the short header card.
- Full width and card layout adapt to mobile and tablet screen sizes.

No networking algorithms, calculations, existing controls or other lab sections have been removed or altered.

## Open
Unzip the archive, then open `DCN_Virtual_Lab_Final/index.html` in Chrome or Edge. No server or third-party dependencies required.
