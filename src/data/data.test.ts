import { describe, expect, it } from 'vitest'
import { AGENTS, TEAM_DEFINITIONS } from './agents'
import { MCP_SERVERS, validateMcpServers } from './mcpServers'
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

describe('data agen multi-tim, ruangan & server MCP', () => {
  it('AGENTS valid dan AGENTS[0] tetap orchestrator', () => {
    expect(validateAgents(AGENTS)).toEqual([])
    expect(AGENTS[0]?.id).toBe('orchestrator')
  })

  it('setiap tim spesialis memiliki beberapa agen (multi-agent per team)', () => {
    expect(AGENTS.length).toBe(20)
    expect(TEAM_DEFINITIONS).toHaveLength(10)

    const specialistTeams = TEAM_DEFINITIONS.filter((t) => t.id !== 'orchestrator')
    for (const team of specialistTeams) {
      const members = AGENTS.filter((a) => a.teamId === team.id)
      expect(members.length, `Tim ${team.name} harus memiliki minimal 2 agen`).toBeGreaterThanOrEqual(2)
    }

    // VideoProducer has 3 specialists covering editing/JJ/clipping, color/subtitle, motion/kinetic/lyric/animation
    expect(AGENTS.filter((a) => a.teamId === 'team-video')).toHaveLength(3)
  })

  it('SCENARIO valid untuk seluruh 20 agen', () => {
    expect(validateScenario(SCENARIO, AGENTS)).toEqual([])
  })

  it('OFFICE_ROOMS mencakup overview, seluruh ruang tim, fasilitas korporat, dan Ruangan Server MCP', () => {
    expect(OFFICE_ROOMS).toHaveLength(16)
    expect(OFFICE_ROOMS[0]?.id).toBe('overview')
    const roomIds = OFFICE_ROOMS.map((r) => r.id)
    expect(roomIds).toContain('orchestrator-suite')
    expect(roomIds).toContain('team-video')
    expect(roomIds).toContain('team-script')
    expect(roomIds).toContain('team-design')
    expect(roomIds).toContain('team-dev')
    expect(roomIds).toContain('team-research')
    expect(roomIds).toContain('team-reviewer')
    expect(roomIds).toContain('team-report')
    expect(roomIds).toContain('team-deploy')
    expect(roomIds).toContain('team-security')
    expect(roomIds).toContain('server-room')
    expect(roomIds).toContain('meeting')
    expect(roomIds).toContain('auditorium')
    expect(roomIds).toContain('pantry')
    expect(roomIds).toContain('lobby')
  })

  it('MCP_SERVERS valid dan memuat node MCP yang bagus (healthy) maupun error', () => {
    expect(validateMcpServers(MCP_SERVERS)).toEqual([])
    const healthy = MCP_SERVERS.filter((s) => s.initialStatus === 'healthy')
    const errors = MCP_SERVERS.filter((s) => s.initialStatus === 'error')
    expect(healthy.length).toBeGreaterThanOrEqual(3)
    expect(errors.length).toBeGreaterThanOrEqual(2)
  })

  it('setiap agen memiliki skill unik non-tumpang tindih, file spesifikasi agents/<id>.md valid, dan sinkron dengan AGENTS.md', () => {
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
      expect(agent.skills?.length ?? 0, `jumlah skill ${agent.id}`).toBeGreaterThanOrEqual(4)

      for (const skill of agent.skills ?? []) {
        expect(
          globalSkills.has(skill.id),
          `skill ${skill.id} duplikat antara ${globalSkills.get(skill.id)} dan ${agent.id}`,
        ).toBe(false)
        globalSkills.set(skill.id, agent.id)
      }

      const content = specFiles[`../../${expectedSpec}`]
      expect(typeof content, `file ${expectedSpec} harus ada`).toBe('string')

      const fm = parseYamlFrontmatter(content!)
      expect(fm, `frontmatter YAML wajib ada pada ${expectedSpec}`).toBeTruthy()

      expect(fm!.name, `name frontmatter ${expectedSpec}`).toBe(agent.id)
      expect(typeof fm!.description === 'string' && fm!.description.length > 10).toBe(true)
      const expectedMode = agent.id === 'orchestrator' ? 'primary' : 'subagent'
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
      const rowRe = new RegExp(`^\\|[^|]+\\|\\s*\`${agent.id}\`\\s*\\|[^|]+\\|[^|]+\\|\\s*(.+?)\\s*\\|$`, 'm')
      const rowMatch = agentsMd!.match(rowRe)
      expect(rowMatch, `baris AGENTS.md untuk ${agent.id}`).toBeTruthy()
      const mdSkillIds = [...rowMatch![1]!.matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]!)
      expect(mdSkillIds, `sinkronisasi skill AGENTS.md untuk ${agent.id}`).toEqual(expectedSkillIds)

      expect(content).toContain('## Daftar Skill')
      expect(content).toContain('## Tools')
      expect(content).toContain('## Batas Folder')
      expect(content).toContain('## Output & Format Handoff')
    }

    expect(globalSkills.size).toBe(97)
  })
})
