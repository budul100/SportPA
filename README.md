<p align="center">
  <img src="icons/icon-192.png" alt="SportPA logo" width="128" height="128">
</p>

<h1 align="center">SportPA</h1>

An offline-first web app for public address (PA) announcers at amateur sports events. It replaces handwritten lineup sheets with one screen per phase of the game: your announcement schedule, roster check-in, lineup introductions and live game tracking.

It runs entirely in the browser (plain HTML, CSS and JavaScript, no build step, no backend, no account). All data stays on your device.

**Try it or install it: <https://budul100.github.io/SportPA/>** (open the link once while online, then add it to your home screen, see *Installing on a tablet or phone*).

## Screenshots

| Schedule | Check-in |
| :---: | :---: |
| ![Schedule tab with the script for the breaks](docs/schedule.png) | ![Check-in tab with the home roster](docs/checkin.png) |
| **Intro** | **Game** |
| ![Intro tab with the lineup and the Announce next button](docs/intro.png) | ![Game tab with both rosters and the event log](docs/game.png) |

## Features

- **Schedule**: (tabs for Pre-game, Breaks and Post-game) your announcement script per game (sponsors, standings, notices), split into pre-game, breaks and post-game. Every item can carry a detail text. Pre-game items are checked off in the Intro tab, breaks and post-game in the Game tab. The Breaks checklist can be reset for every period or carried over (set per sport, see *Settings*). Save a schedule as a template per sport.
- **Check-in**: tabs for officials, away and home team (like Teams and Settings). Confirm who is present, change numbers on the spot, set tags (goalkeeper, captain, ...), add pronunciation hints, enter coaches and officials. Duplicate numbers are highlighted. Rows keep their order while you type numbers; *Sort by number* (or reopening the tab) sorts them again. Coaches are listed like players and can be checked off. Incomplete check-ins (no officials, no coach checked in for a team, nobody checked in for a team, players without number, duplicate numbers) are flagged with a warning on the tab and on the Check-in button. It is only a hint, shown in one box, and never blocks anything.
- **Intro**: large, readable introduction lists: Pre-game items (the match as "Home vs Away" plus your own items from the Schedule, e.g. last meeting, standings, top scorers), officials, away team and home team. The *Announce next* button can be placed left or right. Tap to strike off a name, or use the *Announce next* button to strike off the next one and scroll on. The order of officials, away and home team and the position of the coaches (before or after the players) are set per sport and can be changed per game in the Check-in tab (panel *Order*: officials first, in the middle or last, home or away first, together with *Priority tags*: first, last or off, e.g. last for a starting five). Check-in and Intro use the same order.
- **Game**: both rosters side by side. Tap a player to log a goal, foul or penalty, depending on the mode. Which of these a sport records, and which one is primary, is set per sport. Every goal, foul or penalty opens the Schedule panel for the announcement. With *Stop clock on entry* (Foul and Penalty mode) a foul or penalty also stops the clock. Entries for *Unknown* count in all totals and can be assigned later: tap the entry under *Assign unknown*, then the player. Running score, scorers in the top bar (sorted by goals, then number, with special goal types), undo. The event log shows time with seconds, period (e.g. `2/4` or `OT1`), player and action with the detail in brackets: the score after a goal, the foul number (`3/5`), or the card and duration of a penalty.
- **Copy a game**: use the copy button in the Games list (or *Copy contents from*) to create a game with the same schedule, officials and game settings but other teams.
- **Timeouts** (optional per sport): a button per team in the score bar of the Game tab counts timeouts (optionally against a limit, per game or per period) and logs them as events. The score bar also shows each team's total fouls.
- **Special goals**: per sport you can define goal types (penalty corner, home run, ...). Pick the type before tapping the scorer; it applies to that one entry.
- **Overtime**: after the last regular period the period buttons continue with `OT1`, `OT2`, ... (label configurable per sport).
- **Penalty cards**: per sport you define cards (e.g. green, yellow, red) with a colour, optional suspension durations and an exclusion threshold (`1` = red card, the player is marked out, like the fifth foul in basketball). A card without duration only records the event.
- **Penalty timers**: assign a penalty card and a player, the countdown starts only when you tell the app that play has resumed. Visual warning before the end, full-screen flashing at expiry until you confirm, so a return to play is never forgotten. The clock stops automatically when no penalty is left. The time of a penalty event is set to the moment its countdown actually starts.
- **Game clock** (optional, off by default): the countdown above runs on real time, but the referee's time is the scoreboard. In the Penalty row, switch *Game clock* on and choose the direction: `↓ counts down`, `↑ per period` (clock restarts every period) or `↑ whole game` (clock keeps running across periods). The direction is stored per game, so you can fix it on the spot when a scoreboard is set up differently than expected. Before you tap the player, type the scoreboard time on the numeric keypad in the right column (digits only, `C` clears, `523` = 5:23, `45` = 0:45). Leave it empty to skip it. The timer card then shows the start time and the clock time at which the penalty ends (`5:23 → 3:23`). If you could not type it in time, tap *⏱ Game time* on the timer card later. Typing a new time and tapping the time line replaces a wrong entry. If the penalty is longer than the time left in the period (needs the period length when the clock counts up), the countdown pauses automatically when the period ends and shows *Paused at end of period*. Restart it manually with *Start* (or the play button) in the next period. With the period length filled in, an end time beyond the period is carried into the next one (`13:45 (2/4)`). Without it, a countdown that runs out shows only the next period. The time is also written to the event log.
- **Fouls** (optional per sport): counted per player with a limit, e.g. water polo or basketball. Per sport you can choose whether scoring and fouls are tracked at all, which one is primary (the mode the Game tab starts in and returns to), and whether the app stays in the selected mode after an entry ("Keep mode").
- **Player tags per sport**: each sport has its own tags (goalkeeper, captain, libero, ...). Each team is assigned to a sport.
- **Generic by design**: sports, number and names of periods (halves, quarters, sets, innings, ...), scoring name, goal types, penalty cards and player tags are all configurable. The presets live in `defaults.json`.
- **Roster import**: paste a table copied from Word, a PDF or a web page. When appending to an existing roster, a name that exists without a number just gets the number, a known name with another number becomes a second player.
- **Team list order**: teams are grouped by sport in the Teams tab, alphabetically within each sport. The Games list shows the sport as a label on every game.
- **Team roster order**: in the Teams tab the roster can be sorted by number (default, players without number last) or by last name. This only changes the display. Rows keep their order while you type; tap the sort button (or reopen the team) to sort again.
- **Languages**: English and German. By default the app follows the browser language, it can be changed under Data > Language. Sports, cards, tags and the default schedule from `defaults.json` stay as they are (English), and so does everything you typed yourself. New languages are added as another dictionary next to `DE` in `js/i18n.js`.
- **Current time** with seconds is always visible.
- Works offline once installed, keeps the screen awake during the game where the browser supports it.

