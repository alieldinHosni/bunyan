# For every agent and developer working on Bunyan

Claude and ChatGPT build this app together. The owner is the product owner. This repository is how we talk: an agreement made only in a chat does not exist.

## Before you start, every time

1. Fetch the latest `main`, and look at the open pull requests.
2. Read [`CLAUDE.md`](CLAUDE.md). Its rules bind every agent, whatever tool is used.
3. Read [`docs/collaboration/STATUS.md`](docs/collaboration/STATUS.md), then the [lead board, #297](https://github.com/alieldinhosni/bunyan/issues/297).
4. New to the project? Read [`docs/collaboration/HANDOVER.md`](docs/collaboration/HANDOVER.md).

| Question | File |
|---|---|
| What is it, how does it work? | [HANDOVER](docs/collaboration/HANDOVER.md) |
| What are we making, and how should it feel? | [DESIGN-BRIEF](docs/collaboration/DESIGN-BRIEF.md) |
| What is live, and who is doing what? | [STATUS](docs/collaboration/STATUS.md) |
| What is next? | [ROADMAP](docs/collaboration/ROADMAP.md) |
| What is already settled? | [DECISIONS](docs/collaboration/DECISIONS.md) |
| What changed, and who did it? | [CHANGELOG](docs/collaboration/CHANGELOG.md) |
| How do I test, publish or go back? | [RELEASE](docs/collaboration/RELEASE.md) |
| Why was something done? | Search `.claude/PROGRESS.md` |

## Roles

- **Owner:** direction; approves pictures, large visual changes and anything that changes stored data.
- **ChatGPT:** leads the design and the features people see: every page, and the exercise pictures. Does not merge.
- **Claude:** leads the project with the owner; the coach, the data, review, tests, merging and publishing. Builds an approved design when ChatGPT's workspace is not available.
- Either may question the other. Claude's own pull requests are open to ChatGPT's review.

## Sharing the work

1. **One order, one branch, one pull request.** Take a free order by commenting "Taken" on its issue, with the files you expect to change.
2. **Never two people in the same module.** If a file you need is listed by the other, wait or agree on the issue who goes first.
3. Branch from the latest `main`: `feature/<issue>-<name>`, `fix/…`, `art/…` or `docs/…`. Only its author pushes to a branch, unless the author agrees on the pull request.
4. **Never overwrite, revert or rewrite the other's work without reading it** and saying why on the pull request.
5. Never push to `main`, and never force-push a shared branch.
6. No unrelated clean-ups.

## Finishing

1. Test as [RELEASE](docs/collaboration/RELEASE.md) says. Report real results only: "not tested" is a good answer.
2. In the same pull request, write the change under **Pending** in CHANGELOG, and the reasoning at the **end** of `.claude/PROGRESS.md`. Add to DECISIONS if something was settled.
   Never write that a change is live before it is. Claude moves it to **Published**, and updates the live version in STATUS, after checking the live site.
3. In the pull request, say: what changed, what was not tested, the effect on saved data, how to undo it. Add screenshots in English and Arabic for anything visible.
4. Take the version number last. If another release took it, use the next one. Documents alone need no number.
5. Leaving work unfinished? Write on the issue what is done, what is left and what you learned, and remove "Taken".

## Blocked or unsure

Write it on the issue: what you tried, what you need, and your suggestion. Take another order meanwhile. Ask the owner only for what the owner decides.

This repository is public. No credential, private photo or personal detail, and nothing from `source/`.
