import type { AgentStatus } from '../domain/types'

export const AUDIO_STORAGE_KEY = 'my_office_audio_v1'

export interface AudioSettings {
  muted: boolean
  volume: number
  ambientEnabled: boolean
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

type AudioContextCtor = new () => AudioContext

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    AudioContext?: AudioContextCtor
    webkitAudioContext?: AudioContextCtor
  }
  return win.AudioContext ?? win.webkitAudioContext ?? null
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.45
  return Math.max(0, Math.min(1, value))
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null
  } catch {
    return null
  }
}

export class OfficeSoundEngine {
  private readonly storage: StorageLike | null
  private readonly audioCtorFactory: () => AudioContextCtor | null
  private readonly listeners = new Set<() => void>()

  private settings: AudioSettings
  private ctx: AudioContext | null = null
  private ambientGain: GainNode | null = null
  private ambientSource: AudioBufferSourceNode | null = null
  private lastHoverAt = 0

  constructor(
    storage: StorageLike | null = defaultStorage(),
    audioCtorFactory: () => AudioContextCtor | null = resolveAudioContextCtor,
  ) {
    this.storage = storage
    this.audioCtorFactory = audioCtorFactory
    this.settings = this.loadSettings()
  }

  getSettings = (): AudioSettings => this.settings

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setMuted(muted: boolean): void {
    if (this.settings.muted === muted) return
    this.settings = { ...this.settings, muted }
    this.persistSettings()
    this.syncAmbientState()
    this.emit()
  }

  toggleMuted(): void {
    this.setMuted(!this.settings.muted)
  }

  setVolume(volume: number): void {
    const clamped = clampVolume(volume)
    if (Math.abs(this.settings.volume - clamped) < 0.001) return
    this.settings = { ...this.settings, volume: clamped }
    this.persistSettings()
    this.syncAmbientState()
    this.emit()
  }

  setAmbientEnabled(enabled: boolean): void {
    if (this.settings.ambientEnabled === enabled) return
    this.settings = { ...this.settings, ambientEnabled: enabled }
    this.persistSettings()
    this.syncAmbientState()
    this.emit()
  }

  toggleAmbient(): void {
    this.setAmbientEnabled(!this.settings.ambientEnabled)
  }

  playHover(): void {
    if (this.settings.muted || this.settings.volume <= 0) return
    const nowMs = Date.now()
    if (nowMs - this.lastHoverAt < 65) return
    this.lastHoverAt = nowMs

    this.playTone({
      freqStart: 920,
      freqEnd: 1080,
      duration: 0.024,
      gain: 0.032,
      type: 'sine',
    })
  }

  playClick(): void {
    if (this.settings.muted || this.settings.volume <= 0) return
    this.playTone({
      freqStart: 540,
      freqEnd: 360,
      duration: 0.048,
      gain: 0.085,
      type: 'triangle',
    })
  }

  playSelect(): void {
    if (this.settings.muted || this.settings.volume <= 0) return
    this.playTone({
      freqStart: 523.25, // C5
      freqEnd: 523.25,
      duration: 0.075,
      gain: 0.075,
      type: 'sine',
    })
    this.playTone({
      freqStart: 659.25, // E5
      freqEnd: 659.25,
      duration: 0.11,
      delay: 0.055,
      gain: 0.07,
      type: 'sine',
    })
  }

  playStatusNotification(status: AgentStatus): void {
    if (this.settings.muted || this.settings.volume <= 0) return
    if (status === 'working') {
      this.playTone({ freqStart: 587.33, freqEnd: 587.33, duration: 0.07, gain: 0.06, type: 'sine' })
      this.playTone({
        freqStart: 880,
        freqEnd: 880,
        duration: 0.1,
        delay: 0.06,
        gain: 0.055,
        type: 'sine',
      })
    } else if (status === 'waiting_approval') {
      this.playTone({ freqStart: 440, freqEnd: 440, duration: 0.16, gain: 0.065, type: 'sine' })
      this.playTone({
        freqStart: 554.37,
        freqEnd: 554.37,
        duration: 0.18,
        delay: 0.08,
        gain: 0.065,
        type: 'sine',
      })
      this.playTone({
        freqStart: 659.25,
        freqEnd: 659.25,
        duration: 0.22,
        delay: 0.16,
        gain: 0.06,
        type: 'sine',
      })
    } else if (status === 'done') {
      this.playTone({ freqStart: 523.25, freqEnd: 523.25, duration: 0.08, gain: 0.06, type: 'sine' })
      this.playTone({
        freqStart: 659.25,
        freqEnd: 659.25,
        duration: 0.09,
        delay: 0.065,
        gain: 0.06,
        type: 'sine',
      })
      this.playTone({
        freqStart: 783.99,
        freqEnd: 783.99,
        duration: 0.15,
        delay: 0.13,
        gain: 0.065,
        type: 'sine',
      })
    } else if (status === 'error') {
      this.playTone({ freqStart: 329.63, freqEnd: 293.66, duration: 0.11, gain: 0.08, type: 'sawtooth' })
      this.playTone({
        freqStart: 261.63,
        freqEnd: 220,
        duration: 0.16,
        delay: 0.12,
        gain: 0.075,
        type: 'sawtooth',
      })
    }
  }

