/**
 * Optional ambient deep-space WebAudio synthesizer.
 * Starts strictly muted/off until user toggles sound ON.
 */
class SpaceAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private active = false;

  isPlaying() {
    return this.active;
  }

  async toggle(): Promise<boolean> {
    if (this.active) {
      this.stop();
      return false;
    }
    return this.start();
  }

  async start(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(
        0.06,
        this.ctx.currentTime + 1.6,
      );

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, this.ctx.currentTime);
      filter.Q.setValueAtTime(1.4, this.ctx.currentTime);

      filter.connect(master);
      master.connect(this.ctx.destination);

      // Warm harmonic fifth drone (D2 + A2 + F#3 soft shimmer)
      const freqs = [73.42, 110.0, 146.83];
      const types: OscillatorType[] = ["sine", "triangle", "sine"];
      const oscs: OscillatorNode[] = freqs.map((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = types[idx];
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
        g.gain.setValueAtTime(idx === 2 ? 0.14 : 0.35, this.ctx!.currentTime);
        osc.connect(g);
        g.connect(filter);
        osc.start();
        return osc;
      });

      this.masterGain = master;
      this.oscs = oscs;
      this.active = true;
      return true;
    } catch {
      return false;
    }
  }

  stop() {
    this.active = false;
    const ctx = this.ctx;
    const gain = this.masterGain;
    const oscs = this.oscs;
    this.masterGain = null;
    this.oscs = [];
    if (!ctx || !gain) return;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      setTimeout(() => {
        for (const o of oscs) {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore
          }
        }
      }, 400);
    } catch {
      // ignore teardown errors
    }
  }
}

export const spaceAudio = new SpaceAmbientAudio();
