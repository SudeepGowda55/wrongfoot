import { readFile } from 'node:fs/promises';
import '../src/prior.js';
import '../src/guard.js';

const RUNS = 2000;
const PASSES = 40;
const TIE_SEEDS = 20;
const data = JSON.parse(await readFile(new URL('../data/human-moves.json', import.meta.url), 'utf8'));
const WF = globalThis.WF;

function seededRandom(seed) {
  let state = seed >>> 0;
  return function () {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFrom(base, index) {
  return (base + Math.imul(index + 1, 0x9E3779B9)) >>> 0;
}

function randomGate(random) {
  return Math.floor(random() * 3);
}

function play(strategy, guardSeed, playerSeed, guardOptions) {
  const guard = WF.createGuard(seededRandom(guardSeed), guardOptions);
  const playerRandom = seededRandom(playerSeed);
  const history = [];
  let hits = 0;

  for (let pass = 0; pass < PASSES; pass += 1) {
    const expected = guard.choose();
    const move = strategy(history, playerRandom);
    if (move === expected) hits += 1;
    history.push(move);
    guard.learn(move);
  }

  return { hitRate: hits / PASSES, through: PASSES - hits };
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function summarize(records) {
  const hitRates = records.map(record => record.hitRate);
  const meanHitRate = average(hitRates);
  const squaredDifferences = hitRates.reduce((sum, rate) => sum + (rate - meanHitRate) ** 2, 0);
  const standardError = hitRates.length > 1
    ? Math.sqrt(squaredDifferences / (hitRates.length - 1) / hitRates.length)
    : 0;

  return {
    runs: records.length,
    hitRate: meanHitRate * 100,
    standardError: standardError * 100,
    through: average(records.map(record => record.through))
  };
}

const scriptedPlayers = [
  { name: 'Always the same gate', play: () => 0 },
  { name: 'Sweep left-middle-right', play: history => history.length % 3 },
  { name: 'Strict back-and-forth', play: history => history.length % 2 },
  {
    name: 'After left, middle 80%; otherwise random',
    play: (history, random) => history.at(-1) === 0 && random() < 0.8 ? 1 : randomGate(random)
  },
  {
    name: 'Never repeat; otherwise random',
    play: (history, random) => {
      if (history.length === 0) return randomGate(random);
      const choices = [0, 1, 2].filter(gate => gate !== history.at(-1));
      return choices[Math.floor(random() * choices.length)];
    }
  },
  { name: 'Truly random', play: (history, random) => randomGate(random) }
];

const variants = [
  { label: '', options: {} },
  { label: ' (prior only)', options: { live: false } },
  { label: ' (live habits only)', options: { prior: null } }
];
const results = [];

for (let playerIndex = 0; playerIndex < scriptedPlayers.length; playerIndex += 1) {
  const player = scriptedPlayers[playerIndex];
  const applicableVariants = player.name === 'Truly random' ? variants : variants.slice(0, 1);
  for (const variant of applicableVariants) {
    const records = [];
    for (let run = 0; run < RUNS; run += 1) {
      const index = playerIndex * RUNS + run;
      records.push(play(
        player.play,
        seedFrom(0x1234ABCD, index),
        seedFrom(0x87654321, index),
        variant.options
      ));
    }
    results.push({ player: `${player.name}${variant.label}`, ...summarize(records) });
  }
}

const heldOut = data.moves.filter((moves, index) => index % 2 === 1);
for (const variant of variants) {
  const participantAverages = heldOut.map((moves, participantIndex) => {
    const seedResults = [];
    for (let seed = 0; seed < TIE_SEEDS; seed += 1) {
      const index = participantIndex * TIE_SEEDS + seed;
      seedResults.push(play(
        history => Number(moves[history.length]),
        seedFrom(0xA5A5A5A5, index),
        seedFrom(0x5A5A5A5A, index),
        variant.options
      ));
    }
    return {
      hitRate: average(seedResults.map(result => result.hitRate)),
      through: average(seedResults.map(result => result.through))
    };
  });
  results.push({
    player: `Held-out people${variant.label}`,
    ...summarize(participantAverages),
    runs: heldOut.length * TIE_SEEDS
  });
}

const header = ['Player', 'Runs', 'Guard hit rate %', 'Standard error', 'Average passes through of 40'];
console.log(header.join(' | '));
console.log(header.map(column => '-'.repeat(column.length)).join('-+-'));
for (const result of results) {
  console.log([
    result.player,
    result.runs,
    result.hitRate.toFixed(2),
    result.standardError.toFixed(2),
    result.through.toFixed(2)
  ].join(' | '));
}