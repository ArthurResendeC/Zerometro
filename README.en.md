<p align="center">
  <img src="docs/readme/en/banner.png" alt="Zerômetro: how far to finishing? Backlog, timer, streak and AI" width="100%">
</p>

<p align="center">
  <a href="README.md">Português</a> · <b>English</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Bun-1.4-ff7a1a?style=flat-square&labelColor=1c1a29&logo=bun&logoColor=f4ecdc" alt="Bun 1.4">
  <img src="https://img.shields.io/badge/React-TanStack-3ec7e0?style=flat-square&labelColor=1c1a29&logo=react&logoColor=f4ecdc" alt="React + TanStack">
  <img src="https://img.shields.io/badge/SQLite-Drizzle-6bd66b?style=flat-square&labelColor=1c1a29&logo=sqlite&logoColor=f4ecdc" alt="SQLite + Drizzle">
  <img src="https://img.shields.io/badge/AI-MCP-c49bff?style=flat-square&labelColor=1c1a29&logo=anthropic&logoColor=f4ecdc" alt="MCP server">
  <img src="https://img.shields.io/badge/license-MIT-ffd23f?style=flat-square&labelColor=1c1a29" alt="MIT license">
</p>

A personal game tracker: backlog, time played per day, streak and an estimate of how much is left to finish each game. You can also check and update everything through AI with an **MCP** server ("I started playing", "I played 2h yesterday", "I beat it").

