// @vitest-environment node
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { antigravityHooks, claudeSettings, connect } from './connect.mjs'
import { antigravityEvent, claudeEvent } from './hook.mjs'
import { MyOfficeLive } from './opencode.mjs'
import { agentForSubagent, routeTool } from './routing.mjs'
import { DONE_TTL_MS, liveSnapshot, SPECIALIST_ACTIVE_MS, THINKING_TTL_MS, TOOL_TTL_MS } from './state.mjs'
import { appendEvent, readSessions } from './store.mjs'

const LEAD = '00-orchestrator'
const WEB = '02-software-web'
const NOW = new Date('2026-12-23T12:00:00').getTime()

/** Feeds Claude Code hook inputs one second apart; the last one lands on NOW. */
function claude(...inputs) {
  const events = inputs
    .map((input) => claudeEvent({ session_id: 's', cwd: 'D:\\Project\\EnviMesh', ...input }))
    .filter(Boolean)
    .map((event, i, all) => ({ t: NOW - (all.length - 1 - i) * 1000, ...event }))
  return [{ app: 'claude', events }]
}
const prompt = { hook_event_name: 'UserPromptSubmit', prompt: 'rahasia' }
const pre = (tool_name, tool_input, extra) => ({ hook_event_name: 'PreToolUse', tool_name, tool_input, ...extra })
const post = (tool_name, extra) => ({ hook_event_name: 'PostToolUse', tool_name, ...extra })
const ask = (tool_name, tool_input) => ({ hook_event_name: 'PermissionRequest', tool_name, tool_input })
const stop = { hook_event_name: 'Stop' }
const edit = pre('Edit', { file_path: 'D:\\Project\\EnviMesh\\src\\App.tsx' })

describe('pemetaan pekerjaan ke agen kantor', () => {
  it('memilih agen dari nama subagent, jenis file, perintah, dan skill', () => {
    expect(agentForSubagent('02-software-web')).toBe(WEB)
    expect(agentForSubagent('tim:software-web')).toBe(WEB)
    expect(agentForSubagent('Explore')).toBe('08-researcher-rekomendasi')
    expect(agentForSubagent('general-purpose')).toBeNull()

    expect(routeTool('Edit', { file_path: 'a/main.ino' }).agent).toBe('01-iot-mekatronika')
    expect(routeTool('edit', { filePath: 'a/README.md' }).agent).toBe('04-dokumen')
    expect(routeTool('Write', { file_path: 'a/app.test.ts' }).agent).toBe('12-supervisor')
    expect(routeTool('Bash', { command: 'git push origin main' }).agent).toBe('10-release')
    expect(routeTool('run_command', { CommandLine: 'npm test' }).agent).toBe('12-supervisor')
    expect(routeTool('Skill', { skill: 'x:wrangler' }, { wrangler: '10-release' }).agent).toBe('10-release')
    expect(routeTool('Skill', { skill: 'constructor' }, {}).agent).toBe(LEAD)

    // The six agents that joined later
    expect(agentForSubagent('windows-ops')).toBe('17-windows-ops')
    expect(agentForSubagent('golang-backend')).toBe('14-backend-bahasa')
    expect(routeTool('Edit', { file_path: 'a/main.go' }).agent).toBe('14-backend-bahasa')
    expect(routeTool('Write', { file_path: 'a/steve.bbmodel' }).agent).toBe('18-minecraft-studio')
    expect(routeTool('mcp__soundcraft__make', {}).agent).toBe('13-audio-voice')
    expect(routeTool('mcp__openmotion__opendesign_verify', {}).agent).toBe('15-openmotion-game')
    expect(routeTool('Skill', { skill: 'academic-review' }, { 'academic-review': '16-riset-akademik' }).agent).toBe('16-riset-akademik')
  })

  it('tidak pernah membawa isi prompt, perintah, atau jalur folder', () => {
    const events = [prompt, pre('Bash', { command: 'curl -H "token: abc123"' }), edit].map((i) => claudeEvent({ cwd: 'D:\\x\\y', ...i }))
    expect(JSON.stringify(events)).not.toMatch(/rahasia|abc123|Project|D:/)
  })
})

