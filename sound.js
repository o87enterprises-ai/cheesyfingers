// Board sounds made from filtered noise; nothing to download.
export function noisePlayer(ctx) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0, last = 0; i < d.length; i++) d[i] = last = (last + .12 * (Math.random() * 2 - 1)) / 1.02;
  return (type, freq, when, dur, peak) => { // `when` on the context's clock
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; src.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(peak, when);
    g.gain.exponentialRampToValueAtTime(.001, when + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(when, Math.random()); src.stop(when + dur);
    return { f, g };
  };
}
