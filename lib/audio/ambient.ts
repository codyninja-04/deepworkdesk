// Ambient sound, generated entirely in the browser with the Web Audio API. No
// audio files, no network requests, nothing to buffer. Each sound is a few
// seconds of shaped noise looped seamlessly, which is enough to disappear into
// the background the way real rain or a cafe does.

import type { AmbientType } from '@/lib/types';

// Fills a looping buffer with the right flavour of noise for a given sound.
// White noise is the raw random signal, brown is that integrated so it drifts
// lower and warmer, rain and cafe start from white and get filtered on the way
// out by the graph below.
function makeNoiseBuffer(ctx: AudioContext, kind: AmbientType): AudioBuffer {
  const seconds = 4;
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (kind === 'brown_noise') {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5; // compensate for the drop in amplitude
    }
  } else {
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  return buffer;
}

// Builds the little graph for one sound: a looping noise source, an optional
// filter to colour it, and a gain node so the whole thing can fade in and out.
// Returns the source (so it can be started) and the gain (the graph's output).
function buildGraph(
  ctx: AudioContext,
  kind: AmbientType
): { source: AudioBufferSourceNode; output: GainNode } {
  const source = ctx.createBufferSource();
  source.buffer = makeNoiseBuffer(ctx, kind);
  source.loop = true;

  const output = ctx.createGain();
  output.gain.value = 0;

  if (kind === 'rain') {
    // A lowpass takes the harsh top off white noise so it reads as rainfall.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    filter.Q.value = 0.8;
    source.connect(filter);
    filter.connect(output);
  } else if (kind === 'cafe') {
    // A gentle bandpass leaves a warm midrange hum, the murmur of a room.
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 0.5;
    source.connect(filter);
    filter.connect(output);
  } else {
    source.connect(output);
  }

  return { source, output };
}

// A small controller a component can hold onto for the life of a session. It
// owns the AudioContext (which must be created on a user gesture) and crossfades
// politely whenever the sound changes.
export class AmbientController {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private output: GainNode | null = null;
  private current: AmbientType = 'none';
  private volume = 0.35;

  // Switches to a new sound, fading the old one out first. Called from a click,
  // so it is safe to spin up or resume the AudioContext here.
  async play(kind: AmbientType) {
    if (kind === this.current && this.source) return;
    this.stop();
    this.current = kind;
    if (kind === 'none') return;

    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();

    const { source, output } = buildGraph(this.ctx, kind);
    output.connect(this.ctx.destination);
    source.start();

    // Ease the volume up over a second so it does not stab in.
    const now = this.ctx.currentTime;
    output.gain.setValueAtTime(0, now);
    output.gain.linearRampToValueAtTime(this.volume, now + 1);

    this.source = source;
    this.output = output;
  }

  // Fades out and tears down whatever is currently playing.
  stop() {
    if (this.ctx && this.output && this.source) {
      const now = this.ctx.currentTime;
      const output = this.output;
      const source = this.source;
      output.gain.cancelScheduledValues(now);
      output.gain.setValueAtTime(output.gain.value, now);
      output.gain.linearRampToValueAtTime(0, now + 0.4);
      // Stop the source once the fade has finished.
      window.setTimeout(() => {
        try {
          source.stop();
          source.disconnect();
          output.disconnect();
        } catch {
          // already stopped
        }
      }, 450);
    }
    this.source = null;
    this.output = null;
    this.current = 'none';
  }

  // Fully releases the AudioContext. Call when the timer screen unmounts.
  dispose() {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  playing(): AmbientType {
    return this.current;
  }
}
