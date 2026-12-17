// Sonidos cortos: salto, rampa, choque, aro y meta.
function tone(freq, end, dur) {
  if (!audio) return;
  let o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + dur);
  g.gain.value = 0.13;
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + dur);
}
