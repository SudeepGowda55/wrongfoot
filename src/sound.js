(function (WF) {
  const storageKey = 'wrongfoot-muted';
  const pentatonic = [0, 2, 4, 7, 9];
  const controls = typeof document === 'undefined'
    ? []
    : Array.from(document.querySelectorAll('.mute-button'));
  let muted = false;
  let context = null;
  let master = null;
  let throughStreak = 0;

  try {
    muted = localStorage.getItem(storageKey) === 'true';
  } catch (error) {
    // The session preference still works when storage is disabled.
  }

  function updateControls() {
    controls.forEach(button => {
      button.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
      button.setAttribute('aria-pressed', String(!muted));
    });
  }

  function ensureContext() {
    if (context) return context;
    const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioContextClass) return null;

    try {
      context = new AudioContextClass();
      master = context.createGain();
      const compressor = context.createDynamicsCompressor();
      master.gain.value = 1;
      compressor.threshold.value = -3;
      compressor.knee.value = 4;
      compressor.ratio.value = 10;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.15;
      master.connect(compressor);
      compressor.connect(context.destination);
      return context;
    } catch (error) {
      context = null;
      master = null;
      return null;
    }
  }

  function resumeContext() {
    const audio = ensureContext();
    if (!audio || audio.state !== 'suspended' || typeof audio.resume !== 'function') return;
    try {
      const resumed = audio.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    } catch (error) {
      // Some browsers can reject resume until another user gesture.
    }
  }

  function setEnvelope(gain, start, peak, attack, duration) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  }

  function tone(frequency, start, duration, level, wave = 'sine', endFrequency = frequency) {
    if (!context || !master) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    }
    setEnvelope(envelope, start, level, Math.min(0.012, duration / 5), duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }

  function noise(start, duration, level, cutoff, filterType = 'lowpass') {
    if (!context || !master) return;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = buffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoff, start);
    filter.Q.value = 0.7;
    setEnvelope(envelope, start, level, Math.min(0.01, duration / 4), duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start(start);
    source.stop(start + duration + 0.01);
  }

  function woodenNote(frequency, start, duration, level) {
    tone(frequency, start, duration, level);
    tone(frequency * 4, start, duration * 0.72, level * 0.12);
  }

  function scaleFrequency(index) {
    const octave = Math.floor(index / pentatonic.length);
    const semitone = pentatonic[index % pentatonic.length] + octave * 12;
    return 392 * (2 ** (semitone / 12));
  }

  function playThrough(step) {
    const start = context.currentTime;
    noise(start, 0.09, 0.17, 1700);
    woodenNote(scaleFrequency(step), start + 0.025, 0.13, 0.3);
    woodenNote(scaleFrequency(step + 1), start + 0.09, 0.14, 0.3);
  }

  function playCaught() {
    throughStreak = 0;
    const start = context.currentTime;
    tone(1350, start, 0.06, 0.63, 'sine', 760);
    tone(110, start + 0.012, 0.14, 0.78, 'sine', 55);
    tone(220, start + 0.012, 0.14, 0.1, 'sine', 110);
  }

  function playEnd(score) {
    const notes = score > 27 ? [659, 784, 988, 1175] : [392, 440, 523, 587];
    const start = context.currentTime;
    notes.forEach((frequency, index) => {
      woodenNote(frequency, start + index * 0.105, 0.22, 0.26);
    });
  }

  function play(name, score) {
    if (name === 'caught') throughStreak = 0;
    const throughStep = name === 'through' ? Math.min(throughStreak++, 10) : 0;
    if (muted) return;
    resumeContext();
    if (!context || !master) return;

    if (name === 'through') {
      playThrough(throughStep);
    } else if (name === 'caught') {
      playCaught();
    } else if (name === 'tick') {
      noise(context.currentTime, 0.022, 1.06, 1250, 'bandpass');
    } else if (name === 'end') {
      playEnd(score);
    } else if (name === 'stamp') {
      const start = context.currentTime;
      tone(190, start, 0.095, 0.57, 'sine', 115);
      noise(start, 0.025, 0.2, 1500, 'bandpass');
    } else if (name === 'key') {
      woodenNote(659, context.currentTime, 0.085, 0.68);
    }
  }

  function toggle() {
    muted = !muted;
    try {
      localStorage.setItem(storageKey, String(muted));
    } catch (error) {
      // Keep the new setting in memory for this session.
    }
    updateControls();
    if (!muted) resumeContext();
    return muted;
  }

  updateControls();
  WF.sound = {
    play,
    toggle,
    unlock: resumeContext,
    reset() {
      throughStreak = 0;
    },
    get muted() {
      return muted;
    }
  };
})(globalThis.WF || (globalThis.WF = {}));