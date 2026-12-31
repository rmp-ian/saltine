# saltine.wtf

Free browser games. Every folder is one page, and its name is its address: `roulette/` is saltine.wtf/roulette.

| Path | What it is |
|---|---|
| `index.html` | Front page: the cracker, three sections of games (Dueling Crackers, Shitty Mobile Game Remakes, Saltine Originals), the trophy shelf |
| `roulette/` | American Roulette |
| `shoot/` | Can You Even Shoot? Exported from Godot, computers only |
| `pachinko/` | Ragdoll Pachinko, solo and two-player |
| `ants/` | Ants! Uses the 3D library in `soup/` |
| `duel/` | Dueling Crackers: Four in a Row, Soup Pong, Soup Battle, Cracker Hoops, Breadstick Derby, Cracker Pool and Cracker Alley, played by text. The 3D ones use the 3D library in `soup/` |
| `freezer/` | Freezer Burn. Uses the 3D library in `soup/`. |
| `soup/` | Soup or Bust, solo and three-round challenges |
| `report/` | The bug report form every game shares |
| `trophies.js` | Trophies for the whole site |
| `404.html` | The page for a wrong address |

## Working on it

- Pushing to `main` updates the live site within a few minutes.
- **To add a game:** put it in its own folder with an `index.html`, add it to its section in the root `index.html` (remakes of mobile ads in `#shitty`, two-player text games as a row in `#duels`, everything else in `#ours`), and add a line to `GAMES` in `report/index.html` so it can link to `/report/?g=<key>`.
- **To award a trophy:** load `/trophies.js` and call `SaltineTrophies.add(id)`. Trophies are saved on the player's own device.
- **Pachinko:** raise the `?v=` number in `pachinko/index.html` when a script changes, or browsers keep the old one.
- **Can You Even Shoot?:** don't edit `shoot/` by hand. It's replaced by each new export.
- `CNAME` holds the custom domain. Don't delete it.

This repo is public. Never commit passwords or private keys. The Firebase settings in the games are meant to be public; the database rules are what protect the data.
