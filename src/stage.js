(function (WF) {
  const gates = Array.from(document.querySelectorAll('.gate'));
  const guard = document.getElementById('guard');
  const runner = document.getElementById('runner');
  const hand = document.getElementById('demo-hand');
  const game = document.getElementById('game');
  const titleLetters = Array.from(document.querySelectorAll('.attract-copy h1 span'));
  const laneShifts = ['-33.333vw', '0px', '33.333vw'];
  let animationTimer = null;
  let titleTimer = null;

  function setLaneShift(element, gate) {
    element.style.setProperty('--lane-shift', laneShifts[gate]);
  }

  function clearTitle() {
    window.clearTimeout(titleTimer);
    titleTimer = null;
    titleLetters.forEach(letter => letter.classList.remove('is-hopping'));
  }

  function hopTitle(gate) {
    const lane = gates[gate].getBoundingClientRect();
    const letters = titleLetters.filter(letter => {
      const bounds = letter.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      return center >= lane.left && center < lane.right;
    });
    letters.forEach(letter => {
      letter.classList.remove('is-hopping');
      void letter.offsetWidth;
      letter.classList.add('is-hopping');
    });
    titleTimer = window.setTimeout(() => {
      letters.forEach(letter => letter.classList.remove('is-hopping'));
      titleTimer = null;
    }, 260);
  }

  function reset({ keepTitle = false } = {}) {
    window.clearTimeout(animationTimer);
    setLaneShift(guard, 1);
    setLaneShift(runner, 1);
    if (hand) setLaneShift(hand, 1);
    guard.classList.remove('is-blocking', 'is-wrong-footed', 'looks-left', 'looks-right');
    runner.classList.remove('is-running', 'is-bouncing');
    gates.forEach(gate => gate.classList.remove('is-open', 'is-caught'));
    if (hand) hand.classList.remove('is-tapping');
    if (!keepTitle) clearTitle();
  }

  WF.stage = {
    reset,
    showHand(gate) {
      if (!hand) return;
      setLaneShift(hand, gate);
      hand.classList.add('is-visible');
    },
    hideHand() {
      if (hand) hand.classList.remove('is-visible', 'is-tapping');
    },
    animate(result, complete, demo = false) {
      setLaneShift(guard, result.guardGate);
      setLaneShift(runner, result.gate);
      guard.classList.add(result.caught ? 'is-blocking' : 'is-wrong-footed');
      if (result.gate === 0) guard.classList.add('looks-left');
      if (result.gate === 2) guard.classList.add('looks-right');
      if (result.caught) {
        gates[result.gate].classList.add('is-caught');
        runner.classList.remove('is-running', 'is-bouncing');
        void runner.getBoundingClientRect();
        runner.classList.add('is-bouncing');
      } else {
        gates[result.gate].classList.add('is-open');
        runner.classList.remove('is-running', 'is-bouncing');
        void runner.getBoundingClientRect();
        runner.classList.add('is-running');
      }
      if (demo && hand) hand.classList.add('is-tapping');
      if (game.dataset.screen === 'attract') {
        clearTitle();
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const delay = reducedMotion || result.guardGate === 1 ? 0 : 155;
        titleTimer = window.setTimeout(() => hopTitle(result.guardGate), delay);
      }
      animationTimer = window.setTimeout(complete, 300);
    }
  };
})(globalThis.WF);