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

const ART_PALETTES = [
  ['#f1ebdf', '#2e5b4b', '#d08a4e', '#e7c987', '#1f2f3d'],
  ['#eef0ec', '#30527a', '#c9694a', '#a9c3d1', '#22303c'],
  ['#f4eee4', '#7a3b46', '#d9a441', '#d9b8a2', '#2b2a33'],
  ['#e9efe9', '#4c8f5f', '#e2b04a', '#a8c9ae', '#24433a'],
] as const

/** Abstract prints for the walls. `design` picks the motif and the palette. */
export function wallArtTexture(design: number): THREE.CanvasTexture {
  return getOrCreateTexture(`wall-art-${design}`, 384, 288, (ctx) => {
    const [paper, main, warm, soft, ink] = ART_PALETTES[design % ART_PALETTES.length]!
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, 384, 288)
    switch (design % 3) {
      case 0: {
        // Sun over layered hills
        ctx.fillStyle = warm
        ctx.beginPath()
        ctx.arc(262, 96, 44, 0, Math.PI * 2)
        ctx.fill()
        ;[soft, main, ink].forEach((color, i) => {
          ctx.fillStyle = color
          ctx.beginPath()
          ctx.moveTo(0, 288)
          for (let x = 0; x <= 384; x += 8) ctx.lineTo(x, 150 + i * 42 + Math.sin(x / (52 - i * 7) + design + i * 2) * (24 - i * 4))
          ctx.lineTo(384, 288)
          ctx.fill()
        })
        break
      }
      case 1: {
        // Overlapping arches
        ;[[96, main], [190, warm], [286, soft]].forEach(([x, color], i) => {
          const cx = x as number
          for (let ring = 0; ring < 4; ring += 1) {
            ctx.fillStyle = ring % 2 ? paper : (color as string)
            const r = 70 - ring * 17
            const top = 130 - (i % 2) * 34
            ctx.beginPath()
            ctx.arc(cx, top, r, Math.PI, 0)
            ctx.lineTo(cx + r, 262)
            ctx.lineTo(cx - r, 262)
            ctx.fill()
          }
        })
        ctx.fillStyle = ink
        ctx.fillRect(18, 260, 348, 5)
        break
      }
      default: {
        // Stem with paired leaves in front of a disc
        ctx.fillStyle = soft
        ctx.beginPath()
        ctx.arc(192, 140, 104, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = ink
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(192, 276)
        ctx.quadraticCurveTo(176, 150, 200, 34)
        ctx.stroke()
        for (let i = 0; i < 12; i += 1) {
          const side = i % 2 ? 1 : -1
          ctx.fillStyle = i % 5 === 2 ? warm : main
          ctx.beginPath()
          ctx.ellipse(190 + side * 38, 246 - i * 17, 38, 11, side * -0.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
  })
}

/** Letters cut from a dark sign plate, lit from within. */
export function wallSignTexture(text: string): THREE.CanvasTexture {
  return getOrCreateTexture(`wall-sign-${text}`, 1024, 160, (ctx) => {
    drawSign(ctx.canvas, text, '#14211c', '#f6e3b4')
  })
}

/** List of the rooms on both floors, in the lift lobbies. */
export function roomDirectoryTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('room-directory', 384, 498, (ctx) => {
    ctx.fillStyle = '#12241d'
    ctx.fillRect(0, 0, 384, 498)
    ctx.fillStyle = '#e7c987'
    ctx.fillRect(32, 66, 320, 3)
    ctx.font = '700 32px system-ui, sans-serif'
    ctx.fillText('Denah Ruangan', 32, 50)
    const floors = [
      ['2', 'Asrama', 'Ruang Santai', 'Minimarket', 'Toilet', 'Cleaning Service', 'Gudang'],
      ['1', 'Meja Agen & Orchestrator', 'Meeting & Perpustakaan', 'Ruang Tunggu & Santai', 'Kafe & Dapur', 'Ruang Server'],
    ]
    let y = 104
    for (const [floor, ...rooms] of floors) {
      ctx.fillStyle = '#e7c987'
      ctx.font = '700 56px system-ui, sans-serif'
      ctx.fillText(floor!, 32, y + 24)
      ctx.fillStyle = '#f2f5f2'
      ctx.font = '400 22px system-ui, sans-serif'
      for (const room of rooms) {
        ctx.fillText(room, 92, y)
        y += 33
      }
      y += 18
    }
  })
}

/** Floor mark above the lift doors, with an arrow while the lift is moving. */
export function liftIndicatorTexture(floor: 1 | 2, direction: 'up' | 'down' | 'none'): THREE.CanvasTexture {
  return getOrCreateTexture(`lift-indicator-${floor}-${direction}`, 256, 82, (ctx) => {
    ctx.fillStyle = '#0b0f12'
    ctx.fillRect(0, 0, 256, 82)
    ctx.fillStyle = '#ffb35c'
    ctx.textAlign = 'center'
    if (direction !== 'none') {
      const tip = direction === 'up' ? 18 : 62
      const base = direction === 'up' ? 60 : 20
      ctx.beginPath()
      ctx.moveTo(80, tip)
      ctx.lineTo(106, base)
      ctx.lineTo(54, base)
      ctx.fill()
    }
    ctx.font = '700 58px system-ui, sans-serif'
    ctx.fillText(String(floor), direction === 'none' ? 128 : 168, 62)
  })
}

/** What is on in the common room of the dormitory: a landscape with a player bar. */
export function movieTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('movie', 768, 432, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 300)
    sky.addColorStop(0, '#1d2f5f')
    sky.addColorStop(0.6, '#d9714a')
    sky.addColorStop(1, '#f7c873')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 768, 432)
    ctx.fillStyle = '#fff1c4'
    ctx.beginPath()
    ctx.arc(520, 210, 46, 0, Math.PI * 2)
    ctx.fill()
    ;[['#7a4a5e', 210, 60, 90], ['#4a3350', 262, 44, 64], ['#241f36', 318, 30, 46]].forEach(([color, y, height, wave]) => {
      ctx.fillStyle = color as string
      ctx.beginPath()
      ctx.moveTo(0, 432)
      for (let x = 0; x <= 768; x += 12) ctx.lineTo(x, (y as number) + Math.sin(x / (wave as number)) * (height as number) * 0.5 + Math.sin(x / 31) * 9)
      ctx.lineTo(768, 432)
      ctx.fill()
    })
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.fillRect(40, 396, 688, 6)
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(40, 396, 262, 6)
    ctx.beginPath()
    ctx.arc(302, 399, 9, 0, Math.PI * 2)
    ctx.fill()
  })
}

