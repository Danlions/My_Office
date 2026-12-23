// @vitest-environment node
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const PORT = 41790 + Math.floor(Math.random() * 1000)
const APP_ORIGIN = 'https://my-office.danlion.workers.dev'
let root
let bridge

function request({ method = 'GET', url = '/api/health', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: PORT, method, path: url, headers }, (res) => {
      res.resume()
      res.on('end', () => resolve(res))
    })
    req.on('error', reject)
    req.end(body)
  })
}

const task = JSON.stringify({ agentId: '02-software-web', folderName: 'demo', prompt: 'halo' })
const inboxFiles = () => {
  const inbox = path.join(root, 'demo', '_bridge_inbox')
  return fs.existsSync(inbox) ? fs.readdirSync(inbox) : []
}

beforeAll(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'my-office-bridge-'))
  fs.mkdirSync(path.join(root, 'demo'))
  fs.mkdirSync(path.join(root, 'live'))
  fs.writeFileSync(path.join(root, 'live', 'claude-a.jsonl'), `${JSON.stringify({ t: Date.now(), kind: 'start', project: 'demo' })}\n`)
  bridge = spawn(process.execPath, [path.resolve('scripts/local-bridge.mjs')], {
    env: { ...process.env, MY_OFFICE_BRIDGE_PORT: String(PORT), MY_OFFICE_PROJECTS_ROOT: root, MY_OFFICE_HOME: root },
  })
  await new Promise((resolve, reject) => {
    bridge.stdout.once('data', resolve)
    bridge.once('exit', () => reject(new Error('bridge exited early')))
  })
})

afterAll(() => {
  bridge?.kill()
  fs.rmSync(root, { recursive: true, force: true })
})

describe('Local Bridge', () => {
  it('menolak situs asing tanpa menulis file apa pun', async () => {
    const foreign = { Origin: 'https://evil.example', 'Content-Type': 'text/plain' }
    expect((await request({ method: 'POST', url: '/api/tasks', headers: foreign, body: task })).statusCode).toBe(403)
    expect((await request({ headers: { Host: `evil.example:${PORT}` } })).statusCode).toBe(403)
    expect(
      (await request({ method: 'POST', url: '/api/tasks', headers: { 'Content-Type': 'text/plain' }, body: task })).statusCode,
    ).toBe(415)
    expect(inboxFiles()).toEqual([])
  })

  it('menerima aplikasi My_Office dan menyimpan brief', async () => {
    const health = await request({ headers: { Origin: APP_ORIGIN } })
    expect(health.statusCode).toBe(200)
    expect(health.headers['access-control-allow-origin']).toBe(APP_ORIGIN)

    const headers = { Origin: APP_ORIGIN, 'Content-Type': 'application/json' }
    expect((await request({ method: 'POST', url: '/api/tasks', headers, body: task })).statusCode).toBe(201)
    expect(inboxFiles()).toHaveLength(1)
  })
})

describe('Status live', () => {
  it('hanya bisa dibaca aplikasi My_Office', async () => {
    expect((await request({ url: '/api/live', headers: { Origin: 'https://evil.example' } })).statusCode).toBe(403)
    const data = await (await fetch(`http://127.0.0.1:${PORT}/api/live`)).json()
    expect(data.agents['00-orchestrator']).toMatchObject({ status: 'working', project: 'demo', app: 'Claude Code' })
  })

  it('tidak menyajikan file di luar dist', async () => {
    for (const url of ['/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/%', '/%00.js']) {
      expect((await request({ url })).statusCode, url).toBe(404)
    }
  })
})

describe('Content-Security-Policy', () => {
  it('mengizinkan bridge di ketiga konfigurasi deploy', () => {
    const allowed = "connect-src 'self' http://127.0.0.1:4179"
    for (const file of ['vite.config.ts', 'vercel.json', 'public/_headers']) {
      expect(fs.readFileSync(file, 'utf8'), file).toContain(allowed)
    }
  })
})
