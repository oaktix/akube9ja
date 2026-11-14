// Client-side Notification Sound Player (Web Audio API Synthesizer + Audio Fallback)

let cachedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!cachedAudioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        cachedAudioCtx = new AudioCtx();
      }
    }
    if (cachedAudioCtx && cachedAudioCtx.state === "suspended") {
      cachedAudioCtx.resume().catch(() => {});
    }
    return cachedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a clean, pleasant Apple-like notification chime.
 * Uses Web Audio API oscillator synthesis first (zero latency, zero network dependency),
 * with fallback to the local /sounds/notification.wav audio file.
 */
export function playNotificationSound(): void {
  if (typeof window === "undefined") return;

  try {
    const ctx = getAudioContext();
    if (ctx) {
      const now = ctx.currentTime;

      // Note 1: F#5 (740 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(739.99, now);

      gain1.gain.setValueAtTime(0, now);
      gain1.gain.linearRampToValueAtTime(0.25, now + 0.02);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.35);

      // Note 2: C#6 (1108 Hz) starting 80ms later
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(1108.73, now + 0.08);

      gain2.gain.setValueAtTime(0, now + 0.08);
      gain2.gain.linearRampToValueAtTime(0.3, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc2.start(now + 0.08);
      osc2.stop(now + 0.55);
      return;
    }
  } catch {
    // Web Audio failed or blocked, try HTMLAudioElement fallback
  }

  try {
    const audio = new Audio("/sounds/notification.wav");
    audio.volume = 0.5;
    audio.play().catch(() => {
      // Autoplay restriction or muted, silently handled
    });
  } catch {
    // Ignore
  }
}