> 👥 **One instance for you and your friends.** Whoever hosts the instance is the admin: they sign in with the access token (`ZEROMETRO_TOKEN`, in `.env`) and invite friends by link. Each person creates their own profile (name, @handle, avatar and password) and has their own library, sessions and achievements, and everyone compares themselves on the [group leaderboard](#-screens). There is no public service: host your own (see [Running locally](#-running-locally) and [Deploy](#-deploy-railway)) and bring your friends. Every instance builds from this repository, so each push to `main` reaches all of them.

> 💛 **A personal project.** Zerômetro doesn't try to compete with the stores: Steam already shows your hours and lets you build lists and organize your library. It's the gaming hub I always wanted, built with a lot of care to cover **my** needs: seeing my stats and having, in one place, everything in the features below. That's why the main integration is **Steam**; **PlayStation** came as a bonus (a friend needed it, and I was curious), and the other stores are out ([why](docs/integracoes.md), in Portuguese).

> 🌎 **Language.** The app speaks Brazilian Portuguese (the default) and English: pick it in **Settings → Appearance**. A few texts are still Portuguese-only, and the rest of the docs in `docs/` are in Portuguese.

> 🚧 **Work in progress.** The section below separates what already works from what's still missing.

---

## 📸 Screens

<p align="center">
  <img src="docs/readme/en/inicio.png" alt="Home: a 12-day streak, today's time, averages, a chart of the last 8 weeks, an activity heatmap of the last 12 months, games in progress with a progress bar, the most played of the month and the IGDB lists (well reviewed, trending and upcoming releases)" width="100%">
  <br>
  <sub><b>Home</b> · streak, averages, the last 8 weeks, the year's heatmap, what you're playing now (with the timer running at the top), the most played of the month and, at the end, what to discover on IGDB</sub>
</p>

<p align="center">
  <img src="docs/readme/en/estatisticas.png" alt="Stats for the last 12 months: activity heatmap, most played genres and games, a timeline of each game, average per weekday, session length, time of day, records, finished per month, each finished game compared to IGDB's story time, and bought × finished with the cost per hour" width="100%">
  <br>
  <sub><b>Stats</b> · the last 12 months or a year: heatmap, most played genres and games, timeline, rhythm (weekday, time of day, session length), records, finished games against IGDB's time, and bought × finished</sub>
</p>

<p align="center">
  <img src="docs/readme/en/perfil.png" alt="Gamer profile: the personality (the archetype, like Long-journey adventurer, with the reason), the traits, what you value most in your ratings and the favorites (developer, franchise, genre, game mode and platform), by hours played, finished or average rating" width="100%">
  <br>
  <sub><b>Gamer profile</b> · what kind of player you are: a personality computed from your numbers (Completionist, Authentic, Night owl…), the traits and the favorites, by hours, finished games or average rating</sub>
</p>

<p align="center">
  <img src="docs/readme/en/grupo.png" alt="Group leaderboard for the month, by hours: the leaders of each metric (most played, most finished, most achievements, longest streak) and the list with medals, pixel art avatar, days played, finished, achievements, streak, an hours bar, the most played game or what each person is playing now, and the rarest achievement" width="100%">
  <br>
  <sub><b>Group</b> · the leaderboard among the instance's friends by hours, finished games, achievements or streak, for the week, month, year or all time, with who's playing right now</sub>
</p>

<p align="center">
  <img src="docs/readme/en/amigo.png" alt="A friend's profile in the group: avatar, totals (played, finished, 100%, achievements, streak and games in the library), what they're playing and what they finished most recently, with the completion type, the date and the rating" width="100%">
  <br>
  <sub><b>A friend's profile</b> · in tabs: the summary (what they're playing, what they finished last, each game's rating and the totals), the stats (activity, timeline, rhythm, records) and the gamer profile. Each person picks in their settings, section by section, what friends see; session notes and "where I left off" stay with you</sub>
</p>

<p align="center">
  <img src="docs/readme/en/jogo-sobre.png" alt="Elden Ring's About the game tab: banner, cover, studios and platforms; critic and user scores, time to beat, summary, trailer and, on the side, where to buy, release per platform, Brazilian Portuguese support, age rating, themes and links" width="100%">
  <br>
  <sub><b>About the game</b> · the page of any IGDB game, in your library or not: scores, time to beat, summary, trailer, screenshots, where to buy, Brazilian Portuguese support, age rating and related games</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/en/biblioteca.png" alt="Library as a grid of cartridges, with tabs per status and an XP-style progress bar">
      <br><sub><b>Library</b> · cartridges per status, with the estimated progress as an XP bar</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/en/jogo.png" alt="Celeste's My game tab in post-game: Post-game and Finished badges, time played against IGDB's times, a bar toward the chosen goal (main story + extras), where the playtime comes from (Sessions or Steam, with the Steam time and the Sync with Steam button), the logged completion and the objectives (B-sides and strawberry counters, a Chapter 9 checkbox)">
      <br><sub><b>My game</b> · another tab of the game page: time played against IGDB's times (from your sessions or from Steam, you choose), completions (here in post-game, going for the extras) and objectives</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/en/conquistas.png" alt="Celeste's Achievements tab: linked Steam list, Sync with Steam button, 12 of 32 unlocked, filters, search and sorting; unlocked achievements with icon, rarity and date, locked secret ones blurred with Show spoiler">
      <br><sub><b>Achievements</b> · the Steam or RetroAchievements list, with rarity; you check off what you've done (or sync with your Steam), and secret ones stay blurred until you ask for the spoiler</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/en/registrar-sessao.png" alt="Log session dialog with game, duration, day and note">
      <br><sub><b>Log session</b> · "I played 1h30 yesterday", with duration and day shortcuts</sub>
      <br><br>
      <img src="docs/readme/en/adicionar.png" alt="IGDB game search, showing which games are already in the library">
      <br><sub><b>Add game</b> · IGDB search, already pointing out what's in your library</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/en/celular.png" alt="Home and library on a phone">
      <br><sub><b>On the phone</b> · the same app, made for logging from the couch</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/en/entrar.png" alt="Sign-in screen with @handle and password, and the link for the admin to sign in with the token">
      <br><sub><b>Sign in</b> · @handle and password (the admin can also use the instance token); lasts 30 days per device</sub>
      <br><br>
      <img src="docs/readme/en/ajustes.png" alt="Settings in the Social category: the category menu (account, social, appearance, game, sync and admin) and the Show in the group switch, with what friends see section by section">
      <br><sub><b>Settings</b> · in categories: account, social (the group and what friends see), appearance (theme, language and 8-bit sounds), game (streak, long session and ratings), sync (Steam and PlayStation) and, for the admin, administration</sub>
    </td>
  </tr>
</table>

<sub>Screenshots from the sample data of <code>bun run demo</code>, retaken with <code>bun run readme:shots --lang en</code>. Covers and time to beat: IGDB. Prices in the demo are in Brazilian reais.</sub>

---

## ✨ Features

### Already works

- **Invite-only profiles:** the admin (whoever hosts the instance and signs in with `ZEROMETRO_TOKEN`) creates invite links, single-use and valid for 7 days, and each friend picks a name, @handle, pixel art avatar and password. Each profile has its own data. A sign-in lasts 30 days per device (renewed with use); changing the password or "signing out of other devices" disconnects the rest, AI connectors included, and the admin can suspend a profile or create a new-password link
- **Group:** a leaderboard among friends by hours, finished games (the first time; replays don't count), achievements and streak, for the week, month, year or all time, with what each person is playing now and the rarest achievement of the period. Each friend's profile has three tabs: the summary (what they're playing, what they finished last, each game's rating and the totals), the stats for the year or the last 12 months (activity, most played genres and games, timeline, rhythm, records and, if the person wants, bought × finished) and the gamer profile (the personality, what they value most and the favorites; traits that depend on ratings, purchases or rhythm only show up if those sections are shared too). Each person picks in their settings, section by section, what is shown (everything on, except what shows money), and the game page shows who in the group also has the game and how they're doing. Session notes and "where I left off" are never shared, and anyone can leave the group in their settings
- **Library by status:** playing, endless (multiplayer, live service and other games you don't finish), finished, backlog, wishlist, paused, dropped and archived (untouched for years, like the ones from an old account: neither a pause nor giving up), sorted by last session, by when you started playing or by your rating (shown as a badge on the card). In settings you can keep archived games out of "All" (the default) and turn on a badge with the account (Steam, PSN) or the platform of each game
- **IGDB data:** game search with cover, platforms, genres, year and time to beat
- **Session logging:** manual ("I played 2h yesterday") or with the **timer** ("Start playing" / "Stop"), which runs on the server and isn't lost when you close the tab
- **Where I left off:** when you stop the timer, the notice offers to write down where you stopped ("Palace 3, before the boss"). The note shows up on the card and at the top of the game page ("Last time (3 days ago): …"), for people who play several games at once
- **What should I play now?:** under the Play button, the "Suggest" tab asks how much time you have (30 min, 1–2h, the whole afternoon) and the mood (short, light, story, challenge, co-op) and suggests 3 games among the ones in progress, the backlog and the paused ones, each with the reason ("you can finish it today: ~40min left", "you stopped at: …"). "Shuffle" spins an 8-bit roulette of covers, with sound. It runs on the device, so it works offline
- **Backlog forecast:** how much is left to finish what you're playing and the Backlog queue, and when you'll be done at the pace of the last 8 weeks (with a range between the good and the slow weeks, and a date for each game). You reorder the queue by dragging: when a game in progress ends, the first one in the queue takes its place. Time spent on Endless games stays out of the pace, along with how much you'd gain by setting them aside. With a deadline ("I want to finish in 15 days"), it shows how much to play per weekday and per weekend day (the weekend weight comes from your history, and you can change it) and whether it's realistic. You can pick which statuses count (Playing only, Playing + Backlog, with or without Paused) without changing any game's status, leave games out and aim for the main story only. It runs on the device, so it works offline
- **Stats:** 🔥 current and best streak (with a configurable daily minimum), today, daily and weekly averages, a chart of the last 8 weeks and a heatmap of the last 12 months on the home screen
- **Weekly and monthly recap** as story-style slides (tap to advance, hold to pause): time played compared to the previous period, top 5 games and genres, new and returning games, best day and longest session, time-of-day profile (night owl, early bird, weekend…), finished games and the rarest achievement. It becomes an image to share (the whole recap as 9:16 stories or 16:9 landscape, or just the slide on screen, as a story; rendered on the server), with the phone's share sheet or a download
- **Stats page** (last 12 months or a year): GitHub-style heatmap, most played genres and games, timeline (when you played each game, with breaks longer than 14 days and the completions), average per weekday, time of day (timer sessions), session length, records (longest session, best day and week), finished per month (with replays and 100% apart), your pace compared to IGDB's story time and **bought × finished**: games bought against games finished for the first time each month, how much you spent, the cost per hour of each purchase and the ones you bought and never played. Date, price, store and subscription live in the game's Details, and the price never goes into the recap
- **Guided rating:** one step per criterion, from 1 to 7, on how the game works (controls, goals, feedback, challenge, visuals and sound, technical quality) and how you felt (mastery, curiosity, immersion, autonomy, meaning, narrative and, optionally, social/co-op), with "why does this matter?", an example and the scores you gave the same criterion in recent games to calibrate. At the end, the heart score and the summary with a radar, the computed score (a weighted average, with weights per game type suggested by IGDB's genres and adjustable), the heart one and the final one, and a warning when the two diverge. Based on miniPXI and GameFlow ("How we rate" page); one rating per playthrough, and "I just want to give a score" for the shortcut
- **Gamer profile:** what kind of player you are. A personality computed from your numbers (23 archetypes, like Hardcore Gamer, Completionist, Explorer, Authentic, Nostalgic, Night owl, Marathoner or Bargain hunter), with the fact that explains it and up to 3 traits, and your favorites computed from the whole library: developers (only who developed: publishers, which repeat per region, stay out), most played franchises, genres, game modes and platforms, sorted by hours played, finished games or average rating, and what you value most (the average of each criterion in your ratings). The metadata comes from IGDB and is fetched again on its own for older games
- **A page for each game**, in your library or not, with the tabs **About the game** (banner, critic and user scores, time to beat, summary, trailer, screenshots, where to buy, release per platform, Brazilian Portuguese support, age rating and related games to hop from game to game), **My game** (time played, progress, completions, objectives, sessions and details) and **Achievements**
- **Discover on the home screen:** IGDB lists with well-reviewed releases, trending games and upcoming releases, refreshed once a day, with an add button (backlog or wishlist) and the status of the ones already in your library
- **Time to beat and bar goal:** main story, main + extras and 100% from IGDB. Each game has a goal for its progress bar: unlocked achievements (the default when the game follows a Steam/RA list), the main story (the default for the others), + extras, 100%, your own target in hours ("500h of Tarkov") or no bar (the default for endless games without achievements). The bar only fills up when you mark the goal's completion, even if you finish before IGDB's time, and going past the estimated time without finishing stays at 99%
- **Platform and emulation:** the platform is the console of the version you played, and "Emulated on" says where it ran (PC, Android, Steam Deck or other). The profile separates "Switch (emulated on PC)" from native Switch, and "What should I play now?" filters by the device it runs on
- **Completions and post-game:** "I beat it" is separate from the status. Log the main story, main + extras or 100% (with a date, replays included); a finished game you keep playing stays in "Playing" with the finished badge and the **Post-game** label (with a filter in the library), and to aim for the next level you just change the bar goal
- **Objectives per game:** checkboxes or counters ("900 Korok seeds") with an overall bar; completing the last one suggests marking the game as 100%
- **Steam and RetroAchievements achievements** (optional, with each one's key): the game's official list, with icon, description, rarity ("8% of players") and RA points, and you check off what you've earned. The Steam list is found on its own through IGDB; the RA one, by name on the game's consoles (you confirm) or by pasting the link. Secret ones stay blurred until you ask for the spoiler; filters, search and sorting by rarity; completing the list suggests marking 100%
- **Sync with your Steam** (optional): connect your profile in Settings (just the URL, no password; game details must be public) and bring in the achievements you've already unlocked, with their real date, and the hours of each game. It syncs on its own when you open the app and every half hour on the server (at most every 30 min, and only for games you've played since last time), and there's a button per game and "Sync all" to do it right away. It only adds unlocks, never unchecks what you checked
- **Import your Steam library:** "Import games" in Settings shows the games from your account that aren't here yet, with the ones that have hours already checked and a suggested status (played in the last 2 weeks → Playing; otherwise, Backlog). They come in with the Steam time and the achievements. Whatever stays unchecked goes to the ignored list and doesn't come back checked
- **Time played: sessions or linked accounts, you choose per game.** In manual mode, your sessions plus the time before Zerômetro count; with the accounts, the Steam total counts (and the PlayStation one, if the game is on both, added together). The accounts' time is stored separately, and sessions keep counting toward the streak and the stats either way
- **Steam hours become sessions:** Steam only reports each game's total, so whatever was there at the first sync (or import) counts as time before Zerômetro. From then on, for games that use the Steam time, what you played since the last sync becomes a "Steam" session on the day you played (consecutive syncs with the game open become a single session, with approximate start and end), and it counts toward the streak, the heatmap, the stats and the objectives. The timer and the game's manual logs take priority (they're subtracted, so nothing counts twice) and, with the timer running on the game, Steam waits for it to stop
- **PlayStation (bonus, optional):** with your PSN ID (no password), it brings in the trophies you've already earned, with the date, and the hours of your PS4 and PS5 games; it imports the account's games (the ones you haven't played in over a year come suggested as archived) and syncs every half hour, like Steam. It uses an unofficial API and depends on the admin renewing the credential every now and then: see [PlayStation (bonus)](#-playstation-bonus)
- **Time played before Zerômetro:** for games you were already playing ("I have 39h of Witcher 3"), without making up sessions; it counts toward the total and the game's progress, but not toward the streak or the averages
- **Played on another platform:** for games that use the Steam/PlayStation time, a field to add what you played outside them (e.g. 26h30 before buying it on Steam); it doesn't count toward the streak or the averages either
- **Installable as an app** (PWA) on the computer (Chrome, Edge, Safari) and on the phone, with its own window, shortcuts on the icon and a notice with the steps for each browser
- **Works without internet:** the app opens offline with the data already seen on this device (read-only), and logging a session, "Start", "Stop" and switching games go into a queue on the device with the real time. When the connection comes back, the queue is sent in order and without duplicates (even with several tabs); the header shows what's pending and, if the server rejects something (e.g. the timer had already started on another device), the reason, with the option to discard it
- **8-bit sound effects** (off by default): when starting and stopping sessions, finishing games and hitting streak milestones, with volume in settings
- **Two languages:** Brazilian Portuguese and English, chosen per account in settings (dates, numbers and the recap image follow along)
- **MCP server** at `/mcp` with its own OAuth (claude.ai connector, Claude Code): each friend approves with their own @handle and password and the AI only sees their data, with read and write tools (timer, sessions, add game, status, completions and objectives) and group tools ("who played the most this month?")
- **Raycast extension:** start and stop the timer from the keyboard, with the time running in the menu bar, add games from IGDB, the library by status and the backlog forecast. Each friend signs in with their own @handle and password. See [docs/raycast.md](docs/raycast.md) (in Portuguese)
- **Deploy on Railway** as code (`.railway/railway.ts`) + Docker image

### Still missing

- [x] ~**Edit and delete tools in MCP** (edit/delete session, edit/remove game, with confirmation)~
- [x] ~Home screen with IGDB lists: well-reviewed releases, trending and upcoming releases~
- [x] ~Its own page for IGDB games, including the ones not in the library yet~
- [x] ~GitHub-style yearly heatmap and charts with Recharts~
- [x] ~Backlog forecast ("at your pace, you'll finish the queue in March")~
- [ ] Recommendations based on the games you finished and liked
- [x] ~SQLite backup (Litestream to an S3/R2 bucket)~
- [x] ~PWA (install on the computer and the phone)~
- [x] ~Log sessions offline and sync when the connection comes back~
- [x] ~Weekly and monthly recap in slides~
- [x] ~Recap as an image to share (9:16 stories and 16:9)~
- [x] ~An image of each recap slide~
- [x] Year in review: a quiz to guess your own numbers, jokes along the way and a game of the year picked in a bracket (shown on your profile, the game page and to the group), with an image to share
- [x] ~One instance for the group of friends: invite-only profiles and leaderboard~
- [x] ~Steam playtime sync~
- [x] ~Steam and RetroAchievements achievements (the source's list, checked by hand)~
- [x] ~Sync achievements and hours with the Steam profile~
- [x] ~Sync with Steam on its own when opening the app~
- [x] ~Import the Steam library~
- [x] ~Steam hours become sessions (streak and stats)~
- [x] ~PlayStation trophies and hours (bonus)~
- [ ] The whole site in English (a few areas are still Portuguese-only)
- Other stores (GOG, Epic, Battle.net): out of scope, see [why and what it would take](docs/integracoes.md) (in Portuguese)

---

## 🧱 Stack

| Layer                           | Technology                                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Runtime                         | [Bun](https://bun.sh)                                                                                               |
| API                             | [Hono](https://hono.dev)                                                                                            |
| Database                        | SQLite (`bun:sqlite`) + [Drizzle ORM](https://orm.drizzle.team)                                                     |
| Frontend                        | React + TypeScript                                                                                                  |
| Routing / data / forms / tables | [TanStack](https://tanstack.com) Router, Query, Form and Table                                                      |
| UI                              | [shadcn/ui](https://ui.shadcn.com) + Tailwind CSS                                                                   |
| UI state                        | Zustand                                                                                                             |
| Validation                      | Zod (shared between API, frontend and MCP)                                                                          |
| Translation                     | [i18next](https://www.i18next.com) + [react-i18next](https://react.i18next.com)                                     |
| Access                          | Invite-only profiles with password (argon2id) + signed cookie; admin token; its own OAuth 2.1 for MCP               |
| AI                              | [Model Context Protocol](https://modelcontextprotocol.io) (Streamable HTTP)                                         |
| Game data                       | [IGDB API](https://api-docs.igdb.com)                                                                               |
| Achievements                    | [Steam Web API](https://steamcommunity.com/dev) and [RetroAchievements API](https://api-docs.retroachievements.org) |
| Backup                          | [Litestream](https://litestream.io) to an S3 bucket (Railway, R2…)                                                  |
| Recap image                     | [Satori](https://github.com/vercel/satori) (JSX → SVG) + [resvg](https://github.com/yisibl/resvg-js) (wasm, → PNG)  |

A single Bun process serves the API, the MCP server and the frontend.

```
src/
  server/
    routes/    # REST (/api/*) used by the frontend
    mcp/       # MCP server (/mcp) and its tools
    oauth/     # MCP OAuth server (registration, authorization with @handle and password, tokens)
    services/  # business rules, used by REST and MCP
    db/        # schema and migrations
  web/         # React SPA
  shared/      # Zod schemas and shared types
```

The code, comments and commit messages are in Portuguese.

---

## 🚀 Running locally

### Prerequisites

- [mise](https://mise.jdx.dev): installs the right versions of Bun, Node, oxlint and oxfmt and keeps the environment variables in `mise.toml`; tasks are `package.json` scripts (`bun run <script>`)
- IGDB credentials: create an app in the [Twitch Developer Console](https://dev.twitch.tv/console/apps) to get a `client_id` and `client_secret`

### Steps

```bash
git clone https://github.com/ArthurResendeC/Zerometro.git zerometro
cd zerometro
mise trust && mise install   # Bun and Node at the versions in mise.toml
bun install                  # dependencies
cp .env.example .env         # fill in the IGDB credentials
bun run token >> .env        # generates ZEROMETRO_TOKEN (you sign in as admin with it)
bun run db:migrate
bun run dev                  # http://localhost:3000
```

After signing in with the token, set your password in **Settings → Your account** and invite your friends in **People**. To see the group with data, `bun run demo` creates three sample friends (`@bia`, `@caio` and `@duda`, password `demo-senha`).

Other tasks (`bun run` lists them all):

| Task                                   | What it does                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `bun run check`                        | formatting + lint + typecheck + tests + knip (unused code and dependencies)                             |
| `bun run test`                         | unit and server tests (`tests/`, no browser)                                                            |
| `bun run test:e2e`                     | browser tests (`tests/e2e`): starts the server on a fresh database and uses Chrome                      |
| `E2E_HEADED=1 bun test tests/e2e/…`    | the same tests with the Chrome window open and slower steps (`E2E_SLOWMO` in ms), to watch what they do |
| `bun run token`                        | generates a new access token                                                                            |
| `bun run fmt` / `bun run lint:fix`     | formats (oxfmt) and fixes lint (oxlint)                                                                 |
| `bun run build` / `bun run start`      | production build into `dist/` and run                                                                   |
| `bun run db:generate`                  | generates a migration from the schema                                                                   |
| `bun run db:studio`                    | opens Drizzle Studio                                                                                    |
| `bun run mcp:inspect`                  | opens the MCP Inspector                                                                                 |
| `bun run igdb:smoke [term]`            | tests search and time to beat against the real IGDB                                                     |
| `bun run achievements:smoke [profile]` | tests achievements on Steam and RA (and the sync, with a Steam profile)                                 |
| `bun run psn:smoke [<PSN ID>]`         | tests the real PSN with the `PSN_NPSSO` from `.env` (development only)                                  |
| `bun run psn:demo`                     | starts a demo with the PSN library and trophies in `data/psn-demo.db`                                   |
| `bun run demo`                         | starts with sample data in `data/demo.db` (with three friends in the group)                             |
| `bun run demo:capture`                 | freezes the demo's game pages (real IGDB)                                                               |
| `bun run demo:capture-achievements`    | freezes the demo's achievements (real Steam)                                                            |
| `bun run readme:shots [screens]`       | retakes the README screenshots on a fresh demo (needs a headless Chromium); `--lang en` for this README |
| `bun run icons`                        | generates the app's PNG icons (PWA and iOS)                                                             |

### Environment variables

Defaults live in the `[env]` section of `mise.toml`; local values and secrets go in `.env` (loaded by mise, not committed).

| Variable                                | Description                                                                                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `IGDB_CLIENT_ID` / `IGDB_CLIENT_SECRET` | Twitch app credentials                                                                                                                                                         |
| `STEAM_WEB_API_KEY`                     | Steam Web API key ([request it here](https://steamcommunity.com/dev/apikey)). Optional: without it, Steam disappears from achievements and sync                                |
| `RA_API_KEY`                            | RetroAchievements API key (on the site: Settings → Keys). Optional, same as above                                                                                              |
| `ZEROMETRO_TOKEN`                       | Admin token: signs in as admin, approves MCP connectors and works as a Bearer on the API (at least 32 characters; `bun run token`). Required                                   |
| `SESSION_SECRET`                        | Key that signs sign-ins and MCP connectors (e.g. `openssl rand -hex 32`). Optional: without it, it's derived from `ZEROMETRO_TOKEN`, and changing the token signs everyone out |
| `PUBLIC_URL`                            | Public URL of the site (default: the Railway domain or `http://localhost:$PORT`)                                                                                               |
| `DATABASE_PATH`                         | Path to the SQLite file (default: `data/zerometro.db` at the project root)                                                                                                     |
| `PORT`                                  | Server port (default: `3000`)                                                                                                                                                  |
| `TZ`                                    | Time zone used in the stats (default: `America/Sao_Paulo`)                                                                                                                     |
| `ZEROMETRO_DOMAIN`                      | Deploy only: your instance's custom domain on Railway (see [Deploy](#-deploy-railway))                                                                                         |
| `ZEROMETRO_VOLUME_REGION`               | Deploy only: region of the SQLite volume (default: `us-west2`)                                                                                                                 |
| `ZEROMETRO_BACKUP`                      | Deploy only: where the database backup goes (see [Backup](#database-backup))                                                                                                   |

---

## 🤖 Using it with AI (MCP)

Zerômetro exposes an MCP server at `/mcp` (Streamable HTTP), with two ways to authenticate:

- **OAuth 2.1** (for claude.ai, which only connects this way): the connector registers itself, opens the instance's `/authorize` page and you approve with your @handle and password (the admin can also leave the @handle empty and use `ZEROMETRO_TOKEN`). The connector gets its own tokens (1h, renewed on their own for up to 30 days of inactivity) and only sees the data of whoever approved it; the password never leaves the browser.
- **`ZEROMETRO_TOKEN` as a Bearer** (admin only), for clients configured by hand.

**Why ask for the password in OAuth:** connector registration (`/register`) is open, as the protocol requires, so anyone who finds the URL can start a connection. The `/authorize` page is where the instance checks who is approving and whose data it is. Without that check, a stranger could connect their own claude.ai to your library.

**Connect on claude.ai:** Settings → Connectors → Add custom connector → URL `https://<your-domain>/mcp` → Connect → your @handle and password. Each friend connects their own claude.ai to the same URL. The site must be reachable from the internet (claude.ai connects from Anthropic's servers).

**Claude Code** (OAuth, opens the browser to approve):

```bash
claude mcp add --transport http zerometro https://<your-domain>/mcp
```

Or, for the admin, with the token directly, skipping the browser:

```bash
claude mcp add --transport http zerometro https://<your-domain>/mcp \
  --header "Authorization: Bearer $ZEROMETRO_TOKEN"
```

For security, OAuth only redirects back to claude.ai, to local addresses (`localhost`, used by Claude Code and the MCP Inspector) and to Raycast's fixed address, used by the [extension](docs/raycast.md). Changing the password or "signing out of other devices" disconnects that profile's connectors; without `SESSION_SECRET`, changing `ZEROMETRO_TOKEN` disconnects everyone's.

Game genres and modes and the rating criteria come back in the language chosen in the account's settings.

**Available tools (read):** `search_igdb`, `get_feeds` (the home screen lists: well reviewed, trending and upcoming), `list_library` (with a post-game filter and sorting by last session, start or rating), `get_game` (with completions, objectives and achievements), `list_objectives`, `list_achievements` (secret ones without spoilers, unless asked), `get_stats`, `get_wallet` (the coin balance and the latest entries), `get_period_stats` (a year or the last 12 months: genres, times of day, records, finished games and bought × finished), `get_timeline` ("when did I drop Persona?": the stretches played, the breaks and the completions of each game), `get_profile` (the gamer profile and personality: "what kind of player am I?", "which franchise have I played the most?"), `get_rating_template` and `get_rating` (the guided rating criteria and a game's rating), `suggest_next` ("I have half an hour, what should I play?", with an optional shuffle), `forecast_backlog` ("when will I finish my backlog?", "I want to finish everything in 15 days, how much do I need to play?": the date at your pace, with the range and each game's date, and the plan per weekday and weekend), `get_queue` (the Backlog queue), `get_recap` (the week or the month, and the image to share with `image: true`: the full one or, with `slide`, a single slide), `get_year_recap` ("how was my 2026?": the year in review, with the contenders and the game of the year), `list_sessions`, `get_active_session`, `list_steam_import` and `list_psn_import` (the accounts' games not in the library yet), and the group ones: `get_group_leaderboard` ("who played the most this month?", "who finished the most this year?") and `get_friend_profile` (a friend's profile by @handle, without prices or session notes). A game can be passed by id or by name (accent-insensitive); if the name is ambiguous, the tool returns the options.

**Write tools:** `set_game_of_year` ("my game of the year for 2026 is Hades", among the year's contenders), `set_queue_position` ("the next one I'll play is Hollow Knight"), `start_session` / `stop_session` (the same timer as the site, with the note of where you stopped), `set_session_note` ("note that I stopped at Palace 3"), `log_session` (a session already played, e.g. "I played 2h yesterday"), `update_session` ("yesterday's session was 1h, not 2h", "I started at 10:30pm"), `delete_session` ("delete yesterday's duplicate session"), `add_game` (by the igdbId found with `search_igdb`, optionally with the time already played), `set_status`, `set_prior_playtime` (time played before Zerômetro, e.g. "I already have 39h of Witcher 3"), `set_outside_playtime` (time played on another platform, added to the linked accounts' total), `set_purchase` ("I bought Hades on Steam for 47.49 yesterday", "I got it on Game Pass"), `set_platform` ("I'm playing Zelda emulated on PC"), `set_progress_goal` ("my goal in Tarkov is 500h", "I want to 100% Hollow Knight"), `mark_completed` ("I beat Ocarina but I'll keep playing", "I got the platinum"), `add_objective` ("add the objective 900 Korok seeds to BotW"), `update_objective` ("I got 10 more seeds"), `link_achievement_set` (links the Steam list through IGDB; for RA it returns the options to choose from), `set_achievement` ("I got Celeste's Farewell achievement", by approximate name), `sync_steam` ("sync my Celeste achievements with Steam", or every game), `import_steam_games` ("import from Steam the games I played this year", with the appIds from `list_steam_import`), `link_psn` ("my PSN ID is someone_123"), `sync_psn` ("sync my PlayStation trophies"), `import_psn_games` (with the conceptIds from `list_psn_import`; "archive the ones I haven't played in years"), `set_playtime_source` ("use the Steam time for Hades") and `rate_game` ("rate Expedition 33 with me": the AI asks one criterion at a time before saving; "give Hades an 8" becomes the quick rating). The ones that delete (`remove_completion`, `delete_objective`, `delete_session`) only run with `confirm: true`; without it, they show what would be deleted. Everything goes into the activity history with actor `mcp`.

**Planned:** `update_game_entry`, `remove_game`. Destructive ones will only run with explicit confirmation.

To inspect locally: `bun run mcp:inspect` and point it at `http://localhost:3000/mcp`.

---

## ⚡ Raycast

The [Raycast](https://www.raycast.com) extension (in [`raycast/`](raycast)) brings the day-to-day to the keyboard:

- **Start Session**, **Stop Session** and the timer in the menu bar (**Current Session**);
- **Add Game** from IGDB;
- **Search Library**, the library by status, with details, status changes and completion;
- **Forecast Backlog**, the same forecast as the site.

It uses the site's API, so everything shows up right away on the other devices. Each friend signs in with their own @handle and password, through the same approval page as MCP.

```sh
cd raycast && npm install --include=dev && npm run dev
```

Then, in Raycast, fill in the instance's address. The step by step, shortcuts and common issues are in [docs/raycast.md](docs/raycast.md) (in Portuguese).

---

## 🎮 PlayStation (bonus)

The PlayStation integration is an extra, not the focus: it uses an **unofficial** Sony API (the same as the PlayStation app), which may change or shut down without notice. If that happens, only the PSN sync stops, and the rest of the app keeps working. The details and risks are in [docs/integracoes.md](docs/integracoes.md) (in Portuguese).

**For the admin (once):**

1. Create a PSN account **just for Zerômetro**. Don't use yours: every call goes out from it, and its token is as good as the password.
2. Sign in to [playstation.com](https://www.playstation.com) with that account and, in the same browser, open `https://ca.account.sony.com/api/v1/ssocookie`. Copy the `npsso` (64 characters).
3. Paste it in **Settings → Admin → Server PlayStation**. The NPSSO is stored encrypted in the database (with `SESSION_SECRET`, or `ZEROMETRO_TOKEN`) and never comes back to the screen. It's not an environment variable, and nothing changes on Railway.
4. The card shows the PSN ID of the server's account. Anyone using "Friends only" privacy sends it a friend request, and you accept.

The NPSSO lasts a few weeks or a few months. While it's valid, the server renews access on its own; when it expires (or if you sign out of that account on playstation.com), the sync stops **for everyone**, and the card warns about it. Then just repeat steps 2 and 3. That's the main reason PSN is a bonus: it depends on the admin being around.

**For each friend:** in **Settings → Sync → PlayStation**, type your PSN ID (no password). On the console or in the PlayStation app, under Settings → Users and Accounts → Privacy, set "Games" and "Trophies" to "Anyone" or, with "Friends only", be friends with the Zerômetro account. Then "Import games" shows the account's games not in the library yet, and the server syncs every half hour. The first sync reads every trophy list and may take a few minutes.

---

## 🙏 Credits

- Game data and time to beat provided by [IGDB](https://www.igdb.com)
- Achievements (names, descriptions, icons and rarity) from [Steam](https://store.steampowered.com) and [RetroAchievements](https://retroachievements.org), shown straight from their servers, with a link to the game's page at the source. Zerômetro only shows metadata: no ROMs, hashes or emulators
- When syncing with Steam, the instance stores only your public SteamID, the profile's name and avatar, the unlocks and the hours per game, in its own database, plus when the last automatic sync ran and its error, if any, and the apps you ignored when importing. "Disconnect" in Settings deletes the profile and that state (what was already synced stays)
- PlayStation trophies and hours are read from Sony's PSN through an unofficial API. The instance stores the PSN ID, the accountId, the avatar, the earned trophies and the hours per game, plus the state of the last sync and the ignored games. "Disconnect" deletes the PSN ID and that state (what was already synced stays)
- The MCP OAuth server (`src/server/oauth/`) was adapted from [my-scratchpad](https://github.com/Levieber/my-scratchpad) (MIT)
- A personal project, not affiliated with IGDB, Twitch, Valve, RetroAchievements, Sony or any publisher

---

## 📄 License

[MIT](./LICENSE)

---

## 🚀 Deploy (Railway)

The admin hosts **one** instance for the group, in their own Railway project and with their own secrets, and invites their friends. Other groups can host theirs: they all build from the same repository, so a push to `main` here reaches all of them. The infrastructure lives in [`.railway/railway.ts`](.railway/railway.ts) ([Railway IaC](https://docs.railway.com/infrastructure-as-code)): a `web` service built from the [`Dockerfile`](Dockerfile) from `main` on GitHub, with a volume at `/data` for SQLite (a single replica). Migrations run when the server boots, because the volume isn't mounted during build or pre-deploy.

What changes from one instance to another **isn't in the code**: `railway.ts` reads it from the environment of whoever runs plan/apply (mise loads your `.env`):

| Variable                  | What for                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `ZEROMETRO_DOMAIN`        | Custom domain (e.g. `zerometro.example.com`). Optional: without it, the instance uses the domain Railway generates |
| `ZEROMETRO_VOLUME_REGION` | Volume region (default: `us-west2`). Only change it if your volume already exists in another region                |
| `ZEROMETRO_BACKUP`        | Database backup: `railway` (default, creates a Railway bucket), `externo` (R2 or another S3) or `desligado` (off)  |
| `ZEROMETRO_BACKUP_REGION` | Railway bucket region: `sjc`, `iad` (default), `ams` or `sin`. Can't change after it's created                     |
| `TZ`                      | The instance's time zone (default from `mise.toml`: `America/Sao_Paulo`)                                           |

Testing the image locally (needs Docker):

```sh
bun run docker:run   # builds and starts at http://localhost:3000 with the secrets from .env
```

First deploy (needs collaborator access to the repository and the [Railway GitHub app](https://docs.railway.com/guides/github-autodeploys) with access to it):

```sh
railway login
railway init --name zerometro      # creates YOUR project and links this folder (or: railway link)

# (optional) custom domain: in .env
echo 'ZEROMETRO_DOMAIN=zerometro.example.com' >> .env

bun run deploy:plan               # check what will be created
bun run deploy:apply              # creates the service, the volume, the backup bucket and the custom domain

# Secrets (once; railway.ts uses preserve() and never stores values).
# The production token is what you'll type to sign in as admin: keep it in a password manager.
railway variable set --service web "$(bun run --silent token)" --skip-deploys
# Sign-in key: with it, changing the token doesn't sign your friends out.
railway variable set --service web SESSION_SECRET="$(openssl rand -hex 32)" --skip-deploys
railway variable set --service web IGDB_CLIENT_ID=... IGDB_CLIENT_SECRET=... --skip-deploys
# (optional) achievements: one or both
railway variable set --service web STEAM_WEB_API_KEY=... RA_API_KEY=... --skip-deploys

# Without a custom domain: generates https://<name>.up.railway.app
railway domain --service web
```

With a custom domain, create in your DNS the record Railway shows under the service's _Settings → Networking_. The deploy that `apply` triggers fails until the secrets exist (without `ZEROMETRO_TOKEN` the server doesn't even start, and doesn't touch the database); after them, `railway redeploy --service web`. From then on, each push to `main` triggers a new deploy. Sign in with the token, set your password in **Settings → Your account** and invite your friends in **People**.

**See or change the token:** `railway variable list --service web` shows the current one. To change it (e.g. it leaked), run `railway variable set --service web "$(bun run --silent token)"`. With `SESSION_SECRET`, nobody is signed out; without it, the new deploy signs out every device and disconnects every MCP connector of every profile. Changing `SESSION_SECRET` signs everyone out.

**Migrating from a single-person instance:** just deploy. The migration turns the owner into the admin (`@owner`) without touching any game data; devices ask to sign in again (sign in with the token and set the password), and the claude.ai connector that was already linked keeps working as the admin (as long as `SESSION_SECRET` isn't set: with it, old connectors need to be linked again).

Infrastructure changes: edit `.railway/railway.ts`, run `bun run deploy:plan` and then `bun run deploy:apply`. Always run them with **your** `.env`: without `ZEROMETRO_DOMAIN`, the plan deletes the instance's `PUBLIC_URL`. If the plan deletes something (variables or resources that left `railway.ts`), apply refuses until you confirm with `railway config apply --confirm-destructive`. Check in the plan beforehand that only what you expect goes away.

### Database backup

SQLite is continuously copied to an S3 bucket by [Litestream](https://litestream.io), which runs in the same container as the server ([`deploy/entrypoint.sh`](deploy/entrypoint.sh), [`deploy/litestream.yml`](deploy/litestream.yml)):

- each change reaches the bucket in about 1 second, and a deploy or restart syncs whatever is left before shutting down;
- there's a full snapshot per day and 7 days of history, so you can go back to any point in the last week;
- if the volume is empty (lost or recreated) and there's a backup, the database is restored before the server starts;
- if the bucket goes down, the site stays up and the error shows up in the log (`railway logs`).

By default, `railway.ts` creates a **Railway bucket** (`zerometro-backups`, region `iad`, away from the volume) and links the credentials to the service. It costs US$ 0.015 per GB-month, and a Zerômetro database is a few MB.

**R2 or another S3:** set `ZEROMETRO_BACKUP=externo` in `.env` (no Railway bucket is created) and set the credentials on the service:

```sh
railway variable set --service web --skip-deploys \
  BACKUP_BUCKET=zerometro-backups \
  BACKUP_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com \
  BACKUP_ACCESS_KEY_ID=... BACKUP_SECRET_ACCESS_KEY=...
```

On R2, create an API token with _Object Read & Write_ permission on that bucket only. Other optional variables are `BACKUP_REGION` (default `auto`), `BACKUP_PATH` (folder in the bucket, default `zerometro`) and `BACKUP_FORCE_PATH_STYLE` (default `false`; use `true` for MinIO and the like).

**Restoring:**

- **Lost volume:** it's automatic, just start with an empty volume.
- **Going back in time** (e.g. you deleted something by mistake): `bun run backup:restore -timestamp 2026-11-20T15:00:00Z` downloads the state before that moment to `data/restaurado-*.db`, without touching the instance. Needs Docker and the linked project (`railway link`). Without `-timestamp`, it downloads the current state.
  - To put that file in production: stop the service, upload the file with `railway volume files upload data/restaurado-....db /zerometro.db` and delete `zerometro.db-wal`, `zerometro.db-shm` and the `.zerometro.db-litestream` folder from the volume (`railway volume files delete`). Then start the service again.
