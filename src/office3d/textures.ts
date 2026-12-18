import * as THREE from 'three'

const textureCache = new Map<string, THREE.CanvasTexture>()

function createRandom(seed: number): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function getOrCreateTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  repeat?: [number, number],
): THREE.CanvasTexture {
  const existing = textureCache.get(key)
  if (existing) return existing

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx) draw(ctx)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(repeat[0], repeat[1])
  }
  textureCache.set(key, texture)
  return texture
}

export function woodFloorTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `wood-v2-${repeat[0]}x${repeat[1]}`,
    512,
    512,
    (ctx) => {
      const rand = createRandom(17)
      // Natural warm European oak planks with subtle tonal variation and fine grain
      const tones = ['#c59c72', '#bd9268', '#cca37a', '#b68b61', '#c1976d']
      const plankH = 64
      for (let row = 0; row < 512 / plankH; row += 1) {
        let x = row % 2 === 0 ? 0 : -110
        while (x < 512) {
          const w = 160 + Math.floor(rand() * 96)
          ctx.fillStyle = tones[Math.floor(rand() * tones.length)]!
          ctx.fillRect(x, row * plankH, w, plankH)

          // Fine longitudinal wood fibers (soft alpha, zero harsh lines)
          for (let fiber = 0; fiber < 14; fiber += 1) {
            const fy = row * plankH + 3 + rand() * (plankH - 6)
            const dark = rand() > 0.35
            ctx.strokeStyle = dark ? 'rgba(92, 58, 28, 0.08)' : 'rgba(245, 224, 196, 0.1)'
            ctx.lineWidth = 0.8 + rand() * 0.9
            ctx.beginPath()
            ctx.moveTo(x + 2, fy)
            ctx.bezierCurveTo(
              x + w * 0.33,
              fy + (rand() - 0.5) * 2.2,
              x + w * 0.66,
              fy + (rand() - 0.5) * 2.2,
              x + w - 2,
              fy,
            )
            ctx.stroke()
          }

          // Subtle plank end bevel
          ctx.fillStyle = 'rgba(72, 46, 24, 0.16)'
          ctx.fillRect(x, row * plankH, 1.5, plankH)
          ctx.fillStyle = 'rgba(255, 240, 220, 0.08)'
          ctx.fillRect(x + 1.5, row * plankH, 1, plankH)
          x += w
        }
        ctx.fillStyle = 'rgba(72, 46, 24, 0.15)'
        ctx.fillRect(0, row * plankH, 512, 1.5)
      }
    },
    repeat,
  )
}

export function furnitureWoodTexture(tone: 'oak' | 'walnut' | 'oakDark'): THREE.CanvasTexture {
  const palette =
    tone === 'walnut'
      ? { base: '#69462c', dark: 'rgba(38, 21, 11, 0.14)', light: 'rgba(156, 114, 78, 0.1)' }
      : tone === 'oakDark'
        ? { base: '#966b43', dark: 'rgba(58, 36, 18, 0.12)', light: 'rgba(218, 178, 134, 0.1)' }
        : { base: '#c9a176', dark: 'rgba(98, 64, 34, 0.09)', light: 'rgba(248, 232, 208, 0.11)' }

  return getOrCreateTexture(
    `furn-wood-${tone}`,
    256,
    256,
    (ctx) => {
      const rand = createRandom(tone === 'walnut' ? 73 : tone === 'oakDark' ? 89 : 53)
      ctx.fillStyle = palette.base
      ctx.fillRect(0, 0, 256, 256)

      for (let i = 0; i < 65; i += 1) {
        const y = rand() * 256
        ctx.strokeStyle = i % 3 === 0 ? palette.light : palette.dark
        ctx.lineWidth = 0.7 + rand() * 1.4
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.bezierCurveTo(85, y + (rand() - 0.5) * 3, 170, y + (rand() - 0.5) * 3, 256, y)
        ctx.stroke()
      }
    },
    [1, 1],
  )
}

