(function (WF) {
  WF.createGuard = function (random = Math.random) {
    return {
      choose() {
        return Math.floor(random() * 3);
      },
      learn() {}
    };
  };
})(globalThis.WF || (globalThis.WF = {}));