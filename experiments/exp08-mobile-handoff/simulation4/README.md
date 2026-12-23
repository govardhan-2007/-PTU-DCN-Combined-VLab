# Illustrated Mobile IPv4 handoff

A fresh Simulation 4 with a cream lesson layout, isometric network scene, ten guided steps, pan/zoom, replay and pause. Open `index.html` through the site's local HTTP server. `assets.html` previews and downloads the 11 individual SVG assets.

The visual references are Well Kept Secrets' city and Wi-Fi lesson screenshots. Inspection of its public client revealed SVG layers and requestAnimationFrame animation. This implementation uses that same general drawing technique, with independently authored vector artwork and animation code; it does not include the reference site's scripts or course material.

`assets.js` holds editable SVG sources. Individual drawings are in `assets/`. `lab.js` controls the lesson and motion. `lab.css` controls the responsive page. All assets are local; this lab has no external runtime dependency.

The lesson models basic Mobile IPv4 with a foreign-agent CoA. The original IPv4 header stays inside an added outer IPv4 header during tunnelling. The capsule is a visual metaphor. Timing, topology and radio coverage are illustrative, not a measured network model. Registration authentication and link-layer details are omitted from the visual sequence.

Controls: drag to pan, wheel to zoom, Fit to reset, arrow keys to change steps, R to replay, Space to pause with page focus. Reduced-motion preference starts the animation paused.
