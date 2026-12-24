# Bunyan: testing, release and rollback

The only copy of these steps. Every release follows them, whoever makes it.

**In short:** merging to `main` publishes to the owner's phone in about a minute. The checks on the pull request are the only gate.

---

## 1. How publishing works

| Item | Value |
|---|---|
| Repository | `alieldinhosni/bunyan`, public |
| Production address | `https://alieldinhosni.github.io/bunyan/`. Checked: it serves 4.01 |
| Hosting | GitHub Pages, project site. No custom domain (`CNAME`) file |
| Published branch | `main`, root folder. Seen from the deployment records; the Pages settings screen itself was not readable |
| What publishes it | GitHub's own `pages build and deployment` workflow, on every push to `main` |
| Time to publish | About 50–70 seconds |
| Last deployment seen | `41415ba` (4.01), 24 December 2026, 22:17 UTC |
| Branch protection on `main` | **Off.** Requiring the nine checks is recommended, and waits for the owner |
| Beta or staging | **None exists** |

**Does merging deploy? Yes, always.** The test workflow also runs on `main` but takes about 12 minutes, so a broken merge is live before its tests finish. The pull request's checks are the only gate, and nothing technical enforces them.

### GitHub Actions
`.github/workflows/tests.yml` ("Tests") runs on pull requests, on pushes to `main`, and by hand. It gives nine checks:

| Check | Runs |
|---|---|
| Engine, coach and architecture | `architecture`, `engine`, `coach`, `design`, `server` |
| App in Chromium (1/6 … 6/6) | `regression.mjs` in six parts; part 1 adds the motion sweep and the server's end-to-end test |
| Coach evaluation | `coach-eval.mjs` |
| App in WebKit (iPhone check) | `stress-webkit.mjs`, and the sweep in English, Arabic and Simple mode |

### Exact release steps
```sh
git fetch origin main
git switch -c feature/short-name origin/main
# make the change
# js/version.js : VERSION = N            (402 is shown as 4.02)
# sw.js         : CACHE   = "bunyan-vN"  (same N, higher than anything ever published)
# new module?   add it to FILES in sw.js, then:
node tools/preload.mjs
node tests/architecture.mjs && node tests/engine.mjs && node tests/coach.mjs && node tests/design.mjs
git push -u origin feature/short-name
# open a pull request, wait for all nine checks, then merge
```

### Verifying a deployment
1. GitHub → Actions → "pages build and deployment" is green for the merge commit.
2. Open `https://alieldinhosni.github.io/bunyan/js/version.js` in a browser: it shows the new number. GitHub lets browsers keep a file for up to 10 minutes (`max-age=600`).
3. On the iPhone: Profile → the version at the foot of the page.
4. Wait for "Tests" on `main` to finish green.

### Safest rollback
Never force-push, and never publish an old number again: phones that hold cache `bunyan-v401` would not notice. Instead publish the old code under a higher number.

```sh
git fetch origin
git switch -c rollback/to-3.93 origin/main
git restore --source=206d9a6 --staged --worktree -- .
# keep today's documents, which 3.93 did not have
git restore --source=origin/main --staged --worktree -- docs .claude AGENTS.md CLAUDE.md
# set VERSION and CACHE to the next number never published (402 if 4.02 is not out yet)
node tests/architecture.mjs
git commit -am "Roll back to 3.93's code as 4.xx"
# pull request, checks, merge
```
`git restore` with a source removes tracked files that did not exist in that source, which is what is wanted here; check `git status` before committing. The branch `rollback/bunyan-3.93-before-4.01` also marks the old code.

**This path was tested** with copies in Chromium: 3.93 with 40 workouts → 4.01 → a workout added → 3.93's code published as 4.02. All 41 workouts, goals, favourites and the custom exercise survived. **Not tested on a real iPhone.**

**A limit:** `checkBackup` refuses a backup whose schema number is higher than the app knows. If a future release raises the schema above 3, rolling back the code will not roll back the data. Keep the schema at 3 unless there is no other way, and write down the return path first.

---

## 2. How an iPhone receives an update

