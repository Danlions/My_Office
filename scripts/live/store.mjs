/** Append-only event logs of real agent sessions, one file per session, in ~/.my_office/live. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const HOME_DIR = process.env.MY_OFFICE_HOME || path.join(os.homedir(), '.my_office')
export const LIVE_DIR = path.join(HOME_DIR, 'live')
const KEEP_MS = 3 * 24 * 60 * 60 * 1000

/** Appending one short line is atomic enough for hooks that run at the same time. */
export function appendEvent(app, sessionId, event, dir = LIVE_DIR) {
  const id = String(sessionId ?? '').replace(/[^\w-]/g, '').slice(0, 80)
  if (!id) return
  fs.mkdirSync(dir, { recursive: true })
  fs.appendFileSync(path.join(dir, `${app}-${id}.jsonl`), `${JSON.stringify({ t: Date.now(), ...event })}\n`)
  if (event.kind === 'start') pruneLogs(dir)
}

function pruneLogs(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.jsonl')) continue
    const file = path.join(dir, name)
    try {
      if (Date.now() - fs.statSync(file).mtimeMs > KEEP_MS) fs.unlinkSync(file)
    } catch {
      // Another hook removed it first
    }
  }
}

const cache = new Map()

/** @returns {{ app: string, events: object[] }[]} every session log, re-read only when it changed */
export function readSessions(dir = LIVE_DIR) {
  let names
  try {
    names = fs.readdirSync(dir)
  } catch {
    return []
  }
  const sessions = []
  for (const name of names) {
    const app = /^([a-z]+)-.+\.jsonl$/.exec(name)?.[1]
    if (!app) continue
    const file = path.join(dir, name)
    try {
      const { mtimeMs, size } = fs.statSync(file)
      let entry = cache.get(file)
      if (!entry || entry.mtimeMs !== mtimeMs || entry.size !== size) {
        const events = fs.readFileSync(file, 'utf8').split('\n').flatMap((line) => {
          try {
            const event = JSON.parse(line)
            return event && typeof event.t === 'number' ? [event] : []
          } catch {
            return [] // Empty or half-written line
          }
        })
        entry = { mtimeMs, size, session: { app, events: events.sort((a, b) => a.t - b.t) } }
        cache.set(file, entry)
      }
      sessions.push(entry.session)
    } catch {
      cache.delete(file)
    }
  }
  return sessions
}
