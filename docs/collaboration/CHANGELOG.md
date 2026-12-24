# Bunyan: changelog

One entry for each pull request, newest first. Say who made it and what was not tested.
**Pending** means written but not live. An entry moves to **Published** only after the live site has been checked.
The full reasoning goes in `.claude/PROGRESS.md`; earlier history is there and in [HANDOVER.md](HANDOVER.md), section 8.

## Pending

- **Documents (#298), by Claude:** the shared collaboration documents in `docs/collaboration/`, and new working rules in `AGENTS.md`. Reviewed by ChatGPT.

## Published

### 4.04 · 24 December 2026 · #301

- **Built, merged and published by:** Claude.
- **For the person using it:** the Arabic library heading reads correctly; exercises start higher and Reset sits beside the heading; searching "strength" no longer finds most of the library.
- **Not tested:** a real iPhone. **Left over:** the page's redesign, #294.

### 4.03 · 24 December 2026 · #300 (with 4.02, #299)

- **Built, merged and published by:** Claude.
- **For the person using it:** no broken pictures without internet; photos already seen stay after an update; Coach and Progress always agree on the goal weight.
- **Underneath:** pictures have a cache of their own; an update deletes older releases only; the photo library is fixed to one version.
- **Tested:** nine GitHub checks; updates from 4.01 with 40 workouts, then no internet; the live files compared with `main`. **Not tested:** a real iPhone.

### 4.01 · 24 December 2026 · #290

- **Built by:** ChatGPT. **Reviewed, merged and published by:** Claude.
- **For the person using it:** browse exercises by kind (strength, mobility, cardio and more); find those that work a muscle as primary, secondary or either; reset filters; Back keeps the filters; try again if the library did not load.
- **Underneath:** one shared library download; one-time log repairs wait for the full library.
- **Saved data:** no change to schema, keys or IDs.
- **Tested:** nine GitHub checks; an update from 3.93 with 40 workouts, and back again, in Chromium; failed library download and retry; the live files compared with `main`.
- **Not tested:** a real iPhone.
- **Left over:** #291 and #292.

### 3.93 · 24 December 2026 · #288

- **Built by:** Claude.
- The favourite heart: a dim outline, red when kept, with one smooth beat. A starred card no longer jumps to the top.

### Documents

| Date | Change | By |
|---|---|---|
| 24 Dec 2026 | First handover and `AGENTS.md` (#289), replaced by #298 once it is merged | Claude |
