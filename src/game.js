(function (WF) {
  WF.createRun = function ({ guard, passes = 40, seconds = 60 }) {
    if (!guard || typeof guard.choose !== 'function' || typeof guard.learn !== 'function') {
      throw new TypeError('A guard with choose() and learn() is required.');
    }

    const passLimit = Math.max(0, Math.floor(passes));
    const duration = Math.max(0, Number(seconds));
    const state = {
      moves: [],
      picks: [],
      through: 0,
      done: passLimit === 0 || duration === 0,
      timeLeft: duration
    };
    let startedAt = null;
    let lockedPick = guard.choose();

    function tick(now = 0) {
      if (!state.done && startedAt !== null) {
        state.timeLeft = Math.max(0, duration - Math.max(0, now - startedAt) / 1000);
        if (state.timeLeft === 0) state.done = true;
      }
      return state;
    }

    function play(gate, now = 0) {
      if (state.done || !Number.isInteger(gate) || gate < 0 || gate > 2) return null;

      tick(now);
      if (state.done) return null;
      if (startedAt === null) startedAt = now;

      const guardGate = lockedPick;
      const caught = gate === guardGate;
      state.moves.push(gate);
      state.picks.push(guardGate);
      if (!caught) state.through += 1;

      guard.learn(gate);
      if (state.moves.length >= passLimit) {
        state.done = true;
      } else {
        lockedPick = guard.choose();
      }

      return {
        gate,
        guardGate,
        caught,
        pass: state.moves.length,
        through: state.through
      };
    }

    return { state, play, tick };
  };
})(globalThis.WF || (globalThis.WF = {}));