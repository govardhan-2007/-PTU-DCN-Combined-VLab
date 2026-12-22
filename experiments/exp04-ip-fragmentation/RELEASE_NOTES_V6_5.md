# DCN Virtual Lab V6.5.0 — Fragment-level multipath and stable network layout

## What changed

### 1. A different route for every fragment of the same datagram
The new Experiment Setup option is **Different route for each fragment (same datagram)**. This is not the same as assigning one route to each datagram.

For every original datagram, the source first fragments the packet according to the path MTU. The simulator then chooses a separate random, loop-free path for each source fragment. A single datagram can therefore travel across different router sequences:

- `D1 / F1`: Source → R1 → R4 → Destination
- `D1 / F2`: Source → R1 → R2 → R3 → R5 → Destination
- `D1 / F3`: Source → R2 → R4 → R7 → Destination

The examples are illustrative; actual paths depend on the generated network and experiment seed. Route alternatives are used without repetition when enough alternatives exist; reuse is only necessary when the topology offers fewer candidate paths than fragments.

All fragments from one datagram retain the same Identification and correct fragment-offset/byte-range relationship. They may arrive in a different order. The destination reassembles them only when all required byte ranges arrive; packet loss can leave reassembly incomplete. IPv4 uses the DF setting as usual. IPv6 fragments only at the source and follows the 1280-byte minimum MTU rule.

### 2. Transmit 1–10 original datagrams
The **Number of original datagrams (1–10)** field is available in both multi-route modes. In fragment-level multipath, every original datagram is independently split, routed, identified and reassembled. The simulation timeline sequences datagram runs so users can inspect each fragment's route clearly.

### 3. Better route visualization
- Experiment Setup includes a per-fragment route assignment table with datagram, fragment, path, hop count and route cost.
- The source stage visibly creates all fragments and shows each fragment's assigned first hop.
- Live Simulation highlights the active fragment's path in cyan; the other assigned fragment paths remain visible in violet.
- Every hop stage retains the route assigned to that particular fragment, so animation and packet inspection stay paired correctly.
- Reassembly and Results remain datagram-aware.

### 4. Fixed router positions when regenerating the network
For a given router count, each router card has a stable position. Pressing **Generate Network** randomizes the link connections and per-link characteristics (MTU, bandwidth, latency, loss and congestion) without moving the routers. Changing the router count creates the matching stable layout for that new count.

## Suggested demonstration setup
1. Set **Routers** to 8.
2. Set **Link MTU** to 1500.
3. Set **Packet size** to 4000 bytes.
4. Choose IPv4 and leave **Don't Fragment (DF)** unchecked (or choose IPv6).
5. Set **Delivery scenario** to **Different route for each fragment (same datagram)**.
6. Set **Number of original datagrams** to 1–10.
7. Press **Start Experiment** and open **Live Simulation**.

For 4000 bytes over a 1500-byte MTU, the source creates three fragments per original datagram. The exact paths depend on the current generated topology and seed.

## Verification
- **59/59 Node unit tests passed.**
- Coverage includes IPv4 and IPv6, 1–10 datagrams, fragment route uniqueness when alternatives exist, deterministic seeds, loop-free live links, contiguous byte coverage, correct shared Identification, out-of-order delivery, packet loss/reassembly failure, and stable node positions across regenerated 2–8 router networks.
- Playwright browser tests were attempted but could not launch because the Playwright Chromium headless-shell executable is not present in this environment. Run `npm run test:browser` locally after installing Playwright and Chromium.
