-- Bunyan server — the D1 database.
-- What it holds about a person, and nothing more: a display name they chose, whether
-- they show on the public board, their passkeys' public keys, their sign-in sessions
-- (hashed), the groups they are in, and one commitment summary (this week's sessions
-- done and planned, weeks kept in a row, the share of the last four weeks kept).
-- No email, no password, no weights, no body data, no workouts.
-- Apply with: npx wrangler d1 execute bunyan --remote --file=server/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,           -- random, base64url
  name       TEXT NOT NULL,              -- display name, 1-24 characters
  public     INTEGER NOT NULL DEFAULT 0, -- 1: shown on the public board
  created    INTEGER NOT NULL            -- ms since epoch
);

CREATE TABLE IF NOT EXISTS creds (
  id         TEXT PRIMARY KEY,           -- the passkey's credential id, base64url
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  alg        INTEGER NOT NULL,           -- -7 ES256 or -257 RS256
  jwk        TEXT NOT NULL,              -- the public key, JSON
  count      INTEGER NOT NULL DEFAULT 0, -- the authenticator's signature counter
  created    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS creds_user ON creds(user_id);

CREATE TABLE IF NOT EXISTS sessions (
  hash       TEXT PRIMARY KEY,           -- SHA-256 of the token; the token itself is never kept
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS challenges (
  id         TEXT PRIMARY KEY,
  challenge  TEXT NOT NULL,
  kind       TEXT NOT NULL,              -- 'reg' or 'login'
  user_id    TEXT,                       -- reg: the account it will create
  name       TEXT,                       -- reg: the name it will carry
  expires    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS commits (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  week       TEXT NOT NULL,              -- the Monday of the week the figures are for, YYYY-MM-DD
  done       INTEGER NOT NULL,           -- training days this week
  need       INTEGER NOT NULL,           -- planned training days a week (1-7)
  streak     INTEGER NOT NULL,           -- weeks kept in a row
  rate4      INTEGER NOT NULL,           -- % of planned sessions kept over the last 4 full weeks
  updated    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS groups_ (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  code       TEXT NOT NULL UNIQUE,       -- the invite code
  owner      TEXT NOT NULL,
  created    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
  group_id   TEXT NOT NULL REFERENCES groups_(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined     INTEGER NOT NULL,
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX IF NOT EXISTS members_user ON members(user_id);

-- The automatic backup (js/engine/backup.js): locked on the phone, opened only with the person's code.
CREATE TABLE IF NOT EXISTS backups (
  id         TEXT PRIMARY KEY,           -- made from the code, one way
  word       TEXT NOT NULL,              -- SHA-256 of what lets it be read or written
  made       INTEGER NOT NULL,
  at         INTEGER NOT NULL,           -- the newest copy's time
  old_at     INTEGER                     -- the copy from about a week before, if there is one
);
CREATE INDEX IF NOT EXISTS backups_made ON backups(made);
CREATE TABLE IF NOT EXISTS backup_parts (
  id         TEXT NOT NULL,
  slot       TEXT NOT NULL,              -- 'now' or 'old'
  n          INTEGER NOT NULL,
  data       TEXT NOT NULL,              -- locked, base64url
  PRIMARY KEY (id, slot, n)
);

-- Following along (js/engine/room.js): one place for each pair of a person and someone who helps them. Everything in it
-- is locked on their phones; what is seen here is when something changed, and how much.
CREATE TABLE IF NOT EXISTS rooms (
  id         TEXT PRIMARY KEY,           -- made from the pair's key, one way
  word       TEXT NOT NULL,              -- SHA-256 of what lets it be read or written
  made       INTEGER NOT NULL,
  seen       INTEGER NOT NULL,           -- when it was last written to
  gone       INTEGER NOT NULL DEFAULT 0  -- 1: one of them stopped. Emptied, and kept a while so the other is told
);
CREATE INDEX IF NOT EXISTS rooms_made ON rooms(made);
CREATE TABLE IF NOT EXISTS slots (
  id         TEXT NOT NULL,
  slot       TEXT NOT NULL,              -- 't' what the one who trains shows, 'c' what the coach sends
  at         INTEGER NOT NULL,
  data       TEXT NOT NULL,              -- locked, base64url
  PRIMARY KEY (id, slot)
);
-- Phones that asked to be told. slot: which of the two they are.
CREATE TABLE IF NOT EXISTS subs (
  id         TEXT NOT NULL,
  slot       TEXT NOT NULL,
  endpoint   TEXT NOT NULL,              -- the phone maker's own address for it
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  lang       TEXT NOT NULL,
  last       INTEGER NOT NULL DEFAULT 0, -- when it was last told something
  day        INTEGER NOT NULL DEFAULT 0, -- and how many times on which day
  n          INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (id, slot, endpoint)
);
-- An invitation, until it is opened once.
CREATE TABLE IF NOT EXISTS invites (
  id         TEXT PRIMARY KEY,           -- made from the link, one way
  word       TEXT NOT NULL,
  made       INTEGER NOT NULL,
  until      INTEGER NOT NULL,
  claim      TEXT,                       -- SHA-256 of what the phone that opened it holds
  claimed    INTEGER,
  data       TEXT NOT NULL               -- locked, base64url; emptied once it has been taken
);
CREATE TABLE IF NOT EXISTS settings (
  k          TEXT PRIMARY KEY,
  v          TEXT NOT NULL
);
-- How many new places were asked for from one address today: a hash that means nothing the day after.
CREATE TABLE IF NOT EXISTS asks (
  k          TEXT PRIMARY KEY,
  day        INTEGER NOT NULL,
  n          INTEGER NOT NULL
);
