(function (WF) {
  const gates = [0, 1, 2];

  function step(oldGate, newGate) {
    return (newGate - oldGate + 3) % 3;
  }

  function context(history, length) {
    const labels = new Map();
    let key = '';

    for (let index = history.length - 1; index >= history.length - length; index -= 1) {
      const gate = history[index];
      if (!labels.has(gate)) labels.set(gate, String.fromCharCode(97 + labels.size));
      key += labels.get(gate);
    }

    return { key, labels };
  }

  function priorProbabilities(history, prior) {
    if (!prior || history.length === 0) return null;

    for (let length = Math.min(3, history.length); length > 0; length -= 1) {
      const pattern = context(history, length);
      const counts = prior[pattern.key];
      if (!Array.isArray(counts)) continue;

      const countAt = index => Number.isFinite(counts[index]) ? Math.max(0, counts[index]) : 0;
      const total = counts.reduce((sum, count) => sum + (Number.isFinite(count) ? Math.max(0, count) : 0), 0);
      if (total === 0) continue;

      const probabilities = [0, 0, 0];
      for (const [gate, label] of pattern.labels) {
        probabilities[gate] += countAt(label.charCodeAt(0) - 97) / total;
      }

      const unseen = gates.filter(gate => !pattern.labels.has(gate));
      if (unseen.length > 0 && pattern.labels.size < 3) {
        const share = countAt(pattern.labels.size) / total / unseen.length;
        for (const gate of unseen) probabilities[gate] += share;
      }

      return probabilities;
    }

    return null;
  }

  function smoothed(counts) {
    const total = counts.reduce((sum, count) => sum + count, 0);
    if (total === 0) return null;
    return counts.map(count => (count + 1) / (total + 3));
  }

  function afterSameLast(history) {
    if (history.length === 0) return null;
    const last = history[history.length - 1];
    const counts = [0, 0, 0];
    for (let index = 1; index < history.length; index += 1) {
      if (history[index - 1] === last) counts[history[index]] += 1;
    }
    return smoothed(counts);
  }

  function afterSameLastTwo(history) {
    if (history.length < 2) return null;
    const first = history[history.length - 2];
    const second = history[history.length - 1];
    const counts = [0, 0, 0];
    for (let index = 2; index < history.length; index += 1) {
      if (history[index - 2] === first && history[index - 1] === second) {
        counts[history[index]] += 1;
      }
    }
    return smoothed(counts);
  }

  function afterSameStep(history) {
    if (history.length < 2) return null;
    const previousStep = step(history[history.length - 2], history[history.length - 1]);
    const counts = [0, 0, 0];
    for (let index = 2; index < history.length; index += 1) {
      if (step(history[index - 2], history[index - 1]) === previousStep) {
        counts[step(history[index - 1], history[index])] += 1;
      }
    }
    return smoothed(counts);
  }

  WF.createGuard = function (random = Math.random, { prior = WF.prior, live = true } = {}) {
    const moves = [];

    return {
      choose() {
        const scores = [1, 1, 1];
        const priorChance = priorProbabilities(moves, prior);
        if (priorChance) {
          for (const gate of gates) scores[gate] *= priorChance[gate];
        }

        if (live) {
          const sameLast = afterSameLast(moves);
          const sameLastTwo = afterSameLastTwo(moves);
          const sameStep = afterSameStep(moves);

          for (const gate of gates) {
            if (sameLast) scores[gate] *= sameLast[gate];
            if (sameLastTwo) scores[gate] *= sameLastTwo[gate];
            if (sameStep) scores[gate] *= sameStep[step(moves[moves.length - 1], gate)];
          }
        }

        const best = Math.max(...scores);
        const tied = gates.filter(gate => scores[gate] === best);
        if (tied.length === 1) return tied[0];
        return tied[Math.min(tied.length - 1, Math.floor(random() * tied.length))];
      },
      learn(move) {
        if (Number.isInteger(move) && move >= 0 && move < 3) moves.push(move);
      }
    };
  };
})(globalThis.WF || (globalThis.WF = {}));