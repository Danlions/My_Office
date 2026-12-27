/**
 * Which office agent stands for a piece of real work, and a short description of it that is safe to show.
 * Never returns prompts, shell commands, URLs or folder paths: at most the name of the file being touched.
 */
export const LEAD = '00-orchestrator'
export const OFFICE_AGENT_IDS = [
  LEAD, '01-iot-mekatronika', '02-software-web', '03-ui-ux', '04-dokumen', '05-3d-animasi', '06-video-motion',
  '07-konten-edukasi-motivasi', '08-researcher-rekomendasi', '09-file-manager', '10-release', '11-security', '12-supervisor',
  '13-audio-voice', '14-backend-bahasa', '15-openmotion-game', '16-riset-akademik', '17-windows-ops', '18-minecraft-studio',
]
const [, IOT, WEB, UX, DOCS, ANIM, VIDEO, CONTENT, RESEARCH, FILES, RELEASE, SECURITY, SUPERVISOR, AUDIO, BACKEND, GAME, ACADEMIC, WINDOWS, MINECRAFT] = OFFICE_AGENT_IDS

const SUBAGENT_KEYWORDS = [
  [/minecraft|blockbench/, MINECRAFT],
  [/openmotion|opengame|\bgames?\b/, GAME],
  [/academic|akademik|literature|pubmed/, ACADEMIC],
  [/secur|pentest|audit/, SECURITY],
  [/review|test|verif|qa\b|supervis/, SUPERVISOR],
  [/explor|research|search|scout|fetch|guide|riset/, RESEARCH],
  [/ui-?ux|design|a11y/, UX],
  [/audio|voice|suara|sound|speech/, AUDIO],
  [/video|remotion|motion/, VIDEO],
  [/3d|blender|three/, ANIM],
  [/iot|firmware|embedded/, IOT],
  [/deploy|release|ci-?cd/, RELEASE],
  [/docs?\b|dokumen|writer/, DOCS],
  [/konten|content|copywrit/, CONTENT],
  [/windows/, WINDOWS],
  [/back-?end|golang|fastapi|database/, BACKEND],
  [/front-?end|web|develop|code|build|react|typescript/, WEB],
  [/^plan/, LEAD],
]

/** The office agent a subagent (or a named primary agent) plays, or null when its name says nothing. */
export function agentForSubagent(type) {
  const name = String(type ?? '').toLowerCase().split(':').pop().trim()
  if (!name) return null
  const exact = OFFICE_AGENT_IDS.find((id) => id === name || id.slice(3) === name)
  return exact ?? SUBAGENT_KEYWORDS.find(([pattern]) => pattern.test(name))?.[1] ?? null
}

