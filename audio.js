// Original ambient melody generated in the browser with Web Audio API.
// No external audio file is required.
export function setupAudio(button, slider) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    button.disabled = slider.disabled = true;
    button.textContent = 'Аудио не поддерживается';
    return;
  }

  let context;
  let master;
  let scheduler;
  let nextStepTime = 0;
  let step = 0;
  let playing = false;

  const beat = 0.58;
  const progression = [
    [146.83, 174.61, 220.00], // D minor
    [110.00, 146.83, 174.61], // A minor
    [130.81, 164.81, 196.00], // C
    [98.00, 130.81, 164.81]   // G
  ];
  const melody = [
    440.00, null, 523.25, null, 587.33, null, 523.25, null,
    392.00, null, 440.00, null, 523.25, null, 659.25, null,
    587.33, null, 523.25, null, 440.00, null, 392.00, null,
    349.23, null, 392.00, null, 440.00, null, 523.25, null
  ];

  function tone(frequency, start, duration, volume, type, cutoff) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const filter = context.createBiquadFilter();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.12);
    envelope.gain.setValueAtTime(volume, start + Math.max(0.13, duration - 0.35));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function scheduleStep(time, index) {
    const chordIndex = Math.floor(index / 8) % progression.length;
    if (index % 8 === 0) {
      progression[chordIndex].forEach((frequency, voice) => {
        tone(frequency, time, beat * 7.7, voice === 0 ? 0.075 : 0.045, 'sine', 850);
        tone(frequency * 2, time, beat * 7.2, 0.012, 'triangle', 1500);
      });
    }

    const note = melody[index % melody.length];
    if (note) {
      tone(note, time, beat * 1.65, 0.075, 'sine', 2600);
      tone(note * 2, time, beat * 1.1, 0.012, 'triangle', 3200);
    }
  }

  function tick() {
    while (nextStepTime < context.currentTime + 0.22) {
      scheduleStep(nextStepTime, step);
      nextStepTime += beat;
      step = (step + 1) % 32;
    }
  }

  async function start() {
    if (!context) {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = Number(slider.value) * 0.65;
      master.connect(context.destination);
    }
    await context.resume();
    if (playing) return;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(Number(slider.value) * 0.65, context.currentTime, 0.08);
    playing = true;
    nextStepTime = context.currentTime + 0.08;
    scheduler = window.setInterval(tick, 100);
    tick();
    sync();
  }

  function stop() {
    playing = false;
    if (scheduler) window.clearInterval(scheduler);
    scheduler = undefined;
    if (context && master) {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0, context.currentTime, 0.12);
    }
    sync();
  }

  function sync() {
    button.textContent = playing ? 'Выключить музыку' : 'Включить музыку';
    button.setAttribute('aria-pressed', String(playing));
  }

  button.textContent = 'Включить музыку';
  button.onclick = () => {
    if (playing) {
      stop();
    } else {
      start().catch(error => {
        console.error('Не удалось запустить мелодию:', error);
        button.textContent = 'Нажмите ещё раз';
      });
    }
  };

  slider.oninput = () => {
    if (master && context) {
      master.gain.setTargetAtTime(Number(slider.value) * 0.65, context.currentTime, 0.04);
    }
  };

  window.addEventListener('pagehide', () => {
    if (scheduler) window.clearInterval(scheduler);
    if (context && context.state !== 'closed') context.close();
  }, { once: true });
  return { start, stop, isPlaying: () => playing };
}