describe('status dari kejadian nyata', () => {
  it('bekerja, menunggu approval, lalu selesai', () => {
    expect(liveSnapshot(claude(prompt), NOW).agents[LEAD].status).toBe('working')

    const editing = liveSnapshot(claude(prompt, edit), NOW)
    expect(editing.agents[WEB]).toMatchObject({ status: 'working', act: 'edit', target: 'App.tsx', project: 'EnviMesh' })
    expect(editing.agents[LEAD]).toMatchObject({ status: 'working', act: 'lead' })

    const waiting = liveSnapshot(claude(prompt, edit, ask('Edit', edit.tool_input)), NOW)
    expect(waiting.agents[WEB].status).toBe('waiting_approval')
    expect(waiting.tasks).toHaveLength(1)
    expect(waiting.tasks[0].status).toBe('waiting_approval')

    const approved = claude(prompt, edit, ask('Edit', edit.tool_input), post('Edit'))
    expect(liveSnapshot(approved, NOW).agents[WEB].status).toBe('working')
    expect(liveSnapshot(approved, NOW + SPECIALIST_ACTIVE_MS + 1).agents[WEB].status).toBe('ready')

    const done = claude(prompt, edit, post('Edit'), stop)
    expect(liveSnapshot(done, NOW)).toMatchObject({ agents: { [WEB]: { status: 'done' }, [LEAD]: { status: 'done' } }, finishedToday: 1 })
    expect(liveSnapshot(done, NOW + DONE_TTL_MS).agents).toEqual({})
  })

  it('approval yang ditolak hilang saat agent melanjutkan dengan cara lain', () => {
    const refused = claude(prompt, edit, ask('Edit', edit.tool_input), { ...stop, hook_event_name: 'Ignored' }, prompt, pre('Read', { file_path: 'a.ts' }))
    expect(liveSnapshot(refused, NOW).agents[LEAD].status).toBe('working')
    expect(Object.values(liveSnapshot(refused, NOW).agents).some((a) => a.status === 'waiting_approval')).toBe(false)
  })

  it('kegagalan tampil sebagai error dan tidak ditimpa Stop', () => {
    const failed = claude(prompt, { hook_event_name: 'StopFailure', error: 'rate_limit' }, stop)
    expect(liveSnapshot(failed, NOW).agents[LEAD].status).toBe('error')
  })

  it('hook yang datang terlambat tidak menghidupkan lagi tugas yang selesai', () => {
    expect(liveSnapshot(claude(prompt, edit, stop, post('Edit')), NOW).agents[LEAD].status).toBe('done')
  })

  it('sesi yang dibatalkan, ditutup, atau mati kembali santai', () => {
    const idle = { hook_event_name: 'Notification', notification_type: 'idle_prompt' }
    expect(liveSnapshot(claude(prompt, edit, idle), NOW).agents).toEqual({})
    expect(liveSnapshot(claude(prompt, edit, { hook_event_name: 'SessionEnd' }), NOW).agents).toEqual({})
    expect(liveSnapshot(claude(prompt), NOW + THINKING_TTL_MS).agents).toEqual({})
    // A long build is still running
    expect(liveSnapshot(claude(prompt, edit), NOW + THINKING_TTL_MS).agents[LEAD].status).toBe('working')
    expect(liveSnapshot(claude(prompt, edit), NOW + TOOL_TTL_MS).agents).toEqual({})
  })

  it('subagent tampil sebagai agennya sendiri di samping Orchestrator', () => {
    const sub = { agent_id: 'a1', agent_type: '11-security' }
    const { agents, tasks } = liveSnapshot(claude(prompt, pre('Agent', {}), { hook_event_name: 'SubagentStart', ...sub }, pre('Read', { file_path: 'x.ts' }, sub)), NOW)
    expect(agents['11-security']).toMatchObject({ status: 'working', act: 'read' })
    expect(agents[LEAD]).toMatchObject({ status: 'working', act: 'delegate' })
    expect(tasks).toHaveLength(1)
  })

  it('dua sesi bersamaan: yang butuh Iky menang', () => {
    const both = [...claude(prompt), ...claude(prompt, ask('Bash', { command: 'ls' }))]
    expect(liveSnapshot(both, NOW).agents[LEAD].status).toBe('waiting_approval')
    expect(liveSnapshot(both, NOW).tasks).toHaveLength(2)
  })

  it('membaca kejadian Antigravity', () => {
    const base = { conversationId: 'c', workspacePaths: ['/d/Project/VTON'] }
    expect(antigravityEvent({ ...base, hookEventName: 'PreInvocation' })).toMatchObject({ kind: 'busy', project: 'VTON' })
    expect(antigravityEvent({ ...base, hookEventName: 'PostToolUse', toolCall: { name: 'write_to_file', args: { TargetFile: 'a/b.css' } } }))
      .toMatchObject({ kind: 'tool', agent: '03-ui-ux', target: 'b.css' })
    expect(antigravityEvent({ ...base, hookEventName: 'Stop', terminationReason: 'NO_TOOL_CALL' }).kind).toBe('stop')
    expect(antigravityEvent({ ...base, hookEventName: 'Stop', terminationReason: 'ERROR' }).kind).toBe('error')
  })
})