/** White pictogram of a person on a coloured plate, for the toilet fronts. */
export function toiletSignTexture(kind: 'men' | 'women'): THREE.CanvasTexture {
  return getOrCreateTexture(`toilet-${kind}`, 192, 256, (ctx) => {
    ctx.fillStyle = kind === 'men' ? '#1f4e79' : '#a63d63'
    ctx.fillRect(0, 0, 192, 256)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(96, 52, 21, 0, Math.PI * 2)
    ctx.fill()
    if (kind === 'men') {
      ctx.fillRect(68, 80, 56, 76)
      ctx.fillRect(52, 82, 12, 66)
      ctx.fillRect(128, 82, 12, 66)
      ctx.fillRect(70, 150, 23, 78)
      ctx.fillRect(99, 150, 23, 78)
      return
    }
    ctx.beginPath()
    ctx.moveTo(80, 80)
    ctx.lineTo(112, 80)
    ctx.lineTo(144, 172)
    ctx.lineTo(48, 172)
    ctx.fill()
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(96 + side * 18, 82)
      ctx.rotate(side * -0.42)
      ctx.fillRect(-6, 0, 12, 70)
      ctx.restore()
    }
    ctx.fillRect(76, 168, 16, 60)
    ctx.fillRect(100, 168, 16, 60)
  })
}

