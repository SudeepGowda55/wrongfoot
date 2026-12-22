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

## slice-2-learning-guard

- Started 23 Dec 00:01 IST, took 446 s, exit code 0
- Session: `session-261223-000155-15k3`

```text
Read .junie/guidelines.md first and follow it. The game already plays end to end with a random guard. Now make the guard learn. Keep the interface choose() / learn(move) the same so game.js does not change.

1) tools/learn-prior.mjs (Node, no dependencies). Reads data/human-moves.json ("moves" is an array of 40-character strings of 0, 1, 2, one per person). Uses only the people at even array positions (0, 2, 4...); the others are held out for measuring. It writes src/prior.js, which sets WF.prior.
The data is rock, paper, scissors and our game is three gates, so the names of the options must not matter. So the prior is label-free: for each move, take the previous k moves (k = 1, 2 and 3), rename them newest first in order of first appearance (the newest move is "a", the next different one going back is "b", then "c"), and write that as a key, newest first. Example: the previous moves were left, right, left (oldest to newest): the newest is left = a, before it right = b, before it left = a, so the key is "aba". Then count which renamed option came next: a, b, or c. If the next move is an option not seen in those k moves, it counts as the next unused letter. For the key "a" (k = 1) and "aa", "aaa", only a and "b" (meaning: either of the two others) are possible.
Output shape: WF.prior = { "a": [counts for a, b, c], "ab": [...], ... } with a short header comment saying the file is generated, by which command, from which data (paper and CC0 licence), and how many people.

2) src/guard.js: WF.createGuard(random = Math.random). It scores each gate by multiplying together:
 - the prior: take the longest key available (up to 3 previous moves) for the player's moves so far, and turn its counts into a probability per gate. When options are lumped together (nothing or not all letters seen yet), split that share evenly among the unseen gates. At the very first pass there is no prior.
 - three live habits counted only from this run, each a count table with +1 smoothing (count + 1) / (total + 3), and a habit that has never been seen before multiplies by 1: (a) what the player did after the same last gate, (b) what they did after the same last two gates in order, (c) the step pattern: with step = (new gate - old gate) mod 3, which step they took after the same previous step.
 The guard picks the gate with the highest score; exact ties are broken with random(). Keep it readable: a small function per idea.

3) tools/measure.mjs (Node, no dependencies): measures the real shipped files, not a copy. It imports ../src/prior.js and ../src/guard.js and plays 40 passes against the guard for each player below, using a small seeded random generator so that results repeat exactly. Print a table: player, runs, guard hit rate %, standard error, average passes through of 40.
 Scripted players, 2000 runs each: always the same gate; sweep left-middle-right; strict back-and-forth between two gates; "after left goes middle 80% of the time, otherwise random"; "never repeats a gate, otherwise random"; truly random.
 Real people: the held-out people from data/human-moves.json (odd positions), played once each with 20 different tie-break seeds and averaged per person before the standard error is taken.
 For the held-out people and the random player also show two ablations: prior only, and live habits only. Let createGuard accept a second argument { prior = WF.prior, live = true } for this.

4) Add src/prior.js to index.html before guard.js.

Run both tools, run node --check on all files, and report the table exactly as printed.
```

Files after the run:

```text
 M index.html
 M src/guard.js
?? src/prior.js
?? tools/learn-prior.mjs
?? tools/measure.mjs
 index.html   |   1 +
 src/guard.js | 120 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++--
 2 files changed, 118 insertions(+), 3 deletions(-)
```

Outcome: worked first time. I read guard.js, learn-prior.mjs and measure.mjs line by line against the task and found no errors; the numbers are close to an independent rough simulation made before the build. Honest reading of the table: on the held-out people the prior alone (45.0%) does almost as well as prior plus live habits (45.5%); the live habits are what catch a player with a personal pattern.

## slice-3-what-gave-you-away

- Started 23 Dec 00:09 IST, took 376 s, exit code 1
- Session: `session-261223-000953-1e7m`

