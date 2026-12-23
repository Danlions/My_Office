/**
 * Hook for Claude Code and Antigravity: `node hook.mjs <claude|antigravity>` with the event as JSON on stdin.
 * It only takes notes. It never blocks or approves anything, and always exits 0.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { agentForSubagent, routeTool } from './routing.mjs'
import { appendEvent } from './store.mjs'

export function loadSkillOwners() {
  try {
    return JSON.parse(fs.readFileSync(new URL('./skills.json', import.meta.url), 'utf8'))
  } catch {
    return {}
  }
}

/** Folder name only, from Windows or POSIX paths */
export const projectName = (dir) => String(dir ?? '').split(/[\\/]/).filter(Boolean).pop()?.slice(0, 60) ?? ''

export function claudeEvent(input, skillOwners = {}) {
  const base = {
    project: projectName(input.cwd),
    ...(input.agent_id ? { run: input.agent_id } : {}),
    ...(agentForSubagent(input.agent_type) ? { owner: agentForSubagent(input.agent_type) } : {}),
  }
  const tool = () => ({ key: input.tool_name, ...routeTool(input.tool_name, input.tool_input, skillOwners) })
  switch (input.hook_event_name) {
    case 'UserPromptSubmit':
    case 'SubagentStart':
      return { ...base, kind: 'start' }
    case 'PreToolUse':
      // These two tools are the agent waiting for the person
      return { ...base, kind: /^(AskUserQuestion|ExitPlanMode)$/.test(input.tool_name) ? 'ask' : 'tool', ...tool() }
    case 'PermissionRequest':
      return { ...base, kind: 'ask', ...tool() }
    case 'PostToolUse':
    case 'PostToolUseFailure':
      return { ...base, kind: 'toolEnd', key: input.tool_name }
    case 'Notification':
      return input.notification_type === 'idle_prompt' ? { ...base, kind: 'idle' } : null
    case 'Stop':
    case 'SubagentStop':
      return { ...base, kind: 'stop' }
    case 'StopFailure':
      return { ...base, kind: 'error' }
    case 'SessionEnd':
      return { ...base, kind: 'end' }
    default:
      return null
  }
}

export function antigravityEvent(input, skillOwners = {}) {
  const sub = input.rootConversationId && input.rootConversationId !== input.conversationId
  const base = {
    project: projectName(input.workspacePaths?.[0] ?? input.cwd),
    ...(sub ? { run: input.conversationId } : {}),
  }
  switch (input.hookEventName) {
    case 'PreInvocation':
      return { ...base, kind: 'busy' }
    case 'PostToolUse': {
      const { name, args } = input.toolCall ?? {}
      return { ...base, kind: 'tool', instant: true, key: name, ...routeTool(name, args, skillOwners) }
    }
    case 'Stop':
      if (input.terminationReason === 'USER_CANCELED') return { ...base, kind: 'idle' }
      return { ...base, kind: input.terminationReason === 'ERROR' ? 'error' : 'stop' }
    default:
      return null
  }
}

function main() {
  const app = process.argv[2]
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, ''))
    const owners = loadSkillOwners()
    if (app === 'claude') {
      const event = claudeEvent(input, owners)
      if (event) appendEvent('claude', input.session_id, event)
    } else if (app === 'antigravity') {
      const event = antigravityEvent(input, owners)
      const session = input.rootConversationId || input.conversationId
      if (event) appendEvent('antigravity', session, event)
      // Reported after the tool has run, so it is over at once
      if (event?.instant) appendEvent('antigravity', session, { run: event.run, kind: 'toolEnd', key: event.key })
    }
  } catch {
    // The office is decoration: it must never disturb the real work
  }
  if (app === 'antigravity') process.stdout.write('{}')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
