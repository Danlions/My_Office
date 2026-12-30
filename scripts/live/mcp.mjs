/**
 * Asks the coding apps on this computer which MCP servers they have and whether those connect.
 * Their answers also hold commands, addresses, and paths, possibly with secrets in them, so only the name of a
 * server and one word about its state ever leave this file.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** A check starts every server once, so it runs rarely, and only while the office is open */
export const CHECK_EVERY_MS = 15 * 60_000
const TIMEOUT_MS = 90_000
const MAX_OUTPUT = 512 * 1024
const NAME = /^[\w.-]{1,60}$/

const lines = (text) => text.replace(/\u001b\[[0-9;]*m/g, '').split(/\r?\n/)

/** `name: command - ✔ Connected` */
export function parseClaude(text) {
  const found = {}
  for (const line of lines(text)) {
    const name = line.slice(0, line.indexOf(': ')).trim()
    const state = / - \S+ (Connected|Needs authentication|Failed to connect)/.exec(line)?.[1]
    if (NAME.test(name) && state) found[name] = { Connected: 'connected', 'Needs authentication': 'login' }[state] ?? 'failed'
  }
  return found
}

/** `✓ name   connected`, with the reason of a failure on the same line or below it */
export function parseOpencode(text) {
  const found = {}
  let failed = null
  for (const line of lines(text)) {
    const [, name, state] = /^\W*[✓✗⚠○]\s+(\S+)\s+(connected|failed|needs authentication|disabled)/.exec(line) ?? []
    if (name && NAME.test(name)) {
      found[name] = { connected: 'connected', 'needs authentication': 'login', disabled: 'off' }[state] ?? 'failed'
      failed = found[name] === 'failed' ? name : null
    }
    // Some servers allow a single instance; one that is already running elsewhere is not broken
    if (failed && /another\b.{0,60}\binstance|already (running|in use|holds|owns)|EADDRINUSE/i.test(line)) found[failed] = 'busy'
  }
  return found
}

/** A table of NAME, TYPE, and STATUS; it tells what is switched on, not whether it connects */
export function parseAntigravity(text) {
  const found = {}
  for (const line of lines(text)) {
    const [name, , state] = line.trim().split(/\s+/)
    if (name && NAME.test(name) && /^(enabled|disabled)$/i.test(state ?? '')) found[name] = /^enabled$/i.test(state) ? 'listed' : 'off'
  }
  return found
}

function run(command, args) {
  return new Promise((resolve) => {
    // Command shims on Windows need a shell; every word here is fixed, nothing comes from a request
    const windows = process.platform === 'win32'
    const child = spawn(windows ? [`"${command}"`, ...args].join(' ') : command, windows ? [] : args, { cwd: os.homedir(), shell: windows, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
    let text = ''
    const timer = setTimeout(() => {
      child.kill()
      resolve(null)
    }, TIMEOUT_MS)
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk) => {
      if (text.length < MAX_OUTPUT) text += chunk
    })
    child.on('error', () => {
      clearTimeout(timer)
      resolve(null)
    })
    child.on('close', () => {
      clearTimeout(timer)
      resolve(text)
    })
  })
}

function antigravityCommand() {
  const own = path.join(os.homedir(), '.gemini', 'bin', process.platform === 'win32' ? 'agy.exe' : 'agy')
  return fs.existsSync(own) ? own : 'agy'
}

const APPS = [
  { app: 'claude', command: () => 'claude', parse: parseClaude },
  { app: 'opencode', command: () => 'opencode', parse: parseOpencode },
  { app: 'antigravity', command: antigravityCommand, parse: parseAntigravity },
]

/** What each app says, or nothing for an app that is missing or did not answer. */
export async function checkMcp(ask = run) {
  const apps = {}
  // One after the other, so that servers which allow a single instance do not trip over each other
  for (const { app, command, parse } of APPS) {
    // OpenCode can answer with an empty list the first time it is asked
    for (let attempt = 0; attempt < 2 && !apps[app]; attempt += 1) {
      const text = await ask(command(), ['mcp', 'list'])
      if (text === null) break
      const servers = parse(text)
      if (Object.keys(servers).length > 0) apps[app] = servers
    }
  }
  // Claude Code only says "failed" where OpenCode knows that the server is in use
  for (const [name, state] of Object.entries(apps.opencode ?? {})) {
    if (state === 'busy' && apps.claude?.[name] === 'failed') apps.claude[name] = 'busy'
  }
  return apps
}

/** Hands out the last result at once and refreshes it in the background when it has grown old. */
export function createMcpMonitor(check = checkMcp, now = Date.now) {
  let result = { checkedAt: null, apps: {} }
  let startedAt = -Infinity
  let running = false
  return function read() {
    if (!running && now() - startedAt >= CHECK_EVERY_MS) {
      running = true
      startedAt = now()
      check()
        .then((apps) => {
          if (Object.keys(apps).length > 0) result = { checkedAt: now(), apps }
        })
        .catch(() => {})
        .finally(() => {
          running = false
        })
    }
    return result
  }
}
