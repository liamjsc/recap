# recap

recap is last night in the NBA in one sitting, at https://recap.weathertop.dev. It lists every game
from the most recent night with its full-game highlight from the NBA's YouTube channel, hides
scores until you ask, and chains the night's highlights into one player (Play the night). The site
is public, read-only, and has no accounts. Plans and product decisions live in isengard
(`~/code/26/isengard/apps/recap/`), not in this repo.

The 2025 React and Express app was replaced by this one on 2026-12-13. Its tables are kept on the
Neon branch `legacy-2025`.

## Stack

SvelteKit with runes on Vercel (`@sveltejs/adapter-vercel`, Node 24.x), Drizzle on Neon Postgres
(project `nba-highlights`, id `lively-scene-42497942`), and Vitest. Fonts are self-hosted through
`@fontsource`. There is no auth.

## Sources

- **ESPN scoreboard**, no key. `https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=YYYYMMDD`
  returns one US (Eastern) game date per call. A date range in `dates` does not work.
  `.../teams?limit=50` returns the 30 teams. Conference and division are not in that payload, so
  they live in `src/lib/divisions.ts`.
- **NBA channel uploads playlist**, YouTube Data API v3 with `YOUTUBE_API_KEY`. `playlistItems` on
  playlist `UUWJ2lWNubArHWmf3FIHbfcQ` costs 1 unit per page of 50. `videos?part=contentDetails`
  costs 1 unit per 50 ids. `search` costs 100 units and is a fallback only. The daily quota is
  10,000 units.

Highlight titles come in these shapes, all handled by `parseTitle` in `src/lib/youtube.ts`:

- `HAWKS at TRAIL BLAZERS | FULL GAME HIGHLIGHTS | December 12, 2026`
- `EXTENDED: KNICKS at HEAT | FULL GAME HIGHLIGHTS | December 12, 2026`
- `ROCKETS AT NUGGETS | EMIRATES NBA CUP 🏆 | FULL GAME HIGHLIGHTS | November 20, 2026` (extra
  segment, uppercase `AT`)
- `SPURS vs CELTICS | EMIRATES NBA CUP CHAMPIONSHIP 🏆 | FULL GAME HIGHLIGHTS |` (neutral site,
  no date)
- `NUGGETS at LAKERS | NBA PRESEASON FULL GAME HIGHLIGHTS | October 16, 2026`
- `NBA's Top 10 Plays of the Night | December 12, 2026`

`matchVideos` in `src/lib/match.ts` pairs a title with a game by the two teams (order ignored) and
the title's date, or by publish time within 36 hours of the tip when the title has no date. A
nickname typo within two edits resolves when one team is closest (the channel once wrote
`PELCIANS`). `src/lib/fixtures/youtube-titles.json` holds every highlight title from the 2026-27
season so far, and a test parses all of them.

## Data

`src/lib/server/db/schema.ts`. Migrations are in `drizzle/` and run with `npm run db:migrate`.