/** Board above the entrance: the figure, the word, and the wing in both languages. */
export function toiletBoardTexture(kind: 'men' | 'women'): THREE.CanvasTexture {
  return getOrCreateTexture(`toilet-board-${kind}`, 768, 192, (ctx) => {
    ctx.fillStyle = kind === 'men' ? '#1f4e79' : '#a63d63'
    ctx.fillRect(0, 0, 768, 192)
    ctx.drawImage(toiletSignTexture(kind).image as HTMLCanvasElement, 70, 6, 135, 180)
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 92px system-ui, sans-serif'
    ctx.fillText('TOILET', 236, 104)
    ctx.font = '500 44px system-ui, sans-serif'
    ctx.fillText(kind === 'men' ? 'Laki-laki / Men' : 'Perempuan / Women', 240, 158)
  })
}

/** Four camera pictures on one screen: lift lobby, corridor, server room, and cafe. */
export function cctvTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('cctv', 768, 448, (ctx) => {
    ctx.fillStyle = '#070a0d'
    ctx.fillRect(0, 0, 768, 448)
    const names = ['CAM 1  LOBI LIFT', 'CAM 2  KORIDOR', 'CAM 3  RUANG SERVER', 'CAM 4  KAFE']
    names.forEach((name, i) => {
      ctx.save()
      ctx.translate(4 + (i % 2) * 382, 4 + Math.floor(i / 2) * 222)
      ctx.beginPath()
      ctx.rect(0, 0, 378, 218)
      ctx.clip()
      // A room in perspective: back wall, floor, side walls
      ctx.fillStyle = '#56666a'
      ctx.fillRect(0, 0, 378, 218)
      ctx.fillStyle = '#7f9092'
      ctx.fillRect(90, 30, 198, 80)
      ctx.fillStyle = '#39474b'
      ctx.beginPath()
      ctx.moveTo(90, 110)
      ctx.lineTo(288, 110)
      ctx.lineTo(420, 218)
      ctx.lineTo(-42, 218)
      ctx.fill()
      ctx.fillStyle = '#23303a'
      if (i === 0) for (const x of [118, 196]) ctx.fillRect(x, 42, 62, 68)
      if (i === 1) {
        for (const x of [20, 316]) ctx.fillRect(x, 46, 44, 124)
        ctx.fillRect(166, 52, 46, 58)
      }
      if (i === 2) for (let r = 0; r < 5; r += 1) ctx.fillRect(98 + r * 37, 44, 30, 78)
      if (i === 3) for (const [x, y] of [[92, 132], [188, 122], [270, 146]] as const) {
        ctx.beginPath()
        ctx.ellipse(x, y, 34, 11, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      if (i === 2) for (let r = 0; r < 25; r += 1) {
        ctx.fillStyle = r % 4 ? '#5eead4' : '#fbbf24'
        ctx.fillRect(102 + (r % 5) * 37, 52 + Math.floor(r / 5) * 13, 5, 4)
      }
      // Somebody passing by
      if (i !== 2) {
        const [x, y] = [[250, 98], [236, 112], [140, 96]][[0, 1, 3].indexOf(i)]!
        ctx.fillStyle = '#d6dedd'
        ctx.beginPath()
        ctx.arc(x!, y! - 24, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillRect(x! - 9, y! - 15, 18, 28)
        ctx.fillRect(x! - 7, y! + 12, 5, 24)
        ctx.fillRect(x! + 2, y! + 12, 5, 24)
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.09)'
      for (let y = 0; y < 218; y += 5) ctx.fillRect(0, y, 378, 2)
      ctx.fillStyle = '#e9fbf6'
      ctx.font = '600 17px ui-monospace, monospace'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(name, 12, 206)
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(356, 18, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })
  })
}

/** Network map: nodes joined by lines, for the walls around the server room. */
export function networkMapTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('network-map', 512, 320, (ctx) => {
    ctx.fillStyle = '#0c1822'
    ctx.fillRect(0, 0, 512, 320)
    const random = createRandom(77)
    const nodes = Array.from({ length: 22 }, (_, i) => ({ x: 40 + (i % 6) * 86 + random() * 34, y: 44 + Math.floor(i / 6) * 74 + random() * 30 }))
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.45)'
    ctx.lineWidth = 2
    nodes.forEach((a, i) => {
      for (const b of nodes.slice(i + 1)) {
        if (Math.hypot(a.x - b.x, a.y - b.y) > 104) continue
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    })
    nodes.forEach(({ x, y }, i) => {
      ctx.fillStyle = i % 5 === 0 ? '#34d399' : '#67e8f9'
      ctx.beginPath()
      ctx.arc(x, y, i % 5 === 0 ? 10 : 6, 0, Math.PI * 2)
      ctx.fill()
    })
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

/** Polished slab with long diagonal veins, used on counters and bistro tables. */
export function marbleSlabTexture(tone: 'white' | 'green'): THREE.CanvasTexture {
  const palette =
    tone === 'white'
      ? { base: '#f1eee8', cloud: 'rgba(176, 172, 164, 0.10)', vein: '120, 116, 110', gold: 'rgba(190, 150, 88, 0.35)' }
      : { base: '#1f4437', cloud: 'rgba(92, 142, 118, 0.12)', vein: '176, 208, 190', gold: 'rgba(214, 182, 118, 0.3)' }
  return getOrCreateTexture(
    `marble-slab-${tone}`,
    512,
    512,
    (ctx) => {
      const rand = createRandom(tone === 'white' ? 97 : 131)
      ctx.fillStyle = palette.base
      ctx.fillRect(0, 0, 512, 512)
      ctx.fillStyle = palette.cloud
      for (let i = 0; i < 40; i += 1) {
        ctx.beginPath()
        ctx.arc(rand() * 512, rand() * 512, 30 + rand() * 80, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let v = 0; v < 22; v += 1) {
        const strong = v < 6
        ctx.strokeStyle = v % 7 === 3 ? palette.gold : `rgba(${palette.vein}, ${(strong ? 0.34 : 0.14 + rand() * 0.1).toFixed(3)})`
        ctx.lineWidth = strong ? 2 + rand() * 2.5 : 0.7 + rand()
        let x = rand() * 640 - 120
        let y = -10
        ctx.beginPath()
        ctx.moveTo(x, y)
        while (y < 522) {
          x += 8 + rand() * 34 - 8
          y += 18 + rand() * 30
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    },
    [1, 1],
  )
}

export function herringboneFloorTexture(repeat: [number, number]): THREE.CanvasTexture {
  return getOrCreateTexture(
    `herringbone-${repeat[0]}x${repeat[1]}`,
    512,
    512,
    (ctx) => {
      const rand = createRandom(29)
      const tones = ['#6b4a34', '#745139', '#62432f', '#7b573e', '#6a4832']
      ctx.fillStyle = '#4a3324'
      ctx.fillRect(0, 0, 512, 512)
      // Planks of 32x128 in a pattern that repeats every 256 px in both directions
      const plank = (x: number, y: number, w: number, h: number) => {
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            ctx.fillRect(x + ox + 1, y + oy + 1, w - 2, h - 2)
          }
        }
      }
      for (let diagonal = 0; diagonal < 16; diagonal += 1) {
        for (let k = 0; k < 2; k += 1) {
          const x = diagonal * 32 + k * 256
          const y = diagonal * 32
          ctx.fillStyle = tones[Math.floor(rand() * tones.length)]!
          plank(x % 512, y % 512, 128, 32)
          ctx.fillStyle = tones[Math.floor(rand() * tones.length)]!
          plank((x + 128) % 512, (y - 96 + 512) % 512, 32, 128)
        }
      }
    },
    repeat,
  )
}

export function cafeMenuTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('cafe-menu', 512, 320, (ctx) => {
    ctx.fillStyle = '#1b211f'
    ctx.fillRect(0, 0, 512, 320)
    ctx.fillStyle = '#d8b46a'
    ctx.fillRect(16, 16, 480, 2)
    ctx.fillRect(16, 302, 480, 2)
    ctx.textAlign = 'center'
    ctx.font = 'bold 44px Georgia, serif'
    ctx.fillText('KAFE KANTOR', 256, 68)
    ctx.font = '26px Georgia, serif'
    ctx.fillStyle = '#f3efe4'
    ctx.textAlign = 'left'
    const columns = [
      ['Espresso', 'Kopi Susu', 'Cappuccino', 'Kopi Tubruk'],
      ['Teh Melati', 'Cokelat Panas', 'Croissant', 'Kue Lapis'],
    ]
    columns.forEach((items, c) => items.forEach((item, i) => ctx.fillText(item, 52 + c * 230, 126 + i * 44)))
  })
}

/** Laptop screen with a simple document window. */
export function laptopScreenTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('laptop-screen', 256, 160, (ctx) => {
    ctx.fillStyle = '#24425c'
    ctx.fillRect(0, 0, 256, 160)
    ctx.fillStyle = '#f7f8f9'
    ctx.fillRect(22, 14, 212, 128)
    ctx.fillStyle = '#dfe4e9'
    ctx.fillRect(22, 14, 212, 12)
    ctx.fillStyle = '#2e6f58'
    ctx.fillRect(34, 36, 88, 10)
    ctx.fillStyle = '#aab3bd'
    for (let i = 0; i < 6; i += 1) ctx.fillRect(34, 56 + i * 12, 86 - (i % 3) * 14, 4)
    const bars = [30, 48, 38, 62, 54]
    bars.forEach((h, i) => {
      ctx.fillStyle = i === 3 ? '#e08a3c' : '#4c86b0'
      ctx.fillRect(138 + i * 17, 128 - h, 11, h)
    })
  })
}

/** Round-cornered plate with one line of text, for room signs. */
export function drawSign(canvas: HTMLCanvasElement, text: string, background: string, ink: string): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width: w, height: h } = canvas
  ctx.fillStyle = background
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = h * 0.52
  do {
    ctx.font = `600 ${size}px system-ui, sans-serif`
    size -= 2
  } while (size > 12 && ctx.measureText(text).width > w * 0.88)
  ctx.fillText(text, w / 2, h * 0.53)
}

/** Welcome screen on the waiting room TV. */
export function welcomeScreenTexture(): THREE.CanvasTexture {
  return getOrCreateTexture('welcome-screen', 768, 432, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 432)
    sky.addColorStop(0, '#0f3d2e')
    sky.addColorStop(1, '#1f7a56')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 768, 432)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)'
    for (let i = 0; i < 9; i += 1) ctx.fillRect(470 + i * 34, 432 - (90 + ((i * 67) % 190)), 26, 300)
    ctx.fillStyle = '#e7c987'
    ctx.fillRect(56, 118, 74, 7)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 66px system-ui, sans-serif'
    ctx.fillText('Selamat datang', 54, 208)
    ctx.font = '400 32px system-ui, sans-serif'
    ctx.fillStyle = '#d6efe3'
    ctx.fillText('Agent Office', 56, 262)
    ctx.fillText('Silakan duduk, tim segera menemui Anda', 56, 338)
  })
}

