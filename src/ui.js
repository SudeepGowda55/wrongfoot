(function (WF) {
  const game = document.getElementById('game');
  const gates = Array.from(document.querySelectorAll('.gate'));
  const guard = document.getElementById('guard');
  const runner = document.getElementById('runner');
  const attractCopy = document.getElementById('attract-copy');
  const playHud = document.getElementById('play-hud');
  const finishScreen = document.getElementById('finish-screen');
  const ribbon = document.getElementById('ribbon');
  const finishRibbon = document.getElementById('finish-ribbon');
  const finishHeading = document.getElementById('finish-heading');
  const habitExample = document.getElementById('habit-example');
  const habitSentence = document.getElementById('habit-sentence');
  const habitCaught = document.getElementById('habit-caught');
  const timerValue = document.getElementById('timer-value');
  const timerBar = document.getElementById('timer-bar');
  const throughCount = document.getElementById('through-count');
  const finalCount = document.getElementById('final-count');
  const nextPlayer = document.getElementById('next-player');
  const passes = 40;
  const seconds = 60;
  const gateNames = ['left', 'middle', 'right'];

  function makeRibbonTiles(container) {
    return Array.from({ length: passes }, () => {
      const tile = document.createElement('span');
      tile.className = 'ribbon-tile';
      const icon = document.createElement('span');
      icon.className = 'ribbon-gate-icon';
      icon.hidden = true;
      tile.append(icon);
      container.append(tile);
      return tile;
    });
  }

  const tiles = makeRibbonTiles(ribbon);
  const finishTiles = makeRibbonTiles(finishRibbon);

  let run = null;
  let screen = 'attract';
  let inputLocked = false;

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
      tile.firstElementChild.hidden = true;
      if (index >= state.moves.length) return;
      if (state.moves[index] === state.picks[index]) {
        tile.classList.add('is-caught');
      } else {
        tile.classList.add(`gate-${state.moves[index]}`);
      }
    });
  }

  function exampleSequence(habit) {
    if (habit.gates.length > 0) return habit.gates;
    if (habit.kind === 'switch') return [0, 1];
    if (habit.kind === 'sweep') return [0, 1, 2, 0];
    return [0, 1, 0];
  }

  function showHabit(habit) {
    habitExample.replaceChildren();
    if (!habit) {
      finishHeading.textContent = 'Nothing gave you away';
      habitSentence.textContent = 'The guard found no habit. It was guessing.';
      habitCaught.textContent = '';
      habitCaught.hidden = true;
      return;
    }

    finishHeading.textContent = 'What gave you away';
    const sequence = exampleSequence(habit);
    sequence.forEach((gate, index) => {
      if (index > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'habit-arrow';
        arrow.textContent = '→';
        habitExample.append(arrow);
      }
      const icon = document.createElement('span');
      icon.className = `gate-icon gate-icon--${gate}`;
      habitExample.append(icon);
    });

    if (habit.kind === 'gate') {
      habitSentence.textContent = `You went ${gateNames[habit.gates[0]]} ${habit.k} of ${habit.n} times.`;
    } else if (habit.kind === 'switch') {
      habitSentence.textContent = `You changed gate ${habit.k} of ${habit.n} times.`;
    } else if (habit.kind === 'sweep') {
      habitSentence.textContent = `You kept moving the same way ${habit.k} of ${habit.n} times.`;
    } else if (habit.kind === 'return') {
      habitSentence.textContent = `You went straight back ${habit.k} of ${habit.n} times.`;
    } else if (habit.kind === 'after1') {
      habitSentence.textContent = `After ${gateNames[habit.gates[0]]}, you went ${gateNames[habit.gates[1]]} ${habit.k} of ${habit.n} times.`;
    } else {
      habitSentence.textContent = `After ${gateNames[habit.gates[0]]} then ${gateNames[habit.gates[1]]}, you went ${gateNames[habit.gates[2]]} ${habit.k} of ${habit.n} times.`;
    }
    habitCaught.textContent = `The guard caught you on it ${habit.caught} times.`;
    habitCaught.hidden = false;
  }

  function renderFinish() {
    const state = run.state;
    const habit = WF.findHabit(state.moves, state.picks);
    showHabit(habit);
    const positions = new Set(habit ? habit.positions : []);

    finishTiles.forEach((tile, index) => {
      const icon = tile.firstElementChild;
      tile.className = 'ribbon-tile end-ribbon-tile';
      icon.hidden = index >= state.moves.length;
      if (index >= state.moves.length) return;

      const gate = state.moves[index];
      icon.className = `ribbon-gate gate-icon gate-icon--${gate}`;
      if (state.moves[index] === state.picks[index]) tile.classList.add('is-caught');
      if (habit) {
        tile.classList.add(positions.has(index) ? 'is-habit' : 'is-dimmed');
      }
    });
  }

  function showEnd() {
    if (screen !== 'play') return;
    inputLocked = true;
    finalCount.textContent = run.state.through;
    renderFinish();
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
      tile.firstElementChild.hidden = true;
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