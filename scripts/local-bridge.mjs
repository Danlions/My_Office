/**
 * My_Office Optional Local Bridge Server (Zero Dependencies)
 * Run locally with: npm run bridge
 *
 * Security invariants:
 * - Binds strictly to 127.0.0.1 (never 0.0.0.0)
 * - Requests from origins or hosts outside the allowlist are refused with 403 (localhost / 127.0.0.1 / my-office.danlion.workers.dev)
 * - Strict path traversal guard confined inside PROJECTS_ROOT
 * - Reports live agent status read-only from ~/.my_office/live (see scripts/live)
 * - Reports which MCP servers connect: names and states only (see scripts/live/mcp.mjs)
 * - Serves the built app from dist, so the live office opens at http://127.0.0.1:4179
 * - Writes auditable task brief markdown files (the only commands it runs are the fixed `mcp list` of each coding app)
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMcpMonitor } from './live/mcp.mjs'
import { liveSnapshot } from './live/state.mjs'
import { readSessions } from './live/store.mjs'

const HOST = '127.0.0.1'
const PORT = Number(process.env.MY_OFFICE_BRIDGE_PORT || 4179)
const PROJECTS_ROOT = path.resolve(process.env.MY_OFFICE_PROJECTS_ROOT || path.dirname(process.cwd()))

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')

const ALLOWED_ORIGINS = new Set([
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://my-office.danlion.workers.dev',
])

// Reject other Host values so a DNS-rebinding page cannot pose as the bridge's own origin
const ALLOWED_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`])

const tasks = []
const readMcp = createMcpMonitor()

function listProjectFolders() {
  try {
    const entries = fs.readdirSync(PROJECTS_ROOT, { withFileTypes: true })
    return entries
      .filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules')
      .slice(0, 40)
      .map((e) => ({
        name: e.name,
        path: path.join(PROJECTS_ROOT, e.name),
      }))
  } catch {
    return []
  }
}

function sendJson(res, statusCode, body, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  }
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type'
  }
  res.writeHead(statusCode, headers)
  res.end(JSON.stringify(body))
}

function isSafeSubPath(root, target) {
  const rel = path.relative(root, target)
  return Boolean(rel && !rel.startsWith('..') && !path.isAbsolute(rel))
}

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
}

/** Sends a file of the built app. @returns false when there is none */
function sendAppFile(res, url) {
  let file
  let found = false
  try {
    const pathname = decodeURIComponent(url.split('?')[0])
    file = path.resolve(DIST, `.${pathname === '/' ? '/index.html' : pathname}`)
    found = isSafeSubPath(DIST, file) && fs.statSync(file).isFile()
  } catch {
    // Malformed address or no such file
    return false
  }
  const type = CONTENT_TYPES[path.extname(file)]
  if (!type || !found) return false
  res.writeHead(200, {
    'Content-Type': type,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'no-referrer',
  })
  fs.createReadStream(file).pipe(res)
  return true
}

export const server = http.createServer((req, res) => {
  const origin = req.headers.origin
  // CORS headers alone only hide the response; the request itself must be refused too
  if (!ALLOWED_HOSTS.has(req.headers.host) || (origin && !ALLOWED_ORIGINS.has(origin))) {
    req.resume()
    sendJson(res, 403, { ok: false, error: 'Origin not allowed' }, origin)
    return
  }
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {}, origin)
    return
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    sendJson(res, 200, { ok: true, rootDir: PROJECTS_ROOT, folders: listProjectFolders() }, origin)
    return
  }

  if (req.method === 'GET' && req.url === '/api/tasks') {
    sendJson(res, 200, { ok: true, tasks }, origin)
    return
  }

  if (req.method === 'GET' && req.url === '/api/live') {
    sendJson(res, 200, { ok: true, ...liveSnapshot(readSessions()) }, origin)
    return
  }

  if (req.method === 'GET' && req.url === '/api/mcp') {
    sendJson(res, 200, { ok: true, ...readMcp() }, origin)
    return
  }

  if (req.method === 'POST' && req.url === '/api/tasks') {
    if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
      req.resume()
      sendJson(res, 415, { ok: false, error: 'Content-Type must be application/json' }, origin)
      return
    }
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 16384) {
        req.destroy()
      }
    })
    req.on('end', () => {
      try {
        const parsed = JSON.parse(raw || '{}')
        const agentId = String(parsed.agentId || '').trim()
        const folderName = String(parsed.folderName || '').trim()
        const prompt = String(parsed.prompt || '').trim()

        if (!/^[a-z0-9-]{2,48}$/.test(agentId)) {
          sendJson(res, 400, { ok: false, error: 'Invalid agentId' }, origin)
          return
        }
        if (!folderName || folderName.includes('..') || /[<>:"|?*\\/]/.test(folderName)) {
          sendJson(res, 400, { ok: false, error: 'Invalid folderName' }, origin)
          return
        }
        if (!prompt || prompt.length > 4000) {
          sendJson(res, 400, { ok: false, error: 'Prompt must be 1..4000 chars' }, origin)
          return
        }

        const targetFolder = path.resolve(PROJECTS_ROOT, folderName)
        if (!isSafeSubPath(PROJECTS_ROOT, targetFolder) || !fs.existsSync(targetFolder)) {
          sendJson(res, 404, { ok: false, error: 'Target folder not found inside root' }, origin)
          return
        }

        const inboxDir = path.join(targetFolder, '_bridge_inbox')
        fs.mkdirSync(inboxDir, { recursive: true })
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        const fileName = `${stamp}_${agentId}.md`
        const fullPath = path.join(inboxDir, fileName)
        const content = [
          `# Task Brief untuk ${agentId}`,
          '',
          `- **Waktu**: ${new Date().toISOString()}`,
          `- **Folder Proyek**: ${targetFolder}`,
          `- **Agent Tujuan**: \`${agentId}\``,
          '',
          '## Prompt',
          prompt,
          '',
        ].join('\n')

        fs.writeFileSync(fullPath, content, 'utf8')
        const record = {
          id: `${stamp}-${agentId}`,
          agentId,
          folderName,
          briefFile: fullPath,
          createdAt: new Date().toISOString(),
        }
        tasks.unshift(record)
        sendJson(res, 201, { ok: true, briefFile: fullPath, task: record }, origin)
      } catch {
        sendJson(res, 400, { ok: false, error: 'Invalid JSON payload' }, origin)
      }
    })
    return
  }

  if (req.method === 'GET' && !req.url.startsWith('/api/') && sendAppFile(res, req.url)) return

  sendJson(res, 404, { ok: false, error: 'Not found' }, origin)
})

server.listen(PORT, HOST, () => {
  console.log(`[My_Office Bridge] Running on http://${HOST}:${PORT}`)
  console.log(`[My_Office Bridge] Projects root: ${PROJECTS_ROOT}`)
})
