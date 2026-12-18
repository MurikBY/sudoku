# Design

The interface is a paper gazette: warm paper, a serif, and thin rules. The tokens in `frontend/src/styles/tokens.css` are the contract. `frontend/src/index.css` loads Tailwind, `tw-animate-css`, the font files, then `tokens`, `gazette`, `header`, `dialog`, `home`, `guide`, `lesson`, `party`, `play`, `finish`, and `stats`. `main.tsx` imports `index.css` only.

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

### Scale

Font sizes come from the `--type-*` tokens in `tokens.css`, one per role:

| Token | Size | Role |
|---|---|---|
| `--type-display` | `clamp(2rem, 9.2vw, 2.3rem)` | The Home masthead |
| `--type-title` | `clamp(1.25rem, 6.6vw, 1.6rem)` | A screen title, the My Stats tabs, `Puzzle solved` |
| `--type-cta` | `1.5rem` | The main button of a dialog, `Practice this`, the invite code, `Next puzzle` |
| `--type-dialog-title` | `1.375rem` | A dialog title |
| `--type-heading` | `1.25rem` | Guide topics, the lesson card title |
| `--type-lead` | `1rem` | List rows, inputs, uppercase section headings, the main Game Review button |
| `--type-body` | `0.9rem` | Body text, the language menu items |
| `--type-small` | `0.8125rem` | Secondary text, uppercase text buttons, difficulty and appearance choices |
| `--type-label` | `0.75rem` | Uppercase labels, the smallest text |

- Section headings in Guide and Rating are uppercase, bold, `--type-lead`, tracked `0.12em`.
- Difficulty and appearance choices are uppercase and bold, tracked `0.1em`; the chosen one is red and underlined.
- An input is at least `1rem`: iOS zooms the page when a smaller field takes focus.
- Outside the scale: the board, the number pad, the Rating rows, the coach card text, the newspaper backdrop, the Guide setting names and the `Appearance` label (`0.875rem`), the Learning technique rows (`1.0625rem`), the Home menu and `Continue last game`, which follow the screen height, and the time on the finish screen (`min(18vw, 4.5rem)`, shrunk by 5 / its length from six characters, so `125:30` is 5/6 of it).
- Not moved onto the scale yet: the error lines in Stats and Games, the back link of party results, the Games pager, the lesson confirmation, and `Solved!` after an analysis or a lesson.

## Radius

`--radius` is `0.25rem`. The `@theme` radii are `--radius-sm: 0.15rem`, `--radius-md: 0.25rem`, `--radius-lg: 0.35rem`, and `--radius-xl: 0.5rem`.

## Dark mode

Dark mode is the `dark` class on `html`. `@custom-variant dark` matches `&:is(.dark *)`. `html.dark` sets `color-scheme: dark`.

Settings stores `light`, `dark`, or `auto`. `auto` follows `appearanceSchedule.ts`: dark from 18:00 until 08:00. That choice is applied when `applyAppearanceTheme` runs, at launch and when the player changes Settings. No timer flips the theme while the app stays open.

## Home

Home has no header: the masthead, then the menu, then `Continue last game` or a fact at the bottom.

- The menu is two groups, `Start New Game`, `Play with Friends`, `Learning (n/99)` and then `Guide`, `Settings`, `My Stats`, `Rating`. Only space separates them: all seven rows are one size, `clamp(1.35rem, 3.75vh, 1.675rem)` on a `clamp(2.7rem, 7.6vh, 3.45rem)` row, with no red and no all-caps. The free space goes above, between, and below the groups in the proportion 1 : 0.7 : 1, so the menu reads as one block and still fills the screen and everything fits without scrolling from 320×480 to 430×800. The one exception is 320×480 while the hint that another device is playing shows: the menu then scrolls by about 35px.
- `Continue last game` is a little larger than a menu row, `clamp(1.45rem, 4.1vh, 1.85rem)`, red and bold. The fact in its place is `clamp(0.62rem, 2.95vw, 0.74rem)` on one line.
- The masthead title is `--type-display` in `--primary` red; `Puzzle edition` and the date are `--type-label`. `Puzzle edition` starts `clamp(0.75rem, 2.6vh, 1.35rem)` below the top, or the safe area when it is larger: about 12px at 320×480 and 22px on a 390×844 phone.
- `Start New Game` opens a `GazetteDialog` titled `New Game` (`styles/dialog.css`), the paper panel the lobby uses: the difficulty choices, `Start game`, and a line about the unfinished game it will end. Both dialogs share their sizes: an `18.5rem` panel, `1rem` under the title, the title at `--type-dialog-title`, the main button at `--type-cta`.