describe('pemasangan', () => {
  let home
  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), 'my office '))
  })
  afterEach(() => fs.rmSync(home, { recursive: true, force: true }))

  it('hanya menambah catatan sendiri, aman diulang, dan bisa dilepas utuh', () => {
    const own = { model: 'opus', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'beep' }] }] } }
    const once = claudeSettings(own, '/h')
    expect(claudeSettings(once, '/h')).toEqual(once)
    expect(once.hooks.Stop[0]).toEqual(own.hooks.Stop[0])
    expect(claudeSettings(once, '/h', true)).toEqual(own)

    const lint = { lint: { Stop: [] } }
    expect(antigravityHooks(antigravityHooks(lint, '/h'), '/h', true)).toEqual(lint)
    expect(antigravityHooks({}, '/h')['my-office-live'].PreToolUse).toBeUndefined()
  })

  it('tidak menyentuh pengaturan yang rusak dan mencadangkan yang lama', () => {
    const good = path.join(home, 'good.json')
    const bad = path.join(home, 'bad.json')
    fs.writeFileSync(good, '\uFEFF{"model":"opus"}')
    fs.writeFileSync(bad, '{ // komentar\n}')
    const list = [good, bad].map((file) => ({ app: 'x', file, apply: claudeSettings }))
    expect(connect({ homeDir: home, list }).map((r) => r.ok)).toEqual([true, false])
    expect(fs.readFileSync(bad, 'utf8')).toBe('{ // komentar\n}')
    expect(JSON.parse(fs.readFileSync(good, 'utf8')).model).toBe('opus')
    expect(fs.readFileSync(`${good}.sebelum_my_office`, 'utf8')).toContain('opus')
    expect(JSON.parse(fs.readFileSync(path.join(home, 'hook/skills.json'), 'utf8')).supabase).toBe(WEB)
  })

  it('hook terpasang mencatat sesi dan tidak pernah gagal', () => {
    connect({ homeDir: home, list: [] })
    const run = (app, input) =>
      spawnSync(process.execPath, [path.join(home, 'hook/hook.mjs'), app], { input, env: { ...process.env, MY_OFFICE_HOME: home }, encoding: 'utf8' })
    const ok = run('claude', JSON.stringify({ session_id: '../../x', cwd: '/p/demo', ...prompt }))
    expect([ok.status, ok.stdout, ok.stderr]).toEqual([0, '', ''])
    const broken = run('antigravity', 'bukan json')
    expect([broken.status, broken.stdout, broken.stderr]).toEqual([0, '{}', ''])

    expect(fs.readdirSync(path.join(home, 'live'))).toEqual(['claude-x.jsonl'])
    expect(liveSnapshot(readSessions(path.join(home, 'live'))).agents[LEAD]).toMatchObject({ status: 'working', project: 'demo' })
  })

  it('baris yang rusak di catatan dilewati', () => {
    appendEvent('claude', 's', { kind: 'start' }, home)
    fs.appendFileSync(path.join(home, 'claude-s.jsonl'), '{"t":12')
    expect(readSessions(home)[0].events).toHaveLength(1)
  })
})

it('plugin OpenCode tidak pernah melempar error', async () => {
  const hooks = await MyOfficeLive({ directory: '/p/demo' })
  await hooks.event({ event: undefined })
  await hooks['tool.execute.before']({}, undefined)
})