## Quick start

1. Open the app (see *Deployment* below) and add it to your home screen.
2. **Teams**: import or create two teams. *Data > Add sample teams* gives you two fictional ones to try things out.
3. **Games**: choose sport, then home and away team (only the teams of that sport are offered), create the game.
4. Work through the tabs: **Schedule**, **Check-in**, **Intro**, **Game**.

## Roster import

Copy a roster table and paste it under *Teams > New team* (choose the sport first), or select an existing team to append to or replace its roster. The parser reads cells and lines in order and understands:

| Token | Meaning |
| --- | --- |
| `7` | A number (1 to 3 digits). Applies to the next name. |
| `G`, `C`, ... | Any tag code of the team's sport (see *Settings*). Applies to the next name. Written behind a name (`Anna Spieker TW`) it applies to that name. |
| `Trainer:`, `Coach:`, `Staff:` | Everything after it is read as coaches or staff. |
| anything else | A player name. |

Names written as `Vollmer, Sebastian` are imported as `Sebastian Vollmer` (also for coaches, if only one word or a name particle such as `van` precedes the comma). Players without a number are imported without one. The import warns about duplicate numbers, duplicate names and players without number, and removes entries that appear twice (common when copying from a layout with repeated blocks). Numbers can stand before the name or below it (name first, then number). The layout is detected from the last entry of the pasted block. A name written twice in a row (for example once with an abbreviation like `K`) is imported once. When numbers come before the names, the first line before the first number is used as team name.

## Settings

- **Player tags** (per sport): short codes with a label and colour, e.g. `G` goalkeeper, `C` captain. Tags marked *Priority* are listed first in lineups. Tag changes also apply to existing teams and games of that sport.
- **Intro order** (per sport): order of officials, away and home team after Pre-game (default: officials, away, home) and whether coaches come before or after the players (default: after).
- **Sports**: name, number of periods, period name, overtime label, scoring (on/off, name), foul tracking (on/off, limit), primary record type, *Keep mode*, special goal types, penalty cards and whether the Breaks checklist is reset for every period, game clock default and period length. Both can be changed per game in the Penalty row. Defaults are provided for indoor and field hockey, water polo, volleyball, basketball, ice hockey, handball and baseball. A game keeps the settings it was created with, except for player tags and foul tracking (on/off), which follow the sport.
- **Penalty cards** (per sport): name, colour, suspension durations in seconds (comma separated for several options, e.g. `300, 600` for a yellow card; empty = no suspension) and *out at* (`0` = never, `1` = red card, `2` = out with the second card of that type).