export function concreteFloorTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `concrete-v3-${repeat[0]}x${repeat[1]}`,
    512,
    512,
    (ctx) => {
      const rand = createRandom(31)
      ctx.fillStyle = '#a3a099'
      ctx.fillRect(0, 0, 512, 512)

      // Soft architectural troweled concrete mottling (low contrast, fine grain only)
      for (let i = 0; i < 140; i += 1) {
        const light = rand() > 0.48
        ctx.fillStyle = light ? 'rgba(238, 235, 229, 0.035)' : 'rgba(88, 85, 79, 0.03)'
        ctx.beginPath()
        ctx.arc(rand() * 512, rand() * 512, 10 + rand() * 26, 0, Math.PI * 2)
        ctx.fill()
      }

      // Tidy 2m saw-cut joint grid (one joint per tile edge, no centre cross)
      ctx.fillStyle = 'rgba(96, 93, 87, 0.14)'
      ctx.fillRect(0, 0, 512, 1.6)
      ctx.fillRect(0, 0, 1.6, 512)
    },
    repeat,
  )
}

export function marbleFloorTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `marble-${repeat[0]}x${repeat[1]}`,
    512,
    512,
    (ctx) => {
      const rand = createRandom(43)
      ctx.fillStyle = '#ebe8e2'
      ctx.fillRect(0, 0, 512, 512)

      // Subtle architectural travertine / marble veins
      for (let v = 0; v < 26; v += 1) {
        ctx.strokeStyle = `rgba(128, 125, 118, ${(0.08 + rand() * 0.1).toFixed(3)})`
        ctx.lineWidth = 1 + rand() * 2.2
        ctx.beginPath()
        const y0 = rand() * 512
        ctx.moveTo(0, y0)
        ctx.bezierCurveTo(
          160,
          y0 + (rand() - 0.5) * 90,
          340,
          y0 + (rand() - 0.5) * 90,
          512,
          y0 + (rand() - 0.5) * 60,
        )
        ctx.stroke()
      }

      // Large-format 256px architectural stone slab grout
      ctx.fillStyle = 'rgba(148, 144, 136, 0.42)'
      for (let i = 0; i <= 512; i += 256) {
        ctx.fillRect(i - 1, 0, 2, 512)
        ctx.fillRect(0, i - 1, 512, 2)
      }
    },
    repeat,
  )
}

export function pantryTileTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `tile-${repeat[0]}x${repeat[1]}`,
    256,
    256,
    (ctx) => {
      const rand = createRandom(61)
      ctx.fillStyle = '#e3e0da'
      ctx.fillRect(0, 0, 256, 256)
      // Subtle terrazzo stone flecks
      const flecks = ['#c5bfb4', '#9aa0a6', '#d6c7b2', '#64748b']
      for (let i = 0; i < 160; i += 1) {
        ctx.fillStyle = flecks[Math.floor(rand() * flecks.length)]!
        ctx.fillRect(rand() * 256, rand() * 256, 2 + rand() * 3, 2 + rand() * 3)
      }
      ctx.fillStyle = '#c8c3ba'
      for (let i = 0; i <= 256; i += 64) {
        ctx.fillRect(i - 1, 0, 2, 256)
        ctx.fillRect(0, i - 1, 256, 2)
      }
    },
    repeat,
  )
}

export function acousticWoodTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `acoustic-${repeat[0]}x${repeat[1]}`,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#232830'
      ctx.fillRect(0, 0, 256, 256)
      for (let x = 0; x < 256; x += 24) {
        ctx.fillStyle = '#7b5538'
        ctx.fillRect(x + 4, 0, 15, 256)
        ctx.fillStyle = '#926745'
        ctx.fillRect(x + 4, 0, 4, 256)
      }
    },
    repeat,
  )
}

export function rugTexture(color: string, repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `rug-${color}-${repeat[0]}x${repeat[1]}`,
    128,
    128,
    (ctx) => {
      const rand = createRandom(29)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 800; i += 1) {
        ctx.fillStyle = `rgba(0, 0, 0, ${(rand() * 0.08).toFixed(3)})`
        ctx.fillRect(rand() * 128, rand() * 128, 1.5, 1.5)
      }
    },
    repeat,
  )
}

