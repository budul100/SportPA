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

### Before the game

- **Schedule**: your announcement script per game, split into pre-game, breaks and post-game, reusable as a template per sport.
- **Check-in**: confirm players, coaches and officials, fix numbers, set tags and pronunciation hints. Missing or duplicate entries raise a warning, which never blocks anything.
- **Intro**: large lineup lists in your preferred order. Tap a name or use *Announce next* to strike it off.
- **Copy a game**: same schedule, officials and game settings with other teams.

### During the game

- **One-tap tracking**: goals, fouls, penalties and timeouts, with the running score in the header, event log and undo. Final score and scorers are listed in the *Post-game* tab. In basketball the column header shows the team fouls of the quarter and of the game. Each goal, foul or penalty shows the event log for the announcement and hides the schedule.
- **Unknown player**: record now, assign the player later.
- **Sets and points**: score per set with sets won and team points (volleyball), 1, 2 or 3 points per basket (basketball).
- **Substitutions**: mark who is waiting and who leaves, then announce the change (see *Substitutions*).
- **Penalty timers**: countdowns with warnings, optionally linked to the scoreboard time (see *Penalties and game clock*).

### Setup and general

- **Any sport**: periods, overtime, scoring and goal types, penalty cards with foul limit and player tags are configurable per sport (see *Settings*).
- **Teams**: import rosters by copy and paste (see *Roster import*), grouped by sport and sortable by number or last name.
- **Offline first**: installable, works without a network, all data stays on the device.
- **English and German**: follows the browser language, can be changed under *Data > Language*. Presets and your own entries are not translated.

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
| `G`, `C`, ... | Any tag code or tag label of the team's sport (see *Settings*), e.g. `G` or `Goalkeeper` (labels and multi-character codes ignore case, labels may contain spaces). Applies to the next name. If the first tag in the table stands behind a name (columns like number, name, nation, year, position), all tags apply to the name before them. Written directly behind a name (`Anna Spieker TW`) it applies to that name. |
| `2006`, `GER`, `Nation`, `--` | Years of birth, three-letter nation codes (unless they are a tag code), column headers and separators without letters are skipped. |
| `Trainer:`, `Coach:`, `Staff:` | Everything after it is read as coaches or staff. |
| anything else | A player name. |

Names written as `Vollmer, Sebastian` are imported as `Sebastian Vollmer` (also for coaches, if only one word or a name particle such as `van` precedes the comma). Players without a number are imported without one. The import warns about duplicate numbers, duplicate names and players without number, and removes entries that appear twice (common when copying from a layout with repeated blocks). Numbers can stand before the name or below it (name first, then number). The layout is detected from the last entry of the pasted block. When appending, tags and numbers of players that already exist in the team are merged into them instead of creating a second entry. A name written twice in a row (for example once with an abbreviation like `K`) is imported once. When numbers come before the names, the first line before the first number is used as team name.

## Substitutions

Optional per sport, on by default for basketball. In *Substitution* mode, tap the starting lineup of both teams once. Afterwards tap the bench players who are waiting to come in, and at the change the players who leave, then *Substitute*. The event log shows who came in and who left. *Undo* or deleting the entry reverts the change.

## Settings

- **Sports**: name, periods and their names, overtime label, scoring and goal types, point values, set scoring, substitutions, foul limit, timeouts, primary record type, *Keep mode*, penalty cards, game clock and reset of the Breaks checklist per period. Presets cover indoor and field hockey, water polo, volleyball, basketball, ice hockey, handball and baseball.
- **Penalty cards**: name, colour, suspension in seconds (e.g. `300, 600`; empty = none) and *out at* (`0` = never, `1` = first card, `2` = second card). Cards marked as *Foul* also count together towards the foul limit of the sport (e.g. water polo: exclusion and penalty foul; basketball: foul).
- **Player tags**: short codes with label and colour, e.g. `G` goalkeeper. *Priority* tags can be listed first or last in lineups.
- **Tag visibility**: tags can be shown or hidden separately in Check-in, Intro and Game.
- **Coaches and bench**: two separate switches let coaches (by name) and the bench receive cards in penalty mode; counting them as team fouls is a third switch. A card with *Out at* 1 sends off players and coaches and never stays preselected.
- **Replace**: every goal or penalty among the latest events can be changed to another type, keeping player and time.
- **Intro order**: order of officials, away and home team, and coaches before or after the players. Can be changed per game under *Order* in the Check-in tab.

Game clock direction and period length can also be changed per game in the Penalty row. A game keeps the settings it was created with, except for player tags, tag visibility, clock stop, penalty timers, coach cards, bench cards and keeping the mode, which follow the sport.

## Penalties and game clock

**Timers**

- Choose a card, then tap the player. The countdown starts only when you confirm that play has resumed.
- The screen warns shortly before the end and flashes on expiry until you confirm.
- *Stop clock on goal* and *Stop clock on penalty* (each optional, set per sport under *Settings > Match structure*) stop all running countdowns as soon as you tap the mode button or record the entry.
- *Penalty timers* can be switched off per sport (default for water polo). The clock direction is only offered with penalty timers and at least one card with a duration.
- *Record game time of goals* (per sport, default for ice hockey) shows the keypad in goal mode.

**Game clock** (optional, off by default) records the scoreboard time and shows when a penalty ends.

- Switch it on in the Penalty row: `↓ counts down`, `↑ per period` or `↑ whole game`.
- Type the time on the keypad (left column, above the running penalties) before tapping the player (`523` = 5:23, `45` = 0:45, `C` clears). The timer then shows e.g. `5:23 → 3:23`.
- `×` closes the keypad if you do not want to enter a time. Tap *Penalty* to show it again.
- To add or correct it later, use *⏱ Game time* or tap the time line on the timer card.
- A penalty that outlasts the period pauses at the period end. Restart it with *Start* in the next period. This needs the period length if the clock counts up.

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

When you change any app file (HTML, CSS, JavaScript, `defaults.json`, icons), increase `VERSION` in `sw.js`, otherwise installed copies keep serving the old cached version. New files also have to be added to `FILES` in `sw.js`. Devices pick up the new version on the next start after opening the app online (a second restart may be needed). The current version is shown in small text in the top left corner. If an installed copy is stuck on an old version, use *Data > Clear app cache and reload* (data is kept). Note that an app added to the home screen has its own storage, so clearing Safari's website data does not reset it.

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
