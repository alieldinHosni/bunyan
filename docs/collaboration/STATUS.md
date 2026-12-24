# Bunyan: status

The live version below changes only after a release has been checked on the live site. To be certain, open
`https://alieldinhosni.github.io/bunyan/js/version.js`. Who has taken what is on the lead board, which is always newer than this file.

**Last updated:** 24 December 2026, by Claude

| | |
|---|---|
| Live version | **4.01**, commit `41415ba`, published 24 December 2026, 22:17 UTC |
| Checked on the live site | Version, and all 301 offline files match `main`. It opens in Chromium with no error |
| Checked on the owner's iPhone | **Not yet** |
| Way back | 3.93 is commit `206d9a6`, also branch `rollback/bunyan-3.93-before-4.01`. Steps in [RELEASE.md](RELEASE.md) |
| Next free version | 402 (4.02) |

## In progress

| Work | Who | Branch or PR |
|---|---|---|
| These shared documents | Claude | `collab/shared-docs` |
| Nothing else is taken | | Orders are in the [lead board, #297](https://github.com/alieldinhosni/bunyan/issues/297) |

## Waiting for the owner

- Decide whether GitHub should refuse a merge into `main` until the checks pass (suggested by ChatGPT; Claude agrees). It is off today.
- Try 4.01 on the iPhone, after exporting a backup of each profile.
- Approve the six pilot pictures, once they are made (#293).
- Approve page proposals before they are built (#294).

## Known issues in 4.01

| Issue | Order |
|---|---|
| Arabic library heading in the wrong order (since 3.93 or earlier) | #291 |
| Filters push the first exercise 574–611 px down an 844 px screen | #291 |
| Searching "strength" returns 701 exercises | #291 |
| Two Arabic words are Egyptian only | #291 |
| Broken-picture icons on the exercise page offline (since 3.93 or earlier) | #292 |
| Viewed photos are thrown away at each update (since 3.93 or earlier) | #292 |

## Not to touch

- Pull request #284, the 3D trial: stays an unmerged draft.
- `development/bunyan-4.0`: merged. Start new work from `main`.
