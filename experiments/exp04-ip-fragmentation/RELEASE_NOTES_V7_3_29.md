# DCN V-Lab V7.3.29 — Experiment Setup visual cleanup

- Made the four configuration accordions compact, with Protocol open by default and the other sections collapsed.
- Reduced Quick Scenarios to three presets; out-of-order delivery remains available in Reassembly.
- Simplified the fragmentation preview to the key packet size, path MTU and fragment count values, with fragment-size details expandable.
- Reworked Selected Route into a compact path and metric summary.
- Moved hop-by-hop route costs, alternative routes, algorithm details and route assignments into expandable analysis sections.
- Replaced the wide link table with compact link cards and expandable per-link editors; all existing fields and edit callbacks are retained.
- Kept the network graph renderer and topology visualization unchanged.
- No routing, fragmentation, packet, topology or simulation logic changed.
