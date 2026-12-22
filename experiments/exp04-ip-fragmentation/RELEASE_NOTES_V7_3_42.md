# V7.3.42 — Header Inspector packet-list scroll fix

- Fixed selecting lower packet cards causing the packet list or page to jump to the top.
- Captures and restores scroll positions for the packet list and all scrollable ancestors.
- Blurs the selected button before rebuilding the list to prevent browser focus scrolling.
- Keeps packet selection and header inspection behavior unchanged.