| Table | Holds |
|---|---|
| `team` | The 30 teams keyed by ESPN id, with abbreviation, names, conference, division, colors, and logo URL. |
| `game` | One row per ESPN event: `date` (the US date ESPN groups it under), `tip_utc`, teams, `status` (`scheduled`, `live`, `final`, `other`), scores, records, `headline` (a spoiler), `label` (NBA Cup round, international game), `season` (2027 for 2026-27), and `season_type` (ESPN's: 1 preseason, 2 regular season, higher values after the regular season). |
| `video` | One row per highlight: `game_id` (null for the Top 10), `kind` (`full`, `extended`, `top10`), `youtube_id` (unique), title, publish time, thumbnail, `duration_s`, and `date`. One video per game and kind, and one Top 10 per date. |
| `sync_run` | Every sync, schedule, and backfill run: `kind` (`scores`, `videos`, `schedule`, `backfill`), start and finish, `ok`, and `detail` JSON (days, games, pages, videos matched, games searched, quota used, errors). |

Pure logic lives in `src/lib` with tests: `espn.ts` (scoreboard and teams parsing), `youtube.ts`
(titles, pages, durations), `match.ts`, `night.ts` (ordering, queue, labels, the stale line), and
`dates.ts`. Server code in `src/lib/server` only fetches, upserts, and queries.

## Freshness

| Route | Caller | Does |
|---|---|---|
| `GET /api/jobs/sync` | Vercel crons, hourly from the 02:00 through the 16:00 UTC hour and in the 20:00 hour | ESPN for yesterday and today. Then the playlist, newest first, until it passes the oldest final from the last 3 days that still lacks a `full` video, at most 10 pages. Then durations for new videos and the search fallback. |
| `GET /api/jobs/schedule` | Vercel cron, in the 11:00 UTC hour | ESPN for today and the next 7 days, so future dates show tip times. |
| `GET /api/jobs/backfill?from=&to=` | By hand | Teams, every date from `from` (default 2026-10-01) to `to` (default today), the playlist back to `from` (at most 80 pages), durations, and up to 10 searches. Idempotent. |
| `GET /api/health` | Anyone | Counts, the newest sync run, and the share of regular-season and playoff finals with a `full` video. |

The jobs routes need `Authorization: Bearer $JOB_TOKEN` and answer 401 without it. The crons are in
`vercel.json`, one entry per hour, because Vercel's Hobby plan allows each entry one run a day. Each
fires at some minute within its hour. Vercel sends the production variable `CRON_SECRET`, which must
equal `JOB_TOKEN`, because the routes check `JOB_TOKEN`. Change both together, then redeploy. Vercel
does not retry a failed run. Error text is in `sync_run.detail`. The backfill is run by hand.

Don't move the jobs to GitHub Actions. Its timers ran hours late and skipped runs.

Quota rules. Keep them when you change the sync.

- The search fallback runs for at most 10 games per run, only for finals with `season_type` 2 or
  more that tipped over 36 hours ago, only within the last 7 days in the scheduled sync, and never for a
  game searched in the last 24 hours. The searched game ids are read back from `sync_run.detail`.
- A normal day costs about 2 to 5 units per sync run. The 2026-12-13 backfill cost 165 units
  (54 pages, 11 duration calls, 1 search).
- Never call `search` in a loop without these limits. Each call is 100 units.

When the newest successful sync is over 3 hours old, the night page shows "Last updated N h ago", but
only from 04:00 to 16:59 UTC. By 04:00 the first hourly runs have had their chance.

To run a job by hand (`sync`, `schedule`, or `backfill`):

```sh
node --env-file=.env -e "fetch('https://recap.weathertop.dev/api/jobs/sync', { headers: { authorization: 'Bearer ' + process.env.JOB_TOKEN } }).then((r) => r.json()).then((j) => console.log(j))"
node --env-file=.env -e "fetch('https://recap.weathertop.dev/api/jobs/backfill', { headers: { authorization: 'Bearer ' + process.env.JOB_TOKEN } }).then((r) => r.json()).then((j) => console.log(j.ok, j.detail.games, j.detail.quota))"
```

## Pages

- `/` shows the most recent US date with a final. `/d/YYYY-MM-DD` shows any date, including future
  dates (tip times) and dates with no games (next game). A night over a week old gets an
  off-season note.
- `/watch/YYYY-MM-DD` is Play the night. It uses the YouTube IFrame API (`src/lib/yt.ts`) to load
  the next video when one ends. N, P, and Space control it.
- `/t/abbr` is a team page with ESPN abbreviations in lowercase (`/t/gs`, `/t/utah`). `/teams`
  lists all 30. `/g/<ESPN event id>` is one game.
- `/ui` switches the design direction.

Game order on a night and in the queue: followed teams first, then finals by smallest margin, then
live games, then scheduled games by tip time. Play the night ends with the Top 10.

## Spoiler shield and preferences

Scores, records, headlines, and win marks are hidden by default everywhere, including records on
scheduled games, because a record gives away the previous night's result. Share titles and
descriptions never carry a score.

Preferences live in the browser, never in the database:

| Where | Key | Holds |
|---|---|---|
| Cookie | `recap_follow` | Followed team abbreviations, comma-separated |
| Cookie | `recap_scores` | `hidden` or `shown`, set by the header switch |
| Cookie | `recap_cut` | `full` or `extended`, set on the watch page |
| Cookie | `recap_ui` | `a`, `b`, or `c`, set by `?ui=` |
| sessionStorage | `recap_revealed` | Game ids revealed by a tap this session |

Cookies let the server render the right order and shield on first paint. `src/lib/prefs.svelte.ts`
holds them in a `Prefs` class provided through Svelte context. Never make it a module-level
singleton, because the server would share it across requests. Session reveals load after
hydration in `+layout.svelte`.

## Design

Direction A, Broadcast, is the default: arena dark, Barlow Condensed and Barlow, amber LED scores,
and team-color stripes. Hidden scores render as unlit amber `88`s on the score bug. That shield is
the product's signature, so keep it. Every color and font is a token in `src/app.css`. Under a
light system scheme, A's page turns light while the board (score bug, video frames, empty-game
panels) stays dark. Board text uses the `--board-*` tokens and lit digits use `--led-on`.

Directions B (Sports page) and C (Theater) stay reachable through `/ui` and `?ui=b` or `?ui=c`. They
are single-scheme. `hooks.server.ts` stamps the direction on `<html data-ui>`, so its tokens
apply on first paint. Team logos come from ESPN's image resizer. Logos on the board always use the
dark-background art. Logos on the page switch with the scheme (`TeamLogo.svelte`).

Phone width never scrolls sideways.

## Commands

```sh
npm run dev          # http://localhost:5173, against the live database
npm test             # Vitest
npm run check        # svelte-check
npm run db:generate  # write a migration from schema.ts
npm run db:migrate   # apply migrations to Neon
node scripts/env-push.mjs  # copy the .env keys listed in .env.example to Vercel production
```

`.env` holds `DATABASE_URL`, `YOUTUBE_API_KEY`, and `JOB_TOKEN`. Never print them. The Neon URL
contains `&`, so use `node --env-file=.env` rather than `source .env`. Install packages with
`npx npm@11.21.1 install`, because npm 11.4 crashes.

## Deploy

Pushing to `master` deploys to production through Vercel's Git integration. Wait for it with
`node ~/code/26/isengard/scripts/deploy-wait.mjs recap <sha>`. Never run `vercel deploy`. Vercel
commands need `--scope liamjscs-projects`. Work in a git worktree, not the primary checkout, and
rebase onto `origin/master` before you push.

## Known traps

- Headless Chrome stalls YouTube playback after about 45 seconds, so a test cannot wait for a
  video to end. Post the embed's own `onStateChange` message (`info: 0`) from inside the YouTube
  frame instead.
- The NBA Cup final carries no team record, because it does not count in the standings.
- ESPN's scoreboard includes All-Star events with teams outside the 30. `parseScoreboard` skips
  them.
- The channel sometimes posts no full-game highlight for a game (Rockets at Clippers,
  2026-12-10). The card then says "No highlight posted".
