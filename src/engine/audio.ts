// Procedural Web Audio API cosmic ambient synthesizer (zero external audio files)
class CosmicAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private oscillators: OscillatorNode[] = []
  private isPlaying = false

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop()
      return false
    }
    this.start()
    return true
  }

  public start(): void {
    if (this.isPlaying) return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }

    const now = this.ctx.currentTime
    const master = this.ctx.createGain()
    master.gain.setValueAtTime(0.0001, now)
    master.gain.exponentialRampToValueAtTime(0.09, now + 1.4)

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(340, now)
    filter.Q.setValueAtTime(1.2, now)

    filter.connect(master)
    master.connect(this.ctx.destination)

    // Warm harmonic space drone (D1, A1, D2, F#2 softly detuned)
    const freqs = [36.71, 55.0, 73.42, 110.0, 146.83]
    const types: OscillatorType[] = ['sine', 'triangle', 'sine', 'sine', 'triangle']
    const gains = [0.42, 0.22, 0.18, 0.08, 0.04]

    this.oscillators = freqs.map((freq, idx) => {
      const osc = this.ctx!.createOscillator()
      const oscGain = this.ctx!.createGain()
      osc.type = types[idx]
      osc.frequency.setValueAtTime(freq, now)
      osc.detune.setValueAtTime((idx - 2) * 4.5, now)
      oscGain.gain.setValueAtTime(gains[idx], now)
      osc.connect(oscGain)
      oscGain.connect(filter)
      osc.start(now)
      return osc
    })

    // Slow LFO breathing on lowpass filter
    const lfo = this.ctx.createOscillator()
    const lfoGain = this.ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(0.07, now)
    lfoGain.gain.setValueAtTime(110, now)
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start(now)
    this.oscillators.push(lfo)

    this.masterGain = master
    this.isPlaying = true
  }

  public stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now)
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5)

    const oscs = [...this.oscillators]
    this.oscillators = []
    this.isPlaying = false

    window.setTimeout(() => {
      oscs.forEach((osc) => {
        try {
          osc.stop()
          osc.disconnect()
        } catch {
          // ignore already stopped
        }
      })
    }, 550)
  }
}

export const cosmicAudio = new CosmicAudioEngine()