export interface ShelfArt {
  title: string
  accent: string
  /** Names printed on the spines */
  volumes: readonly string[]
}

/** Library atlas: title strips on top, then rows of readable spines. A shelf uses one to three rows, at most ten books each. */
export const SHELF_ATLAS = { cols: 4, cellW: 512, titleH: 64, rowH: 224, minSlots: 4, maxSlots: 10 } as const

/** How the skill volumes of one shelf are spread over its rows. */
export function shelfRows(volumes: number): { rows: number; slots: number } {
  const rows = Math.max(1, Math.ceil(volumes / SHELF_ATLAS.maxSlots))
  return { rows, slots: Math.max(SHELF_ATLAS.minSlots, Math.ceil(volumes / rows)) }
}

/** Pixel size of the atlas and the place of every spine row in it. */
export function shelfAtlasLayout(counts: readonly number[]): { width: number; height: number; titlesH: number; firstRow: number[] } {
  const { cols, cellW, titleH, rowH } = SHELF_ATLAS
  const firstRow: number[] = []
  let total = 0
  for (const count of counts) {
    firstRow.push(total)
    total += shelfRows(count).rows
  }
  const titlesH = Math.ceil(counts.length / cols) * titleH
  return { width: cols * cellW, height: titlesH + Math.ceil(total / cols) * rowH, titlesH, firstRow }
}

