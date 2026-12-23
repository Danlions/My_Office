export interface ProjectFolder {
  id: string
  name: string
  path: string
  source: 'preset' | 'local' | 'custom'
}

export interface TaskChatMessage {
  id: string
  role: 'user' | 'agent'
  text: string
  at: string
}

export interface AgentTaskSession {
  id: string
  agentId: string
  folderId: string
  folderName: string
  prompt: string
  /** 'saved': the brief is a file on disk; nothing runs until a coding agent picks it up */
  status: 'running' | 'waiting_approval' | 'done' | 'saved'
  dispatchedVia: 'simulation' | 'local-bridge'
  briefFile?: string
  createdAt: string
  messages: TaskChatMessage[]
}

export interface BridgeHealthResult {
  connected: boolean
  rootDir?: string
  folders?: ProjectFolder[]
}

export const DEFAULT_BRIDGE_URL = 'http://127.0.0.1:4179'

export const PRESET_PROJECT_FOLDERS: readonly ProjectFolder[] = [
  { id: 'my-office', name: 'My_Office', path: 'd:/Project/My_Office', source: 'preset' },
  { id: 'konten-instagram', name: 'konten_instagram', path: 'd:/Project/konten_instagram', source: 'preset' },
  { id: 'iot-esp32', name: 'iot_esp32_lora', path: 'd:/Project/iot_esp32_lora', source: 'preset' },
  { id: 'landing-page', name: 'landing_page', path: 'd:/Project/landing_page', source: 'preset' },
]

export function isAllowedLocalBridgeUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost')
    )
  } catch {
    return false
  }
}

export function sanitizeFolderName(raw: string): string {
  return raw
    .trim()
    .replace(/[<>:"|?*\\]/g, '')
    .replace(/\.\./g, '')
    .slice(0, 64)
}

export async function checkLocalBridgeHealth(
  bridgeUrl = DEFAULT_BRIDGE_URL,
  timeoutMs = 900,
): Promise<BridgeHealthResult> {
  if (!isAllowedLocalBridgeUrl(bridgeUrl) || typeof fetch !== 'function') {
    return { connected: false }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${bridgeUrl}/api/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return { connected: false }
    const data = (await res.json()) as {
      ok?: boolean
      rootDir?: string
      folders?: { name: string; path: string }[]
    }
    if (!data.ok) return { connected: false }
    const folders: ProjectFolder[] = Array.isArray(data.folders)
      ? data.folders.map((f) => ({
          id: f.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
          name: f.name,
          path: f.path,
          source: 'local' as const,
        }))
      : []
    return { connected: true, rootDir: data.rootDir, folders }
  } catch {
    return { connected: false }
  } finally {
    clearTimeout(timer)
  }
}

export async function dispatchTaskToLocalBridge(
  payload: { agentId: string; folderName: string; prompt: string },
  bridgeUrl = DEFAULT_BRIDGE_URL,
): Promise<{ ok: boolean; briefFile?: string; error?: string }> {
  if (!isAllowedLocalBridgeUrl(bridgeUrl) || typeof fetch !== 'function') {
    return { ok: false, error: 'Invalid bridge URL' }
  }
  try {
    const res = await fetch(`${bridgeUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = (await res.json()) as { ok?: boolean; briefFile?: string; error?: string }
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error ?? `HTTP ${res.status}` }
    }
    return { ok: true, briefFile: data.briefFile }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' }
  }
}