```text
Read .junie/guidelines.md first and follow it. Next piece: the end screen must show the exact habit that gave the player away, from this run's own moves only (never from the prior).

1) src/habit.js: WF.findHabit(moves, picks) returns null or the strongest habit. Pure function, no DOM. A habit is a rule "in this situation the player did this". Go through every candidate and count, over the whole run, n = how often the situation came up, k = how often the player did the thing, positions = the pass indexes of those k, caught = how many of those k positions had picks[i] === moves[i]. Candidates:
 - "gate": went to gate X (situation: every pass, chance 1/3)
 - "switch": picked a different gate from the one just used (situation: every pass after the first, chance 2/3)
 - "sweep": kept moving in the same direction, i.e. the step (new - old) mod 3 is non-zero and the same as the previous step (situation: the previous step was non-zero, chance 1/3)
 - "return": went straight back to the gate used before the last one (situation: the last two gates differ, chance 1/3)
 - "after1": after gate X went to gate Y (chance 1/3), every X, Y
 - "after2": after gates X then Y went to gate Z (chance 1/3), every X, Y, Z
 Strength: z = (k - n*chance) / sqrt(n*chance*(1-chance)). Ignore candidates with n < 4 or caught < 2. Take the highest z; on a tie the earlier kind in the list above wins. If the best z is below WF.HABIT_MIN_STRENGTH return null: that run has no habit worth naming.
 Return { kind, gates, n, k, caught, positions, strength } where gates is the list needed to draw it (e.g. [X, Y, Z]; [] for switch, sweep, return).

2) Extend tools/measure.mjs with a second table: for minimum strengths 2.0, 2.5, 3.0, 3.5 and 4.0, the share of truly random players and of held-out real people who would be told they have a habit (use full guard, same seeds). Then set WF.HABIT_MIN_STRENGTH in habit.js to the lowest of these where at most 5% of random players are told so, with a comment giving the reason and the measured share. Also check that the scripted players are told the right thing: always same gate -> gate, sweep -> sweep, back-and-forth -> return, "after left goes middle 80%" -> after1 [0, 1] in most runs, "never repeats" -> switch in most runs. Print those as a third table with the share of runs naming the expected habit.

3) End screen in index.html, src/ui.js, src/style.css. Replace the small floating card with a full end screen over the lanes: a solid very light panel (#f6f2ff) filling most of the screen, ink text. In reading order:
 - the score, very large, "of 40", and beside it in small text "Pure chance gets about 27."
 - heading "What gave you away", then the habit as one big line that can be read without words: gate icons (small shapes: round arch, pointed roof, flat top, in the lane colour with an ink outline) joined by arrows, for example [left] [right] arrow [middle], and under it a plain sentence: gate "You went left 21 of 40 times." / switch "You changed gate 34 of 39 times." / sweep "You kept moving the same way 12 of 15 times." / return "You went straight back 14 of 18 times." / after1 "After left, you went middle 9 of 11 times." / after2 "After left then right, you went middle 5 of 5 times." followed by "The guard caught you on it 7 times." For switch, sweep and return draw a fitting small example with the icons.
 - when there is no habit: heading "Nothing gave you away", sentence "The guard found no habit. It was guessing."
 - all 40 passes as a ribbon in rows (20 per row on wide screens, 10 on phones), big enough to see: chosen gate as its icon shape and colour, caught ones marked with the guard's two eyes, and the passes in habit.positions lifted and outlined while the others are dimmed.
 - the "Next player" button, large, always visible without scrolling at 390x844, 360x640, 1280x800, 1920x1080 and 844x390 (phone on its side).
 The small ribbon at the bottom of the play screen should sit on a solid ink bar so the tiles can be seen on all three lanes, with a bit more height.

Run node --check on all files and tools/measure.mjs, and report the tables exactly as printed.
```

Files after the run:

```text
 M index.html
 M src/style.css
 M src/ui.js
 M tools/measure.mjs
?? src/habit.js
 index.html        |  13 ++-
 src/style.css     | 258 ++++++++++++++++++++++++++++++++++++++++++++++++------
 src/ui.js         | 102 +++++++++++++++++++--
 tools/measure.mjs |  68 ++++++++++++--
 4 files changed, 399 insertions(+), 42 deletions(-)
```

Outcome: the run ended with exit code 1. Junie finished the edits and its own checks, then stopped with "Failed to build 'issue.md.junie_standalone'" while writing its summary. I checked the files instead: habits are counted correctly, the scripted players are told the right habit (tables above come from running tools/measure.mjs again), and it plays on four screen sizes. Two things to send back: (1) my 5% rule was too strict, because at strength 3.5 only 22% of real people would be told anything, and "It was guessing" would be untrue for most of the others; (2) the end screen leaves a big empty gap and its ribbon rows overlap on phones.

## slice-4-booth-flow

- Started 23 Dec 00:22 IST, took 672 s, exit code 0
- Session: `session-261223-002301-lg14`

