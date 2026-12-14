// Odd Tuple Games — "Lights on the Lake"
(() => {
  'use strict';

  // 84 BPM. Each bar starts with a bass note and a four-voice chord.
  // The remaining triples are melody onset, MIDI note and length in eighths.
  const eighth = 30 / 84;
  const G9 = [43, 54, 57, 59, 62], D = [38, 54, 57, 62, 64];
  const Df = [42, 54, 57, 62, 64], Bm = [35, 54, 57, 59, 62];
  const Em = [40, 55, 59, 62, 66], Fm = [42, 52, 57, 61, 64];
  const Asus = [45, 52, 55, 59, 62], A = [45, 52, 55, 59, 61];
  const score = [
    [G9, 0,74,1.7, 2,69,.7, 3,71,.8, 4,74,2.4, 7,76,.8],
    [Df, 0,78,3.3, 4,76,.8, 5,74,1.4, 7,69,.8],
    [Bm, 1,71,.8, 2,74,.8, 3,78,1.7, 5,81,1.4, 7,78,.8],
    [A,  0,76,3.8, 6,71,.8, 7,73,.8],
    [G9, 0,74,1.7, 2,69,.7, 3,71,.8, 4,74,2.4, 7,76,.8],
    [Fm, 0,78,2.5, 3,76,.8, 4,73,2.4, 7,69,.8],
    [Em, 0,71,1.6, 2,74,1.6, 4,76,1, 5.5,74,.4, 6,71,1.4],
    [Asus, 0,69,4.4, 6,74,.8, 7,76,.8],

    [Bm, 0,78,1.5, 2,81,1.6, 4,83,2.5, 7,81,.8],
    [A,  0,76,2.4, 3,81,1.4, 5,78,.8, 6,76,1.6],
    [G9, 0,71,1.5, 2,74,1.6, 4,76,.8, 5,78,2.2],
    [D,  0,81,3.6, 4,78,1.4, 6,74,1.4],
    [Em, 0,79,2.5, 3,78,.8, 4,76,1.4, 6,71,.8, 7,74,.8],
    [Fm, 0,73,1.7, 2,76,1.6, 4,78,2.4, 7,69,.8],
    [G9, 0,71,2.5, 3,74,2.4, 6,76,.8, 7,74,.8],
    [A,  0,73,3.7, 5,69,.8, 6,64,1.4],

    [G9, 0,62,1.7, 2,57,.7, 3,59,.8, 4,62,2.4, 7,64,.8],
    [Df, 0,66,3.4, 4,64,.8, 5,62,1.6],
    [Bm, 0,59,1.7, 2,62,.7, 3,66,1.8, 5,69,2.2],
    [Asus, 0,64,3.8, 6,69,.8, 7,71,.8],
    [Em, 0,74,1.6, 2,71,.8, 3,69,1.4, 5,67,2.3],
    [A,  0,69,1.6, 2,71,.8, 3,73,1.4, 5,76,2.2],
    [D,  0,74,4.5, 6,69,1.4],
    [D,  0,66,3.8],
  ];

  let ctx, output, music, lead, left, right, pulse, timer, fadeTimer;
  let enabled = false, inGame = false, bar = 0, nextBar = 0;
  const hz = note => 440 * 2 ** ((note - 69) / 12);

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    output = ctx.createGain();
    output.gain.value = 0;
    output.connect(ctx.destination);
    music = ctx.createGain();
    music.gain.value = inGame ? .52 : 1;
    music.connect(output);

    // A soft pulse with just a few harmonics of the original chip sound.
    pulse = ctx.createPeriodicWave(new Float32Array(8), Float32Array.of(0, 1, .12, .29, .05, .11, 0, .04));
    lead = ctx.createGain();
    lead.connect(music);
    const echo = ctx.createDelay();
    echo.delayTime.value = eighth * 1.5;
    const repeat = ctx.createGain();
    repeat.gain.value = .17;
    lead.connect(echo).connect(repeat).connect(music);

    function pan(position) {
      if (!ctx.createStereoPanner) return music;
      const panner = ctx.createStereoPanner();
      panner.pan.value = position;
      panner.connect(music);
      return panner;
    }
    left = pan(-.36);
    right = pan(.36);

    // Short stereo room, generated once so the site needs no audio downloads.
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
      }
    }
    const room = ctx.createConvolver();
    room.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = .28;
    music.connect(room).connect(wet).connect(output);
  }

  function note(bus, wave, pitch, time, length, volume, attack, release, slide = pitch) {
    const osc = ctx.createOscillator();
    if (wave === pulse) osc.setPeriodicWave(pulse);
    else osc.type = wave;
    osc.frequency.setValueAtTime(hz(pitch), time);
    if (slide !== pitch) osc.frequency.exponentialRampToValueAtTime(hz(slide), time + length);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(volume, time + attack);
    amp.gain.exponentialRampToValueAtTime(volume * .55, time + length);
    amp.gain.exponentialRampToValueAtTime(.00001, time + length + release);
    osc.connect(amp).connect(bus);
    osc.start(time);
    osc.stop(time + length + release);
  }

  function playBar(index, time) {
    const [chord, ...melody] = score[index];
    const bridge = index >= 8 && index < 16;
    const quiet = index >= 16;
    const at = step => time + eighth * step;
    note(music, 'triangle', chord[0], time, eighth * 6.8, .117, .045, .79);
    for (let i = 1; i < chord.length; i++) {
      note(i % 2 ? left : right, 'sine', chord[i], at((i - 1) * .08), eighth * 6, .036, .4, 1.65);
    }
    const pattern = bridge ? [1, 3, 2, 4, 3, 2, 4, 2] : [1, 3, 2, 4, 0, 2, 4, 0];
    pattern.forEach((key, step) => {
      if (!key || (quiet && step % 2 === 0)) return;
      const pitch = chord[key] + 12;
      const accent = step % 2 ? .028 : .039;
      note(step % 2 ? right : left, 'triangle', pitch, at(step), .078, accent, .009, .64);
      note(right, 'sine', pitch + 12, at(step), .06, accent * .3, .005, .32);
    });
    for (let i = 0; i < melody.length; i += 3) {
      const [step, pitch, duration] = melody.slice(i, i + 3);
      const gain = pitch > 79 ? .069 : .086;
      note(lead, pulse, pitch, at(step), duration * eighth, gain, .031, .33);
      if (bridge) note(left, 'sine', pitch - 12, at(step), duration * eighth, .034, .07, .48);
    }
  }

  function schedule() {
    const now = ctx.currentTime;
    if (nextBar < now) nextBar = now + .04;
    if (nextBar < now + .5) {
      playBar(bar, nextBar);
      bar = (bar + 1) % score.length;
      nextBar += 8 * eighth;
    }
  }

  function sync() {
    if (!ctx) return;
    clearInterval(timer);
    clearTimeout(fadeTimer);
    const suspend = () => ctx.suspend().catch(() => {});
    if (document.hidden) {
      suspend();
      return;
    }
    output.gain.setTargetAtTime(enabled ? .55 : 0, ctx.currentTime, .014);
    if (!enabled) {
      fadeTimer = setTimeout(suspend, 100);
      return;
    }
    ctx.resume().catch(() => {});
    schedule();
    timer = setInterval(schedule, 180);
  }

  function setEnabled(value) {
    if (value && !ctx) {
      try {
        init();
      } catch {
        ctx?.close().catch(() => {});
        ctx = null;
        return false;
      }
    }
    enabled = Boolean(value);
    sync();
    return enabled;
  }

  function setPlaying(value) {
    inGame = Boolean(value);
    if (ctx) music.gain.setTargetAtTime(inGame ? .52 : 1, ctx.currentTime, .14);
  }

  function effect(name) {
    if (!enabled || document.hidden) return;
    const now = ctx.currentTime;
    const blip = (pitch, offset, length, volume, end = pitch, wave = 'triangle') =>
      note(output, wave, pitch, now + offset, length, volume, .005, .11, end);
    switch (name) {
      case 'click': blip(81, 0, .044, .079, 76); break;
      case 'jump': blip(60, 0, .143, .105, 79, pulse); break;
      case 'pick': blip(81, 0, .064, .14); blip(88, .068, .117, .118); break;
      case 'meow':
        blip(71, 0, .09, .085, 80);
        blip(80, .085, .26, .08, 69);
        break;
      case 'point': blip(76, 0, .073, .119, 81); break;
      case 'start':
        [62, 69, 74, 78].forEach((p, i) => blip(p, i * .064, .13, .125, p, pulse));
        break;
      case 'lose':
        [69, 66, 62].forEach((p, i) => blip(p, i * .115, .102, .13, p, pulse));
        blip(59, .345, .36, .144, 47, pulse);
        break;
    }
  }

  document.addEventListener('visibilitychange', sync);
  window.oddSound = { setEnabled, setPlaying, effect };
})();