  dispose(): void {
    this.stopAmbientNodes()
    if (this.ctx) {
      try {
        void this.ctx.close()
      } catch {
        // Ignore close errors in mocked/suspended contexts
      }
      this.ctx = null
    }
    this.listeners.clear()
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        void this.ctx.resume().catch(() => {})
      }
      return this.ctx
    }
    const Ctor = this.audioCtorFactory()
    if (!Ctor) return null
    try {
      this.ctx = new Ctor()
      return this.ctx
    } catch {
      return null
    }
  }

  private playTone(params: {
    freqStart: number
    freqEnd: number
    duration: number
    gain: number
    type: OscillatorType
    delay?: number
  }): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    try {
      const startTime = ctx.currentTime + (params.delay ?? 0)
      const endTime = startTime + params.duration
      const osc = ctx.createOscillator()
      const gainNode = ctx.createGain()

      osc.type = params.type
      osc.frequency.setValueAtTime(params.freqStart, startTime)
      if (params.freqEnd !== params.freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, params.freqEnd), endTime)
      }

      const peak = Math.max(0.0001, params.gain * this.settings.volume)
      gainNode.gain.setValueAtTime(0.0001, startTime)
      gainNode.gain.linearRampToValueAtTime(peak, startTime + Math.min(0.012, params.duration * 0.35))
      gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime)

      osc.connect(gainNode)
      gainNode.connect(ctx.destination)

      osc.start(startTime)
      osc.stop(endTime + 0.01)
    } catch {
      // Never allow audio synthesis issues to surface as console errors
    }
  }

  private syncAmbientState(): void {
    const shouldPlay = this.settings.ambientEnabled && !this.settings.muted && this.settings.volume > 0
    if (!shouldPlay) {
      this.stopAmbientNodes()
      return
    }
    if (this.ambientSource && this.ambientGain && this.ctx) {
      try {
        this.ambientGain.gain.setValueAtTime(0.035 * this.settings.volume, this.ctx.currentTime)
      } catch {
        // Ignore
      }
      return
    }
    const ctx = this.ensureContext()
    if (!ctx || typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
      return
    }
    try {
      const sampleRate = ctx.sampleRate || 44100
      const length = sampleRate * 2
      const buffer = ctx.createBuffer(1, length, sampleRate)
      const data = buffer.getChannelData(0)
      // Gentle brown/pink-tinted room tone (procedural, no external file)
      let lastOut = 0
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1
        lastOut = (lastOut + 0.02 * white) / 1.02
        data[i] = lastOut * 2.2
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(320, ctx.currentTime)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.035 * this.settings.volume, ctx.currentTime)

      source.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      source.start()

      this.ambientSource = source
      this.ambientGain = gain
    } catch {
      this.stopAmbientNodes()
    }
  }

  private stopAmbientNodes(): void {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop()
        this.ambientSource.disconnect()
      } catch {
        // Ignore already-stopped nodes
      }
      this.ambientSource = null
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect()
      } catch {
        // Ignore
      }
      this.ambientGain = null
    }
  }

  private loadSettings(): AudioSettings {
    const fallback: AudioSettings = { muted: false, volume: 0.45, ambientEnabled: false }
    if (!this.storage) return fallback
    try {
      const raw = this.storage.getItem(AUDIO_STORAGE_KEY)
      if (!raw) return fallback
      const parsed = JSON.parse(raw) as Partial<AudioSettings>
      return {
        muted: Boolean(parsed.muted),
        volume: clampVolume(typeof parsed.volume === 'number' ? parsed.volume : 0.45),
        ambientEnabled: Boolean(parsed.ambientEnabled),
      }
    } catch {
      return fallback
    }
  }

  private persistSettings(): void {
    if (!this.storage) return
    try {
      this.storage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings))
    } catch {
      // Ignore storage quota failures
    }
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener()
  }
}

export const soundEngine = new OfficeSoundEngine()
