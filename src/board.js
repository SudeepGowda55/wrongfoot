(function (WF) {
  const storageKey = 'wrongfoot-board';
  const rude = new Set([
    'ASS', 'A55', 'COK', 'COC', 'CNT', 'CUM', 'CUN', 'DIC', 'DIK', 'DCK',
    'FAG', 'FCK', 'FUC', 'FUK', 'FUQ', 'JIZ', 'KKK', 'KYS', 'NIG', 'NGR',
    'PUS', 'SEX', 'SHT', 'SHI', 'TIT', 'WTF', 'XXX'
  ]);
  let memoryDay = localDay();
  let memoryRows = [];

  function localDay() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function validRows(rows) {
    return Array.isArray(rows) && rows.every(row => row && Object.keys(row).length === 2
      && /^[A-Z]{3}$/.test(row.initials) && Number.isInteger(row.score) && row.score > 0);
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ day: memoryDay, rows: memoryRows }));
    } catch (error) {
      // Memory remains the fallback when storage is disabled or full.
    }
  }

  function rowsForToday() {
    const today = localDay();
    if (today !== memoryDay) {
      memoryDay = today;
      memoryRows = [];
    }

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === null) return memoryRows;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed.day !== 'string' || !validRows(parsed.rows)) return memoryRows;
      if (parsed.day !== today) {
        memoryRows = [];
        save();
      } else {
        memoryRows = parsed.rows.map(row => ({ initials: row.initials, score: row.score }));
      }
    } catch (error) {
      return memoryRows;
    }
    return memoryRows;
  }

  function qualifies(score) {
    if (!Number.isInteger(score) || score <= 0) return false;
    const rows = rowsForToday();
    return rows.length < 8 || score > rows[rows.length - 1].score;
  }

  WF.board = {
    today() {
      return rowsForToday().map(row => ({ initials: row.initials, score: row.score }));
    },
    qualifies,
    add(initials, score) {
      if (typeof initials !== 'string' || !/^[A-Z]{3}$/.test(initials) || rude.has(initials)
        || !qualifies(score)) return false;
      memoryRows = rowsForToday().concat({ initials, score })
        .map((row, index) => ({ row, index }))
        .sort((left, right) => right.row.score - left.row.score || left.index - right.index)
        .slice(0, 8)
        .map(item => ({ initials: item.row.initials, score: item.row.score }));
      save();
      return true;
    },
    clear() {
      memoryDay = localDay();
      memoryRows = [];
      save();
    }
  };
})(globalThis.WF || (globalThis.WF = {}));