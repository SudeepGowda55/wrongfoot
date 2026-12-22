(function (WF) {
  const game = document.getElementById('game');
  const gates = Array.from(document.querySelectorAll('.gate'));
  const attractCopy = document.getElementById('attract-copy');
  const playHud = document.getElementById('play-hud');
  const finishScreen = document.getElementById('finish-screen');
  const ribbon = document.getElementById('ribbon');
  const attractBoard = document.getElementById('attract-board');
  const attractBoardStatus = document.getElementById('attract-board-status');
  const timerValue = document.getElementById('timer-value');
  const timerBar = document.getElementById('timer-bar');
  const throughCount = document.getElementById('through-count');
  const passes = 40;
  const seconds = 60;
  const demoPattern = [0, 1, 2];
  let run = null;
  let screen = 'attract';
  let inputLocked = false;
  let demoTimer = null;
  let inactivityTimer = null;
  let endTimer = null;
  let throughPopTimer = null;
  let renderedThrough = 0;
  let lastClockSecond = seconds;

  document.querySelectorAll('.mute-button').forEach(button => {
    button.addEventListener('click', () => WF.sound.toggle());
  });

  function makeTiles() {
    Array.from({ length: passes }, () => {
      const tile = document.createElement('span');
      tile.className = 'ribbon-tile';
      ribbon.append(tile);
    });
  }
  makeTiles();
  const tiles = Array.from(ribbon.children);

  function showScreen(name) {
    screen = name;
    game.dataset.screen = name;
    attractCopy.hidden = name !== 'attract';
    attractBoard.hidden = name !== 'attract';
    playHud.hidden = name !== 'play';
    finishScreen.hidden = name !== 'end';
  }
  function renderRun() {
    const state = run.state;
    throughCount.textContent = String(state.through);
    timerValue.textContent = String(Math.ceil(state.timeLeft));
    timerValue.classList.toggle('is-urgent', state.timeLeft <= 10);
    timerBar.style.transform = `scaleX(${state.timeLeft / seconds})`;
    if (state.through < renderedThrough) {
      window.clearTimeout(throughPopTimer);
      throughCount.classList.remove('is-popping');
    } else if (state.through > renderedThrough) {
      window.clearTimeout(throughPopTimer);
      throughCount.classList.remove('is-popping');
      void throughCount.getBoundingClientRect();
      throughCount.classList.add('is-popping');
      throughPopTimer = window.setTimeout(() => {
        throughCount.classList.remove('is-popping');
        throughPopTimer = null;
      }, 210);
    }
    renderedThrough = state.through;
    tiles.forEach((tile, index) => {
      tile.className = 'ribbon-tile';
      if (index >= state.moves.length) return;
      if (state.moves[index] === state.picks[index]) tile.classList.add('is-caught');
      else tile.classList.add(`gate-${state.moves[index]}`);
    });
  }

  function renderAttractBoard() {
    const rowLimit = window.matchMedia('(max-width: 480px)').matches ? 3 : 5;
    const rows = WF.board.today().slice(0, rowLimit);
    attractBoardStatus.replaceChildren();
    if (rows.length === 0) {
      attractBoardStatus.textContent = "Be the first on today's board";
      return;
    }
    const label = document.createElement('span');
    label.className = 'attract-board-label';
    label.textContent = "Today's best";
    attractBoardStatus.append(label, ...rows.map(row => {
      const item = document.createElement('span');
      item.className = 'attract-board-row';
      item.textContent = `${row.initials} ${row.score}`;
      return item;
    }));
  }

  function armPlayTimeout() {
    window.clearTimeout(inactivityTimer);
    inactivityTimer = window.setTimeout(() => {
      if (screen === 'play') returnToAttract();
    }, 15000);
  }

  function armEndTimeout() {
    window.clearTimeout(endTimer);
    endTimer = window.setTimeout(returnToAttract, 25000);
  }

  function showEnd() {
    if (screen !== 'play') return;
    inputLocked = true;
    window.clearTimeout(inactivityTimer);
    WF.stage.reset();
    WF.sound.play('end', run.state.through);
    WF.endScreen.render(run, returnToAttract);
    showScreen('end');
    kioskInput.beginEndInputGuard();
    WF.endScreen.focusNext();
    armEndTimeout();
  }

  function updateClock() {
    if (screen !== 'play') return;
    const state = run.tick(performance.now());
    const currentSecond = Math.ceil(state.timeLeft);
    if (currentSecond < lastClockSecond && currentSecond <= 10) {
      for (let second = lastClockSecond - 1; second >= Math.max(currentSecond, 1); second -= 1) {
        WF.sound.play('tick');
      }
    }
    lastClockSecond = currentSecond;
    renderRun();
    if (state.done) {
      if (!inputLocked) showEnd();
      return;
    }
    requestAnimationFrame(updateClock);
  }

  function finishPick(demo) {
    WF.stage.reset({ keepTitle: true });
    inputLocked = false;
    const state = run.tick(performance.now());
    renderRun();
    if (!demo && state.done) {
      showEnd();
      return;
    }
    if (demo) {
      if (state.moves.length >= 24) {
        startDemo();
      } else {
        const nextGate = state.moves.length < 14
          ? demoPattern[state.moves.length % demoPattern.length]
          : Math.floor(Math.random() * 3);
        WF.stage.showHand(nextGate);
        demoTimer = window.setTimeout(() => resolvePick(nextGate, true), 600);
      }
    }
  }

  function resolvePick(gateNumber, demo = false) {
    if (inputLocked || !run) return;
    const result = run.play(gateNumber, performance.now());
    renderRun();
    if (!result) {
      if (run.state.done && !demo) showEnd();
      return;
    }
    if (!demo) WF.sound.play(result.caught ? 'caught' : 'through');
    inputLocked = true;
    if (!demo) armPlayTimeout();
    WF.stage.animate(result, () => finishPick(demo), demo);
  }

  function startDemo() {
    window.clearTimeout(demoTimer);
    window.clearTimeout(inactivityTimer);
    window.clearTimeout(endTimer);
    inputLocked = false;
    WF.stage.reset();
    showScreen('attract');
    renderAttractBoard();
    let seed = 0x41C64E6D;
    let first = true;
    const random = () => {
      if (first) {
        first = false;
        return 0.8;
      }
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    run = WF.createRun({ guard: WF.createGuard(random), passes: 24, seconds: 60 });
    const firstGate = 0;
    WF.stage.showHand(firstGate);
    resolvePick(firstGate, true);
  }

  function startPlayerRun(firstGate) {
    window.clearTimeout(demoTimer);
    window.clearTimeout(inactivityTimer);
    WF.stage.reset();
    WF.stage.hideHand();
    WF.sound.reset();
    run = WF.createRun({ guard: WF.createGuard(), passes, seconds });
    inputLocked = false;
    lastClockSecond = seconds;
    showScreen('play');
    renderRun();
    resolvePick(firstGate);
    requestAnimationFrame(updateClock);
  }

  function pickGate(gateNumber) {
    if (screen === 'attract') {
      startPlayerRun(gateNumber);
    } else if (screen === 'play' && !inputLocked) {
      resolvePick(gateNumber);
    }
  }

  function returnToAttract() {
    window.clearTimeout(inactivityTimer);
    window.clearTimeout(endTimer);
    window.clearTimeout(demoTimer);
    run = null;
    inputLocked = false;
    WF.stage.reset();
    throughCount.textContent = '0';
    timerValue.textContent = String(seconds);
    timerValue.classList.remove('is-urgent');
    timerBar.style.transform = 'scaleX(1)';
    window.clearTimeout(throughPopTimer);
    throughPopTimer = null;
    throughCount.classList.remove('is-popping');
    renderedThrough = 0;
    tiles.forEach(tile => {
      tile.className = 'ribbon-tile';
    });
    startDemo();
  }

  const kioskInput = WF.bindKioskInput({
    gates,
    currentScreen: () => screen,
    pickGate,
    onEndInput: armEndTimeout,
    onNext: returnToAttract
  });
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  startDemo();
})(globalThis.WF);