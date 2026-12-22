(function (WF) {
  WF.bindKioskInput = function ({ gates, finishScreen, currentScreen, pickGate, onEndInput, onNext }) {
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
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      const screen = currentScreen();
      if (screen === 'end') onEndInput();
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
      const gateNumber = keysToGates.get(event.key.length === 1 ? event.key.toLowerCase() : event.key);
      if (gateNumber !== undefined) {
        event.preventDefault();
        pickGate(gateNumber);
      }
    });

    finishScreen.addEventListener('pointerdown', () => {
      if (currentScreen() === 'end') onEndInput();
    });
    document.addEventListener('contextmenu', event => event.preventDefault());
    document.addEventListener('dblclick', event => event.preventDefault());
  };
})(globalThis.WF);