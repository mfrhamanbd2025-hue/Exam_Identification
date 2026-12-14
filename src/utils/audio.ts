let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function triggerSingleClap(ctx: AudioContext, startTime: number, gainPeak: number): void {
  const duration = 0.085;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    const env = Math.pow(1 - i / bufferSize, 2.6);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1100 + Math.random() * 700;
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  noise.start(startTime);
  noise.stop(startTime + duration);
}

export function playApplause(allCorrect: boolean): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const clapCount = allCorrect ? 10 : 4;
    const baseTime = ctx.currentTime + 0.02;

    for (let i = 0; i < clapCount; i++) {
      const jitter = Math.random() * 0.045;
      const spacing = allCorrect ? 0.085 : 0.11;
      const time = baseTime + i * spacing + jitter;
      const peak = allCorrect ? 0.22 + Math.random() * 0.1 : 0.18;
      triggerSingleClap(ctx, time, peak);
    }
  } catch {
    // Ignore audio errors if blocked or unsupported
  }
}
