# DCN V-Lab V7.3.38 — Walkthrough completion and page heading

- Replaced the short 8-scene walkthrough with a 10-scene guided explanation:
  1. Original IPv4 datagram
  2. Link MTU comparison
  3. DF flag and ICMP Fragmentation Needed behavior
  4. Fragment sizing with a worked 4,000-byte example
  5. Identification, fragment offset and MF fields
  6. Hop-by-hop forwarding, TTL and header checksum
  7. Destination reassembly, including out-of-order arrival
  8. Missing-fragment timeout behavior
  9. IPv6 fragmentation and ICMPv6 Packet Too Big
  10. Key takeaways
- Corrected the example fragment sizes and offsets: payloads 1480, 1480 and 1020 bytes; total fragment sizes 1500, 1500 and 1040 bytes; offsets 0, 185 and 370.
- Renamed the page heading from “Learning Resources” to “Lab Guide & References” with a more useful subtitle.
- Kept the two-column walkthrough and reserved project demonstration video space.
- Removed the stale, unrelated YouTube URL from the page configuration.
- No simulation, routing, fragmentation engine, or reassembly logic changed.