export function whiteboardTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('whiteboard-orchestrator', 320, 180, (ctx) => {
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, 320, 180)

    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 4
    ctx.strokeRect(2, 2, 316, 176)

    // Executive header bar
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(20, 18, 118, 9)
    ctx.fillStyle = '#64748b'
    ctx.fillRect(20, 34, 172, 4)

    // Multi-team pipeline boxes
    const boxes = [
      { x: 20, y: 58, color: '#0f766e' },
      { x: 92, y: 58, color: '#2563eb' },
      { x: 164, y: 58, color: '#c2410c' },
      { x: 236, y: 58, color: '#4f46e5' },
    ]
    for (const box of boxes) {
      ctx.fillStyle = box.color
      ctx.fillRect(box.x, box.y, 56, 32)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(box.x + 8, box.y + 13, 40, 5)
    }

    ctx.fillStyle = '#334155'
    ctx.fillRect(76, 72, 16, 3)
    ctx.fillRect(148, 72, 16, 3)
    ctx.fillRect(220, 72, 16, 3)

    // KPI / Milestone checklist rows
    ctx.fillStyle = '#16a34a'
    ctx.fillRect(22, 112, 16, 16)
    ctx.fillStyle = '#334155'
    ctx.fillRect(46, 116, 110, 7)
    ctx.fillStyle = '#d97706'
    ctx.fillRect(22, 138, 16, 16)
    ctx.fillStyle = '#334155'
    ctx.fillRect(46, 142, 140, 7)
  })
}

export function slidePreviewTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('slide-preview-deck', 320, 180, (ctx) => {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 320, 180)

    // Clean accent bar
    ctx.fillStyle = '#1b6543'
    ctx.fillRect(0, 0, 12, 180)

    // Title block
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(28, 22, 160, 12)
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(28, 42, 112, 6)

    // Bar chart graphic
    const bars = [
      { x: 32, h: 44, c: '#38bdf8' },
      { x: 64, h: 68, c: '#34d399' },
      { x: 96, h: 54, c: '#a78bfa' },
      { x: 128, h: 84, c: '#fbbf24' },
    ]
    for (const bar of bars) {
      ctx.fillStyle = bar.c
      ctx.fillRect(bar.x, 152 - bar.h, 22, bar.h)
    }

    // Right-side summary cards
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(178, 56, 118, 42)
    ctx.fillRect(178, 108, 118, 44)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillRect(190, 68, 72, 6)
    ctx.fillRect(190, 120, 84, 6)
  })
}

export function timelineScreenTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('video-timeline', 256, 144, (ctx) => {
    ctx.fillStyle = '#111827'
    ctx.fillRect(0, 0, 256, 144)
    // Preview viewport
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(12, 10, 146, 68)
    ctx.fillStyle = '#3b82f6'
    ctx.fillRect(24, 22, 122, 44)
    // Color grading wheels
    const wheels = [
      { x: 184, y: 44, c: '#f97316' },
      { x: 224, y: 44, c: '#38bdf8' },
    ]
    for (const w of wheels) {
      ctx.strokeStyle = w.c
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(w.x, w.y, 14, 0, Math.PI * 2)
      ctx.stroke()
    }
    // Multi-track timeline clips
    ctx.fillStyle = '#2563eb'
    ctx.fillRect(12, 90, 96, 12)
    ctx.fillStyle = '#0ea5e9'
    ctx.fillRect(114, 90, 128, 12)
    ctx.fillStyle = '#10b981'
    ctx.fillRect(12, 108, 160, 10)
    ctx.fillStyle = '#f59e0b'
    ctx.fillRect(178, 108, 64, 10)
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(120, 84, 2, 48)
  })
}

