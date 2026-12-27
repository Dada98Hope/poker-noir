# Poker Noir

Phone-first No-Limit Texas Hold'em against bots. Cash games and winner-takes-all tournaments, playable offline, with nickname and password accounts that keep your progress in sync between devices.

## Run it

You need Node 24 or newer. There is nothing to install and no build step.

```bash
npm run dev
```

Open http://localhost:3000. Accounts are stored in `data/poker-noir.db`, which git ignores.

| Command | What it does |
| --- | --- |
| `npm start` | Run the server |
| `npm run dev` | Run it and restart when server files change |
| `npm test` | Run the tests |
| `npm run reset-password -- <nick>` | Give someone a temporary password (there are no email addresses, so this is the only way back in) |

After you change a file in `public/`, reload twice: the first load still comes from the offline cache.

## Put it online

The accounts need the Node server, so a static host such as GitHub Pages is not enough. Any host that runs Node 24 or a Docker container works, if it has:

- **HTTPS.** Browsers only allow offline mode and installing to the home screen over HTTPS (or on localhost).
- **A disk that survives restarts**, for the database. In the Docker image that is `/data`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` (`8080` in Docker) | Port to listen on |
| `DB_PATH` | `data/poker-noir.db` | Database file |
| `TRUST_PROXY` | off | Set to `1` when behind your host's HTTPS proxy, so cookies are marked secure and rate limits see real addresses. Leave it off otherwise. |

## How saving works

The game always reads and writes on the device first, so it plays the same with or without a connection.

- **Changes are sent, not totals.** Each finished hand, buy-in or cash-out is a small operation with its own id. Offline they queue up; once online, the server applies each id exactly once and returns the merged save. Hands played offline on two phones add up instead of overwriting each other.
- **Settings and notes** use the most recent change.
- **Guests** play without an account. Signing up moves the guest's progress into the new account. Signing in to an existing account leaves the guest save on the device.
- **A table in progress** is saved after every action and can be resumed, but only on the device where it was started.

`public/js/shared/save.js` holds the rules, and both the browser and the server run it.

The bots run on the player's device, so the server takes its word for results. That is fine for a play-money game, but don't build a prize leaderboard on it.

## The opponents

Every nickname in `public/js/data/players.js` is always the same person. `engine/people.js` derives their country, style, temper, way of typing and playing hours from the name, and works out from the clock who is online and at which table, so nothing about them needs storing. Only your history with them is saved and synced.

`engine/bot.js` never looks at anyone else's cards. It estimates what the others could hold from how they've bet, simulates the rest of the hand, and lets personality and mood bend the decision. `engine/chat.js` holds what they say. It all runs on the device, so it works offline.

## Releasing an update

Add an entry at the top of `public/js/data/changelog.js` and set the same version in `package.json`. The main menu and its "What's new" page read from that file.

## Where things are

```
public/
  js/engine/   poker rules, hand scoring and the bot brain (no DOM)
  js/ui/       screens and sheets
  js/data/     stakes, avatars, opponent names and personalities
  js/shared/   save rules used by the browser and the server
  js/store.js  on-device save and queue of unsynced changes
  js/sync.js   talks to the server
  css/         themes, lobby, table, sheets
  sw.js        offline cache
server/        accounts, sync, static files, SQLite
tests/
```
