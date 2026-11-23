# Working on The Runed Deep 2

The active game starts at `index.html` and lives in `src/descent/`. Use the [README](README.md) for local launch commands, file ownership by feature, and the archived prototype tag.

- Design for the portrait phone viewport first. Check visible gear, loot markers and tap targets at gameplay zoom.
- Put turn outcomes and persistent state in the simulation. The UI draws the result and handles input. Preserve older campaign fields and visited floors when changing saves.
- Add mine sections and gear through the existing theme and item catalogs. The [theme guide](docs/adding-a-mine-theme.md) and [gear guide](docs/loot-progression.md) explain the artwork contracts.
- Run `npm run check`. For a change to movement, artwork or controls, exercise that path in an isolated browser campaign. A clean build alone cannot verify how it feels on a phone.
- Use an unpaired profile or a temporary `RUNED_SAVE_DIR` and separate `RUNED_PORT` for launcher tests. Keep real campaigns and pairing credentials outside Git.