```text
Read .junie/guidelines.md first and follow it. Next piece: everything a booth needs between players.

1) Honest habit levels. In src/habit.js set HABIT_MIN_STRENGTH to 3 (about 1 random player in 20 passes it; say so in the comment) and stop returning null for weaker ones: return the best candidate with a field clear = strength >= HABIT_MIN_STRENGTH. Return null only when there is no candidate with strength of at least 1.5. On the end screen: clear -> heading "What gave you away". Not clear -> heading "Your closest thing to a habit" and after the caught sentence add "That could be luck." null -> heading "Nothing gave you away", sentence "No habit stands out in these 40 passes." (use the real number of passes played). Never say the guard was guessing. Use "once" / "twice" when the caught count is 1 or 2. Update tools/measure.mjs to match (the "told they have a habit" columns count clear ones).

2) src/board.js: today's leaderboard on this device only. WF.board = { today(), qualifies(score), add(initials, score), clear() }. Keep it in localStorage under one key as { day, rows } where day is the local calendar date; when the date changes the old rows are dropped. Keep the best 8, highest first; on equal scores the earlier one stays ahead. Only three letters A-Z and the score are stored, nothing else. If localStorage is unavailable or holds broken data, keep working from memory. A run with a score of 0 never qualifies. Refuse a short list of rude three-letter words: show the pad again with a gentle shake.

3) End screen. On wide screens two columns: left = score, habit, the 40-pass ribbon; right = today's board. On phones upright: stacked in one screen without scrolling (score and habit first, then ribbon, then board area, then button). If the score qualifies, the right side first shows "Top 8 today" with three letter boxes and an A-Z letter pad with big keys plus a delete key. The third letter saves at once and shows the board with the new row highlighted. Letters can also be typed on a keyboard, Backspace deletes. Entering initials is optional: "Next player" is always there, one tap, and also Enter. Space must not type anything. If it doesn't qualify, show the board directly. Fix the empty gap in the middle and the overlapping ribbon rows on phones (each tile needs its own space), and the wide tiles in the 844x390 layout.

4) Attract screen plays itself so that a passer-by understands without reading: a scripted player (a drawn hand that taps a gate, about one pass every 0.9 s) plays against the real guard with an obvious habit (left, middle, right, left...), so the guard starts out wrong and then catches it again and again; after 14 passes it changes to random picks and starts getting through again; after 24 passes it starts over with a new guard. Reuse createRun and the same animation code as real play; do not write a second version of it. Show a small bar along the bottom with today's best (up to 5: initials and score) or, when the board is empty, "Be the first on today's board". Tapping any gate stops the demo at once and starts a new run with that gate as the first pick.

5) Leaving: no input on the end screen for 25 s, or no pick for 15 s during play, goes back to attract. Staff can clear today's board: press and hold the board title for 3 s, then a small "Clear today's board?" with Clear and Keep.

6) Kiosk behaviour: no text selection, no context menu, no double-tap zoom, no pinch zoom on gates, no long-press callouts. Ignore key repeat.

7) Offline: sw.js at the project root that stores every file the game needs on install and answers from the store first, then refreshes it in the background when online. Register it only on http or https. Add a small site.webmanifest (name Wrongfoot, display fullscreen, colours) and icon.svg (the guard's two eyes and big shoes on the three lane colours), both local.

Split src/ui.js into sensible files if it goes much past 250 lines (for example src/stage.js for the gates, guard and runner animation, src/endscreen.js for the end screen). Run node --check on all files and tools/measure.mjs and report the habit tables exactly as printed.
```

Files after the run:

```text
 M index.html
 M src/habit.js
 M src/style.css
 M src/ui.js
 M tools/measure.mjs
?? icon.svg
?? site.webmanifest
?? src/board.js
?? src/endscreen.js
?? src/input.js
?? src/stage.js
?? sw.js
 index.html        |  53 ++++--
 src/habit.js      |   9 +-
 src/style.css     | 473 ++++++++++++++++++++++++++++++++++++++++++++++++++++++
 src/ui.js         | 302 +++++++++++++++-------------------
 tools/measure.mjs |  12 +-
 5 files changed, 659 insertions(+), 190 deletions(-)
```

Outcome: works, looks rough. Played: the attract demo runs by itself, a tap starts a run, the letter pad and the board work, no console errors, no outside requests. The three habit levels read honestly. To send back: the end screen leaves half the screen empty on big displays and squashes the ribbon on phones; the demo hand is the same ink as the guard, so it cannot be seen; style.css has grown to 1192 lines of overrides on overrides and needs a clean rewrite.

