# DCN Virtual Lab V5.1 — Unified IPv4 / IPv6

## What changed

- IPv4 and IPv6 are now presented as one dual-stack experiment in the main `index.html` application.
- Select the network-layer protocol in **Experiment Setup**. The selection is remembered in the browser and controls the protocol-specific views throughout the experiment.
- Removed the standalone IPv6 lab from the main sidebar navigation. The legacy `ipv6/` pages remain in the archive as a reference/compatibility copy, not as a separate normal workflow.
- Added IPv6-specific information and views to the same Simulation, Packet Header Inspector, Reassembly Laboratory and Results sections used by IPv4.
- Added an IPv6 destination reassembly exercise supporting in-order, out-of-order and missing-middle-fragment delivery, plus a teaching-model timeout.
- Quiz questions now follow the protocol selected in Experiment Setup. Each attempt is capped at 8 questions.
- Kept the existing Aim-before-Theory ordering and the top-positioned sticky sidebar unchanged.

## Protocol behavior in this lab

- **IPv4:** routers may fragment packets when DF = 0. When DF = 1 and the packet exceeds an outgoing MTU, the lab demonstrates the drop and expected ICMP Fragmentation Needed response.
- **IPv6:** the source creates fragments when the packet exceeds the selected Path MTU. Intermediate routers do not fragment. The lab uses a minimum Path MTU of 1280 bytes, a 40-byte base header and an 8-byte Fragment Extension Header in its simplified model.

## Verification

- Automated JavaScript test suites: 29 passed.
- JavaScript syntax checks: passed for `app.js`, `network_simulation.js` and `quiz.js`.
- HTML structure checks: no duplicate IDs; both protocol panels are present in the main setup/simulation/inspector/reassembly/results sections; the main sidebar has no link to the standalone IPv6 pages.
- Full browser navigation could not be verified in this environment because Chromium navigation was blocked by an administrator policy. Please open the extracted project in Chrome or Edge and test IPv4 and IPv6 before publishing.
