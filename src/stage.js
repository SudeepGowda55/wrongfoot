(function (WF) {
  const gates = Array.from(document.querySelectorAll('.gate'));
  const guard = document.getElementById('guard');
  const runner = document.getElementById('runner');
  const hand = document.getElementById('demo-hand');
  let animationTimer = null;

  function reset() {
    window.clearTimeout(animationTimer);
    guard.style.left = '50%';
    guard.classList.remove('is-darting', 'is-catching');
    runner.classList.remove('is-running');
    gates.forEach(gate => gate.classList.remove('is-open', 'is-caught'));
    if (hand) hand.classList.remove('is-tapping');
  }

  WF.stage = {
    reset,
    showHand(gate) {
      if (!hand) return;
      hand.style.left = `${((gate + 0.5) / 3) * 100}%`;
      hand.classList.add('is-visible');
    },
    hideHand() {
      if (hand) hand.classList.remove('is-visible', 'is-tapping');
    },
    animate(result, complete, demo = false) {
      guard.style.left = `${((result.guardGate + 0.5) / 3) * 100}%`;
      guard.classList.add('is-darting');
      if (result.caught) {
        guard.classList.add('is-catching');
        gates[result.gate].classList.add('is-caught');
      } else {
        gates[result.gate].classList.add('is-open');
        runner.style.left = `${((result.gate + 0.5) / 3) * 100}%`;
        runner.classList.remove('is-running');
        void runner.getBoundingClientRect();
        runner.classList.add('is-running');
      }
      if (demo && hand) hand.classList.add('is-tapping');
      animationTimer = window.setTimeout(complete, 300);
    }
  };
})(globalThis.WF);