# Design

The interface is a paper gazette: warm paper, a serif, and thin rules. The tokens in `frontend/src/styles/tokens.css` are the contract. `frontend/src/index.css` loads Tailwind, `tw-animate-css`, the font files, then `tokens`, `gazette`, `header`, `dialog`, `home`, `guide`, `lesson`, `party`, `play`, and `stats`. `main.tsx` imports `index.css` only.

The play screen: givens, entered digits, pencil marks, and the number pad.

<p align="center">
  <img src="media/game-light.webp" alt="Play screen with givens, entered digits, pencil marks, and the number pad" width="280">
</p>

## Paper

`:root` (also `[data-theme="gazette"]`) and `html.dark`:

| Token | Light | Dark |
|---|---|---|
| `--background` | `#f3ecdf` | `#1c1814` |
| `--foreground` | `#1a1a1a` | `#e8dfd0` |
| `--card` | `#f6efe3` | `#241f19` |
| `--primary` | `#8b1e1e` | `#c44a3a` |
| `--play-accent` | `#1d5f91` | `#7eb3d4` |
| `--muted-foreground` | `#6b6458` | `#a39888` |
| `--border` | `#c9c2b5` | `#4a4338` |
| `--ink` | `#1a1a1a` | `#efe6d6` |
| `--rule` | `#2a2a2a` | `#cfc4b0` |

The paper surface:

| Token | Light | Dark |
|---|---|---|
| `--paper-top` | `#f3ecdf` | `#241e18` |
| `--paper-mid` | `#ebe4d6` | `#1c1814` |
| `--paper-bottom` | `#e0d7c6` | `#14110e` |
| `--paper-line` | `#d4cdc0` | `#3a342c` |
| `--paper-grain-opacity` | `0.16` | `0.28` |

`--paper-wash` is a vertical gradient from `--paper-top` through `--paper-mid` (48%) to `--paper-bottom`. `--paper-grain` is an inline SVG; the dark block keeps that image and sets `--paper-grain-blend` to `overlay` (light uses `multiply`). The dark block replaces `--paper-flecks`.

## Type

Source Serif 4 is `--font-sans`, `--font-display`, and `--font-mono`, with `"Times New Roman", serif` after it. Weights 400, 400 italic, 600, 700, and 700 italic are imported in `index.css`.

IBM Plex Sans (400 and 600) is the second face. Literal `"IBM Plex Sans"` declarations, with `ui-sans-serif, system-ui, sans-serif` after them, sit on `.gazette-stats-percent`, `.gazette-coach-card-warn .gazette-coach-card-text`, and `.gazette-coach-card-strengthen`.

## Radius

`--radius` is `0.25rem`. The `@theme` radii are `--radius-sm: 0.15rem`, `--radius-md: 0.25rem`, `--radius-lg: 0.35rem`, and `--radius-xl: 0.5rem`.

## Dark mode

Dark mode is the `dark` class on `html`. `@custom-variant dark` matches `&:is(.dark *)`. `html.dark` sets `color-scheme: dark`.

Settings stores `light`, `dark`, or `auto`. `auto` follows `appearanceSchedule.ts`: dark from 18:00 until 08:00. That choice is applied when `applyAppearanceTheme` runs, at launch and when the player changes Settings. No timer flips the theme while the app stays open.

## Home

Home has no header: the masthead, then the menu, then `Continue last game` or a fact at the bottom.

- The menu is two groups, `New game`, `Play with Friends`, `Learning (n/99)` and then `Guide`, `Settings`, `My Stats`, `Rating`. Only space separates them: all seven rows are one size, `clamp(1.4rem, 4vh, 1.8rem)` on a `clamp(2.75rem, 7.9vh, 3.6rem)` row, with no red and no capitals. The free space is shared above, between, and below the groups, so the menu fills the screen and everything fits without scrolling from 320×480 to 430×800. The one exception is 320×480 while the hint that another device is playing shows: the menu then scrolls by about 35px.
- `Continue last game` is the size of a menu row, red and bold. The fact in its place is `clamp(0.62rem, 2.95vw, 0.74rem)` on one line.
- The masthead title is `clamp(2.05rem, 8.8vw, 2.7rem)`; `Puzzle edition` and the date are `0.72rem`.
- `New game` opens a `GazetteDialog` (`styles/dialog.css`), the paper panel the lobby uses: the difficulty links, `Start game`, and a line about the unfinished game it will end.

## Header

Every screen except Home opens with `ScreenHeader` (`components/ScreenHeader.tsx`, `styles/header.css`): a three-column grid with the title in the middle and at most one action on each side, then the double rule. There is no back or home link in it: Telegram's back arrow does that (see [DECISIONS.md](DECISIONS.md#back-navigation)).

- The title is `clamp(1.15rem, 5.9vw, 1.45rem)`, `1.6rem` from 640px, and never wraps or truncates. The side columns are `1fr`, so a side action wider than its half of the free space moves the title over instead of covering it.
- A side action is `.gazette-header-action`: uppercase, `0.9rem`, muted, at least 44×44px.
- My Stats puts its `Stats · Games` tabs where the title goes. A party name is the header's second row.
- Guide and Learning put the language menu on the right: the flag and a down arrow, which open the list of languages.

## Class names

The stylesheets use `.gazette-*` together with the older prefixes `.home-*`, `.sudoku-*`, `.party-*`, and `.guide-preview-*`.