export function researchPinboardTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('research-pinboard', 256, 144, (ctx) => {
    ctx.fillStyle = '#d6c3a5'
    ctx.fillRect(0, 0, 256, 144)
    const notes = [
      { x: 16, y: 18, w: 46, h: 36, c: '#fef08a' },
      { x: 74, y: 24, w: 54, h: 38, c: '#bae6fd' },
      { x: 142, y: 16, w: 48, h: 42, c: '#bbf7d0' },
      { x: 200, y: 26, w: 40, h: 34, c: '#fecdd3' },
      { x: 30, y: 78, w: 68, h: 46, c: '#ffffff' },
      { x: 118, y: 80, w: 96, h: 44, c: '#f8fafc' },
    ]
    for (const n of notes) {
      ctx.fillStyle = n.c
      ctx.fillRect(n.x, n.y, n.w, n.h)
      ctx.fillStyle = '#475569'
      ctx.fillRect(n.x + 6, n.y + 10, n.w - 14, 4)
      ctx.fillRect(n.x + 6, n.y + 19, n.w - 20, 3)
    }
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(40, 36)
    ctx.lineTo(100, 42)
    ctx.lineTo(166, 34)
    ctx.stroke()
  })
}

export function wallClockTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('wall-clock', 128, 128, (ctx) => {
    ctx.fillStyle = '#f8fafc'
    ctx.beginPath()
    ctx.arc(64, 64, 60, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(64, 64, 58, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#1e293b'
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2
      ctx.fillRect(62 + Math.sin(a) * 44, 62 - Math.cos(a) * 44, 4, 4)
    }

    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(64, 64)
    ctx.lineTo(42, 46)
    ctx.stroke()

    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(64, 64)
    ctx.lineTo(94, 42)
    ctx.stroke()
  })
}

export function framedArtTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('framed-art', 128, 96, (ctx) => {
    ctx.fillStyle = '#f4efe6'
    ctx.fillRect(0, 0, 128, 96)
    ctx.fillStyle = '#2b3b4c'
    ctx.beginPath()
    ctx.arc(46, 52, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#b48a5a'
    ctx.fillRect(64, 24, 40, 48)
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(22, 74, 84, 5)
  })
}

export function staticScreenTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('standby-screen', 128, 80, (ctx) => {
    ctx.fillStyle = '#14202b'
    ctx.fillRect(0, 0, 128, 80)
    ctx.fillStyle = '#334155'
    ctx.fillRect(10, 14, 72, 6)
    ctx.fillStyle = '#1e3a5f'
    ctx.fillRect(10, 28, 108, 36)
  })
}

export function serverFloorTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `server-floor-${repeat[0]}x${repeat[1]}`,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#1c2633'
      ctx.fillRect(0, 0, 256, 256)
      ctx.strokeStyle = '#2c3b4d'
      ctx.lineWidth = 2
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, 256)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(256, i)
        ctx.stroke()
      }
      // Subtle perforated airflow dots
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)'
      for (let y = 16; y < 256; y += 64) {
        for (let x = 16; x < 256; x += 64) {
          ctx.fillRect(x, y, 4, 4)
          ctx.fillRect(x + 28, y + 28, 4, 4)
        }
      }
    },
    repeat,
  )
}

export function mcpTelemetryTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('mcp-telemetry-wall', 256, 144, (ctx) => {
    ctx.fillStyle = '#0b1220'
    ctx.fillRect(0, 0, 256, 144)
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(10, 10, 236, 24)
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(18, 18, 92, 8)
    // Healthy bars
    for (let i = 0; i < 4; i += 1) {
      const y = 44 + i * 22
      ctx.fillStyle = '#10b981'
      ctx.fillRect(14, y, 14, 14)
      ctx.fillStyle = '#94a3b8'
      ctx.fillRect(36, y + 4, 88, 6)
    }
    // Error bars on right side
    for (let i = 0; i < 2; i += 1) {
      const y = 44 + i * 36
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(140, y, 16, 16)
      ctx.fillStyle = '#fca5a5'
      ctx.fillRect(164, y + 5, 72, 6)
    }
  })
}

export function disposeCachedTextures(): void {
  for (const texture of textureCache.values()) {
    texture.dispose()
  }
  textureCache.clear()
}