const FILE_RULES = [
  [/\.(test|spec)\.\w+$/, SUPERVISOR],
  [/(^|\/)(\.github\/|dockerfile$|wrangler\.|vercel\.json$)/, RELEASE],
  [/\.(ino|cpp|cc|c|h|hpp)$|platformio\.ini$/, IOT],
  [/\.(go|py|java|kt|cs|php|rs|sql)$/, BACKEND],
  [/\.(bbmodel|mcfunction|mcmeta|mcworld|schem)$/, MINECRAFT],
  [/\.(mp3|wav|ogg|flac|m4a)$/, AUDIO],
  [/\.(css|scss|less|svg|fig)$/, UX],
  [/\.(glb|gltf|blend|obj|fbx|stl|glsl)$|(^|\/)[^/]*(3d|three)[^/]*\/[^/]+$/, ANIM],
  [/\.(mp4|mov|webm|srt|vtt)$|(^|\/)(remotion|video)[^/]*\//, VIDEO],
  [/\.(md|mdx|docx?|pptx?|xlsx?|pdf|txt)$/, DOCS],
  [/\.\w+$/, WEB],
]

const COMMAND_RULES = [
  [/\bgit\s+(commit|push|tag|merge)\b|\bgh\s+(pr|release)\b|\b(wrangler|vercel|netlify)\b.*\b(deploy|--prod)\b|\bnpm\s+publish\b/, RELEASE, 'release'],
  [/\b(npm|pnpm|yarn)\s+audit\b|\b(gitleaks|semgrep|trivy)\b/, SECURITY, 'audit'],
  [/\b(vitest|jest|pytest|playwright|eslint|tsc)\b|\b(npm|pnpm|yarn|bun|cargo|go)\s+(run\s+)?(test|lint)\b/, SUPERVISOR, 'test'],
  [/\b(ffmpeg|remotion|hyperframes)\b/, VIDEO, 'render'],
  [/\bblender\b/, ANIM, 'render'],
  [/\b(winget|choco|scoop|sc\.exe|get-service|get-appxpackage)\b/, WINDOWS, 'tidy'],
  [/\b(docker|psql|uvicorn)\b|\bgo\s+(build|run)\b/, BACKEND, 'build'],
  [/\b(platformio|pio|arduino-cli|esptool(\.py)?|idf\.py)\b/, IOT, 'flash'],
  [/\b(npm|pnpm|yarn|bun)\s+(run\s+)?(build|dev|start|install|ci|add)\b|\bvite\b/, WEB, 'build'],
  [/^\s*(mv|cp|mkdir|move|copy|move-item|copy-item|new-item)\b/, FILES, 'tidy'],
]

const MCP_RULES = [
  [/canva/, CONTENT],
  [/figma|figcraft/, UX],
  [/blockbench|bbmodel/, MINECRAFT],
  [/openmotion|opendesign/, GAME],
  [/elevenlabs|soundcraft/, AUDIO],
  [/github/, RELEASE],
  [/cadcraft/, IOT],
  [/context7/, WEB],
  [/supabase|vercel|cloudflare/, WEB],
  [/blender|meshy|sculta|jolteon|bonedry|hullyeah/, ANIM],
  [/playwright|chrome|browser/, SUPERVISOR],
  [/google|gdrive|docs|notion|deckcraft|pdfcraft|gridcraft/, DOCS],
  [/hyperframes|motion|filmcraft/, VIDEO],
  [/browse/, RESEARCH],
]

const EDIT = /^(edit|multiedit|write|notebookedit|patch|apply_patch|edit_file|write_file|write_to_file|(multi_)?replace_file_content)$/
const READ = /^(read|grep|glob|ls|list|lsp|read_file|view_file\w*|list_dir|grep_search|find_by_name|codebase_search)$/
const WEB_TOOLS = /^(websearch|webfetch|search_web|read_url_content|codesearch)$/
const SHELL = /^(bash|powershell|shell|run_command)$/

function pathOf(input) {
  const value =
    input.file_path ?? input.filePath ?? input.notebook_path ?? input.TargetFile ?? input.AbsolutePath ?? input.path
  return typeof value === 'string' ? value.replaceAll('\\', '/') : ''
}

/**
 * @param {string} tool tool name as the coding app reports it
 * @param {Record<string, unknown>} input tool arguments
 * @param {Record<string, string>} skillOwners skill id -> office agent id
 * @returns {{ agent: string, act: string, target?: string }} agent is LEAD when no specialist fits
 */
export function routeTool(tool, input = {}, skillOwners = {}) {
  const name = String(tool ?? '').toLowerCase()
  const args = input && typeof input === 'object' ? input : {}
  if (EDIT.test(name)) {
    const file = pathOf(args)
    const agent = FILE_RULES.find(([pattern]) => pattern.test(file.toLowerCase()))?.[1] ?? WEB
    return { agent, act: 'edit', target: file.split('/').pop().slice(0, 60) }
  }
  if (READ.test(name)) return { agent: LEAD, act: 'read', target: pathOf(args).split('/').pop().slice(0, 60) }
  if (WEB_TOOLS.test(name)) return { agent: RESEARCH, act: 'search' }
  if (SHELL.test(name)) {
    const command = String(args.command ?? args.CommandLine ?? '').toLowerCase()
    const rule = COMMAND_RULES.find(([pattern]) => pattern.test(command))
    return rule ? { agent: rule[1], act: rule[2] } : { agent: LEAD, act: 'command' }
  }
  if (name === 'skill') {
    const skill = String(args.skill ?? args.name ?? '').split(':').pop()
    const agent = OFFICE_AGENT_IDS.includes(skill) ? skill : Object.hasOwn(skillOwners, skill) ? skillOwners[skill] : LEAD
    return { agent, act: 'skill', target: skill.slice(0, 60) }
  }
  if (name === 'task' || name === 'agent') return { agent: LEAD, act: 'delegate' }
  if (name.startsWith('mcp__') || name.includes('_')) {
    const agent = MCP_RULES.find(([pattern]) => pattern.test(name))?.[1]
    if (agent) return { agent, act: 'tool' }
  }
  return { agent: LEAD, act: 'think' }
}
