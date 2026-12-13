// Tiny synthesized sound kit: no audio files, just WebAudio oscillators
// and filtered noise for splashes, reel clicks and the catch chime.

let audioCtx = null;
let masterGain = null;

export function unlockAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(audioCtx.destination);
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain); gain.connect(masterGain);
  osc.start(t0); osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const frames = Math.max(1, Math.floor(audioCtx.sampleRate * seconds));
  const buffer = audioCtx.createBuffer(1, frames, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = audioCtx.createBufferSource(); src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const gain = audioCtx.createGain(); gain.gain.value = volume;
  src.connect(filter); filter.connect(gain); gain.connect(masterGain);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noiseBurst(0.32, 1600, 0.16); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, big ? 900 : 1300, big ? 0.4 : 0.22); },
  nibble() { tone(660, 520, 0.09, 'sine', 0.12); },
  biteAlarm() { tone(1180, 1180, 0.12, 'square', 0.1); tone(1180, 1180, 0.16, 'square', 0.1, 0.15); },
  hookSet() { tone(320, 720, 0.14, 'triangle', 0.22); noiseBurst(0.2, 1100, 0.2); },
  reelClick() { tone(2100, 1700, 0.03, 'square', 0.045); },
  lineSnap() { tone(1500, 180, 0.28, 'sawtooth', 0.16); },
  catchChime(rare = false) {
    const notes = rare ? [784, 988, 1175, 1568] : [659, 880, 1175];
    notes.forEach((n, i) => tone(n, n, 0.34, 'sine', 0.2, i * 0.11));
  },
  coinSell() { tone(1320, 1760, 0.12, 'triangle', 0.18); tone(1760, 2349, 0.18, 'triangle', 0.16, 0.09); },
  buyUpgrade() { tone(523, 523, 0.12, 'triangle', 0.18); tone(784, 784, 0.2, 'triangle', 0.18, 0.1); },
  denied() { tone(220, 180, 0.18, 'square', 0.09); },
};
