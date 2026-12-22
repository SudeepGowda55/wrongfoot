(function (WF) {
  const passes = 40;
  const finishTiles = document.getElementById('finish-ribbon');
  const finishHeading = document.getElementById('finish-heading');
  const finishFinding = document.getElementById('finish-finding');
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
  const gateShapes = [
    { color: '#ff7a1a', path: 'M12 114V50a38 38 0 0 1 76 0v64z' },
    { color: '#b79bff', path: 'M12 114V39L50 10l38 29v75z' },
    { color: '#00a86b', path: 'M12 12h76v102H12z' }
  ];
  let initials = '';
  let score = 0;
  let highlightIndex = -1;
  let holdTimer = null;
  let scoreFrame = 0;
  let dimTimer = null;
  let stampTimers = [];

  function clearStampTimers() {
    stampTimers.forEach(timer => window.clearTimeout(timer));
    stampTimers = [];
  }

  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function createGateIcon(gate, ribbon = false) {
    const shapeData = gateShapes[gate];
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('class', `gate-icon gate-icon--${gate}${ribbon ? ' ribbon-gate-icon' : ''}`);
    icon.setAttribute('viewBox', '0 0 100 120');
    icon.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('class', 'gate-icon-shape');
    shape.setAttribute('d', shapeData.path);
    shape.setAttribute('fill', shapeData.color);
    const knob = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    knob.setAttribute('class', 'gate-icon-knob');
    knob.setAttribute('cx', '73');
    knob.setAttribute('cy', '67');
    knob.setAttribute('r', '4');
    icon.append(shape, knob);
    return icon;
  }

  function countScore(target) {
    window.cancelAnimationFrame(scoreFrame);
    if (reducedMotion()) {
      finalCount.textContent = String(target);
      return;
    }
    const started = performance.now();
    const duration = 420;
    const tick = now => {
      const progress = Math.min(1, (now - started) / duration);
      finalCount.textContent = String(Math.floor(target * progress));
      if (progress < 1) scoreFrame = window.requestAnimationFrame(tick);
      else scoreFrame = 0;
    };
    scoreFrame = window.requestAnimationFrame(tick);
  }

  function makeTiles() {
    Array.from({ length: passes }, () => {
      const tile = document.createElement('span');
      tile.className = 'ribbon-tile end-ribbon-tile';
      const icon = createGateIcon(0, true);
      icon.setAttribute('hidden', '');
      tile.append(icon);
      finishTiles.append(tile);
    });
  }

  function exampleSequence(habit, moves) {
    if (habit.gates.length > 0) return habit.gates;
    const position = habit.positions[0];
    if (habit.kind === 'switch') return moves.slice(position - 1, position + 1);
    if (habit.kind === 'sweep' || habit.kind === 'return') return moves.slice(position - 2, position + 1);
    return [];
  }

  function caughtText(count) {
    if (count === 1) return 'The guard caught you on it once.';
    if (count === 2) return 'The guard caught you on it twice.';
    return `The guard caught you on it ${count} times.`;
  }

  function renderHabit(habit, state) {
    clearStampTimers();
    habitExample.replaceChildren();
    habitCaught.hidden = true;
    habitCaution.hidden = true;
    finishFinding.classList.toggle('no-habit', !habit);
    if (!habit) {
      finishHeading.textContent = 'Nothing gave you away';
      habitSentence.textContent = `No habit stands out in these ${state.moves.length} passes.`;
      return;
    }

    finishHeading.textContent = habit.clear ? 'What gave you away' : 'Your closest thing to a habit';
    const sequence = exampleSequence(habit, state.moves);
    sequence.forEach((gate, index) => {
      if (index > 0) {
        const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        arrow.setAttribute('class', 'habit-arrow');
        arrow.setAttribute('viewBox', '0 0 40 40');
        arrow.setAttribute('aria-hidden', 'true');
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.setAttribute('d', 'M4 20h28M22 8l12 12-12 12');
        arrow.append(line);
        habitExample.append(arrow);
      }
      const icon = createGateIcon(gate);
      if (!reducedMotion()) {
        icon.classList.add('is-stamping');
        icon.style.setProperty('--stamp-delay', `${890 + index * 45}ms`);
      }
      habitExample.append(icon);
      const delay = reducedMotion() ? index * 45 : 890 + index * 45;
      stampTimers.push(window.setTimeout(() => WF.sound.play('stamp'), delay));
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
    window.clearTimeout(dimTimer);
    dimTimer = null;
    const positions = new Set(habit ? habit.positions : []);
    const positionOrder = new Map(Array.from(positions).sort((left, right) => left - right)
      .map((position, index) => [position, index]));
    const positionCount = positionOrder.size;
    const dimmedTiles = [];
    Array.from(finishTiles.children).forEach((tile, index) => {
      tile.className = 'ribbon-tile end-ribbon-tile';
      tile.style.removeProperty('--habit-delay');
      tile.style.setProperty('--tile-index', String(index));
      if (!reducedMotion()) tile.classList.add('is-animating');
      if (index >= state.moves.length) {
        tile.firstElementChild.setAttribute('hidden', '');
        return;
      }
      tile.replaceChildren(createGateIcon(state.moves[index], true));
      if (state.moves[index] === state.picks[index]) tile.classList.add('is-caught');
      if (habit) {
        if (positions.has(index)) {
          tile.classList.add('is-habit');
          const rank = positionOrder.get(index);
          const delay = positionCount < 2 ? 890 : 890 + (rank / (positionCount - 1)) * 60;
          tile.style.setProperty('--habit-delay', `${delay}ms`);
        } else {
          dimmedTiles.push(tile);
        }
      }
    });
    if (reducedMotion()) {
      dimmedTiles.forEach(tile => tile.classList.add('is-dimmed'));
    } else if (dimmedTiles.length > 0) {
      dimTimer = window.setTimeout(() => {
        dimmedTiles.forEach(tile => tile.classList.add('is-dimmed'));
        dimTimer = null;
      }, 900);
    }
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
      box.classList.toggle('is-next', index === initials.length && initials.length < 3);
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
      WF.sound.play('key');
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
      finalCount.textContent = '0';
      const habit = WF.findHabit(state.moves, state.picks);
      renderHabit(habit, state);
      renderRibbon(state, habit);
      countScore(score);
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