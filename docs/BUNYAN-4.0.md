# BUNYAN 4.0 — development audit and release gates

Started 24 December 2026. Base: main at 206d9a6f22a9ef7194a130a876daabdf3819ed32 (3.93). Development only: `development/bunyan-4.0`. Do not merge, publish, deploy, or change production configuration without owner's explicit sign-off.

## Baseline audit (source and automated suites)

| Area | Existing foundation | Finding / next verified work |
| --- | --- | --- |
| Navigation and UI | Mobile PWA, Training, Coach, Food, Progress, Profile, sheets, gestures, two themes, Arabic/RTL | Library is reached via Training or Coach's Training plan. Verify discoverability, one-handed flows, keyboard/focus and back/scroll restoration at 375–430 px; retain current routes and functionality until replacement UX is approved. |
| Training and logging | Live workout, warm-up, timers, templates, workout instructions, cardio and sports, history | Verify interruption/resume, edit/undo, rest timer, swaps, mixed sessions and split imports with populated fixtures. Keep previously recorded sets and identifiers intact. |
| Exercise discovery | Muscle and equipment filters, favourites, history, search, grid/list and lazy pagination | 979 built-in records across strength, mobility, etc. Movement variety was not directly exposed. Many records have a broad primary muscle and 303 exercise records have no explicit secondary muscles; some are legitimately single-target, others need review. Do not interpret missing data as anatomical certainty. |
| Exercise media | External full photos, cached thumbnails, existing pose fallback and gated mannequin frames | 52 records use generic placeholder icons rather than exercise-specific photos/poses (source audit). Replacing all assets requires deliberate movement-by-movement review. See static media standard below. |
| Coach and programming | Local deterministic modules for fatigue, recovery, progression, adherence, strength, volume, conditions, missed workouts, forecast and safety; optional on-device language model | Verify advice against log evidence, explicit goals, equipment, health constraints and training level; audit conflicting goals, cold start, stale/incomplete logs, recovery, pain and missed sessions. Distinguish estimated model outputs from measured data. Review citations/quality, conservative bounds and explanation before modifying algorithms. No diagnosis, promises, or unsafe nutrition guidance. |
| Data, privacy and offline | IndexedDB sessions and food days; localStorage settings/profile/current workout; stable exercise IDs and export/import; offline service worker | Preserve schema, IDs, history, user exercises, photos, plans, preferences and cache contract. Test populated 3.93 fixture migration, import/export round trip, interrupted update, offline reload, storage fallback, and rollback before releasing. No access to live user data needed. |
| Performance | Lazy Arabic, lazy instructions, paged library, local thumbnails, incremental rendering | Measure cold/warm launch, input latency, memory, long history, cache size and media load on representative iPhone/Android. Library fallback currently locks to EXTRA for the runtime if exercises.json fetch/parse fails; investigate retry and concurrent load behavior in a separate tested increment. Avoid preloading the full future media catalogue or changing service worker strategy without device verification. |
| Architecture and design | Native browser ES modules, no framework; 261 app modules and 1697 imports; design tokens and translation dictionary | Retain layering and existing data contracts; incremental component updates, no whole-screen rewrite; keep both languages, theme, motion and accessibility checks. |

Baseline checks: architecture, design and 1042 engine + 817 coach assertions passed. Browser/device testing is still required; Chromium executable is unavailable in the current workspace. This is a source-level first-pass audit, not a completed device/user testing audit.

## Increment 1 — Exercise discovery

- Added browse-only categories composed with existing search, muscle, equipment, difficulty, favourites and history filters. Uses existing data and explicit patterns, with a restricted name heuristic for jumps/hops; does **not** change the coach's taxonomy or logging behavior.
- 979 built-in entries: Strength 701, Mobility 144 (includes the Stretching class), Isometric 21, Plyometric 33, Conditioning 37, Cardio 19, Sports 18, Classes 6. Other is available for user-created timed items without an assigned training category. These are browse groupings, not clinical classifications.
- Added reset of filters; category is included in pagination and stable favourite order keys. Bodyweight shortcuts reset the category. Reused existing accessible components and translations. Membership sets reduce repeated linear lookups during result ranking.
- Version/cache 4.00/400 on the development branch only. No data or asset migration.
- 1045 engine assertions, 817 coach assertions, architecture and design checks pass. Browser regression still pending: exercise library in both entry points, all categories, combined filters, clear/reset, search, favourite stability, load more, grid/list, bodyweight deep links, picker independence, both themes/languages, and return from exercise detail. Test seeded workout logs and custom exercises.

## Static exercise artwork standard — approved visual direction, review required per exercise

Use the owner's approved realistic Lateral Raise Anatomy Guide reference (24 Dec conversation) for character proportions, anatomy, shorts and lighting. Static exercise illustrations only, no newly built 3D videos or animations. Use the repository's actual `mark.png` artwork, not an AI approximation; apply if needed as an exact brand asset. Do not claim a generated illustration accurately highlights anatomy without checking it.

- One consistent athlete, equipment and neutral background; start/end positions or one still for holds. Clear, non-color-only distinction between primary and secondary targets; use no highlight on unrelated regions. Avoid labeling muscle stabilizers as primary movers.
- For each exercise, review exact exercise variant, equipment, positions, joint alignment, range, primary and secondary muscle groups with a qualified reviewer; record reviewer, source/reference, date, image version and approval status against stable exercise ID.
- Store compact local WebP detail art and separately sized thumbnails. Keep existing media as fallback until replacement passes review; never overwrite personal exercise photos. Preserve offline behavior, lazy loading, and missing image handling. Test image association by exercise ID; do not substitute another movement's artwork.
- Initial six queued for review: Incline Dumbbell Press (chest, shoulders, triceps); Pullups (back, biceps); Pushups (chest, shoulders, triceps); Bodyweight Squat (quads, glutes, hamstrings); 3/4 Sit-Up (core); Single-Leg Calf Raise (calves). These broad groups are the starting library records, not a final anatomical review. Use real exercise evidence to refine or correct them before art approval. No artwork has been replaced in this increment.

## Next increments and acceptance

1. Verify library filter interactions in real browser/mobile, then add primary/secondary muscle discovery options and audit missing/inaccurate taxonomy and exercise duplicates/aliases. Protect stored IDs and names.
2. Produce and review six pilot still illustrations, implement a reviewed-only asset lookup, compare size/latency, verify fallback and official mark; expand by movement family in approved batches.
3. Map core UX flows (onboarding, today's workout, coach recommendation, exercise detail, create/edit program, nutrition, progress, settings). Approve a visual direction before broad screen redesign. Verify bilingual, accessibility, motion and responsive behavior.
4. Extend coach evaluation fixtures (goal/level/gear, inconsistent history, readiness and recovery, constraints and pain, alternatives, progression, missed sessions, nutrition safety). Evidence-based changes only, separately documented and tested; keep deterministic calculations authoritative.
5. Profile boot, scroll, render and storage with representative long logs and weak network; fix measured bottlenecks. Validate service worker update and import/export without production data.
6. Run comprehensive regression suite, visual inspection and iOS/Android PWA acceptance. Present branch diff, evidence, known limits and rollback plan to owner. Explicit separate approval required to merge or deploy.
