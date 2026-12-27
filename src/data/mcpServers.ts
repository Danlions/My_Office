import type { DeskPosition, McpApp, McpHealthStatus, McpServerNode } from '../domain/types'

/** Slim racks in three rows facing the door and the camera: 8, 8 and 7 */
const RACKS_PER_ROW = 8
export const MCP_RACK = { width: 0.6, depth: 0.74, pitch: 0.66 } as const
const rackAt = (index: number): DeskPosition => ({
  x: 11.2 + (index % RACKS_PER_ROW) * MCP_RACK.pitch,
  z: -10.7 + Math.floor(index / RACKS_PER_ROW) * 1.8,
})

interface McpEntry {
  name: string
  category: string
  summary: string
  apps?: readonly McpApp[]
  /** Agents whose own spec file names this server */
  inSpec?: readonly string[]
  /** Agents this office pairs with the server by the kind of work; the spec files do not say so */
  paired?: readonly string[]
}

const EVERYWHERE: readonly McpApp[] = [{ name: 'Claude Code' }, { name: 'OpenCode' }, { name: 'agy' }]

/**
 * MCP servers installed on Iky's computer, read on 2026-12-27: names and apps only, no settings and no keys.
 * Whether they connect was not checked, and descriptions that rest on the name alone say so.
 */
const ENTRIES: readonly McpEntry[] = [
  {
    name: 'bbmodel',
    category: 'Model 3D',
    summary: 'Membaca, membuat, dan mengekspor file model Blockbench (.bbmodel).',
    paired: ['05-3d-animasi', '18-minecraft-studio'],
  },
  {
    name: 'blender',
    category: 'Model 3D',
    summary: 'Menghubungkan agen ke Blender: scene, objek, dan render.',
    inSpec: ['05-3d-animasi', '18-minecraft-studio'],
  },
  {
    name: 'blockbench',
    category: 'Model 3D',
    summary: 'Menghubungkan agen ke aplikasi Blockbench untuk model balok dan skin.',
    inSpec: ['05-3d-animasi', '18-minecraft-studio'],
  },
  {
    name: 'bonedry',
    category: 'Model 3D',
    summary: 'Rig, animasi, dan simulasi rakitan mekanis, robot, serta karakter.',
    inSpec: ['05-3d-animasi'],
  },
  {
    name: 'browse',
    category: 'Web',
    summary: 'Menurut namanya, dipakai untuk membuka halaman web. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['08-researcher-rekomendasi'],
  },
  {
    name: 'cadcraft',
    category: 'Desain teknik',
    summary: 'Menurut namanya, dipakai untuk gambar atau model CAD. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['01-iot-mekatronika'],
  },
  {
    name: 'canva',
    category: 'Desain',
    summary: 'Membuat, membuka, dan mengekspor desain di Canva.',
    inSpec: ['07-konten-edukasi-motivasi'],
  },
  {
    name: 'context7',
    category: 'Dokumentasi',
    summary: 'Mengambil dokumentasi pustaka kode versi terbaru.',
    paired: ['02-software-web', '14-backend-bahasa'],
  },
  {
    name: 'craft-anything',
    category: 'Belum dicatat',
    summary: 'Fungsinya belum dicatat di daftar tim, jadi tidak ditebak di sini.',
  },
  {
    name: 'deckcraft',
    category: 'Dokumen',
    summary: 'Menurut namanya, dipakai untuk membuat slide presentasi. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['04-dokumen'],
  },
  {
    name: 'figcraft',
    category: 'Desain',
    summary: 'Menurut namanya, dipakai untuk gambar atau figur. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['03-ui-ux'],
  },
  {
    name: 'filmcraft',
    category: 'Video',
    summary: 'Menurut namanya, dipakai untuk produksi film atau video. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['06-video-motion'],
  },
  {
    name: 'github',
    category: 'Kode & rilis',
    summary: 'Membaca dan mengelola repositori, issue, dan pull request di GitHub.',
    paired: ['10-release'],
  },
  {
    name: 'gridcraft',
    category: 'Dokumen',
    summary: 'Menurut namanya, dipakai untuk tabel atau susunan grid. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['04-dokumen'],
  },
  {
    name: 'hullyeah',
    category: 'Model 3D',
    summary: 'Memperbaiki, meringankan, dan menyiapkan mesh 3D dari hasil scan atau AI.',
    inSpec: ['05-3d-animasi'],
  },
  {
    name: 'jolteon',
    category: 'Model 3D',
    summary: 'Merender dan memeriksa scene serta aset 3D tanpa membuka aplikasi 3D.',
    inSpec: ['05-3d-animasi'],
  },
  {
    name: 'openmotion',
    category: 'Video & game',
    summary: 'Membuka dan mengubah proyek video, desain, dan game di studio OpenMotion.',
    inSpec: ['15-openmotion-game'],
  },
  {
    name: 'pdfcraft',
    category: 'Dokumen',
    summary: 'Menurut namanya, dipakai untuk membuat atau mengolah PDF. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['04-dokumen'],
  },
  {
    name: 'playwright',
    category: 'Pengujian',
    summary: 'Mengendalikan browser untuk menguji alur aplikasi.',
    apps: [{ name: 'agy' }],
    inSpec: ['12-supervisor'],
  },
  {
    name: 'sculta',
    category: 'Model 3D',
    summary: 'Membuat, mengubah, dan mengekspor model 3D polihedral.',
    inSpec: ['05-3d-animasi'],
  },
  {
    name: 'sequential-thinking',
    category: 'Perencanaan',
    summary: 'Membantu memecah masalah menjadi langkah berurutan.',
    paired: ['00-orchestrator'],
  },
  {
    name: 'soundcraft',
    category: 'Audio',
    summary: 'Menurut namanya, dipakai untuk suara atau musik. Fungsi rincinya belum dicatat di daftar tim.',
    paired: ['13-audio-voice'],
  },
  {
    name: 'whatsapp',
    category: 'Komunikasi',
    summary: 'Menghubungkan agen ke WhatsApp.',
    apps: [{ name: 'Claude Code' }, { name: 'OpenCode' }, { name: 'agy', off: true }],
  },
]

export const MCP_SERVERS: readonly McpServerNode[] = ENTRIES.map((entry, index) => ({
  id: `mcp-${entry.name}`,
  name: entry.name,
  category: entry.category,
  summary: entry.summary,
  apps: entry.apps ?? EVERYWHERE,
  agents: [
    ...(entry.inSpec ?? []).map((id) => ({ id, source: 'spec' as const })),
    ...(entry.paired ?? []).map((id) => ({ id, source: 'design' as const })),
  ],
  initialStatus: 'healthy',
  position: rackAt(index),
  rotationY: 0,
}))

export const mcpServersOf = (agentId: string): McpServerNode[] =>
  MCP_SERVERS.filter((server) => server.agents.some((link) => link.id === agentId))

export function getInitialMcpStatuses(): Record<string, McpHealthStatus> {
  return Object.fromEntries(MCP_SERVERS.map((s) => [s.id, s.initialStatus]))
}

export function validateMcpServers(servers: readonly McpServerNode[]): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  for (const server of servers) {
    if (!server.id) errors.push('MCP server missing id')
    if (ids.has(server.id)) errors.push(`Duplicate MCP server id: ${server.id}`)
    ids.add(server.id)
    if (!server.name || !server.summary) errors.push(`MCP server ${server.id} missing name or summary`)
    if (!server.apps.length) errors.push(`MCP server ${server.id} is not installed anywhere`)
  }
  return errors
}
