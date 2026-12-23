/**
 * Connects the coding agents on this computer to the office, or disconnects them:
 *   npm run connect            npm run connect -- --remove
 * Only touches entries that point at ~/.my_office/hook; everything else in the settings stays as it was.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { HOME_DIR } from './store.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const HOOK_FILES = ['routing.mjs', 'store.mjs', 'hook.mjs', 'opencode.mjs']

/** Stop and SessionEnd run in line so they still arrive when the app closes right after. */
const CLAUDE_EVENTS = {
  UserPromptSubmit: {}, PreToolUse: { matcher: '*' }, PermissionRequest: { matcher: '*' },
  PostToolUse: { matcher: '*' }, PostToolUseFailure: { matcher: '*' },
  Notification: { matcher: 'idle_prompt' }, SubagentStart: {}, SubagentStop: {},
  Stop: { inline: true }, StopFailure: { inline: true }, SessionEnd: { inline: true },
}

export function targets(home = os.homedir(), env = process.env) {
  const claudeDir = env.CLAUDE_CONFIG_DIR || path.join(home, '.claude')
  const opencodeDir = path.join(env.XDG_CONFIG_HOME || path.join(home, '.config'), 'opencode')
  const geminiDir = path.join(home, '.gemini')
  return [
    { app: 'Claude Code', dir: claudeDir, file: path.join(claudeDir, 'settings.json'), apply: claudeSettings },
    { app: 'OpenCode', dir: opencodeDir, file: path.join(opencodeDir, 'plugins', 'my_office_live.js'), plugin: true },
    { app: 'Antigravity', dir: geminiDir, file: path.join(geminiDir, 'config', 'hooks.json'), apply: antigravityHooks },
  ].filter((target) => fs.existsSync(target.dir))
}

/** settings with our hooks taken out and, unless removing, put back in */
export function claudeSettings(settings, hookDir, remove = false) {
  const script = path.join(hookDir, 'hook.mjs')
  const ours = (hook) => Array.isArray(hook?.args) && hook.args[0] === script
  const hooks = {}
  for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
    if (!Array.isArray(groups)) {
      hooks[event] = groups
      continue
    }
    const kept = groups.flatMap((group) => {
      if (!Array.isArray(group?.hooks) || !group.hooks.some(ours)) return [group]
      const rest = group.hooks.filter((hook) => !ours(hook))
      return rest.length > 0 ? [{ ...group, hooks: rest }] : []
    })
    if (kept.length > 0) hooks[event] = kept
  }
  if (!remove) {
    for (const [event, { matcher, inline }] of Object.entries(CLAUDE_EVENTS)) {
      const hook = { type: 'command', command: process.execPath, args: [script, 'claude'], timeout: 10, ...(inline ? {} : { async: true }) }
      hooks[event] = [...(hooks[event] ?? []), { ...(matcher ? { matcher } : {}), hooks: [hook] }]
    }
  }
  const { hooks: _old, ...rest } = settings
  return Object.keys(hooks).length > 0 ? { ...rest, hooks } : rest
}

export function antigravityHooks(config, hookDir, remove = false) {
  const { 'my-office-live': _old, ...rest } = config
  if (remove) return rest
  const script = path.join(hookDir, 'hook.mjs')
  // cmd.exe and sh both take the bare path; quotes only when a space needs them
  const handler = { type: 'command', command: `node ${/\s/.test(script) ? `"${script}"` : script} antigravity`, timeout: 10 }
  // No PreToolUse: that hook decides about permissions, and the office must not
  return {
    ...rest,
    'my-office-live': { PreInvocation: [handler], PostToolUse: [{ matcher: '*', hooks: [handler] }], Stop: [handler] },
  }
}

function skillOwners(agentsDir) {
  const owners = {}
  for (const name of fs.readdirSync(agentsDir).filter((n) => n.endsWith('.md'))) {
    const front = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(agentsDir, name), 'utf8'))?.[1] ?? ''
    const list = /^skills:\r?\n((?:[ \t]+- .*(?:\r?\n|$))+)/m.exec(front)?.[1] ?? ''
    for (const [, skill] of list.matchAll(/- +(\S+)/g)) owners[skill] ??= name.slice(0, -3)
  }
  return owners
}

/** Copies the hook out of the repository, so switching branches or moving it cannot break running agents. */
export function installHook(homeDir = HOME_DIR, agentsDir = path.join(HERE, '../../agents')) {
  const hookDir = path.join(homeDir, 'hook')
  fs.mkdirSync(hookDir, { recursive: true })
  for (const file of HOOK_FILES) fs.copyFileSync(path.join(HERE, file), path.join(hookDir, file))
  fs.writeFileSync(path.join(hookDir, 'skills.json'), JSON.stringify(skillOwners(agentsDir), null, 2))
  return hookDir
}

const opencodePlugin = (hookDir) => `// Dibuat oleh My Office (npm run connect). Hapus dengan: npm run connect -- --remove
export const MyOfficeLive = async (input) => {
  try {
    const live = await import(${JSON.stringify(pathToFileURL(path.join(hookDir, 'opencode.mjs')).href)})
    return await live.MyOfficeLive(input)
  } catch {
    return {}
  }
}
`

/** @returns {{ app: string, file: string, ok: boolean, error?: string }[]} */
export function connect({ remove = false, homeDir = HOME_DIR, list = targets() } = {}) {
  const hookDir = remove ? path.join(homeDir, 'hook') : installHook(homeDir)
  return list.map((target) => {
    const { app, file } = target
    try {
      if (target.plugin) {
        if (remove) fs.rmSync(file, { force: true })
        else {
          fs.mkdirSync(path.dirname(file), { recursive: true })
          fs.writeFileSync(file, opencodePlugin(hookDir))
        }
        return { app, file, ok: true }
      }
      const raw = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
      if (raw === null && remove) return { app, file, ok: true }
      const current = raw?.replace(/^\uFEFF/, '').trim() ? JSON.parse(raw.replace(/^\uFEFF/, '')) : {}
      if (!current || typeof current !== 'object' || Array.isArray(current)) throw new Error('isi file bukan objek JSON')
      const next = `${JSON.stringify(target.apply(current, hookDir, remove), null, 2)}\n`
      if (next === raw) return { app, file, ok: true }
      if (raw !== null && !fs.existsSync(`${file}.sebelum_my_office`)) fs.writeFileSync(`${file}.sebelum_my_office`, raw)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, next)
      return { app, file, ok: true }
    } catch (error) {
      return { app, file, ok: false, error: error.message }
    }
  })
}

export function printResults(results, remove = false) {
  if (results.length === 0) console.log('Tidak ada Claude Code, OpenCode, atau Antigravity di komputer ini.')
  for (const { app, file, ok, error } of results) {
    if (ok) console.log(`  ${remove ? 'Diputus' : 'Tersambung'}: ${app} (${file})`)
    else console.log(`  GAGAL: ${app}. ${file} tidak diubah: ${error}`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const remove = process.argv.includes('--remove')
  const results = connect({ remove })
  printResults(results, remove)
  if (results.some((r) => !r.ok)) process.exitCode = 1
}