### How an update reaches the phone
1. On opening, and on every return to the app, the page asks for a new `sw.js` (`reg.update()`).
2. If it differs, the new worker downloads all 299 files into its own cache. **If one file fails, the whole update is refused** and the old version keeps working.
3. The new worker then **waits**. The app says: "Updated. The new version opens next time you come back to the app."
4. It takes over when the app is closed and reopened, or when the person returns after at least 30 seconds away with no workout, sheet, assessment or chat open.
5. On taking over it deletes older `bunyan-vN` caches only. The language model (`bunyan-llm`) and photo-reader (`bunyan-ocr`) caches stay.

**Does he need to close and reopen it?** That is the reliable way: open once so it downloads, wait a little, swipe it away, open again. A plain reload does not switch versions (verified in Chromium).

### Why it waits
Earlier designs mixed files from two releases or reloaded under the person's finger. Do not add automatic `skipWaiting()`.

### Safety nets
- **Boot guard** (`index.html`): if nothing has drawn in 6 seconds or the start-up fails, and the phone is online, it deletes the app caches and reloads once. It does not touch the person's data.
- **Crash notes** (`js/ui/crashnote.js`): the last crash is shown in Settings → About.

### iOS limits
| Limit | Consequence |
|---|---|
| Safari and the Home Screen app have **separate storage** | Data logged in the Safari tab is not in the installed app |
| Home Screen apps have no system back swipe | Bunyan draws its own (`edgeback.js`) |
| Location stops in the background | A run needs the screen on |
| Safari may delete a site's data after about 7 days without use | Installed apps are treated differently, but the app asks for persistent storage and reminds about backups. Do not promise it can never happen |
| At most about 4 blurred layers stay smooth | Blur only the dock, coach button, sheets and toasts |
| Sound, vibration, keyboard and lock-screen behaviour | Only a real iPhone proves them |

### Past update faults
| Fault | Cause | Fix |
|---|---|---|
| New styles with old scripts | Files cached one by one | Whole-release cache |
| Blank launch (5 and 25 November) | Incomplete or broken start-up files | Boot guard; incomplete releases refused |
| Page flashing on update | New worker took over at once | Waiting worker |
| Owner sees old wording | Phone still on the old version | Check the version before treating it as a bug |

### Checking the installed version
Profile, at the foot of the page, or Settings → About. `401` in code is shown as `4.01`.

---

## 3. Before merging: the reviewer's list

- [ ] The pull request's last commit is the one reviewed, and all nine checks are green on it
- [ ] The branch contains the latest `main`
- [ ] `VERSION` and `CACHE` carry the same number, higher than any ever published
- [ ] New modules are in `FILES`, and the preload list is current
- [ ] No storage key, store, exercise ID or old migration step changed. If one must: a written plan, and the owner's yes first
- [ ] The update was tried from the live version with made-up history, and so was the way back
- [ ] English and Arabic, dark and light, looked at in screenshots
- [ ] No private data, key, photo or anything from `source/`

Stop if any critical test fails, or a data, security or compatibility risk is open.

## 4. After merging

- [ ] "pages build and deployment" is green
- [ ] The live `js/version.js` and `sw.js` show the new number
- [ ] Every file in `FILES` on the live site matches `main`
- [ ] "Tests" on `main` ends green. If not, fix forward or roll back at once
- [ ] Then, in a small documents pull request or the next one: the entry moves from Pending to Published in `CHANGELOG.md`, and `STATUS.md` shows the new live version
- [ ] The owner is told what to look at

---

## 5. The owner's safe update
1. Export a backup of **every** profile. Save it in Files, not only in the app.
2. Check each file is not tiny and has today's date.
3. Test the new version against copied or made-up data, on a separate address.
4. Merge. Open the app, wait half a minute, close it fully, open it again.
5. Check: version, number of workouts, today's food, active program, a favourite, a custom exercise.
6. If something is missing: **do not reset, delete the app or clear website data.** Stop and look first.

---

## 6. A separate test site **[Recommended]**

None exists. If one is made, use a **different address**, such as a Cloudflare Pages or Netlify project. Another folder of the same `github.io` address
would share the owner's real storage. Use made-up data there.
