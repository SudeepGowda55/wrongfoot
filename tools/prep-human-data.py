"""Turns the public research data into data/human-moves.json: moves only, no ids or tokens.

Usage: uv run --with rdata python tools/prep-human-data.py rps_v3_data.RData
Source, commit and licence are written into the output file.
"""
import collections, hashlib, json, sys, rdata

path = sys.argv[1]
df = rdata.read_rda(path)["bot_data"]
MOVE = {"rock": "0", "paper": "1", "scissors": "2"}
games = collections.defaultdict(dict)
for r in df[df["is_bot"] == 0].itertuples():
    games[(r.player_id, r.game_id)][int(r.round_index)] = MOVE.get(r.player_move)

moves = []
for rounds in games.values():
    first40 = [rounds.get(i) for i in range(1, 41)]
    if None not in first40:  # keep only players with 40 unbroken opening rounds
        moves.append("".join(first40))

json.dump({
    "what": "First 40 moves of each person in experiment 2 of Brockbank & Vul (2024): rock, paper, scissors against a bot that adapts to the person. 0 rock, 1 paper, 2 scissors.",
    "paper": "Brockbank, E. & Vul, E. (2024). Repeated rock, paper, scissors play reveals limits in adaptive sequential behavior. Cognitive Psychology, 151, 101654.",
    "source": "https://github.com/erik-brockbank/rps-bot-manuscript-public/blob/6ea56960b7b228700cec3affcc4eadaf788f73e6/data/rps_v3_data.RData",
    "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
    "licence": "CC0 1.0 Universal (the repository's README puts everything in /data under CC0)",
    "moves": moves,
}, open("data/human-moves.json", "w"), indent=1)
print(len(moves), "players")
