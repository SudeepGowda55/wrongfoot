# Junie run log

Every prompt sent to Junie CLI for this project, with its session id and what came back, in order. Failures stay in.
Junie CLI 26.12.2 (4327.11), free tier, run non-interactively from the project folder.

## slice-1-full-run

- Started 22 Dec 23:53 IST, took 190 s, exit code 0
- Session: `session-261222-235304-mdkx`

```text
Read .junie/guidelines.md first and follow it.

Build the first playable slice of Wrongfoot: one full run from start to finish. The guard is dumb for now (a random pick); the learning guard comes in the next task, so keep the guard behind a tiny interface.

Files to create: index.html, src/style.css, src/guard.js, src/game.js, src/ui.js. Load them with plain <script src> tags in that order (guard, game, ui).

src/guard.js: WF.createGuard(random = Math.random) returns { choose(), learn(move) }. choose() returns the gate (0, 1, 2) the guard will jump to. For now it is random and learn() does nothing.

src/game.js: pure rules, no DOM. WF.createRun({ guard, passes: 40, seconds: 60 }) returns an object with: state (moves, picks, through count, done), play(gate, now) and tick(now).
- The guard's pick for the next pass is chosen BEFORE the player acts and is kept inside the run. play(gate) compares with that locked pick, records both, calls guard.learn(gate), then locks the pick for the next pass. The UI must have no way to show the pick early.
- The 60 second clock starts at the first play, not when the screen opens. The run is done at 40 passes or when the clock reaches zero. Passes not used count as not through.

src/ui.js and index.html: three screens in one page: attract, play, end.
- The whole screen is the three gates: three full-height colour lanes side by side, each one a real <button>, so a standing player can hit them on a big touchscreen. Left has a round-arch doorway, middle a pointed-roof doorway, right a flat-top doorway, so gates are told apart by shape as well as colour. Lane colours: tangerine #ff7a1a, lilac #b79bff, emerald #00a86b. Ink #16122b.
- The guard is one big inline SVG character standing in front of the gates, in ink: a tall slab body with two big white eyes, two legs and two very big white shoes. It waits in the middle. When the player picks, it darts to its locked gate. If it is the player's gate: caught. If not: the player's door swings open (CSS perspective) and a small runner goes through.
- Input: pointerdown on a lane, or keys 1 2 3, or A S D, or left / down / right arrows. After a pick, ignore input for 300 ms, then the guard is back and the next pass is open. It must feel instant.
- During play show: seconds left as a big number and a thin bar, passes got through as a big number, and at the bottom a ribbon of 40 tiles. Each used tile takes the colour of the gate chosen; a caught pass is an ink tile with two small white eyes instead.
- Attract: the name Wrongfoot, the line "Pick a gate. Don't be predictable." and nothing else to read. Tapping any gate starts the run and counts as the first pick.
- End: the number got through "of 40", the full ribbon, and one big "Next player" button that goes straight back to attract. Enter or Space does the same.
- No scrolling on any screen size.

When done, check each file with node --check and list what you built.
```

Files after the run:

```text
?? index.html
?? src/
```

Outcome: worked first time. Played headless with Playwright at 1280x800 and 390x844 by touch: 40 passes, end screen, next player, no console errors, no outside requests. Seen and left for the look pass: the ink guard is hard to see against the ink doors, and the ribbon is faint.

