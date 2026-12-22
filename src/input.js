(function (WF) {
  WF.bindKioskInput = function ({ gates, currentScreen, pickGate, onEndInput, onNext }) {
    const nextPlayer = document.getElementById('next-player');
    const activePointers = new Set();
    const activeKeys = new Set();
    let pointersHeldAtEnd = new Set();
    let keysHeldAtEnd = new Set();
    let endGuardStartedAt = 0;
    let endGuardQuietUntil = 0;
    let endGuardTimer = null;
    let ignoreOpeningClick = false;
    let ignoreOpeningClickTimer = null;

    function endGuardActive() {
      const now = Date.now();
      return endGuardStartedAt > 0 && now < endGuardQuietUntil && now < endGuardStartedAt + 2000;
    }

    function scheduleEndGuard() {
      window.clearTimeout(endGuardTimer);
      const deadline = Math.min(endGuardQuietUntil, endGuardStartedAt + 2000);
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        endGuardStartedAt = 0;
        nextPlayer.classList.remove('is-input-guarded');
        return;
      }
      nextPlayer.classList.add('is-input-guarded');
      endGuardTimer = window.setTimeout(scheduleEndGuard, remaining);
    }

    function beginEndInputGuard() {
      endGuardStartedAt = Date.now();
      endGuardQuietUntil = endGuardStartedAt + (activePointers.size || activeKeys.size ? 2000 : 600);
      pointersHeldAtEnd = new Set(activePointers);
      keysHeldAtEnd = new Set(activeKeys);
      nextPlayer.classList.add('is-input-guarded');
      scheduleEndGuard();
    }

    function endActivity() {
      if (currentScreen() !== 'end') return false;
      const guarded = endGuardActive();
      onEndInput();
      if (guarded) {
        endGuardQuietUntil = Math.min(endGuardStartedAt + 2000, Date.now() + 600);
        scheduleEndGuard();
      }
      return guarded;
    }

    function blockEvent(event) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    gates.forEach((gate, index) => {
      gate.addEventListener('pointerdown', event => {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        pickGate(index);
      });
      gate.addEventListener('click', event => {
        if (event.detail === 0) pickGate(index);
      });
    });

    const keysToGates = new Map([
      ['1', 0], ['a', 0], ['ArrowLeft', 0],
      ['2', 1], ['s', 1], ['ArrowDown', 1],
      ['3', 2], ['d', 2], ['ArrowRight', 2]
    ]);

    document.addEventListener('keydown', event => {
      WF.sound.unlock();
      activeKeys.add(event.code || event.key);
      const screen = currentScreen();
      if (screen === 'end' && endActivity()) {
        blockEvent(event);
        return;
      }
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        return;
      }
      if (screen === 'end') {
        if (event.key === 'Enter') {
          event.preventDefault();
          onNext();
        } else if (WF.endScreen.keydown(event)) {
          event.preventDefault();
        }
        return;
      }
      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        WF.sound.toggle();
        return;
      }
      const gateNumber = keysToGates.get(event.key.length === 1 ? event.key.toLowerCase() : event.key);
      if (gateNumber !== undefined) {
        event.preventDefault();
        pickGate(gateNumber);
      }
    });
    document.addEventListener('keyup', event => {
      const key = event.code || event.key;
      activeKeys.delete(key);
      const wasHeldAtEnd = keysHeldAtEnd.delete(key);
      if (currentScreen() === 'end' && (endGuardActive() || wasHeldAtEnd) && endActivity()) {
        blockEvent(event);
      }
    }, true);

    document.addEventListener('pointerdown', event => {
      WF.sound.unlock();
      activePointers.add(event.pointerId);
      if (currentScreen() === 'end' && endActivity()) blockEvent(event);
    }, true);
    document.addEventListener('pointerup', event => {
      WF.sound.unlock();
      activePointers.delete(event.pointerId);
      const wasHeldAtEnd = pointersHeldAtEnd.delete(event.pointerId);
      if (currentScreen() === 'end' && endActivity()) {
        blockEvent(event);
      } else if (wasHeldAtEnd) {
        ignoreOpeningClick = true;
        window.clearTimeout(ignoreOpeningClickTimer);
        ignoreOpeningClickTimer = window.setTimeout(() => {
          ignoreOpeningClick = false;
        }, 500);
      }
    }, true);
    document.addEventListener('touchend', () => WF.sound.unlock(), { capture: true, passive: true });
    document.addEventListener('pointercancel', event => {
      activePointers.delete(event.pointerId);
      if (pointersHeldAtEnd.delete(event.pointerId) && currentScreen() === 'end') endActivity();
    }, true);
    document.addEventListener('click', event => {
      WF.sound.unlock();
      if (currentScreen() !== 'end') return;
      if (ignoreOpeningClick) {
        ignoreOpeningClick = false;
        window.clearTimeout(ignoreOpeningClickTimer);
        blockEvent(event);
      } else if (endActivity()) {
        blockEvent(event);
      }
    }, true);
    document.addEventListener('contextmenu', event => event.preventDefault());
    document.addEventListener('dblclick', event => event.preventDefault());

    return { beginEndInputGuard };
  };
})(globalThis.WF);