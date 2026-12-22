import { readFile } from 'node:fs/promises';
import '../src/prior.js';
import '../src/guard.js';
import '../src/habit.js';

const RUNS = 2000;
const PASSES = 40;
const TIE_SEEDS = 20;
const data = JSON.parse(await readFile(new URL('../data/human-moves.json', import.meta.url), 'utf8'));
const WF = globalThis.WF;
const habitThreshold = WF.HABIT_MIN_STRENGTH;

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
  const picks = [];
  let hits = 0;

  for (let pass = 0; pass < PASSES; pass += 1) {
    const expected = guard.choose();
    const move = strategy(history, playerRandom);
    if (move === expected) hits += 1;
    picks.push(expected);
    history.push(move);
    guard.learn(move);
  }

  return { hitRate: hits / PASSES, through: PASSES - hits, moves: history, picks };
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
  { name: 'Always the same gate', expected: { kind: 'gate', gates: [0] }, play: () => 0 },
  { name: 'Sweep left-middle-right', expected: { kind: 'sweep' }, play: history => history.length % 3 },
  { name: 'Strict back-and-forth', expected: { kind: 'return' }, play: history => history.length % 2 },
  {
    name: 'After left, middle 80%; otherwise random',
    expected: { kind: 'after1', gates: [0, 1] },
    play: (history, random) => history.at(-1) === 0 && random() < 0.8 ? 1 : randomGate(random)
  },
  {
    name: 'Never repeat; otherwise random',
    expected: { kind: 'switch' },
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
const randomDetectionRecords = [];
const heldOutDetectionRecords = [];
const scriptedDetectionRecords = new Map(
  scriptedPlayers.filter(player => player.expected).map(player => [player.name, []])
);

for (let playerIndex = 0; playerIndex < scriptedPlayers.length; playerIndex += 1) {
  const player = scriptedPlayers[playerIndex];
  const applicableVariants = player.name === 'Truly random' ? variants : variants.slice(0, 1);
  for (const variant of applicableVariants) {
    const records = [];
    for (let run = 0; run < RUNS; run += 1) {
      const index = playerIndex * RUNS + run;
      const record = play(
        player.play,
        seedFrom(0x1234ABCD, index),
        seedFrom(0x87654321, index),
        variant.options
      );
      records.push(record);
      if (variant.label === '' && player.name === 'Truly random') randomDetectionRecords.push(record);
      if (variant.label === '' && player.expected) {
        scriptedDetectionRecords.get(player.name).push(record);
      }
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
      const record = play(
        history => Number(moves[history.length]),
        seedFrom(0xA5A5A5A5, index),
        seedFrom(0x5A5A5A5A, index),
        variant.options
      );
      seedResults.push(record);
      if (variant.label === '') heldOutDetectionRecords.push(record);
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

const thresholds = [1.5, 2, 2.5, 3, 3.5];
function shareWithHabit(records, threshold) {
  WF.HABIT_MIN_STRENGTH = threshold;
  const named = records.filter(record => {
    const habit = WF.findHabit(record.moves, record.picks);
    return habit && habit.clear;
  }).length;
  return named / records.length * 100;
}

const thresholdShares = thresholds.map(threshold => ({
  threshold,
  random: shareWithHabit(randomDetectionRecords, threshold),
  heldOut: shareWithHabit(heldOutDetectionRecords, threshold)
}));
console.log('\nMinimum strength | Random told they have a habit % | Held-out people told they have a habit %');
console.log('-----------------+----------------------------------+-----------------------------------------');
for (const result of thresholdShares) {
  console.log(`${result.threshold.toFixed(1)} | ${result.random.toFixed(2)} | ${result.heldOut.toFixed(2)}`);
}

const selectedThreshold = habitThreshold;
WF.HABIT_MIN_STRENGTH = selectedThreshold;
console.log('\nScripted player | Expected habit | Runs naming expected habit %');
console.log('----------------+----------------+------------------------------');
for (const player of scriptedPlayers.filter(candidate => candidate.expected)) {
  const records = scriptedDetectionRecords.get(player.name);
  const named = records.filter(record => {
    const habit = WF.findHabit(record.moves, record.picks);
    return habit && habit.clear && habit.kind === player.expected.kind
      && (!player.expected.gates || habit.gates.join(',') === player.expected.gates.join(','));
  }).length;
  const expected = player.expected.gates
    ? `${player.expected.kind} [${player.expected.gates.join(', ')}]`
    : player.expected.kind;
  console.log(`${player.name} | ${expected} | ${(named / records.length * 100).toFixed(2)}`);
}