/** One texture for all library shelves: a title per shelf and its skill volumes. */
export function skillShelfAtlasTexture(shelves: readonly ShelfArt[]): THREE.CanvasTexture {
  const { cols, cellW, titleH, rowH } = SHELF_ATLAS
  const { width, height, titlesH, firstRow } = shelfAtlasLayout(shelves.map((s) => s.volumes.length))
  return getOrCreateTexture('skill-shelf-atlas', width, height, (ctx) => {
    shelves.forEach(({ title, accent, volumes }, i) => {
      const x = (i % cols) * cellW
      const y = Math.floor(i / cols) * titleH
      ctx.fillStyle = '#16211c'
      ctx.fillRect(x, y, cellW, titleH)
      ctx.fillStyle = accent
      ctx.fillRect(x, y, 14, titleH)
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      let size = 36
      do {
        ctx.font = `700 ${size}px system-ui, sans-serif`
        size -= 2
      } while (size > 14 && ctx.measureText(title).width > cellW - 48)
      ctx.fillText(title, x + 30, y + titleH / 2 + 1)

      const { slots } = shelfRows(volumes.length)
      const spine = cellW / slots
      volumes.forEach((name, v) => {
        const cell = firstRow[i]! + Math.floor(v / slots)
        const sx = (cell % cols) * cellW + (v % slots) * spine
        const sy = titlesH + Math.floor(cell / cols) * rowH
        ctx.fillStyle = accent
        ctx.fillRect(sx, sy, spine, rowH)
        ctx.fillStyle = v % 2 ? 'rgba(0, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.08)'
        ctx.fillRect(sx, sy, spine, rowH)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
        ctx.fillRect(sx, sy, 3, rowH)
        ctx.fillStyle = '#f1dca7'
        ctx.fillRect(sx + 3, sy + 12, spine - 3, 4)
        ctx.fillRect(sx + 3, sy + rowH - 16, spine - 3, 4)
        ctx.save()
        ctx.translate(sx + spine / 2 + 1, sy + rowH / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        let font = Math.min(34, spine * 0.52)
        do {
          ctx.font = `600 ${font}px system-ui, sans-serif`
          font -= 1
        } while (font > 10 && ctx.measureText(name).width > rowH - 48)
        ctx.fillText(name, 0, 0)
        ctx.restore()
      })
    })
  })
}

/** Catalogue screen on the library kiosk. */
export function catalogScreenTexture(skillCount: number, shelfCount: number): THREE.CanvasTexture {
  return getOrCreateTexture('catalog-screen', 320, 416, (ctx) => {
    ctx.fillStyle = '#f7f4ec'
    ctx.fillRect(0, 0, 320, 416)
    ctx.fillStyle = '#175940'
    ctx.fillRect(0, 0, 320, 92)
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 34px system-ui, sans-serif'
    ctx.fillText('Katalog Skill', 22, 58)
    ctx.fillStyle = '#175940'
    ctx.font = '800 92px system-ui, sans-serif'
    ctx.fillText(String(skillCount), 22, 196)
    ctx.font = '500 26px system-ui, sans-serif'
    ctx.fillStyle = '#43505a'
    ctx.fillText(`skill di ${shelfCount} rak`, 24, 236)
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = ['#0369a1', '#c2410c', '#4f46e5', '#0f766e'][i]!
      ctx.fillRect(24, 270 + i * 32, 18, 18)
      ctx.fillStyle = '#b9c1bd'
      ctx.fillRect(54, 274 + i * 32, 210 - i * 26, 10)
    }
  })
}

export function disposeCachedTextures(): void {
  for (const texture of textureCache.values()) {
    texture.dispose()
  }
  textureCache.clear()
}

/** Name plate of a server rack: light text on a dark strip, shrunk to fit long names. */
export function rackLabelTexture(label: string): THREE.CanvasTexture {
  return getOrCreateTexture(`rack-label-${label}`, 384, 96, (ctx) => {
    ctx.fillStyle = '#0f1720'
    ctx.fillRect(0, 0, 384, 96)
    ctx.fillStyle = '#e8f0f4'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const font = (px: number) => `700 ${px}px "Segoe UI", system-ui, sans-serif`
    ctx.font = font(60)
    const width = ctx.measureText(label)?.width ?? 0
    ctx.font = font(width > 356 ? Math.floor((60 * 356) / width) : 60)
    ctx.fillText(label, 192, 51)
  })
}
