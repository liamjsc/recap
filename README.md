# recap

Last night in the NBA, in one sitting: https://recap.weathertop.dev

recap lists every game from the most recent night with its full-game highlight from the NBA's
YouTube channel. Scores stay hidden until you tap one or flip the switch. **Play the night**
plays every highlight back to back, your teams first, then the closest games, ending with the
Top 10 plays. Follow teams on `/teams`. There are no accounts. Follows and settings stay in your
browser.

Scores come from ESPN's public scoreboard. Highlights come from the NBA channel's uploads, matched
to games by title. A sync runs every half hour through the morning after games.

## Run it

```sh
npx npm@11.21.1 install
cp .env.example .env   # then fill in DATABASE_URL, YOUTUBE_API_KEY, CRON_SECRET
npm run dev
npm test
```

SvelteKit on Vercel, Drizzle on Neon Postgres, Vitest. `CLAUDE.md` covers the data, the sync and
its YouTube quota rules, the backfill, and deploys.
