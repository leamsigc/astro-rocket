// Continuous Web Audio API player for the Astro Rocket Space Radio track.
// Loops /assets/aistudio/sound-effect_8de01580.wav seamlessly across screens whenever Space Radio is enabled,
// and stops immediately when turned off.

const RADIO_AUDIO_URL = '/assets/aistudio/sound-effect_8de01580.wav';

class AstroRocketThemeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private audioBuffer: AudioBuffer | null = null;
  private rawArrayBufferPromise: Promise<ArrayBuffer | null> | null = null;
  private decodePromise: Promise<AudioBuffer | null> | null = null;

  private activeSource: AudioBufferSourceNode | null = null;
  private activeSourceGain: GainNode | null = null;

  // Fallback HTMLAudioElement if Web Audio decode fails
  private fallbackAudio: HTMLAudioElement | null = null;
  private useFallback = false;

  private isEnabled = false;
  private isDucked = false;
  private volumeLevel = 4.0; // 0..5 scale (default audible level)

  private computeTargetGain(): number {
    const normalized = Math.max(0, Math.min(5, this.volumeLevel)) / 5;
    const duckFactor = this.isDucked ? 0.25 : 1.0;
    return normalized * 0.85 * duckFactor;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        this.useFallback = true;
        return null;
      }
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      this.masterGain = master;
    }
    return this.ctx;
  }

  private fetchRawAudio(): Promise<ArrayBuffer | null> {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (this.rawArrayBufferPromise) return this.rawArrayBufferPromise;

    this.rawArrayBufferPromise = fetch(RADIO_AUDIO_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .catch(() => {
        this.rawArrayBufferPromise = null;
        return null;
      });

    return this.rawArrayBufferPromise;
  }

  private preloadBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
    if (this.audioBuffer) return Promise.resolve(this.audioBuffer);
    if (this.decodePromise) return this.decodePromise;

    this.decodePromise = this.fetchRawAudio()
      .then((raw) => {
        if (!raw) throw new Error('Failed to load audio');
        // Slice a copy so decodeAudioData never detaches a shared buffer
        return ctx.decodeAudioData(raw.slice(0));
      })
      .then((decoded) => {
        this.audioBuffer = decoded;
        return decoded;
      })
      .catch(() => {
        this.useFallback = true;
        this.decodePromise = null;
        return null;
      });

    return this.decodePromise;
  }

  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
    if (enabled) {
      this.startOrResume();
    } else {
      this.stop();
    }
  }

  public setVolume(level: number) {
    this.volumeLevel = Math.max(0, Math.min(5, level));
    if (this.useFallback && this.fallbackAudio) {
      this.fallbackAudio.volume = Math.min(1, this.computeTargetGain());
      return;
    }
    if (this.ctx && this.masterGain && this.isEnabled) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.setTargetAtTime(this.computeTargetGain(), now, 0.05);
    }
  }

  public setDucked(ducked: boolean) {
    this.isDucked = ducked;
    if (this.useFallback && this.fallbackAudio) {
      this.fallbackAudio.volume = Math.min(1, this.computeTargetGain());
      return;
    }
    if (this.ctx && this.masterGain && this.isEnabled) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.setTargetAtTime(this.computeTargetGain(), now, 0.1);
    }
  }

  public unlock() {
    if (!this.isEnabled) return;
    this.startOrResume();
  }

  public preUnlock() {
    void this.fetchRawAudio();
    const ctx = this.ensureContext();
    if (!ctx) return;
    void this.preloadBuffer(ctx);
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.isEnabled) {
            void this.beginPlayback();
          }
        })
        .catch(() => {});
    } else if (this.isEnabled) {
      void this.beginPlayback();
    }
  }

  private startOrResume() {
    void this.fetchRawAudio();
    if (this.useFallback) {
      this.startFallback();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      if (this.useFallback) this.startFallback();
      return;
    }

    void this.preloadBuffer(ctx);

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.isEnabled) {
            void this.beginPlayback();
          }
        })
        .catch(() => {});
    } else {
      void this.beginPlayback();
    }
  }

  private async beginPlayback() {
    if (!this.isEnabled) return;

    if (this.useFallback) {
      this.startFallback();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const buffer = this.audioBuffer ?? (await this.preloadBuffer(ctx));
    if (!this.isEnabled) return;

    if (!buffer) {
      this.startFallback();
      return;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    if (!this.isEnabled || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const targetGain = this.computeTargetGain();
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.05);

    if (this.activeSource) return;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const sourceGain = ctx.createGain();
    sourceGain.gain.setValueAtTime(1, now);

    source.connect(sourceGain);
    sourceGain.connect(this.masterGain);

    source.onended = () => {
      if (this.activeSource === source) {
        this.activeSource = null;
        this.activeSourceGain = null;
      }
      try {
        source.disconnect();
        sourceGain.disconnect();
      } catch {
        // ignore disconnect errors
      }
    };

    this.activeSource = source;
    this.activeSourceGain = sourceGain;
    source.start(now);
  }

  private startFallback() {
    if (typeof window === 'undefined' || !this.isEnabled) return;
    if (!this.fallbackAudio) {
      const audio = new Audio(RADIO_AUDIO_URL);
      audio.loop = true;
      audio.preload = 'auto';
      this.fallbackAudio = audio;
    }
    this.fallbackAudio.volume = Math.min(1, this.computeTargetGain());
    if (this.fallbackAudio.paused) {
      this.fallbackAudio.play().catch(() => {});
    }
  }

  private stop() {
    if (this.fallbackAudio && !this.fallbackAudio.paused) {
      this.fallbackAudio.pause();
    }

    if (this.ctx && this.activeSource && this.activeSourceGain) {
      const now = this.ctx.currentTime;
      const oldSource = this.activeSource;
      const oldGain = this.activeSourceGain;
      this.activeSource = null;
      this.activeSourceGain = null;

      try {
        oldGain.gain.cancelScheduledValues(now);
        oldGain.gain.setValueAtTime(oldGain.gain.value, now);
        oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.025);
        oldSource.stop(now + 0.03);
      } catch {
        try {
          oldSource.stop();
        } catch {
          // ignore
        }
      }
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.03);
    }
  }
}

export const astroThemeMusic = new AstroRocketThemeEngine();
