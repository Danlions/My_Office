import type { McpHealthStatus, McpServerNode } from '../domain/types'

export const MCP_SERVERS: readonly McpServerNode[] = [
  {
    id: 'mcp-filesystem',
    name: 'MCP Filesystem & Assets',
    category: 'Storage & Media',
    endpoint: 'mcp://fs-local-assets:7410',
    initialStatus: 'healthy',
    latencyMs: 12,
    healthyLatencyMs: 12,
    errorLatencyMs: null,
    uptime: '99.98%',
    healthyUptime: '99.98%',
    errorUptime: '88.40%',
    summary:
      'Menyediakan akses baca/tulis cepat ke aset video, template laporan, pustaka 3D, dan berkas lokal studio.',
    errorCode: 'ERR_FS_IO_LOCK_504',
    diagnostic: 'Koneksi stdio & cache SSD lokal sehat; throughput baca 420 MB/s tanpa galat I/O.',
    healthyDiagnostic: 'Koneksi stdio & cache SSD lokal sehat; throughput baca 420 MB/s tanpa galat I/O.',
    errorDiagnostic: 'Simulasi gangguan I/O: mount direktori aset terkunci (timeout baca/tulis); perlu restart node MCP.',
    position: { x: 16.2, z: 9.0 },
    rotationY: 0,
  },
  {
    id: 'mcp-git-ci',
    name: 'MCP Git & Deploy Bridge',
    category: 'Version Control & CI/CD',
    endpoint: 'mcp://git-cicd-gateway:7412',
    initialStatus: 'healthy',
    latencyMs: 24,
    healthyLatencyMs: 24,
    errorLatencyMs: 1850,
    uptime: '99.92%',
    healthyUptime: '99.92%',
    errorUptime: '89.70%',
    summary:
      'Menghubungkan agen Deploy & Git ke repositori, branch PR, tag rilis, serta pipeline build produksi.',
    errorCode: 'ERR_GIT_RUNNER_502',
    diagnostic: 'Webhook repositori & runner CI/CD aktif; 0 antrean build tersendat.',
    healthyDiagnostic: 'Webhook repositori & runner CI/CD aktif; 0 antrean build tersendat.',
    errorDiagnostic: 'Simulasi gangguan gateway: runner CI/CD gagal merespons webhook repositori; restart node diperlukan.',
    position: { x: 18.2, z: 9.0 },
    rotationY: 0,
  },
  {
    id: 'mcp-render-gpu',
    name: 'MCP Video Render & GPU',
    category: 'Media Transcoding',
    endpoint: 'mcp://gpu-encoder-node-02:7420',
    initialStatus: 'error',
    latencyMs: null,
    healthyLatencyMs: 29,
    errorLatencyMs: null,
    uptime: '84.10%',
    healthyUptime: '99.45%',
    errorUptime: '84.10%',
    summary:
      'Node akselerasi GPU untuk batch color grading LUT, render motion graphic, kinetic typography, dan transcoding.',
    errorCode: 'ERR_VRAM_OOM_503',
    diagnostic:
      'Worker encoder mengalami kehabisan memori VRAM saat antrean render 4K; perlu restart node atau pembersihan cache GPU.',
    healthyDiagnostic:
      'Cache VRAM GPU bersih dan worker encoder pulih; pipeline LUT & motion graphic siap memproses antrean.',
    errorDiagnostic:
      'Worker encoder mengalami kehabisan memori VRAM saat antrean render 4K; perlu restart node atau pembersihan cache GPU.',
    position: { x: 20.2, z: 9.0 },
    rotationY: 0,
  },
  {
    id: 'mcp-browser-research',
    name: 'MCP Web Research & Trends',
    category: 'Research & Reference',
    endpoint: 'mcp://web-trend-index:7415',
    initialStatus: 'healthy',
    latencyMs: 38,
    healthyLatencyMs: 38,
    errorLatencyMs: null,
    uptime: '99.85%',
    healthyUptime: '99.85%',
    errorUptime: '87.20%',
    summary:
      'Mengumpulkan referensi tren video online/lokal, literatur riset, serta verifikasi sumber untuk tim Research & Script.',
    errorCode: 'ERR_CRAWLER_RATE_429',
    diagnostic: 'Indeks tren dan crawler sandbox berjalan normal dengan pembatasan domain aman.',
    healthyDiagnostic: 'Indeks tren dan crawler sandbox berjalan normal dengan pembatasan domain aman.',
    errorDiagnostic: 'Simulasi gangguan crawler: kuota indeks tren terlampaui dan antrean riset tertahan; restart node untuk memulihkan.',
    position: { x: 16.2, z: 12.2 },
    rotationY: 0,
  },
  {
    id: 'mcp-design-hub',
    name: 'MCP Design & 3D Asset Hub',
    category: 'Creative & Components',
    endpoint: 'mcp://design-canva-3d:7418',
    initialStatus: 'healthy',
    latencyMs: 19,
    healthyLatencyMs: 19,
    errorLatencyMs: 1640,
    uptime: '99.95%',
    healthyUptime: '99.95%',
    errorUptime: '90.10%',
    summary:
      'Menyelaraskan komponen PPT, template Canva, token desain, serta paket mesh 3D PBR bagi Team Design.',
    errorCode: 'ERR_ASSET_SYNC_500',
    diagnostic: 'Sinkronisasi pustaka komponen dan validasi tekstur selesai dalam < 20ms.',
    healthyDiagnostic: 'Sinkronisasi pustaka komponen dan validasi tekstur selesai dalam < 20ms.',
    errorDiagnostic: 'Simulasi gangguan sinkronisasi: cache aset 3D & template Canva tidak konsisten; perlu restart node.',
    position: { x: 18.2, z: 12.2 },
    rotationY: 0,
  },
  {
    id: 'mcp-security-scanner',
    name: 'MCP Security & SAST Daemon',
    category: 'Security & Compliance',
    endpoint: 'mcp://sec-sast-daemon:7425',
    initialStatus: 'error',
    latencyMs: 1420,
    healthyLatencyMs: 22,
    errorLatencyMs: 1420,
    uptime: '91.40%',
    healthyUptime: '99.78%',
    errorUptime: '91.40%',
    summary:
      'Memindai kerentanan kode, kebocoran rahasia, header CSP, serta kebijakan sandbox untuk Tim Security.',
    errorCode: 'ERR_TLS_HANDSHAKE_495',
    diagnostic:
      'Sertifikat mTLS internal daemon pemindai kedaluwarsa; rotasi sertifikat diperlukan agar pemindaian otomatis pulih.',
    healthyDiagnostic:
      'Sertifikat mTLS telah dirotasi dan daemon pemindai SAST/CSP kembali aktif memantau seluruh hasil kerja.',
    errorDiagnostic:
      'Sertifikat mTLS internal daemon pemindai kedaluwarsa; rotasi sertifikat diperlukan agar pemindaian otomatis pulih.',
    position: { x: 20.2, z: 12.2 },
    rotationY: 0,
  },
] as const

export function getInitialMcpStatuses(): Record<string, McpHealthStatus> {
  const map: Record<string, McpHealthStatus> = {}
  for (const server of MCP_SERVERS) {
    map[server.id] = server.initialStatus
  }
  return map
}

export function validateMcpServers(servers: readonly McpServerNode[]): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  let healthyCount = 0
  let errorCount = 0

  for (const s of servers) {
    if (ids.has(s.id)) errors.push(`id MCP ganda: ${s.id}`)
    ids.add(s.id)
    if (!s.name.trim()) errors.push(`MCP ${s.id}: nama kosong`)
    if (!s.endpoint.startsWith('mcp://')) errors.push(`MCP ${s.id}: endpoint harus diawali mcp://`)
    if (s.initialStatus === 'healthy') healthyCount += 1
    if (s.initialStatus === 'error') {
      errorCount += 1
      if (!s.errorCode) errors.push(`MCP ${s.id}: status error wajib memiliki errorCode`)
    }
  }

  if (healthyCount === 0) errors.push('minimal 1 MCP server harus berstatus healthy')
  if (errorCount === 0) errors.push('minimal 1 MCP server harus berstatus error untuk simulasi')

  return errors
}
