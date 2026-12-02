export function createSound() {
  let audio = null, engine = null, engineGain = null;
  function awaken() {
    if (audio) { if (audio.state === 'suspended') audio.resume().catch(() => {}); return; }
    try {
      audio = new AudioContext();
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = 'sawtooth'; oscillator.frequency.value = 58; gain.gain.value = 0.018;
      oscillator.connect(gain); gain.connect(audio.destination); oscillator.start();
      engine = oscillator; engineGain = gain;
    } catch { audio = null; }
  }
  function tone(frequency, duration, type = 'sine', volume = 0.045) {
    if (!audio) return;
    const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    osc.type = type; osc.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain); gain.connect(audio.destination); osc.start(now); osc.stop(now + duration);
  }
  return {
    awaken,
    update(speed, drifting) {
      awaken();
      if (!audio || !engine || !engineGain) return;
      engine.frequency.setTargetAtTime(48 + speed * 0.47 + (drifting ? 16 : 0), audio.currentTime, 0.09);
      engineGain.gain.setTargetAtTime(0.012 + Math.min(speed / 250, 1) * 0.015, audio.currentTime, 0.12);
    },
    cue(name) {
      awaken();
      if (name === 'green') { tone(520, 0.12); tone(780, 0.24, 'triangle', 0.035); }
      else if (name === 'drift') tone(205, 0.09, 'triangle', 0.025);
      else if (name === 'finish') { tone(587, 0.16); setTimeout(() => tone(784, 0.26), 90); }
      else if (name === 'scrape') tone(118, 0.16, 'sawtooth', 0.025);
    },
  };
}
