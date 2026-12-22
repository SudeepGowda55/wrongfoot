# How Junie built Wrongfoot

Junie, the JetBrains coding agent, wrote all of the game code. It ran as Junie CLI 26.12.2 on the free tier, from the project folder, one written task at a time. No game source file was edited by hand.

Every prompt, session id, run time and outcome is in [`.junie/log.md`](.junie/log.md), in order. This page is the short version.

Junie did not work alone. A second AI assistant, working under the entrant's direction, wrote the task prompts, played and measured each result, and wrote these documents. One agent built, the other one checked and sent the faults back. Where the log says "I", that is the second assistant.

## The way of working

1. Write one task for one slice of the game. Say what must be true at the end and what must not change.
2. Run Junie once.
3. Check the result: play it in a headless browser, read the screenshots, measure what can be measured. The first runs were played at two to four screen sizes and run 2 was checked by its code and numbers only. From the new stage on it was mostly five to seven sizes. The log says what was checked each time.
4. Write down the outcome, faults included. Commit. Put the faults into the next task.

Two files kept this steady. [`.junie/guidelines.md`](.junie/guidelines.md) holds the rules that never change (no framework, no network, works by double-click, readable files), and every task starts with "read it first". The log keeps the story straight.

## The runs

| Run | Time | What came back |
|---|---|---|
| 1. One full run, guard picks at random | 190 s | Playable first time |
| 2. The learning guard, its prior, and the measuring tool | 446 s | Right first time |
| 3. "What gave you away" | 376 s | Work done, then Junie crashed while writing its summary |
| 4. Booth flow: board, attract demo, offline | 672 s | Worked, looked rough |
| 5. New stage | about 7 min | Cut off from outside half way; the page was broken |
| 5b. Finish the stage | 392 s | Finished from what was on disk |
| 6. Eleven faults on the stage | 561 s | All eleven fixed |
| 7. End screen redrawn | 448 s | Right structure, details off |
| 7b. Nine faults on the end screen | 582 s | Seven fixed, two not |
| 8. Sound and mute, plus the two leftovers | 367 s | Worked, far too quiet |
| 9. Upright kiosks and sound levels | 485 s | Worked |
| 10. Two last touches | 76 s | Worked |
| 11. A longer memory for the guard | 127 s | Right first time |
| 12. A true picture of the habit, light inside the arch | 86 s | Right first time |
| 13. Link preview tags for the hosted page | 45 s | Right first time |

That is about 88 minutes of Junie's time in 15 runs.

## Key challenges

**A guard that is fair and still good.** The task fixed the order of events: the pick is locked before the player acts, and the page gets no way to read it. Junie put the lock inside the run object, so the rule is kept by structure and not by care. It also wrote a measuring tool that loads the shipped files, not a copy. That tool gave the numbers in the README, including the awkward one: on real people the starting idea does most of the work, and learning live adds next to nothing on that data (45.0% without it, 45.2% with it). It is what catches players with a strong pattern of their own.

**The most predictable player could win.** A review after run 10 tried every short loop against the guard. Repeating left, left, middle, middle, left, middle, left got 34 of 40 every time, because the guard looked back two gates only and the loop was built out of exactly what it could not see. That broke the one promise of the game. Run 11 let it look back up to four gates, with one counting function instead of near-copies. The same loop now scores 9, and none of the 265,719 loops up to 11 gates long beats pure chance. Random players still get about 27.

**Telling people the truth about their habit.** The first task said to name a habit only when at most 1 in 20 random players would get one. Junie measured the levels, and the numbers showed that the rule in the task was bad: at the level it led to, only 22% of real people would hear anything, and the text for everyone else ("it was guessing") would often be false. The rule was changed to three honest levels. The mistake was in the prompt, not in the code.

**Picking up a broken page.** Run 5 was stopped half way, with new HTML and CSS on disk and the old JavaScript still driving them. The next task did not repeat the brief. It listed what existed, called it the contract, and named each missing piece. Junie finished it in one run.

**Looks need concrete words.** "Make it look good" was never used. What worked was naming the fault and the measure: "the guard is about 55% of the doorway height, make it 78%", "the light must be a trapezoid that starts as wide as the doorway". Run 6 had eleven points like that and all eleven came back right.

**Faults that only show when you play.** Junie said itself that it had not looked at the pages in a browser. Playing and measuring them found dimmed tiles that never dimmed because an animation held them at full strength, sounds that peaked between 0.5% and 12% of full level, and an end screen that fell apart on upright kiosk screens. That last size was missing from the task's own list. The same goes for the picture on the end screen: it showed the middle gate to a player who had only used left and right, under a sentence that was correct. Each one went back with what was seen, and a later run fixed it. One more was caught by reading the input code before it happened: A, S and D are both gate keys and letters, so a player still tapping after the last pass would have typed initials by accident.

## What Junie did not do

- The move data (`data/`) comes from a published study, and `tools/prep-human-data.py`, which cuts it down, was written outside Junie.
- The two fonts are open fonts by other people.
- The task texts, the guidelines, the log, the README and this page were written by the second assistant, which also ran the checks. The licence is the standard MIT text.