## Header

Every screen except Home and the finish screen opens with `ScreenHeader` (`components/ScreenHeader.tsx`, `styles/header.css`): a three-column grid with the title in the middle and at most one action on each side, then the double rule. There is no back or home link in it: Telegram's back arrow does that (see [DECISIONS.md](DECISIONS.md#back-navigation)).

- The title is `--type-title` and never wraps or truncates. The side columns are `1fr`, so a side action wider than its half of the free space moves the title over instead of covering it.
- A side action is `.gazette-header-action`: uppercase, `--type-body`, semibold, muted, at least 44×44px.
- A game has no big title: its level is `.gazette-header-label`, set like a side action but in ink, on the left. A party game in progress puts `Lobby`, a muted dot, and the level together on the left (`LOBBY · MEDIUM`): only `Lobby` is a button, and the middle stays empty in every language. A party game that is being checked, or whose finish failed, shows the level alone, as solo does; a finished solo or party game has no header (see [Finish screen](#finish-screen)). A lesson and an analysis keep a title.
- My Stats puts its `Stats · Games` tabs where the title goes. A party name is the header's second row.
- Settings puts the language menu on the right: the flag of the current language and a down arrow, which open the list of languages. Guide and Learning have no side action.

## Game

- The counters row under the header is `time · mistakes · hints`, with the sticky digit and pencil slots at its ends. When the row is wider than its box with the word `time` shown, that word is hidden from the eye (`sr-only`) and the time stays; a screen reader still reads it. The row is measured again after every render and whenever the row or the toolbar around it changes width: once the word hides, the row is only as wide as its content, so the toolbar is what shows that the word fits again. There are no breakpoints per language, and the slots and the other words do not change.
- The bottom bar labels `Hint`, `Undo`, `Clear`, `Pencil` are uppercase `--type-label` with `0.06em` tracking in every language. The pressed `Pencil` is bold, in `--play-accent`.

## Finish screen

A solo or party game that the server has counted ends on the finish screen (`components/FinishScreen.tsx`, `styles/finish.css`) instead of the board. It has no header, frame or close button: Telegram's back arrow goes to Home. A lesson and an analysis keep their own `Solved!`.

- Paper colors with the red `--primary` of Home: `.gazette-play-finish` on the play container turns off the blue `--play-accent` of the game.
- One centered column, `min(100%, 24rem)`, `1rem` at the sides and `max(1rem, var(--safe-*))` at the top and bottom, in four groups: the result, the comparison, the counters, the actions. The free height is shared equally above, between and below the groups, like `space-evenly`, by spaces that grow from zero; the spaces between groups keep at least `0.75rem`. When the groups are taller than the screen, it scrolls from the top and nothing is cut off. No rule separates the groups. The screen fades in over 0.35s.
- The result: the level and, for a clean win, a bold red `Clean win` in an uppercase `--type-label` line tracked `0.22em`; `Puzzle solved` as the `h1`; the time; the status line. The status line keeps one line of height when empty. It holds the new place or `Personal best` (uppercase bold red `--type-small`, underlined `1.5px`, only the place when both happen), or why a win is not rated (italic muted `--type-lead`; a no-break space keeps `not rated` together).
- The comparison: the time scale and a phrase (`2:25 faster than your average`, italic muted `--type-body`), or `First clean win on this level`, or no group at all for a win that is not clean when the player has no clean win on the level yet.
- The scale (`FinishTimeScale.tsx`): a line two thirds of the column wide, centered, with ticks without labels at its quarters, three dots at `t / (1.12 × the longest time)`. This game is a filled red dot above the other two; the averages are hollow. `This game` and its time sit above the line, `Your average` and `Everyone` below it, each centered on its dot (uppercase `--type-label`, the time in `--type-body`). A label stays inside the line, and the two lower labels keep the order of their dots and `0.75rem` between them (`useScaleLabelLayout` measures them, `placeScaleLabels` places them); the dots stay where they are. The line, ticks and dots are hidden from screen readers; the labels are read in order with their times.
- The counters: mistakes, hints and pencil marks in one row of three equal columns (at most `6.5rem` each), each a bold `--type-title` number in ink over its uppercase muted `--type-label` word. The links are `Review · Rating`, with `Party results` on a line of its own above them in a party game, uppercase semibold `--type-lead` buttons in ink of at least 44×44px. The row breaks only after a dot (`FinishDotRow.tsx`): no link wraps inside and no line starts with a dot.
- The actions (`FinishActions.tsx`): `Next puzzle`, bold red `--type-cta` like `Start game` in the New Game window, then the links. `Next puzzle` starts a solo game of this game's level, after a party too, without the New Game window and without changing the level in Settings. `Review` loads this game's review, then lets the play lock go and opens it.
- While either request runs, the button and the links are disabled, the button reads `Setting the type…` while a game is set up, and the back arrow does nothing (the screen holds it on top of the game's). The same holds from a tap that leaves the screen (`Review` once it has loaded, `Rating`, or the back arrow) until the next screen opens: a leave first lets the play lock go, and a game started in that wait would open after it. A failed request shows its reason in one `ErrorBanner` line above the button, which clears after five seconds, at the next tap, or when the screen goes; the start error that the New Game window shares is also dropped when the screen appears. Another device's play lock sends the screen Home, where Home says why.

## My Stats

- The table by level keeps each value on one line from a screen width of 360px (`white-space: nowrap` on `td`) and wraps the row labels instead. Below 360px the values wrap as before: otherwise the Ukrainian table is about 13px wider than a 320px screen.
- Party results head the metric columns with short words (`Пам.`, `Падк.`, `Пазн.` in BY), and each heading carries the whole word as its `aria-label`. `Player` and `Time` stay whole.

## Settings

Settings is one centered column: `Appearance`, the intro, the assist toggles, the link to the Guide, and the credit. The language is picked in the header, not in the column.

- `Appearance` is an uppercase label over a row of choices set like the difficulty choices: `light • auto • dark`. The chosen one is `aria-pressed`.
- The language menu button shows the flag of the current language, `1.6875rem` by `1.125rem`, and a down arrow. Its `aria-label` names the language in its own words, such as `Мова: Беларуская`, and it carries `aria-haspopup="menu"` and `aria-expanded`.
- The open list is a `menu`, named by `settings.language`, under the button on the right: `EN`, `BY`, `UA`, each a `menuitemradio` with its flag and its code in bold `--type-body`. The current language is in ink and underlined, `aria-checked`. Choosing one closes the list and changes the language at once. A tap outside the list or the back arrow closes it without a change.

## Learning

- A technique article sits in the middle of the space between the header and `Practice this`, or the bottom of the screen when the article has no practice: its first block has `margin-top: auto` and its last `margin-bottom: auto` in the flex column, so the free space is split equally above and below. An article taller than that space gets no free space and scrolls from its top.

## Mixing colors

Mix a color with `transparent`, `white`, or another near-neutral color in `srgb`. Chrome, which the Android Telegram app uses, treats a near-neutral color such as `--background` as having no hue when it mixes in `oklch`, then paints the result with hue 0, a pink: the dialog backdrop and the Home watermark glow turned pink that way. `oklch` stays for a mix of two saturated colors.

## Class names

The stylesheets use `.gazette-*` together with the older prefixes `.home-*`, `.sudoku-*`, `.party-*`, and `.guide-preview-*`.
