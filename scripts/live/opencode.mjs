/** OpenCode plugin: takes the same notes as hook.mjs. It never changes what OpenCode does. */
import { agentForSubagent, routeTool } from './routing.mjs'
import { loadSkillOwners, projectName } from './hook.mjs'
import { appendEvent } from './store.mjs'

export const MyOfficeLive = async ({ directory }) => {
  const owners = loadSkillOwners()
  /** child session -> its parent */
  const parents = new Map()
  const agentOf = new Map()
  const lastTool = new Map()

  const note = (sessionID, event) => {
    try {
      if (!sessionID) return
      let root = sessionID
      while (parents.has(root)) root = parents.get(root)
      const owner = agentForSubagent(agentOf.get(sessionID))
      appendEvent('opencode', root, {
        project: projectName(directory),
        ...(root !== sessionID ? { run: sessionID } : {}),
        // The built-in primary agents (build, plan) are the lead, not a specialist
        ...(owner && (root !== sessionID || /^\d\d-/.test(agentOf.get(sessionID))) ? { owner } : {}),
        ...event,
      })
    } catch {
      // The office is decoration: it must never disturb the real work
    }
  }

  return {
    event: async ({ event }) => {
      const p = event?.properties ?? {}
      switch (event?.type) {
        case 'session.created':
          if (p.info?.parentID) parents.set(p.info.id, p.info.parentID)
          break
        case 'session.status':
          if (p.status?.type === 'busy') note(p.sessionID, { kind: 'busy' })
          break
        case 'session.idle':
          note(p.sessionID, { kind: 'stop' })
          break
        case 'session.error':
          note(p.sessionID, { kind: p.error?.name === 'MessageAbortedError' ? 'idle' : 'error' })
          break
        case 'permission.asked':
        case 'question.asked':
          note(p.sessionID, { kind: 'ask', key: p.id, ...lastTool.get(p.sessionID) })
          break
        case 'permission.replied':
        case 'question.replied':
        case 'question.rejected':
          note(p.sessionID, { kind: 'askEnd', key: p.requestID })
          break
        case 'session.deleted':
          if (!parents.has(p.sessionID ?? p.info?.id)) note(p.sessionID ?? p.info?.id, { kind: 'end' })
          break
      }
    },
    'chat.message': async (input) => {
      if (input.agent) agentOf.set(input.sessionID, input.agent)
      note(input.sessionID, { kind: 'start' })
    },
    'tool.execute.before': async (input, output) => {
      const route = routeTool(input.tool, output?.args, owners)
      lastTool.set(input.sessionID, route)
      note(input.sessionID, { kind: 'tool', key: input.callID, ...route })
    },
    'tool.execute.after': async (input) => note(input.sessionID, { kind: 'toolEnd', key: input.callID }),
  }
}
