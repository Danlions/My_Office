/**
 * My_Office Optional Local Bridge Server (Zero Dependencies)
 * Run locally with: npm run bridge
 *
 * Security invariants:
 * - Binds strictly to 127.0.0.1 (never 0.0.0.0)
 * - Strict CORS allowlist (localhost / 127.0.0.1 / my-office.danlion.workers.dev)
 * - Strict path traversal guard confined inside PROJECTS_ROOT
 * - Writes auditable task brief markdown files (never executes arbitrary shell commands)
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const HOST = '127.0.0.1'
const PORT = Number(process.env.MY_OFFICE_BRIDGE_PORT || 4179)
const PROJECTS_ROOT = path.resolve(process.env.MY_OFFICE_PROJECTS_ROOT || path.dirname(process.cwd()))

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://my-office.danlion.workers.dev',
])

const tasks = []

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

const server = http.createServer((req, res) => {
  const origin = req.headers.origin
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

  if (req.method === 'POST' && req.url === '/api/tasks') {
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

  sendJson(res, 404, { ok: false, error: 'Not found' }, origin)
})

server.listen(PORT, HOST, () => {
  console.log(`[My_Office Bridge] Running on http://${HOST}:${PORT}`)
  console.log(`[My_Office Bridge] Projects root: ${PROJECTS_ROOT}`)
})
