import { describe, expect, it } from 'vitest'
import { AGENTS, TEAM_DEFINITIONS } from './agents'
import { applyMcpCheck, MCP_SERVERS, validateMcpServers } from './mcpServers'
import { ARCHITECTURAL_SEGMENTS, CAFE_ROOM, DESK_BLOCKS, FURNITURE_OBSTACLES, OBSTACLE_BOXES, OFFICE_BOUNDS, WALL_PILLARS, type Rect2D } from './officeLayout'
import { OFFICE_ROOMS } from './rooms'
import { SCENARIO } from './scenario'
import { validateAgents, validateScenario } from '../domain/validate'

function parseYamlFrontmatter(markdown: string): Record<string, string | string[]> | null {
  const fmMatch = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fmMatch) return null

  const out: Record<string, string | string[]> = {}
  const lines = fmMatch[1]!.split(/\r?\n/)
  let activeListKey: string | null = null

  for (const rawLine of lines) {
    const cleaned = rawLine.replace(/\s+#.*$/, '')
    if (!cleaned.trim()) continue

    if (activeListKey && /^\s+-\s+/.test(cleaned)) {
      const item = cleaned.replace(/^\s+-\s+/, '').trim().replace(/^['"]|['"]$/g, '')
      ;(out[activeListKey] as string[]).push(item)
      continue
    }

    const kv = cleaned.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/)
    if (!kv) {
      activeListKey = null
      continue
    }

    const key = kv[1]!
    const val = kv[2]!.trim()
    if (!val) {
      out[key] = []
      activeListKey = key
    } else if (val.startsWith('[') && val.endsWith(']')) {
      activeListKey = null
      out[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    } else {
      activeListKey = null
      out[key] = val.replace(/^['"]|['"]$/g, '')
    }
  }

  return out
}

describe('data agen Tim Agent Iky (19 agen), ruangan & server MCP', () => {
  it('AGENTS valid dan AGENTS[0] tetap 00-orchestrator', () => {
    expect(validateAgents(AGENTS)).toEqual([])
    expect(AGENTS[0]?.id).toBe('00-orchestrator')
  })

  it('memuat 19 agen Tim Agent Iky dan 16 definisi tim yang valid', () => {
    expect(AGENTS.length).toBe(19)
    expect(TEAM_DEFINITIONS).toHaveLength(16)

    for (const team of TEAM_DEFINITIONS) {
      const members = AGENTS.filter((a) => a.teamId === team.id)
      expect(members.length, `Tim ${team.name} harus memiliki minimal 1 agen`).toBeGreaterThanOrEqual(1)
    }

    expect(AGENTS.filter((a) => a.teamId === 'room-software-iot')).toHaveLength(2)
    expect(AGENTS.filter((a) => a.teamId === 'room-3d-uiux')).toHaveLength(2)
    expect(AGENTS.filter((a) => a.teamId === 'room-video')).toHaveLength(2)
  })

  it('SCENARIO valid untuk seluruh 19 agen', () => {
    expect(validateScenario(SCENARIO, AGENTS)).toEqual([])
  })

  it('OFFICE_ROOMS mencakup overview, seluruh ruang tim, fasilitas korporat, dan Ruangan Server MCP', () => {
    expect(OFFICE_ROOMS).toHaveLength(33)
    expect(OFFICE_ROOMS.filter((r) => r.floor === 1).map((r) => r.id)).toEqual([
      'dorm-overview', 'dorm-men', 'dorm-women', 'dorm-common', 'minimarket', 'toilet-men', 'toilet-women', 'cleaning-room', 'store-room',
    ])
    expect(OFFICE_ROOMS[0]?.id).toBe('overview')
    const roomIds = OFFICE_ROOMS.map((r) => r.id)
    expect(roomIds).toContain('orchestrator-suite')
    expect(roomIds).toContain('room-video')
    expect(roomIds).toContain('room-3d-uiux')
    expect(roomIds).toContain('room-dokumen')
    expect(roomIds).toContain('room-software-iot')
    expect(roomIds).toContain('room-research')
    expect(roomIds).toContain('room-supervisor')
    expect(roomIds).toContain('room-file-manager')
    expect(roomIds).toContain('room-release')
    expect(roomIds).toContain('room-security')
    expect(roomIds).toContain('server-room')
    expect(roomIds).toContain('meeting')
    expect(roomIds).toContain('library')
    expect(roomIds).toContain('lounge')
    expect(roomIds).toContain('break-area')
    expect(roomIds).toContain('pantry')
    expect(roomIds).toContain('lobby')
  })

  it('kamera setiap ruangan mengarah ke dalam gedung dan rak MCP berada di Ruangan Server', () => {
    for (const room of OFFICE_ROOMS) {
      const [x, , z] = room.cameraTarget
      expect(x, room.id).toBeGreaterThan(OFFICE_BOUNDS.minX)
      expect(x, room.id).toBeLessThan(OFFICE_BOUNDS.maxX)
      expect(z, room.id).toBeGreaterThan(OFFICE_BOUNDS.minZ)
      expect(z, room.id).toBeLessThan(OFFICE_BOUNDS.maxZ)
    }
    for (const server of MCP_SERVERS) {
      expect(server.position.x, server.id).toBeGreaterThan(10)
      expect(server.position.x, server.id).toBeLessThan(16)
      expect(server.position.z, server.id).toBeLessThan(-5)
    }
  })

  it('meja kerja terbagi tiga blok, masing-masing 3 depan dan 3 belakang, tanpa agen ganda', () => {
    expect(DESK_BLOCKS).toHaveLength(3)
    const [blockA, blockB, blockC] = DESK_BLOCKS
    // A straight grid: A and B side by side, C right below B
    expect(blockA!.z).toBe(blockB!.z)
    expect(blockC!.x).toBe(blockB!.x)
    for (const block of DESK_BLOCKS) {
      expect(block.rows.map((row) => row.side).sort()).toEqual(['north', 'south'])
      for (const row of block.rows) expect(row.agentIds).toHaveLength(3)
    }
    const seated = DESK_BLOCKS.flatMap((block) => block.rows.flatMap((row) => [...row.agentIds]))
    const specialists = AGENTS.map((a) => a.id).filter((id) => id !== '00-orchestrator')
    expect([...seated].sort()).toEqual([...specialists].sort())
  })

  it('dapur dan kafe berada di dalam ruangan kaca yang tertutup di keempat sisi', () => {
    const segment = (id: string) => ARCHITECTURAL_SEGMENTS.find((seg) => seg.id === id)
    // The right and front sides are the outer glass walls themselves
    for (const id of ['cafe_glass_n', 'cafe_glass_w1', 'cafe_glass_w2', 'outer_east', 'outer_south']) {
      expect(segment(id)?.kind, id).toBe('glass')
    }
    const inside = FURNITURE_OBSTACLES.filter((box) => /^(kitchen|cafe)_/.test(box.id))
    expect(inside.length).toBeGreaterThanOrEqual(5)
    for (const box of inside) {
      expect(box.minX, box.id).toBeGreaterThan(CAFE_ROOM.minX)
      expect(box.maxX, box.id).toBeLessThan(CAFE_ROOM.maxX)
      expect(box.minZ, box.id).toBeGreaterThan(CAFE_ROOM.minZ)
      expect(box.maxZ, box.id).toBeLessThan(CAFE_ROOM.maxZ)
    }
  })

  it('ruang boss, meeting, dan server berdinding tertutup tanpa kaca', () => {
    const closed = ARCHITECTURAL_SEGMENTS.filter((seg) => /^(ceo_front|mtg_front|srv)_/.test(seg.id))
    expect(closed.length).toBeGreaterThanOrEqual(7)
    for (const seg of closed) expect(seg.kind, seg.id).not.toBe('glass')
  })

  it('lift berdinding tembok di semua sisi dan punya pilar di setiap sudutnya', () => {
    for (const id of ['elev_e', 'elev_s', 'elev_w', 'outer_north_lift', 'outer_north_server']) {
      expect(ARCHITECTURAL_SEGMENTS.find((seg) => seg.id === id)?.kind, id).toBe('wall')
    }
    for (const [x, z] of [[5.2, -11.5], [10, -11.5], [5.2, -8.4], [10, -8.4]]) {
      expect(WALL_PILLARS.some((p) => p.x === x && p.z === z), `${x},${z}`).toBe(true)
    }
  })

  it('setiap sudut dan percabangan tembok tertutup pilar, dan tidak ada tembok yang keluar dari gedung', () => {
    const { minX, maxX, minZ, maxZ } = OFFICE_BOUNDS
    const pillarAt = (x: number, z: number) => WALL_PILLARS.find((p) => Math.hypot(p.x - x, p.z - z) < 0.01)
    for (const { id, from, to, thickness = 0.1 } of ARCHITECTURAL_SEGMENTS) {
      for (const [x, z] of [from, to]) {
        expect(x >= minX && x <= maxX && z >= minZ && z <= maxZ, id).toBe(true)
        const alongX = from[1] === to[1]
        const meets = ARCHITECTURAL_SEGMENTS.some((o) => {
          if ((o.from[1] === o.to[1]) === alongX) return false
          const [lo, hi] = alongX ? [Math.min(o.from[1], o.to[1]), Math.max(o.from[1], o.to[1])] : [Math.min(o.from[0], o.to[0]), Math.max(o.from[0], o.to[0])]
          return alongX ? o.from[0] === x && z >= lo && z <= hi : o.from[1] === z && x >= lo && x <= hi
        })
        const outside = x === minX || x === maxX || z === minZ || z === maxZ
        if (meets || outside) {
          const pillar = pillarAt(x, z)
          expect(pillar, `${id} di ${x},${z}`).toBeDefined()
          expect(pillar!.size, id).toBeGreaterThan(thickness)
        }
      }
    }
  })

  it('tidak ada furnitur yang menembus dinding, kaca, atau furnitur lain', () => {
    const inner = FURNITURE_OBSTACLES.filter((box) => !/^barista_aisle$|_leaf_\d$/.test(box.id))
    const overlap = (a: Rect2D, b: Rect2D) =>
      Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > 0.03 && Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > 0.03
    const walls = OBSTACLE_BOXES.filter((box) => /^pillar_/.test(box.id) || ARCHITECTURAL_SEGMENTS.some((seg) => seg.id === box.id))
    expect(walls.length).toBeGreaterThan(20)
    // Chairs are pushed in under their table
    const tucked = (a: string, b: string) => /chair/.test(a + b) && /table(_\d)?$/.test(/chair/.test(a) ? b : a)
    const clashes: string[] = []
    inner.forEach((a, i) => {
      for (const b of [...inner.slice(i + 1), ...walls]) if (overlap(a, b) && !tucked(a.id, b.id)) clashes.push(`${a.id} x ${b.id}`)
    })
    expect(clashes).toEqual([])
  })

  it('MCP_SERVERS memuat 23 server yang terpasang, dan hanya menunjuk agen yang ada', () => {
    expect(MCP_SERVERS).toHaveLength(23)
    expect(validateMcpServers(MCP_SERVERS)).toEqual([])
    const agentIds = new Set(AGENTS.map((agent) => agent.id))
    for (const server of MCP_SERVERS) {
      for (const link of server.agents) expect(agentIds.has(link.id), `${server.id}: ${link.id}`).toBe(true)
    }
    // As the apps on the computer reported them on 2026-12-30
    const inState = (status: string) => MCP_SERVERS.filter((server) => server.initialStatus === status).map((server) => server.name)
    expect(inState('error')).toEqual(['blender', 'blockbench'])
    expect(inState('login')).toEqual(['openmotion'])
    expect(inState('listed')).toEqual(['playwright'])
    expect(inState('healthy')).toHaveLength(19)
    const listedIn = (app: string) => MCP_SERVERS.filter((server) => server.apps.some((a) => a.name === app)).length
    expect([listedIn('ClaudeCode'), listedIn('OpenCode'), listedIn('Antigravity')]).toEqual([22, 22, 23])
    // Only what the agent files say counts as `spec`
    const inSpec = MCP_SERVERS.flatMap((server) => server.agents.filter((l) => l.source === 'spec').map((l) => `${l.id.slice(0, 2)} ${server.name}`))
    expect(inSpec.sort()).toEqual(['05 blender', '05 blockbench', '05 bonedry', '05 hullyeah', '05 jolteon', '05 sculta', '07 canva', '12 playwright', '15 openmotion', '18 blender', '18 blockbench'])
    // Nothing from the settings of the computer ends up in this public file
    expect(JSON.stringify(MCP_SERVERS)).not.toMatch(/https?:|[A-Z]:\\\\|token|key/i)
  })

  it('hasil pemeriksaan baru mengganti keadaan server, dan aplikasi yang tidak menjawab tetap memakai data lama', () => {
    const fresh = applyMcpCheck(MCP_SERVERS, { checkedAt: 1, apps: { claude: { blender: 'connected' }, opencode: { canva: 'failed' } } })
    const server = (name: string) => fresh.find((s) => s.name === name)!
    expect(server('blender')).toMatchObject({ initialStatus: 'healthy', trouble: undefined, apps: [{ name: 'ClaudeCode', state: 'connected' }, { name: 'Antigravity', state: 'listed' }] })
    expect(server('canva').initialStatus).toBe('error')
    expect(server('github').initialStatus).toBe('listed')
    expect(server('whatsapp').initialStatus).toBe('off')
    expect(applyMcpCheck(MCP_SERVERS, null)).toBe(MCP_SERVERS)
  })

  it('setiap agen memiliki skill sendiri, file spesifikasi agents/<id>.md valid, dan sinkron dengan AGENTS.md', () => {
    const specFiles = import.meta.glob<string>('../../agents/*.md', {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    const agentsMdFiles = import.meta.glob<string>('../../AGENTS.md', {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    const agentsMd = agentsMdFiles['../../AGENTS.md']
    expect(typeof agentsMd, 'AGENTS.md wajib ada').toBe('string')

    const validMcpIds = new Set(MCP_SERVERS.map((s) => s.id))
    const globalSkills = new Map<string, string>()

    for (const agent of AGENTS) {
      const expectedSpec = `agents/${agent.id}.md`
      expect(agent.specFile, `specFile untuk ${agent.id}`).toBe(expectedSpec)
      expect(agent.skills?.length ?? 0, `jumlah skill ${agent.id}`).toBeGreaterThanOrEqual(2)

      for (const skill of agent.skills ?? []) {
        globalSkills.set(skill.id, agent.id)
      }

      const content = specFiles[`../../${expectedSpec}`]
      expect(typeof content, `file ${expectedSpec} harus ada`).toBe('string')

      const fm = parseYamlFrontmatter(content!)
      expect(fm, `frontmatter YAML wajib ada pada ${expectedSpec}`).toBeTruthy()

      expect(fm!.name, `name frontmatter ${expectedSpec}`).toBe(agent.id)
      expect(typeof fm!.description === 'string' && fm!.description.length > 10).toBe(true)
      const expectedMode = agent.id === '00-orchestrator' ? 'primary' : 'subagent'
      expect(fm!.mode, `mode frontmatter ${expectedSpec}`).toBe(expectedMode)
      expect(fm!.team, `team frontmatter ${expectedSpec}`).toBe(agent.teamName)
      expect(fm!.room, `room frontmatter ${expectedSpec}`).toBe(agent.roomId)
      expect(Array.isArray(fm!.tools) && fm!.tools.length > 0, `tools frontmatter ${expectedSpec}`).toBe(true)

      const specSkillIds = Array.isArray(fm!.skills) ? fm!.skills : []
      const expectedSkillIds = (agent.skills ?? []).map((s) => s.id)
      expect(specSkillIds, `sinkronisasi skill ${agent.id}`).toEqual(expectedSkillIds)

      // Every MCP server ID referenced in the spec must exist in MCP_SERVERS
      const mcpRefs = content!.match(/\bmcp-[a-z0-9-]+\b/g) ?? []
      for (const mcpRef of mcpRefs) {
        expect(validMcpIds.has(mcpRef), `MCP tidak dikenal ${mcpRef} pada ${expectedSpec}`).toBe(true)
      }

      // Skill table in spec body must match frontmatter skills
      const tableSkillIds = [...content!.matchAll(/^\|\s*`([a-z0-9-]+)`\s*\|\s*`[^`]+`\s*\|/gm)].map(
        (m) => m[1]!,
      )
      expect(tableSkillIds, `tabel skill body pada ${expectedSpec}`).toEqual(expectedSkillIds)

      // AGENTS.md matrix row must stay synchronized 1-to-1
      const rowRe = new RegExp(`^\\|[^|]+\\|[^|]*\\(\`${agent.id}\`\\)[^|]*\\|[^|]+\\|\\s*(.+?)\\s*\\|$`, 'm')
      const rowMatch = agentsMd!.match(rowRe)
      expect(rowMatch, `baris AGENTS.md untuk ${agent.id}`).toBeTruthy()
      const mdSkillIds = [...rowMatch![1]!.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]!)
      expect(mdSkillIds, `sinkronisasi skill AGENTS.md untuk ${agent.id}`).toEqual(expectedSkillIds)

      expect(content).toContain('## Skill Terverifikasi')
    }

    expect(globalSkills.size).toBe(180)
  })
})
