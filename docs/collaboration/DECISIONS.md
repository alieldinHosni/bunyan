# Bunyan: decisions

Settled matters. Do not reopen one without a new fact. Add a row in the pull request that carries out the decision.
**Owner** decides product, pictures and data. Either assistant may record a technical decision, which the other reviews.

## How we work

| Date | Decision | By |
|---|---|---|
| 24 Dec 2026 | GitHub is the shared source of truth. Findings, questions and handovers go in issues, pull requests and these files | Owner |
| 24 Dec 2026 | Claude leads: sets work orders, reviews and tests. ChatGPT builds. Each reviews the other where useful | Owner |
| 24 Dec 2026 | ChatGPT leads the design and the features people see, across the whole app. Claude leads the project as the owner's partner | Owner |
| 25 Dec 2026 | Every design: the fewest taps possible, familiar, logical, smart, elegant, premium yet simple, professional and never looking AI-made, with fitting drawings, figures and icons. The full words are in the design brief | Owner |
| 25 Dec 2026 | ChatGPT decides the design from the purpose and the page's functions; the owner approves it. Claude gives no design instructions and does not judge taste | Owner |
| 24 Dec 2026 | Claude may approve, merge and publish ChatGPT's pull requests without asking each time, once the checks pass | Owner |
| 24 Dec 2026 | Never merge with a failing critical test, or an open data-loss, security or compatibility risk | Owner |
| 24 Dec 2026 | ChatGPT does not merge or publish | Claude, from the two decisions above |
| Dec 2026 | New exercise pictures and large visual changes are shown as examples and approved first | Owner |

## Product

| Date | Decision |
|---|---|
| — | Everything stays on the phone. No account, no tracking |
| 10 Nov 2026 | The coach proposes; one tap applies, with Undo. No silent plan change |
| 30 Nov 2026 | Arabic: back swipe from the right edge; content swipes run the same way in both languages |
| 20 Dec 2026 | The owner's HEX codes are the source of truth. Palettes: Blue, Red, black-and-white |
| 22 Dec 2026 | Arabic as an Arab gym speaks it, from no single country |
| 22 Dec 2026 | What is tapped stays under the finger. Nothing jumps, flashes or bounces |
| 22 Dec 2026 | A routine is a day of the program, not a separate idea |
| 24 Dec 2026 | Pages are as simple as possible: one purpose, one main action. What is removed moves behind one tap |
| 24 Dec 2026 | Training only, food only, or both |
| Dec 2026 | Exercise pictures are stills, not videos, with one consistent athlete |

## Technical

| Decision | Why |
|---|---|
| Plain JavaScript modules; no framework, build step or npm in the app | Nothing to break or update; opens offline |
| Cache-first, one whole release at a time; a new version waits for the app to be reopened | Mixed releases and reloads under the finger both happened |
| An update with a missing file is refused | A blank launch happened |
| Rolling back means publishing old code under a higher number | Phones ignore a number they already hold |
| Storage schema stays at 3 unless there is no other way | An older version cannot read newer data |
| Exercise IDs never change | History hangs on them |
| One decision engine, `js/engine/head.js` | Pages used to contradict each other |
| Safety is read before any other answer | |

## Formulas

The binding list, with reasons, is in `CLAUDE.md`, and the comparison with the textbook in `docs/FORMULA-RECONCILIATION.md`.
A change needs a source, the owner's agreement, and all history recomputed.
