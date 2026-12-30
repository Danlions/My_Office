// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { CHECK_EVERY_MS, checkMcp, createMcpMonitor, parseAntigravity, parseClaude, parseOpencode } from './mcp.mjs'

const CLAUDE = `Checking MCP server health…

github: npx -y some-server --token rahasia-123 - ✔ Connected
canva: https://contoh.test/mcp?key=rahasia-456 (HTTP) - ! Needs authentication
blender: uvx blender-mcp - ✘ Failed to connect — Connection closed
whatsapp: node C:\\Users\\orang\\wa.js - ✘ Failed to connect
plugin:pdf:pdf: npx pdf - ✔ Connected
`
const OPENCODE = '✓ github   connected\r\n⚠ canva   needs authentication\r\n✗ blender   failed: No module named x\r\n    C:\\Users\\orang\\rahasia\r\n✗ whatsapp   failed: Another WhatsApp MCP instance already owns the session\r\n'
const AGY = 'NAME      TYPE   STATUS    COMMAND\ngithub    stdio  enabled   npx --token rahasia-789\nwhatsapp  stdio  disabled  node wa.js\n'

it('hanya mengambil nama server dan keadaannya dari jawaban aplikasi', async () => {
  expect(parseClaude(CLAUDE)).toEqual({ github: 'connected', canva: 'login', blender: 'failed', whatsapp: 'failed' })
  expect(parseOpencode(OPENCODE)).toEqual({ github: 'connected', canva: 'login', blender: 'failed', whatsapp: 'busy' })
  expect(parseAntigravity(AGY)).toEqual({ github: 'listed', whatsapp: 'off' })

  const answers = { claude: [CLAUDE], opencode: ['No MCP servers configured\n', OPENCODE], agy: [AGY] }
  const apps = await checkMcp(async (command) => answers[/claude|opencode|agy/.exec(command)[0]].shift() ?? null)
  // A server in use elsewhere is not reported as broken, and OpenCode gets a second chance
  expect(apps.claude.whatsapp).toBe('busy')
  expect(apps.opencode.github).toBe('connected')
  expect(JSON.stringify(apps)).not.toMatch(/rahasia|Users|https|npx/)
})

it('melewati aplikasi yang tidak terpasang', async () => {
  expect(await checkMcp(async () => null)).toEqual({})
})

it('memeriksa di latar belakang dan tidak lebih sering dari jadwalnya', async () => {
  let time = 1000
  const check = vi.fn(async () => ({ claude: { github: 'connected' } }))
  const read = createMcpMonitor(check, () => time)
  expect(read()).toEqual({ checkedAt: null, apps: {} })
  await vi.waitFor(() => expect(read().checkedAt).toBe(1000))
  read()
  expect(check).toHaveBeenCalledTimes(1)
  time += CHECK_EVERY_MS
  read()
  expect(check).toHaveBeenCalledTimes(2)
})
