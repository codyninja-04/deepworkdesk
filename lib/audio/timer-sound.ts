// The little chimes the timer plays, synthesised on the spot so there are no
// audio files to ship. One soft two note rise when a focus block finishes, a
// single lower tone when a break is over. Kept gentle on purpose, the point is
// to signal a transition, not to jolt you.

type Chime = 'complete' | 'break_over';

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    ctx = new Ctor();
  }
  return ctx;
}

// Plays a single sine tone with a soft attack and a long, gentle tail.
function tone(freq: number, start: number, duration: number) {
  const audio = getCtx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;

  const t0 = audio.currentTime + start;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(0.25, t0 + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

// Nudges the shared AudioContext awake from a user gesture (the Start button),
// so the completion chime later is allowed to play without being blocked by the
// browser's autoplay rules.
export function primeTimerAudio() {
  const audio = getCtx();
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
}

export function playTimerSound(kind: Chime) {
  const audio = getCtx();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume().catch(() => {});

  if (kind === 'complete') {
    // A calm two note rise, C5 then G5.
    tone(523.25, 0, 0.6);
    tone(783.99, 0.18, 0.8);
  } else {
    // A single, lower note to end a break, A4.
    tone(440, 0, 0.7);
  }
}
