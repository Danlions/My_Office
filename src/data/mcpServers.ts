import type { McpHealthStatus, McpServerNode } from '../domain/types'

export const MCP_SERVERS: readonly McpServerNode[] = [
  // Row 1 (North row inside Server Room: z = 8.6, facing South)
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
    position: { x: 14.5, z: 8.6 },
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
      'Menghubungkan agen Release ke repositori GitHub, branch PR, tag rilis, serta pipeline build produksi.',
    errorCode: 'ERR_GIT_RUNNER_502',
    diagnostic: 'Webhook repositori & runner CI/CD aktif; 0 antrean build tersendat.',
    healthyDiagnostic: 'Webhook repositori & runner CI/CD aktif; 0 antrean build tersendat.',
    errorDiagnostic: 'Simulasi gangguan gateway: runner CI/CD gagal merespons webhook repositori; restart node diperlukan.',
    position: { x: 15.8, z: 8.6 },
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
    position: { x: 17.1, z: 8.6 },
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
      'Mengumpulkan referensi tren video online/lokal, literatur riset, serta verifikasi sumber untuk Researcher.',
    errorCode: 'ERR_CRAWLER_RATE_429',
    diagnostic: 'Indeks tren dan crawler sandbox berjalan normal dengan pembatasan domain aman.',
    healthyDiagnostic: 'Indeks tren dan crawler sandbox berjalan normal dengan pembatasan domain aman.',
    errorDiagnostic: 'Simulasi gangguan crawler: kuota indeks tren terlampaui dan antrean riset tertahan; restart node untuk memulihkan.',
    position: { x: 18.4, z: 8.6 },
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
      'Menyelaraskan komponen UI/UX, template Canva, token desain, serta paket mesh 3D PBR bagi tim Desain & 3D.',
    errorCode: 'ERR_ASSET_SYNC_500',
    diagnostic: 'Sinkronisasi pustaka komponen dan validasi tekstur selesai dalam < 20ms.',
    healthyDiagnostic: 'Sinkronisasi pustaka komponen dan validasi tekstur selesai dalam < 20ms.',
    errorDiagnostic: 'Simulasi gangguan sinkronisasi: cache aset 3D & template Canva tidak konsisten; perlu restart node.',
    position: { x: 19.7, z: 8.6 },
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
      'Memindai kerentanan kode, kebocoran rahasia, header CSP, serta kebijakan RLS untuk Tim Security.',
    errorCode: 'ERR_TLS_HANDSHAKE_495',
    diagnostic:
      'Sertifikat mTLS internal daemon pemindai kedaluwarsa; rotasi sertifikat diperlukan agar pemindaian otomatis pulih.',
    healthyDiagnostic:
      'Sertifikat mTLS telah dirotasi dan daemon pemindai SAST/CSP kembali aktif memantau seluruh hasil kerja.',
    errorDiagnostic:
      'Sertifikat mTLS internal daemon pemindai kedaluwarsa; rotasi sertifikat diperlukan agar pemindaian otomatis pulih.',
    position: { x: 21.0, z: 8.6 },
    rotationY: 0,
  },

  // Row 2 (South row inside Server Room: z = 12.6, facing North)
  {
    id: 'mcp-supabase-db',
    name: 'MCP Supabase & Postgres',
    category: 'Database & Auth',
    endpoint: 'mcp://supabase-pg-pool:7430',
    initialStatus: 'healthy',
    latencyMs: 16,
    healthyLatencyMs: 16,
    errorLatencyMs: null,
    uptime: '99.96%',
    healthyUptime: '99.96%',
    errorUptime: '89.10%',
    summary:
      'Mengelola koneksi PostgreSQL, migrasi skema, kebijakan RLS, dan endpoint Supabase untuk tim Software & Web.',
    errorCode: 'ERR_PG_POOL_EXHAUSTED',
    diagnostic: 'Connection pool sehat (4/40 aktif); replikasi dan indeks query optimal.',
    healthyDiagnostic: 'Connection pool sehat (4/40 aktif); replikasi dan indeks query optimal.',
    errorDiagnostic: 'Simulasi pool koneksi penuh; perlu restart node agar koneksi idle dibersihkan.',
    position: { x: 14.5, z: 12.6 },
    rotationY: Math.PI,
  },
  {
    id: 'mcp-iot-mqtt',
    name: 'MCP IoT MQTT & LoRa Broker',
    category: 'IoT Telemetry',
    endpoint: 'mcp://mqtt-lora-broker:7432',
    initialStatus: 'healthy',
    latencyMs: 14,
    healthyLatencyMs: 14,
    errorLatencyMs: null,
    uptime: '99.91%',
    healthyUptime: '99.91%',
    errorUptime: '86.50%',
    summary:
      'Menerima paket telemetri sensor ESP32, gateway LoRa, serta perintah aktuator secara real-time.',
    errorCode: 'ERR_MQTT_KEEPALIVE_TIMEOUT',
    diagnostic: 'Broker MQTT aktif menerima 120 msg/detik dari node lapangan tanpa packet loss.',
    healthyDiagnostic: 'Broker MQTT aktif menerima 120 msg/detik dari node lapangan tanpa packet loss.',
    errorDiagnostic: 'Gateway LoRa kehilangan heartbeat keepalive; restart broker diperlukan.',
    position: { x: 15.8, z: 12.6 },
    rotationY: Math.PI,
  },
  {
    id: 'mcp-workspace-docs',
    name: 'MCP Google Workspace & Docs',
    category: 'Documents & Slides',
    endpoint: 'mcp://gworkspace-bridge:7435',
    initialStatus: 'healthy',
    latencyMs: 31,
    healthyLatencyMs: 31,
    errorLatencyMs: null,
    uptime: '99.89%',
    healthyUptime: '99.89%',
    errorUptime: '90.40%',
    summary:
      'Sinkronisasi dokumen laporan, Google Docs, Sheets, Slides, dan arsip Drive untuk tim Dokumen & File Manager.',
    errorCode: 'ERR_GDRIVE_QUOTA_403',
    diagnostic: 'Sinkronisasi Docs/Slides/Drive berjalan lancar dengan latency 31ms.',
    healthyDiagnostic: 'Sinkronisasi Docs/Slides/Drive berjalan lancar dengan latency 31ms.',
    errorDiagnostic: 'Token sinkronisasi Drive perlu refresh ulang; restart node untuk memulihkan.',
    position: { x: 17.1, z: 12.6 },
    rotationY: Math.PI,
  },
  {
    id: 'mcp-cloudflare-edge',
    name: 'MCP Cloudflare Workers Edge',
    category: 'Edge Hosting',
    endpoint: 'mcp://cf-workers-edge:7438',
    initialStatus: 'healthy',
    latencyMs: 18,
    healthyLatencyMs: 18,
    errorLatencyMs: null,
    uptime: '99.99%',
    healthyUptime: '99.99%',
    errorUptime: '92.00%',
    summary:
      'Mengelola deploy production ke Cloudflare Workers, DNS, rute preview, dan status kesehatan edge.',
    errorCode: 'ERR_CF_DEPLOY_502',
    diagnostic: 'Edge PoP Jakarta & Singapura merespons dalam 18ms dengan status 200 OK.',
    healthyDiagnostic: 'Edge PoP Jakarta & Singapura merespons dalam 18ms dengan status 200 OK.',
    errorDiagnostic: 'Upload bundle edge gagal saat verifikasi hash; restart node diperlukan.',
    position: { x: 18.4, z: 12.6 },
    rotationY: Math.PI,
  },
  {
    id: 'mcp-playwright-qa',
    name: 'MCP Playwright & Test Runner',
    category: 'QA & Verification',
    endpoint: 'mcp://playwright-qa-grid:7440',
    initialStatus: 'error',
    latencyMs: null,
    healthyLatencyMs: 42,
    errorLatencyMs: null,
    uptime: '86.20%',
    healthyUptime: '99.60%',
    errorUptime: '86.20%',
    summary:
      'Menjalankan uji otomatis Vitest, E2E browser Playwright, serta pemeriksaan aksesibilitas untuk Supervisor.',
    errorCode: 'ERR_BROWSER_CRASH_500',
    diagnostic:
      'Worker browser headless berhenti karena sesi orphan menumpuk; perlu restart node QA.',
    healthyDiagnostic:
      'Grid Playwright bersih dan siap menjalankan verifikasi UI/E2E otomatis.',
    errorDiagnostic:
      'Worker browser headless berhenti karena sesi orphan menumpuk; perlu restart node QA.',
    position: { x: 19.7, z: 12.6 },
    rotationY: Math.PI,
  },
  {
    id: 'mcp-context7-docs',
    name: 'MCP Context7 & Knowledge',
    category: 'Library Docs',
    endpoint: 'mcp://context7-index:7445',
    initialStatus: 'healthy',
    latencyMs: 25,
    healthyLatencyMs: 25,
    errorLatencyMs: null,
    uptime: '99.94%',
    healthyUptime: '99.94%',
    errorUptime: '91.20%',
    summary:
      'Menyediakan referensi API terbaru React, Three.js, Vite, dan library teknis secara instan bagi seluruh agen.',
    errorCode: 'ERR_INDEX_STALE_503',
    diagnostic: 'Indeks dokumentasi versi terbaru tercache lokal dan siap diakses.',
    healthyDiagnostic: 'Indeks dokumentasi versi terbaru tercache lokal dan siap diakses.',
    errorDiagnostic: 'Cache indeks dokumentasi usang; restart node untuk sinkronisasi ulang.',
    position: { x: 21.0, z: 12.6 },
    rotationY: Math.PI,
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
  for (const server of servers) {
    if (!server.id) errors.push('MCP server missing id')
    if (ids.has(server.id)) errors.push(`Duplicate MCP server id: ${server.id}`)
    ids.add(server.id)
    if (!server.name) errors.push(`MCP server ${server.id} missing name`)
    if (!server.endpoint) errors.push(`MCP server ${server.id} missing endpoint`)
  }
  return errors
}
