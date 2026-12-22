# V7.3.3 — Organised Results Dashboard

Changes are scoped to the **Results** page. All underlying simulation and network calculations remain unchanged.

- Reorganised the Results page into four clearly numbered sections: Summary, Route & timing, Hop-by-hop network analysis, and IPv4 vs IPv6.
- Put the eight most useful measurements first in a balanced 4-column layout; kept the other 14 (or more, for multipath) metrics in an accessible expandable panel with logical subgroups. No metric was deleted.
- Gave router, link, and per-hop tables full page width to prevent the narrow/clipped columns shown in the reference screenshots. Tables scroll within their own card on small screens.
- Fixed a display issue where Router Statistics incorrectly showed no routers because it filtered `node.kind`, while topology nodes use `node.type`. The simulator is untouched.
- Replaced the overflowing inline delay legend with a responsive legend that wraps correctly.
- Improved spacing, headings, typographic hierarchy, and small-screen layouts; preserved animated site background.
- Empty Results now display a clear no-results state without empty analysis cards.

## Run
Extract the ZIP and open `DCN_Virtual_Lab_Final/index.html` with a modern browser. On **Results**, expand **View all technical measurements** for every advanced metric.

## Validation
- Node unit suite: 68/68 passing.
- Dedicated Chromium layout smoke check (document/scripts loaded inline due to navigation policy): 1440 px desktop and 390 px mobile, 22/22 KPI cards retained, 5 router and 9 link rows rendered, no JavaScript page errors and no body-level horizontal overflow.
