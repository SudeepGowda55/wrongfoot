(function (WF) {
  const game = document.getElementById('game');
  const gates = Array.from(document.querySelectorAll('.gate'));
  const guard = document.getElementById('guard');
  const runner = document.getElementById('runner');
  const attractCopy = document.getElementById('attract-copy');
  const playHud = document.getElementById('play-hud');
  const finishScreen = document.getElementById('finish-screen');
  const ribbon = document.getElementById('ribbon');
  const timerValue = document.getElementById('timer-value');
  const timerBar = document.getElementById('timer-bar');
  const throughCount = document.getElementById('through-count');
  const finalCount = document.getElementById('final-count');
  const nextPlayer = document.getElementById('next-player');
  const passes = 40;
  const seconds = 60;
  const tiles = [];

  let run = null;
  let screen = 'attract';
  let inputLocked = false;

  for (let index = 0; index < passes; index += 1) {
    const tile = document.createElement('span');
    tile.className = 'ribbon-tile';
    tiles.push(tile);
    ribbon.append(tile);
  }

  function showScreen(name) {
    screen = name;
    game.dataset.screen = name;
    attractCopy.hidden = name !== 'attract';
    playHud.hidden = name !== 'play';
    finishScreen.hidden = name !== 'end';
  }

  function renderRun() {
    const state = run.state;
    throughCount.textContent = state.through;
    timerValue.textContent = Math.ceil(state.timeLeft);
    timerBar.style.width = `${(state.timeLeft / seconds) * 100}%`;

    tiles.forEach((tile, index) => {
      tile.className = 'ribbon-tile';
      if (index >= state.moves.length) return;
      if (state.moves[index] === state.picks[index]) {
        tile.classList.add('is-caught');
      } else {
        tile.classList.add(`gate-${state.moves[index]}`);
      }
    });
  }

  function showEnd() {
    if (screen !== 'play') return;
    inputLocked = true;
    finalCount.textContent = run.state.through;
    showScreen('end');
    guard.style.left = '50%';
    guard.classList.remove('is-darting', 'is-catching');
    runner.classList.remove('is-running');
    gates.forEach((gate) => gate.classList.remove('is-open', 'is-caught'));
    nextPlayer.focus({ preventScroll: true });
  }

  function updateClock() {
    if (screen !== 'play') return;
    const state = run.tick(performance.now());
    renderRun();
    if (state.done) {
      if (!inputLocked) showEnd();
      return;
    }
    requestAnimationFrame(updateClock);
  }

  function finishPick() {
    guard.style.left = '50%';
    guard.classList.remove('is-darting', 'is-catching');
    runner.classList.remove('is-running');
    gates.forEach((gate) => gate.classList.remove('is-open', 'is-caught'));
    inputLocked = false;

    const state = run.tick(performance.now());
    renderRun();
    if (state.done) showEnd();
  }

  function pickGate(gateNumber) {
    if (screen === 'attract') {
      run = WF.createRun({ guard: WF.createGuard(), passes, seconds });
      showScreen('play');
      renderRun();
      resolvePick(gateNumber);
      requestAnimationFrame(updateClock);
      return;
    }
    if (screen === 'play' && !inputLocked) resolvePick(gateNumber);
  }

  function resolvePick(gateNumber) {
    if (inputLocked) return;
    const result = run.play(gateNumber, performance.now());
    renderRun();
    if (!result) {
      if (run.state.done) showEnd();
      return;
    }

    inputLocked = true;
    guard.style.left = `${((result.guardGate + 0.5) / 3) * 100}%`;
    guard.classList.add('is-darting');
    if (result.caught) {
      guard.classList.add('is-catching');
      gates[gateNumber].classList.add('is-caught');
    } else {
      gates[gateNumber].classList.add('is-open');
      runner.style.left = `${((gateNumber + 0.5) / 3) * 100}%`;
      runner.classList.remove('is-running');
      void runner.getBoundingClientRect();
      runner.classList.add('is-running');
    }

    window.setTimeout(finishPick, 300);
  }

  function returnToAttract() {
    run = null;
    inputLocked = false;
    guard.style.left = '50%';
    guard.classList.remove('is-darting', 'is-catching');
    runner.classList.remove('is-running');
    gates.forEach((gate) => gate.classList.remove('is-open', 'is-caught'));
    tiles.forEach((tile) => {
      tile.className = 'ribbon-tile';
    });
    throughCount.textContent = '0';
    timerValue.textContent = seconds;
    timerBar.style.width = '100%';
    showScreen('attract');
  }

  gates.forEach((gate, index) => {
    gate.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault();
      pickGate(index);
    });
    gate.addEventListener('click', (event) => {
      if (event.detail === 0) pickGate(index);
    });
  });

  const keysToGates = new Map([
    ['1', 0], ['a', 0], ['ArrowLeft', 0],
    ['2', 1], ['s', 1], ['ArrowDown', 1],
    ['3', 2], ['d', 2], ['ArrowRight', 2]
  ]);

  document.addEventListener('keydown', (event) => {
    if (screen === 'end' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      returnToAttract();
      return;
    }
    const gateNumber = keysToGates.get(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (gateNumber !== undefined) {
      event.preventDefault();
      pickGate(gateNumber);
    }
  });

  nextPlayer.addEventListener('click', returnToAttract);
})(globalThis.WF);