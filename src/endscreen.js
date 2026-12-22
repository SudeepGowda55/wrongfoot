(function (WF) {
  const passes = 40;
  const finishTiles = document.getElementById('finish-ribbon');
  const finishHeading = document.getElementById('finish-heading');
  const habitExample = document.getElementById('habit-example');
  const habitSentence = document.getElementById('habit-sentence');
  const habitCaught = document.getElementById('habit-caught');
  const habitCaution = document.getElementById('habit-caution');
  const finalCount = document.getElementById('final-count');
  const nextPlayer = document.getElementById('next-player');
  const boardTitle = document.getElementById('board-title');
  const boardList = document.getElementById('board-list');
  const boardEmpty = document.getElementById('board-empty');
  const entry = document.getElementById('initials-entry');
  const boxes = document.getElementById('initials-boxes');
  const pad = document.getElementById('letter-pad');
  const clearConfirm = document.getElementById('board-clear-confirm');
  const gateNames = ['left', 'middle', 'right'];
  let initials = '';
  let score = 0;
  let highlightIndex = -1;
  let holdTimer = null;

  function makeTiles() {
    Array.from({ length: passes }, () => {
      const tile = document.createElement('span');
      tile.className = 'ribbon-tile end-ribbon-tile';
      const icon = document.createElement('span');
      icon.className = 'ribbon-gate-icon';
      tile.append(icon);
      finishTiles.append(tile);
    });
  }

  function exampleSequence(habit) {
    if (habit.gates.length > 0) return habit.gates;
    if (habit.kind === 'switch') return [0, 1];
    if (habit.kind === 'sweep') return [0, 1, 2, 0];
    return [0, 1, 0];
  }

  function caughtText(count) {
    if (count === 1) return 'The guard caught you on it once.';
    if (count === 2) return 'The guard caught you on it twice.';
    return `The guard caught you on it ${count} times.`;
  }

  function renderHabit(habit, state) {
    habitExample.replaceChildren();
    habitCaught.hidden = true;
    habitCaution.hidden = true;
    if (!habit) {
      finishHeading.textContent = 'Nothing gave you away';
      habitSentence.textContent = `No habit stands out in these ${state.moves.length} passes.`;
      return;
    }

    finishHeading.textContent = habit.clear ? 'What gave you away' : 'Your closest thing to a habit';
    exampleSequence(habit).forEach((gate, index) => {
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
    habitCaught.textContent = caughtText(habit.caught);
    habitCaught.hidden = false;
    habitCaution.hidden = habit.clear;
  }

  function renderRibbon(state, habit) {
    const positions = new Set(habit ? habit.positions : []);
    Array.from(finishTiles.children).forEach((tile, index) => {
      const icon = tile.firstElementChild;
      tile.className = 'ribbon-tile end-ribbon-tile';
      icon.hidden = index >= state.moves.length;
      if (index >= state.moves.length) return;
      icon.className = `ribbon-gate-icon gate-icon gate-icon--${state.moves[index]}`;
      if (state.moves[index] === state.picks[index]) tile.classList.add('is-caught');
      if (habit) tile.classList.add(positions.has(index) ? 'is-habit' : 'is-dimmed');
    });
  }

  function renderBoard() {
    const rows = WF.board.today();
    const showScores = entry.hidden;
    boardList.replaceChildren();
    boardList.hidden = rows.length === 0 || !showScores;
    boardEmpty.hidden = rows.length > 0 || !showScores;
    rows.forEach((row, index) => {
      const item = document.createElement('li');
      const rank = document.createElement('span');
      const initialsLabel = document.createElement('span');
      const points = document.createElement('span');
      item.className = 'board-row';
      if (index === highlightIndex) item.classList.add('is-highlighted');
      rank.className = 'board-rank';
      rank.textContent = `${index + 1}.`;
      initialsLabel.className = 'board-initials';
      initialsLabel.textContent = row.initials;
      points.className = 'board-score';
      points.textContent = String(row.score);
      item.append(rank, initialsLabel, points);
      boardList.append(item);
    });
  }

  function renderBoxes() {
    boxes.replaceChildren();
    for (let index = 0; index < 3; index += 1) {
      const box = document.createElement('span');
      box.className = 'initial-box';
      box.textContent = initials[index] || '';
      boxes.append(box);
    }
    boxes.setAttribute('aria-label', initials ? `Initials ${initials.split('').join(' ')}` : 'No initials entered');
  }

  function shakeEntry() {
    boxes.classList.remove('is-shaking');
    void boxes.getBoundingClientRect();
    boxes.classList.add('is-shaking');
    window.setTimeout(() => boxes.classList.remove('is-shaking'), 420);
  }

  function submitInitials() {
    const before = WF.board.today();
    const position = before.findIndex(row => row.score < score);
    if (!WF.board.add(initials, score)) {
      initials = '';
      renderBoxes();
      shakeEntry();
      return;
    }
    highlightIndex = position < 0 ? before.length : position;
    entry.hidden = true;
    renderBoard();
  }

  function addLetter(letter) {
    if (!entry.hidden && initials.length < 3 && /^[A-Z]$/.test(letter)) {
      initials += letter;
      renderBoxes();
      if (initials.length === 3) submitInitials();
    }
  }

  function buildPad() {
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(letter => {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'letter-key';
      key.textContent = letter;
      key.setAttribute('aria-label', letter);
      key.addEventListener('click', () => addLetter(letter));
      pad.append(key);
    });
    const deleteKey = document.createElement('button');
    deleteKey.type = 'button';
    deleteKey.className = 'letter-key letter-key--delete';
    deleteKey.textContent = '⌫';
    deleteKey.setAttribute('aria-label', 'Delete last letter');
    deleteKey.addEventListener('click', () => {
      if (!entry.hidden) {
        initials = initials.slice(0, -1);
        renderBoxes();
      }
    });
    pad.append(deleteKey);
  }

  function holdStart(event) {
    if (event.button !== undefined && event.button !== 0) return;
    window.clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => {
      clearConfirm.hidden = false;
    }, 3000);
  }

  function holdEnd() {
    window.clearTimeout(holdTimer);
  }

  makeTiles();
  buildPad();
  boardTitle.addEventListener('pointerdown', holdStart);
  boardTitle.addEventListener('pointerup', holdEnd);
  boardTitle.addEventListener('pointercancel', holdEnd);
  boardTitle.addEventListener('pointerleave', holdEnd);
  document.getElementById('clear-board').addEventListener('click', () => {
    WF.board.clear();
    highlightIndex = -1;
    clearConfirm.hidden = true;
    renderBoard();
  });
  document.getElementById('keep-board').addEventListener('click', () => {
    clearConfirm.hidden = true;
  });

  WF.endScreen = {
    render(run, onNext) {
      const state = run.state;
      score = state.through;
      initials = '';
      highlightIndex = -1;
      clearConfirm.hidden = true;
      finalCount.textContent = String(score);
      const habit = WF.findHabit(state.moves, state.picks);
      renderHabit(habit, state);
      renderRibbon(state, habit);
      const qualifies = WF.board.qualifies(score);
      boardTitle.textContent = qualifies ? 'Top 8 today' : "Today's board";
      entry.hidden = !qualifies;
      renderBoxes();
      renderBoard();
      nextPlayer.onclick = onNext;
    },
    focusNext() {
      nextPlayer.focus({ preventScroll: true });
    },
    keydown(event) {
      if (event.key === 'Backspace') {
        if (!entry.hidden) {
          initials = initials.slice(0, -1);
          renderBoxes();
        }
        return true;
      }
      if (/^[a-z]$/i.test(event.key)) {
        addLetter(event.key.toUpperCase());
        return true;
      }
      return false;
    }
  };
})(globalThis.WF);