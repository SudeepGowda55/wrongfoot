(function (WF) {
  // Strength 3 is about 1 in 20 random players; weaker candidates stay clearly tentative.
  WF.HABIT_MIN_STRENGTH = 3;

  function step(from, to) {
    return (to - from + 3) % 3;
  }

  WF.findHabit = function (moves, picks) {
    if (!Array.isArray(moves) || !Array.isArray(picks)) return null;

    let best = null;

    function consider(kind, gates, chance, situations, did) {
      const n = situations.length;
      if (n < 4) return;

      const positions = situations.filter(did);
      const k = positions.length;
      const caught = positions.filter(index => picks[index] === moves[index]).length;
      if (caught < 1) return;

      const strength = (k - n * chance) / Math.sqrt(n * chance * (1 - chance));
      if (!best || strength > best.strength) {
        best = { kind, gates, n, k, caught, positions, strength };
      }
    }

    const all = moves.map((_, index) => index);
    for (let gate = 0; gate < 3; gate += 1) {
      consider('gate', [gate], 1 / 3, all, index => moves[index] === gate);
    }

    const afterFirst = moves.map((_, index) => index).filter(index => index > 0);
    consider('switch', [], 2 / 3, afterFirst, index => moves[index] !== moves[index - 1]);

    const sweepSituations = moves.map((_, index) => index).filter(index => index > 1
      && step(moves[index - 2], moves[index - 1]) !== 0);
    consider('sweep', [], 1 / 3, sweepSituations, index => {
      const previousStep = step(moves[index - 2], moves[index - 1]);
      const currentStep = step(moves[index - 1], moves[index]);
      return currentStep !== 0 && currentStep === previousStep;
    });

    const returnSituations = moves.map((_, index) => index).filter(index => index > 1
      && moves[index - 2] !== moves[index - 1]);
    consider('return', [], 1 / 3, returnSituations, index => moves[index] === moves[index - 2]);

    for (let first = 0; first < 3; first += 1) {
      for (let next = 0; next < 3; next += 1) {
        const situations = moves.map((_, index) => index).filter(index => index > 0
          && moves[index - 1] === first);
        consider('after1', [first, next], 1 / 3, situations, index => moves[index] === next);
      }
    }

    for (let first = 0; first < 3; first += 1) {
      for (let second = 0; second < 3; second += 1) {
        for (let next = 0; next < 3; next += 1) {
          const situations = moves.map((_, index) => index).filter(index => index > 1
            && moves[index - 2] === first && moves[index - 1] === second);
          consider('after2', [first, second, next], 1 / 3, situations, index => moves[index] === next);
        }
      }
    }

    if (!best || best.strength < 1.5) return null;
    return { ...best, clear: best.strength >= WF.HABIT_MIN_STRENGTH };
  };
})(globalThis.WF || (globalThis.WF = {}));