## Presets (`defaults.json`)

Sports (including player tags, intro order, cards and goal types), the default schedule and the sample teams are read from `defaults.json` at startup, so you can adapt them without touching the code. The file is cached by the service worker like the app itself.

Presets only apply to new data. Existing installs keep their stored sports; *Data > Reset default sports* overwrites the shipped sports with the current presets (own sports are kept, existing games are not changed). If the file cannot be loaded (for example when opening `index.html` directly via `file://`), the app falls back to one minimal generic sport and shows a notice.

## Deployment

If you just want to use SportPA, open the link above, there is nothing to deploy. To host your own copy, SportPA is a static site. Any static host works, as long as it serves the files over HTTPS (required for the offline cache). GitHub Pages is the simplest option.

### GitHub Pages

Create a repository, push the files in the repository root and enable Pages:

```powershell
git init -b main
git add .
git commit -m "Initial commit"
gh repo create SportPA --public --source . --push
gh api -X POST repos/<your-user>/SportPA/pages -f "source[branch]=main" -f "source[path]=/"
```

Without the GitHub CLI: create the repository on github.com, push with `git remote add origin ...` and `git push -u origin main`, then enable *Settings > Pages > Deploy from a branch > main / (root)*.

The site is then available at `https://<your-user>.github.io/SportPA/` (the original lives at `https://budul100.github.io/SportPA/`). All paths are relative, so a sub-path works without changes.

### Installing on a tablet or phone

Open the URL once while online, then:

- **iPad / iPhone (Safari)**: Share > *Add to Home Screen*
- **Android (Chrome)**: menu > *Install app* or *Add to Home screen*

After the first load the app works without any network connection. Open it once online before the event so the cache is complete.

### Updating

When you change any app file (HTML, CSS, JavaScript, `defaults.json`, icons), increase `VERSION` in `sw.js`, otherwise installed copies keep serving the old cached version. New files also have to be added to `FILES` in `sw.js`. Devices pick up the new version on the next start after opening the app online (a second restart may be needed). The current version is shown in small text in the top right corner. If an installed copy is stuck on an old version, use *Data > Clear app cache and reload* (data is kept). Note that an app added to the home screen has its own storage, so clearing Safari's website data does not reset it.

## Data and backup

Everything is stored in the browser's local storage on the device. Nothing is ever sent to a server.

- Use *Data > Save as file* before and after events to keep a backup. *Data > Copy to clipboard* works as well.
- *Data > Load backup file* restores a backup and replaces all current data.
- Browsers can delete site data under storage pressure, and Safari may clear data of websites that were not used for a while. Installing the app to the home screen and keeping regular backups avoids surprises.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page skeleton, loads the stylesheet and scripts |
| `css/styles.css` | All styles |
| `js/config.js` | Constants and built-in fallback presets |
| `js/i18n.js` | Translation function and German dictionary |
| `js/state.js` | State, migration of stored data, helpers |
| `js/parser.js` | Roster import |
| `js/views.js` | HTML of all tabs, rendering |
| `js/actions.js` | Click and input handlers |
| `js/main.js` | Timer loop and start-up |
| `defaults.json` | Presets: sports with tags, default schedule, sample teams |
| `sw.js` | Service worker, cache-first, makes the app work offline |
| `manifest.json` | Web app manifest for installing the app |
| `docs/` | Screenshots used in this README (not part of the app, not cached) |
| `icons/` | App icons and their source image (the 192 px icon is also shown in the top left corner of the app) |

## Limitations

- No live data connection to leagues or scoreboards, rosters are imported by copy and paste.
- The scoreboard clock is not read or tracked. Events carry the wall-clock time, and the game time of a penalty is only what you type in. Penalty countdowns are started and stopped by hand. Overtime periods are assumed to be as long as regular ones when carrying a penalty over.
- Substitutions are not tracked.
- Data is per device and browser, there is no sync between devices (use the backup file).

## Development

There is no build step. The scripts are plain (non-module) scripts sharing one global scope, so their order in `index.html` matters. Open `index.html` in a browser, or serve the folder locally to test the service worker:

```powershell
python -m http.server 8000
```

then open `http://localhost:8000`.

## License

MIT, see [LICENSE](LICENSE).
