import { describe, expect, it, vi } from 'vitest'
import { AUDIO_STORAGE_KEY, OfficeSoundEngine, type StorageLike } from './soundEngine'

function memoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
  }
}

function createFakeAudioContextCtor() {
  const starts: number[] = []
  const stops: number[] = []
  let ambientStarted = false
  let ambientStopped = false

  class FakeAudioContext {
    currentTime = 0
    sampleRate = 8000
    state: AudioContextState = 'running'
    destination = {} as AudioDestinationNode

    createOscillator() {
      return {
        type: 'sine' as OscillatorType,
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: (t: number) => starts.push(t),
        stop: (t: number) => stops.push(t),
      }
    }

    createGain() {
      return {
        gain: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      }
    }

    createBiquadFilter() {
      return {
        type: 'lowpass' as BiquadFilterType,
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      }
    }

    createBuffer(_ch: number, len: number) {
      const arr = new Float32Array(len)
      return { getChannelData: () => arr }
    }

    createBufferSource() {
      return {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: () => {
          ambientStarted = true
        },
        stop: () => {
          ambientStopped = true
        },
      }
    }

    resume = vi.fn().mockResolvedValue(undefined)
    close = vi.fn().mockResolvedValue(undefined)
  }

  return {
    ctor: FakeAudioContext as unknown as new () => AudioContext,
    getCounts: () => ({ starts: starts.length, stops: stops.length, ambientStarted, ambientStopped }),
  }
}

describe('OfficeSoundEngine', () => {
  it('menyimpan pengaturan mute, volume, dan ambient ke storage dan memulihkannya', () => {
    const storage = memoryStorage()
    const fake = createFakeAudioContextCtor()
    const engine = new OfficeSoundEngine(storage, () => fake.ctor)

    expect(engine.getSettings()).toEqual({ muted: false, volume: 0.45, ambientEnabled: false })
    engine.setVolume(0.8)
    engine.setMuted(true)
    engine.setAmbientEnabled(true)

    expect(storage.getItem(AUDIO_STORAGE_KEY)).toBeTruthy()
    const reloaded = new OfficeSoundEngine(storage, () => fake.ctor)
    expect(reloaded.getSettings()).toEqual({ muted: true, volume: 0.8, ambientEnabled: true })
    engine.dispose()
    reloaded.dispose()
  })

  it('memainkan efek suara prosedural saat tidak mute dan berhenti saat mute', () => {
    const fake = createFakeAudioContextCtor()
    const engine = new OfficeSoundEngine(memoryStorage(), () => fake.ctor)

    engine.playClick()
    engine.playSelect()
    engine.playStatusNotification('working')
    engine.playStatusNotification('waiting_approval')
    engine.playStatusNotification('done')
    engine.playStatusNotification('error')
    const beforeMute = fake.getCounts().starts
    expect(beforeMute).toBeGreaterThanOrEqual(10)

    engine.setMuted(true)
    engine.playClick()
    engine.playSelect()
    engine.playStatusNotification('done')
    expect(fake.getCounts().starts).toBe(beforeMute)
    engine.dispose()
  })

  it('mengaktifkan dan menghentikan suara ambient kantor secara bersih', () => {
    const fake = createFakeAudioContextCtor()
    const engine = new OfficeSoundEngine(memoryStorage(), () => fake.ctor)

    engine.toggleAmbient()
    expect(engine.getSettings().ambientEnabled).toBe(true)
    expect(fake.getCounts().ambientStarted).toBe(true)

    engine.toggleAmbient()
    expect(engine.getSettings().ambientEnabled).toBe(false)
    expect(fake.getCounts().ambientStopped).toBe(true)
    engine.dispose()
  })

  it('tetap aman (no-op tanpa error) saat Web Audio API tidak tersedia', () => {
    const engine = new OfficeSoundEngine(memoryStorage(), () => null)
    expect(() => {
      engine.playHover()
      engine.playClick()
      engine.playSelect()
      engine.playStatusNotification('error')
      engine.setAmbientEnabled(true)
      engine.dispose()
    }).not.toThrow()
  })
})
