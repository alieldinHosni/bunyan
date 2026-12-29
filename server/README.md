# Bunyan server — sign-in and the commitment board

A Cloudflare Worker (`worker.js`, `webauthn.js`) and a D1 database (`schema.sql`).
The app works without it: everything a person logs stays on their phone. The server is
used only when someone chooses **Profile → Account** to sign in, and for the
**commitment board** on **Progress → Habits**.

## What it keeps

The server keeps:

- a display name;
- whether that person appears on the public board;
- their passkeys' public keys (never a password: there is none);
- sign-in sessions, stored hashed;
- the groups they are in;
- one commitment summary: this week's training days done and planned, weeks kept in a
  row, and the share of the last four weeks kept.

It keeps no email, weight, workout, meal or photo. **Delete account** removes all of it
at once.

For the **automatic backup** (`/b/…`, `js/engine/backup.js`) it keeps, for a phone that turned it on, the
newest locked copy of its log and one from about a week before. They are locked on the phone with a key
made from the person's code, which is never sent: nobody here can open them. Turning it off deletes them.
`js/data/cloud.js` `board` turns the sign-in and the board on; the backup needs only `url`.

## Passkeys and the app's address

The app stays on GitHub Pages (owner, 18 Dec). On the free plan, GitHub Pages
publishes only a **public** repository. Keep it public, and keep `source/` out of it,
as `CLAUDE.md` says.


A passkey is made for one web address (`RP_ID`) and works only there. Decide where the
app will live **before** people make accounts. If the app moves later, for example from
`name.github.io` to Cloudflare Pages, everyone has to make a new passkey.

## Deploy (about 15 minutes, free tier)

You need a free Cloudflare account and Node.js on your computer, to run `npx wrangler`.
Nothing is installed into the project; there is no `package.json`.

1. Sign in:

   ```
   npx wrangler login
   ```

2. Make the database, and copy the `database_id` it prints into `server/wrangler.toml`:

   ```
   npx wrangler d1 create bunyan
   ```

3. Create the tables:

   ```
   npx wrangler d1 execute bunyan --remote --file=server/schema.sql
   ```

4. `server/wrangler.toml` already has `RP_ID` and `ORIGINS` set to the app's GitHub
   Pages address. Change them only if the app moves, and before anyone makes an account.

5. Deploy:

   ```
   cd server && npx wrangler deploy
   ```

   It prints the Worker's address, `https://bunyan-api.<you>.workers.dev`.

6. In the app, put that address in `js/data/cloud.js` (`url`). Then bump
   `js/version.js` and `sw.js` as for any release.

Until step 6 is done, the app shows no Account row and no board: nothing appears that
cannot work.

## Protecting it

- Cloudflare dashboard → the Worker → **Settings**: add a rate-limiting rule on
  `/auth/*`. Ten requests a minute per IP is plenty for a person.
- Names on the public board are whatever people type. The Worker strips control and
  direction-override characters and caps names at 24 characters. Anything more
  (blocking a name) is done in D1 directly:

  ```
  UPDATE users SET public=0 WHERE name=…
  ```

## Test without Cloudflare

```
node tests/server.mjs
```

This runs the Worker's own code against SQLite with the real schema, and a passkey
made in the test that signs as a phone does. It covers sign-up, sign-in, every
refusal, groups, both boards, and delete.
