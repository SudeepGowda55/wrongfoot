# Wrongfoot

Three gates, 40 passes, one guard who is learning you. Pick a gate. Don't be predictable.

You get through when you go where the guard didn't expect you. It picks its gate before you tap, and it picks better the longer it has watched you. At the end the game shows the exact habit that gave you away.

**Play it: [wrongfoot.vercel.app](https://wrongfoot.vercel.app)**

https://github.com/user-attachments/assets/fa377564-8c85-4a42-b963-7d1387b2f1ba

![The guard blocks the right gate](docs/play.png)

A booth mini game for Category 3 (Event Mini Game) of the Cloud9 x JetBrains hackathon. The game code was written by Junie, the JetBrains coding agent. A second AI assistant, under the entrant's direction, wrote Junie's tasks and checked every result. [AI_SHOWCASE.md](AI_SHOWCASE.md) tells how that went, and [.junie/log.md](.junie/log.md) has every prompt, session id and outcome, failures included.

## Run it

There is nothing to install and nothing to build. Open `index.html` in a browser by double-clicking it.

To install it on a phone or tablet, or to let it reload without a network, serve the folder over `https` or from `localhost`:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. After the first visit the game loads and plays with no network. Any static host works, because the whole folder is the site.

## How to play

| | Left gate | Middle gate | Right gate |
|---|---|---|---|
| Touch or mouse | tap the lane | tap the lane | tap the lane |
| Keyboard | 1, A or ← | 2, S or ↓ | 3, D or → |

The first tap starts the run. You have 60 seconds for 40 passes. **M** or the speaker button switches the sound off and on. **Enter** is "Next player" on the end screen.

Your score is the number of passes you got through. A player picking truly at random gets about 27 of 40, so anything above 27 means you beat pure chance.

## Methodology

**The problem.** A booth game has seconds to explain itself, one minute to be worth it, and a queue behind it. Most quick games test reaction or trivia, so the same few people win and there is little to talk about afterwards. Wrongfoot tests something everyone thinks they are good at and isn't: being random. The rule is one short sentence, the attract screen shows it without words, and every player leaves with a sentence about themselves.

**The approach.** The whole game is one idea, so the build order followed the idea: first a full run with a guard that guesses, then the guard that learns, then the screen that names the habit, then the booth flow, then look and sound. After each step the result was checked, nearly always by playing it in a browser, and the faults went back to Junie as the next task.

**How the guard works.** Before each pass, the guard scores the three gates by multiplying a few small estimates and goes to the best one. Ties are broken at random.

1. A starting idea of how people play, learned from real people (see below).
2. What you did after this same last gate.
3. What you did after these same last two gates, last three gates and last four gates (one estimate each).
4. Which way you stepped after the last step (same direction, back, or stay).

Everything after the first point is counted only from your own run. The guard's choice is fixed before you touch the screen. It does not react to your tap, and the page has no way to show the pick early. The code is about 120 lines in [`src/guard.js`](src/guard.js).

**Where the starting idea comes from.** From the public data of experiment 2 in Brockbank, E. & Vul, E. (2024), *Repeated rock, paper, scissors play reveals limits in adaptive sequential behavior*, Cognitive Psychology 151, 101654. The authors released the data under CC0 in [their repository](https://github.com/erik-brockbank/rps-bot-manuscript-public). Rock, paper and scissors are not left, middle and right, so the names are thrown away. Only patterns such as "goes back to the one before" are kept. For example, after picking the same gate twice, 57% of moves were a switch. [`data/human-moves.json`](data/human-moves.json) holds the first 40 moves of 178 people and nothing else about them. Half of them (89) are used to learn from, the other half to measure.

**How good is it?** `node tools/measure.mjs` plays the shipped guard against scripted players and against the 89 people it did not learn from, over 40 passes:

| Player | Guard is right | Passes through of 40 |
|---|---|---|
| Always the same gate | 95.8% | 1.7 |
| Left, middle, right, and again | 97.1% | 1.2 |
| Back and forth between two gates | 94.6% | 2.2 |
| "After left goes middle" 80% of the time, otherwise random | 44.2% | 22.3 |
| Never picks the same gate twice in a row, otherwise random | 49.5% | 20.2 |
| Real people (held out) | 45.2% ± 1.2 | 21.9 |
| Truly random | 33.4% ± 0.2 | 26.6 |

The ± is one standard error. Scripted players are 2000 runs each.

**Can you learn a trick?** Not a short one. Until slice 11 you could: the guard looked back two gates only, and repeating left, left, middle, middle, left, middle, left got 34 of 40 every time. With the longer memory that loop scores 9. Of all 9,840 loops up to 8 gates long, the best now gets 16.5 through on average, and of all 265,719 up to 11 long, the best gets about 23, still below pure chance.

What these numbers do not say:

- The real people were playing rock, paper, scissors against another program. Their recorded moves were replayed against this guard, so they could not react to it. Hit rates with visitors at a booth have not been measured.
- For the held-out people, the starting idea alone reaches 45.0% and the live habits alone 44.2%. Together they reach 45.2%, which is no real gain on this data. The live part matters most for players with a strong habit of their own.
- The estimates were chosen by trying variants on the same study, so the held-out people were not completely unseen during design.
- The guard is almost the same every time: only ties are random. Someone who has read the code can work out a long sequence that beats it.

**How the habit is chosen.** After the run, [`src/habit.js`](src/habit.js) goes through every simple rule ("went left", "went straight back", "after left then middle went right"...), counts how often it could have happened and how often it did, and takes the one furthest from chance. Because it looks at many rules, a random player will also show something. So there are three levels: a strong habit is "What gave you away" (about 5% of random players and 35% of the held-out people), a weaker one is "Your closest thing to a habit" with "That could be luck", and otherwise "Nothing gave you away".

## Real life: running it at a booth

- **Setting up.** Any touchscreen, laptop, tablet or phone with a current browser. Upright and wide screens both work. Open the page once with a network, then switch the browser to full screen or kiosk mode. On a tablet, add it to the home screen to lose the browser bars.
- **Between players.** Nothing to do. "Next player" is one tap. If someone walks away, the game goes back to the attract screen by itself: after 15 seconds without a pick, or 25 seconds on the end screen.
- **The queue.** A run takes 20 to 60 seconds. Late taps at the end of a run are ignored for a moment, so nobody skips their result by accident.
- **The board.** Best eight of the day on this device, three letters each. It empties itself when the date changes. To clear it, hold the board's title for three seconds and confirm. A short list of rude three-letter words is refused. The list is small, so keep an eye on it.
- **Two devices** keep two separate boards. There is no server that joins them.
- **Prizes.** Because pure luck lands around 27, about 1 random player in 20 reaches 32 or more. Give prizes for the day's best, not for passing a fixed score.
- **Noise and light.** The sounds are made live by the browser. The speaker button is at the bottom right. Everything the sound says is also visible.
- **Accessibility.** Gates differ by shape and place as well as colour. It can be played with three keys. If the device asks for reduced motion, the shaking, hopping and bouncing stop.
- **Privacy.** The game sends nothing anywhere: no analytics, no accounts, no outside links or fonts. It stores three things in the browser: the day's date, up to eight rows of initials and scores, and the sound setting. The moves of a run are forgotten when the next one starts.

## What is in the folder

| Path | What it is |
|---|---|
| `index.html`, `src/` | the game: plain HTML, CSS and JavaScript, no framework |
| `sw.js`, `site.webmanifest`, `icon.svg` | offline use and home-screen install |
| `og.png` | the link preview picture, a screenshot of the hosted game |
| `tools/learn-prior.mjs` | makes `src/prior.js` from the data |
| `tools/measure.mjs` | prints the tables above from the shipped code |
| `tools/prep-human-data.py` | makes `data/human-moves.json` from the authors' file |
| `data/` | the move data and its CC0 text |
| `fonts/` | Bagel Fat One and Lexend, SIL Open Font License |
| `.junie/` | project rules for Junie and the log of every run |

## JetBrains tools used

**Junie CLI** wrote the game: everything in `src/`, `index.html`, `sw.js`, the icon, the manifest, and the two Node tools that learn the prior and measure the guard. It was not used for the research data file and its Python script, the fonts, the licences or these documents.

## Licence

The code is under the [MIT licence](LICENSE). The move data is CC0 ([text](data/LICENSE-CC0)). The fonts are under the SIL Open Font License (texts in `fonts/`).

All names, drawings and sounds were made for this project. It is not made or endorsed by Cloud9, JetBrains or Riot Games, and it uses nothing from their games.
