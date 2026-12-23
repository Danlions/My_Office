/** Turns session logs into what each office agent is doing right now. */
import { LEAD } from './routing.mjs'

const MINUTE = 60_000
/** No sign of life for this long means the session was closed or interrupted without telling us. */
export const THINKING_TTL_MS = 5 * MINUTE
export const TOOL_TTL_MS = 30 * MINUTE
export const WAITING_TTL_MS = 12 * 60 * MINUTE
export const ERROR_TTL_MS = 10 * MINUTE
export const DONE_TTL_MS = 20_000
/** A specialist whose last action is older than this sits ready while the session goes on. */
export const SPECIALIST_ACTIVE_MS = 60_000

/** Tools started together with the one that needs approval do not count as the answer. */
const ASK_SETTLE_MS = 2000

const APP_NAMES = { claude: 'Claude Code', opencode: 'OpenCode', antigravity: 'Antigravity' }
const PRIORITY = ['off', 'done', 'ready', 'error', 'working', 'waiting_approval']

/** Replays one session log. Every subagent is a run of its own next to the main one. */
export function replay(events) {
  const runs = new Map()
  for (const e of events) {
    const id = e.run ?? 'main'
    let run = runs.get(id)
    if (!run) {
      run = { main: id === 'main', owner: null, project: '', status: 'off', last: null, used: new Map(), tools: 0, asks: new Map(), t: e.t }
      runs.set(id, run)
    }
    if (e.owner) run.owner = e.owner
    if (e.project) run.project = e.project
    run.t = e.t

    if (e.kind === 'end') {
      runs.clear()
    } else if (e.kind === 'start') {
      Object.assign(run, { status: 'working', last: null, used: new Map(), tools: 0, asks: new Map() })
    } else if (e.kind === 'busy') {
      if (run.status !== 'working') Object.assign(run, { status: 'working', last: null, used: new Map(), tools: 0 })
    } else if (e.kind === 'tool' || e.kind === 'ask') {
      run.status = 'working'
      // A refused tool reports nothing back; the next action shows the question was answered
      for (const [key, askedAt] of run.asks) if (e.t - askedAt > ASK_SETTLE_MS) run.asks.delete(key)
      if (e.agent) {
        run.last = { agent: e.agent, act: e.act, target: e.target }
        run.used.set(e.agent, e.t)
      }
      if (e.kind === 'ask') run.asks.set(e.key, e.t)
      else run.tools += 1
    } else if (e.kind === 'toolEnd') {
      run.tools = Math.max(0, run.tools - 1)
      run.asks.delete(e.key)
      if (run.last) run.used.set(run.last.agent, e.t)
    } else if (e.kind === 'askEnd') {
      run.asks.delete(e.key)
    } else if (e.kind === 'stop' || e.kind === 'error' || e.kind === 'idle') {
      // A failed turn is often followed by a plain stop; it stays a failure
      if (e.kind === 'error') run.status = 'error'
      else if (e.kind === 'idle') run.status = run.status === 'working' ? 'off' : run.status
      else if (run.status === 'working') run.status = 'done'
      run.tools = 0
      run.asks.clear()
    }
  }
  return [...runs.values()]
}

function statusNow(run, now) {
  const age = now - run.t
  if (run.status === 'working') {
    if (run.asks.size > 0) return age < WAITING_TTL_MS ? 'waiting_approval' : 'off'
    return age < (run.tools > 0 ? TOOL_TTL_MS : THINKING_TTL_MS) ? 'working' : 'off'
  }
  if (run.status === 'error') return age < ERROR_TTL_MS ? 'error' : 'off'
  if (run.status === 'done') return age < DONE_TTL_MS ? 'done' : 'off'
  return 'off'
}

export function liveSnapshot(sessions, now = Date.now()) {
  const agents = {}
  const tasks = []
  let finishedToday = 0
  const midnight = new Date(now).setHours(0, 0, 0, 0)

  const show = (agentId, state) => {
    const current = agents[agentId]
    if (!current || PRIORITY.indexOf(state.status) > PRIORITY.indexOf(current.status)) agents[agentId] = state
  }

  for (const { app, events } of sessions) {
    finishedToday += events.filter((e) => e.kind === 'stop' && !e.run && e.t >= midnight).length
    for (const run of replay(events)) {
      const status = statusNow(run, now)
      if (status === 'off') continue
      const base = { app: APP_NAMES[app] ?? app, project: run.project }
      const lead = run.owner ?? LEAD
      const action = run.last ?? { agent: lead, act: 'think' }
      const actor = run.owner ?? action.agent
      if (run.main) tasks.push({ ...base, status, act: action.act, target: action.target })

      if (run.owner) {
        show(run.owner, { ...base, status, act: action.act, target: action.target })
        continue
      }
      for (const [agentId, usedAt] of run.used) {
        if (agentId === lead) continue
        const busy = agentId === actor && (run.tools > 0 || now - usedAt < SPECIALIST_ACTIVE_MS)
        // An approval or an error belongs to whoever was acting; the others are just part of the team
        const own = status === 'done' ? 'done' : agentId === actor && status !== 'working' ? status : busy ? 'working' : 'ready'
        show(agentId, { ...base, status: own, act: action.act, target: agentId === actor ? action.target : undefined })
      }
      const leads = actor === lead
      show(lead, {
        ...base,
        status: leads || status === 'done' ? status : 'working',
        act: leads ? action.act : 'lead',
        target: leads ? action.target : undefined,
      })
    }
  }
  return { agents, tasks, finishedToday }
}
