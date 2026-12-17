import type { RoomId } from '../data/rooms'
import type { Agent, McpServerNode, NodeKind, SimulationPhase } from '../domain/types'
import type { UrlValidationErrorCode } from '../security/urlPolicy'

export type Locale = 'id' | 'en'

export const LANGUAGE_STORAGE_KEY = 'my_office_lang_v1'

export interface UiDictionary {
  appTitle: string
  appHint: string
  toolbarAria: string
  browserOpen: string
  browserClose: string
  orchestratorBtn: string
  serverRoomBtn: string
  settingsBtn: string
  settingsAria: string
  settingsTitle: string
  settingsClose: string
  settingsDisplayGroup: string
  settingsAudioGroup: string
  settingsQuickNavGroup: string
  hideLightsLabel: string
  hideLightsDesc: string
  hideLightsBtnOn: string
  hideLightsBtnOff: string
  hideNamesLabel: string
  hideNamesDesc: string
  hideNamesBtnOn: string
  hideNamesBtnOff: string
  roomSelectAria: string
  themeToNight: string
  themeToDay: string
  resetCamera: string
  wallpaperEnter: string
  wallpaperExit: string
  langToggleAria: string
  soundOn: string
  soundMuted: string
  soundVolumeAria: string
  ambientOn: string
  ambientOff: string
  ambientAria: string
  labels3dAria: string
  selectAgentAria: (name: string, status: string) => string
  statusLegendAria: string
  statusLegendHeading: string
  statusLegendCollapseAria: string
  statusLegendExpandAria: string
  // SimulationBar
  simControlAria: string
  simReadyDefault: string
  simFinishedDefault: string
  simPlay: string
  simPause: string
  simResume: string
  simApprove: string
  simReset: string
  simPhases: Record<SimulationPhase, string>
  // AgentPopup & Detail Info
  popupAria: (name: string) => string
  popupClose: string
  detailInfoHeading: string
  detailSkillsHeading: (count: number) => string
  detailNodesHeading: (count: number) => string
  specFileLabel: string
  teamBadgePrefix: string
  popupMeshHeading: string
  popupMeshAria: string
  popupKindLegendAria: string
  nodeKinds: Record<NodeKind, string>
  // MCP Server Popup & Hub
  mcpPopupAria: (name: string) => string
  mcpHealthy: string
  mcpError: string
  mcpCategoryLabel: string
  mcpEndpointLabel: string
  mcpLatencyLabel: string
  mcpUptimeLabel: string
  mcpErrorCodeLabel: string
  mcpDiagnosticLabel: string
  mcpRestartBtn: string
  mcpSimulateErrorBtn: string
  mcpSectionTitle: string
  mcpSummaryLine: (healthy: number, error: number) => string
  mcpTimeout: string
  // CenterBrowserPanel
  browserRegionAria: string
  browserTitle: string
  pillInternalSafe: string
  pillHttpsSandbox: string
  btnRestore: string
  btnMinimize: string
  btnNormal: string
  btnExpand: string
  btnClose: string
  ariaRestore: string
  ariaMinimize: string
  ariaNormal: string
  ariaExpand: string
  ariaClose: string
  btnBack: string
  btnForward: string
  btnReload: string
  ariaBack: string
  ariaForward: string
  ariaReload: string
  ariaUrlInput: string
  urlPlaceholder: string
  btnGo: string
  bookmarksAria: string
  bookmarkSecurityLabel: string
  bookmarkOsmLabel: string
  secHubHeading: string
  secHubSubtitle: (agentCount: number, teamCount: number) => string
  btnViewOrchestrator: string
  crewListAria: string
  crewTeamsTitle: string
  cardDataIntegrity: string
  cardDataValid: string
  cardDataInvalid: string
  cardSandbox: string
  cardSandboxOn: string
  cardSandboxOff: string
  cardBlockedUrls: string
  cardRedactedSecrets: string
  lockSectionAria: string
  lockSectionTitle: string
  lockSectionDesc: string
  lockCreateLabel: string
  lockCreatePlaceholder: string
  lockGenRandom: string
  lockEnableBtn: string
  lockGeneratedPrefix: string
  lockGeneratedMsg: string
  lockEnabledMsg: string
  lockEnableFailed: string
  lockDisabledMsg: string
  lockDisableFailed: string
  lockStatusPrefix: string
  lockStatusActive: string
  lockNowBtn: string
  lockDisableLabel: string
  lockDisablePlaceholder: string
  lockDisableBtn: string
  auditSectionAria: string
  auditSectionTitle: string
  auditClearBtn: string
  auditEmpty: string
  frameShowing: (url: string) => string
  frameOpenNewTab: string
  frameSandboxTitle: string
  // LockOverlay
  lockOverlayAria: string
  lockOverlayTitle: string
  lockCorruptedDesc: string
  lockCorruptedReset: string
  lockLockedDesc: string
  lockCodeLabel: string
  lockCodePlaceholder: string
  lockChecking: string
  lockUnlockBtn: string
  lockWrongCode: string
  lockCheckError: string
}

const ID_DICT: UiDictionary = {
  appTitle: 'Agent Office',
  appHint: 'Klik monitor, karakter, atau rak MCP untuk melihat detail',
  toolbarAria: 'Kontrol ruang kantor',
  browserOpen: 'Browser',
  browserClose: 'Tutup Panel Browser',
  orchestratorBtn: 'Orchestrator',
  serverRoomBtn: 'Server MCP',
  settingsBtn: 'Pengaturan',
  settingsAria: 'Panel pengaturan kantor',
  settingsTitle: 'Pengaturan Kantor',
  settingsClose: 'Tutup Pengaturan',
  settingsDisplayGroup: 'Tampilan 3D & Visibilitas',
  settingsAudioGroup: 'Audio & Suasana',
  settingsQuickNavGroup: 'Pintasan Cepat',
  hideLightsLabel: 'Mode Hide Lampu',
  hideLightsDesc: 'Sembunyikan fixture lampu plafon & studio agar ruang terlihat lebih lega dan ringan.',
  hideLightsBtnOn: 'Lampu Disembunyikan',
  hideLightsBtnOff: 'Lampu Tampil',
  hideNamesLabel: 'Fitur Hide Name',
  hideNamesDesc: 'Sembunyikan label nama agen melayang di ruang 3D agar tampilan lebih bersih.',
  hideNamesBtnOn: 'Nama Disembunyikan',
  hideNamesBtnOff: 'Nama Tampil',
  roomSelectAria: 'Pilih ruangan kamera',
  themeToNight: 'Mode Malam',
  themeToDay: 'Mode Siang',
  resetCamera: 'Reset Kamera',
  wallpaperEnter: 'Mode Wallpaper',
  wallpaperExit: 'Keluar Wallpaper',
  langToggleAria: 'Ganti bahasa antarmuka',
  soundOn: 'Suara',
  soundMuted: 'Bisu',
  soundVolumeAria: 'Volume suara efek',
  ambientOn: 'Ambien Aktif',
  ambientOff: 'Ambien',
  ambientAria: 'Aktifkan atau matikan suara ambient kantor',
  labels3dAria: 'Label agen di ruang 3D',
  selectAgentAria: (name, status) => `Pilih agen ${name}, status ${status}`,
  statusLegendAria: 'Legenda status',
  statusLegendHeading: 'Status',
  statusLegendCollapseAria: 'Perkecil legenda status',
  statusLegendExpandAria: 'Perbesar legenda status',
  simControlAria: 'Kontrol simulasi',
  simReadyDefault: 'Siap dijalankan',
  simFinishedDefault: 'Selesai',
  simPlay: 'Mulai',
  simPause: 'Jeda',
  simResume: 'Lanjut',
  simApprove: 'Setujui',
  simReset: 'Reset',
  simPhases: {
    idle: 'Siap',
    running: 'Berjalan',
    paused: 'Dijeda',
    waiting_approval: 'Menunggu approval',
    finished: 'Selesai',
  },
  popupAria: (name) => `Detail ${name}`,
  popupClose: 'Tutup',
  detailInfoHeading: 'Detail Info',
  detailSkillsHeading: (count) => `Skill Agen (${count})`,
  detailNodesHeading: (count) => `Detail Node (${count})`,
  specFileLabel: 'Spesifikasi',
  teamBadgePrefix: 'Tim',
  popupMeshHeading: 'Mesh alur kerja',
  popupMeshAria: 'Mesh alur kerja',
  popupKindLegendAria: 'Legenda jenis node',
  nodeKinds: {
    software: 'Software',
    process: 'Proses',
    artifact: 'Artefak',
    handoff: 'Serah terima',
  },
  mcpPopupAria: (name) => `Inspektor Server ${name}`,
  mcpHealthy: 'Bagus / Sehat',
  mcpError: 'Error / Gangguan',
  mcpCategoryLabel: 'Kategori',
  mcpEndpointLabel: 'Endpoint',
  mcpLatencyLabel: 'Latensi',
  mcpUptimeLabel: 'Uptime',
  mcpErrorCodeLabel: 'Kode Error',
  mcpDiagnosticLabel: 'Diagnostik',
  mcpRestartBtn: 'Restart & Pulihkan MCP',
  mcpSimulateErrorBtn: 'Simulasi Error MCP',
  mcpSectionTitle: 'Ruangan Server (MCP)',
  mcpSummaryLine: (healthy, error) => `${healthy} Bagus · ${error} Error`,
  mcpTimeout: 'TIMEOUT',
  browserRegionAria: 'Panel browser tengah',
  browserTitle: 'Browser Kantor',
  pillInternalSafe: 'Internal Aman',
  pillHttpsSandbox: 'HTTPS Sandbox',
  btnRestore: 'Pulihkan',
  btnMinimize: 'Perkecil',
  btnNormal: 'Normal',
  btnExpand: 'Perbesar',
  btnClose: 'Tutup',
  ariaRestore: 'Pulihkan browser',
  ariaMinimize: 'Perkecil browser',
  ariaNormal: 'Ukuran normal browser',
  ariaExpand: 'Perbesar browser',
  ariaClose: 'Tutup browser',
  btnBack: 'Kembali',
  btnForward: 'Maju',
  btnReload: 'Muat Ulang',
  ariaBack: 'Mundur',
  ariaForward: 'Maju',
  ariaReload: 'Muat ulang halaman',
  ariaUrlInput: 'Alamat URL browser',
  urlPlaceholder: 'Masukkan URL HTTPS aman...',
  btnGo: 'Buka',
  bookmarksAria: 'Bookmark aman',
  bookmarkSecurityLabel: 'Pusat Keamanan',
  bookmarkOsmLabel: 'Peta OSM',
  secHubHeading: 'Pusat Keamanan My_Office',
  secHubSubtitle: (agentCount, teamCount) =>
    `Kantor korporat modern 44m x 28m dengan ${agentCount} agen lintas ${teamCount} tim spesialis, Ruang Meeting 20 kursi, Auditorium, Pantry, dan Ruangan Server MCP.`,
  btnViewOrchestrator: 'Lihat Orchestrator',
  crewListAria: 'Daftar tim dan agen aktif',
  crewTeamsTitle: 'Tim & Agen Aktif',
  cardDataIntegrity: 'Integritas Data Agen',
  cardDataValid: 'Valid',
  cardDataInvalid: 'Bermasalah',
  cardSandbox: 'Sandbox Browser',
  cardSandboxOn: 'Aktif (HTTPS Saja)',
  cardSandboxOff: 'Nonaktif',
  cardBlockedUrls: 'URL Diblokir',
  cardRedactedSecrets: 'Rahasia Disensor',
  lockSectionAria: 'Kunci Akses Lokal',
  lockSectionTitle: 'Kunci Akses Browser',
  lockSectionDesc:
    'Menggunakan hash PBKDF2-SHA256 dan jeda otomatis setelah 5 kali salah. Kunci ini melindungi tampilan browser lokal, bukan pengganti otentikasi server saat online.',
  lockCreateLabel: 'Buat kode akses (minimal 8 karakter)',
  lockCreatePlaceholder: 'Minimal 8 karakter...',
  lockGenRandom: 'Buat Kode Acak',
  lockEnableBtn: 'Aktifkan Kunci',
  lockGeneratedPrefix: 'Kode dibuat:',
  lockGeneratedMsg: 'Kode acak dibuat. Simpan kode ini sebelum mengaktifkan kunci.',
  lockEnabledMsg: 'Kunci akses aktif untuk sesi ini.',
  lockEnableFailed: 'Gagal mengaktifkan kunci akses.',
  lockDisabledMsg: 'Kunci akses telah dimatikan.',
  lockDisableFailed: 'Gagal mematikan kunci akses.',
  lockStatusPrefix: 'Status kunci:',
  lockStatusActive: 'Aktif dan Terbuka',
  lockNowBtn: 'Kunci Sekarang',
  lockDisableLabel: 'Matikan kunci (masukkan kode saat ini)',
  lockDisablePlaceholder: 'Kode akses saat ini',
  lockDisableBtn: 'Matikan Kunci',
  auditSectionAria: 'Log Audit Keamanan',
  auditSectionTitle: 'Log Audit Runtime',
  auditClearBtn: 'Bersihkan Log',
  auditEmpty: 'Belum ada kejadian keamanan yang tercatat pada sesi ini.',
  frameShowing: (url) => `Menampilkan: ${url}`,
  frameOpenNewTab: 'Buka di tab baru',
  frameSandboxTitle: 'Halaman eksternal sandbox',
  lockOverlayAria: 'Kunci Keamanan My_Office',
  lockOverlayTitle: 'My_Office Terkunci',
  lockCorruptedDesc:
    'Data kunci akses lokal tidak terbaca atau rusak. Demi keamanan, tampilan tetap terkunci sampai konfigurasi direset.',
  lockCorruptedReset: 'Reset Konfigurasi Kunci',
  lockLockedDesc: 'Masukkan kode akses untuk membuka tampilan kantor dan panel kontrol.',
  lockCodeLabel: 'Kode akses',
  lockCodePlaceholder: 'Masukkan kode akses...',
  lockChecking: 'Memeriksa...',
  lockUnlockBtn: 'Buka Kunci',
  lockWrongCode: 'Kode akses tidak cocok.',
  lockCheckError: 'Gagal memeriksa kode akses.',
}

const EN_DICT: UiDictionary = {
  appTitle: 'Agent Office',
  appHint: 'Click a monitor, character, or MCP rack to inspect details',
  toolbarAria: 'Office workspace controls',
  browserOpen: 'Browser',
  browserClose: 'Close Browser Panel',
  orchestratorBtn: 'Orchestrator',
  serverRoomBtn: 'MCP Server',
  settingsBtn: 'Settings',
  settingsAria: 'Office settings panel',
  settingsTitle: 'Office Settings',
  settingsClose: 'Close Settings',
  settingsDisplayGroup: '3D Display & Visibility',
  settingsAudioGroup: 'Audio & Ambience',
  settingsQuickNavGroup: 'Quick Shortcuts',
  hideLightsLabel: 'Hide Lights Mode',
  hideLightsDesc: 'Hide 3D ceiling LED bars and studio light fixtures for a cleaner, lighter view.',
  hideLightsBtnOn: 'Lights Hidden',
  hideLightsBtnOff: 'Lights Visible',
  hideNamesLabel: 'Hide Name Feature',
  hideNamesDesc: 'Hide floating 3D agent name labels for an uncluttered viewport.',
  hideNamesBtnOn: 'Names Hidden',
  hideNamesBtnOff: 'Names Visible',
  roomSelectAria: 'Select camera room',
  themeToNight: 'Night Mode',
  themeToDay: 'Day Mode',
  resetCamera: 'Reset Camera',
  wallpaperEnter: 'Wallpaper Mode',
  wallpaperExit: 'Exit Wallpaper',
  langToggleAria: 'Switch interface language',
  soundOn: 'Sound',
  soundMuted: 'Muted',
  soundVolumeAria: 'Sound effects volume',
  ambientOn: 'Ambient On',
  ambientOff: 'Ambient',
  ambientAria: 'Toggle subtle office ambient sound',
  labels3dAria: 'Agent labels in 3D space',
  selectAgentAria: (name, status) => `Select agent ${name}, status ${status}`,
  statusLegendAria: 'Status legend',
  statusLegendHeading: 'Status',
  statusLegendCollapseAria: 'Collapse status legend',
  statusLegendExpandAria: 'Expand status legend',
  simControlAria: 'Simulation controls',
  simReadyDefault: 'Ready to run',
  simFinishedDefault: 'Finished',
  simPlay: 'Start',
  simPause: 'Pause',
  simResume: 'Resume',
  simApprove: 'Approve',
  simReset: 'Reset',
  simPhases: {
    idle: 'Ready',
    running: 'Running',
    paused: 'Paused',
    waiting_approval: 'Awaiting approval',
    finished: 'Finished',
  },
  popupAria: (name) => `${name} details`,
  popupClose: 'Close',
  detailInfoHeading: 'Detail Info',
  detailSkillsHeading: (count) => `Agent Skills (${count})`,
  detailNodesHeading: (count) => `Node Details (${count})`,
  specFileLabel: 'Spec',
  teamBadgePrefix: 'Team',
  popupMeshHeading: 'Workflow mesh',
  popupMeshAria: 'Workflow mesh',
  popupKindLegendAria: 'Node type legend',
  nodeKinds: {
    software: 'Software',
    process: 'Process',
    artifact: 'Artifact',
    handoff: 'Handoff',
  },
  mcpPopupAria: (name) => `${name} Server Inspector`,
  mcpHealthy: 'Healthy',
  mcpError: 'Error / Fault',
  mcpCategoryLabel: 'Category',
  mcpEndpointLabel: 'Endpoint',
  mcpLatencyLabel: 'Latency',
  mcpUptimeLabel: 'Uptime',
  mcpErrorCodeLabel: 'Error Code',
  mcpDiagnosticLabel: 'Diagnostics',
  mcpRestartBtn: 'Restart & Recover MCP',
  mcpSimulateErrorBtn: 'Simulate MCP Error',
  mcpSectionTitle: 'Server Room (MCP)',
  mcpSummaryLine: (healthy, error) => `${healthy} Healthy · ${error} Error`,
  mcpTimeout: 'TIMEOUT',
  browserRegionAria: 'Center browser panel',
  browserTitle: 'Office Browser',
  pillInternalSafe: 'Internal Safe',
  pillHttpsSandbox: 'HTTPS Sandbox',
  btnRestore: 'Restore',
  btnMinimize: 'Minimize',
  btnNormal: 'Normal',
  btnExpand: 'Expand',
  btnClose: 'Close',
  ariaRestore: 'Restore browser',
  ariaMinimize: 'Minimize browser',
  ariaNormal: 'Normal browser size',
  ariaExpand: 'Expand browser',
  ariaClose: 'Close browser',
  btnBack: 'Back',
  btnForward: 'Forward',
  btnReload: 'Reload',
  ariaBack: 'Go back',
  ariaForward: 'Go forward',
  ariaReload: 'Reload page',
  ariaUrlInput: 'Browser URL address',
  urlPlaceholder: 'Enter a safe HTTPS URL...',
  btnGo: 'Open',
  bookmarksAria: 'Safe bookmarks',
  bookmarkSecurityLabel: 'Security Center',
  bookmarkOsmLabel: 'OSM Map',
  secHubHeading: 'My_Office Security Center',
  secHubSubtitle: (agentCount, teamCount) =>
    `Modern 44m x 28m corporate studio with ${agentCount} agents across ${teamCount} specialist teams, 20-seat Meeting Room, Auditorium, Pantry, and MCP Server Room.`,
  btnViewOrchestrator: 'View Orchestrator',
  crewListAria: 'Active teams and agents list',
  crewTeamsTitle: 'Active Teams & Agents',
  cardDataIntegrity: 'Agent Data Integrity',
  cardDataValid: 'Valid',
  cardDataInvalid: 'Invalid',
  cardSandbox: 'Browser Sandbox',
  cardSandboxOn: 'Active (HTTPS Only)',
  cardSandboxOff: 'Disabled',
  cardBlockedUrls: 'Blocked URLs',
  cardRedactedSecrets: 'Redacted Secrets',
  lockSectionAria: 'Local Access Lock',
  lockSectionTitle: 'Browser Access Lock',
  lockSectionDesc:
    'Uses PBKDF2-SHA256 hashing and automatic throttling after 5 failed attempts. Protects the local browser view; not a replacement for server authentication.',
  lockCreateLabel: 'Create access code (minimum 8 characters)',
  lockCreatePlaceholder: 'Minimum 8 characters...',
  lockGenRandom: 'Generate Random Code',
  lockEnableBtn: 'Enable Lock',
  lockGeneratedPrefix: 'Generated code:',
  lockGeneratedMsg: 'Random code generated. Save this code before enabling the lock.',
  lockEnabledMsg: 'Access lock is active for this session.',
  lockEnableFailed: 'Failed to enable access lock.',
  lockDisabledMsg: 'Access lock has been disabled.',
  lockDisableFailed: 'Failed to disable access lock.',
  lockStatusPrefix: 'Lock status:',
  lockStatusActive: 'Active & Unlocked',
  lockNowBtn: 'Lock Now',
  lockDisableLabel: 'Disable lock (enter current code)',
  lockDisablePlaceholder: 'Current access code',
  lockDisableBtn: 'Disable Lock',
  auditSectionAria: 'Security Audit Log',
  auditSectionTitle: 'Runtime Audit Log',
  auditClearBtn: 'Clear Log',
  auditEmpty: 'No security events recorded in this session yet.',
  frameShowing: (url) => `Showing: ${url}`,
  frameOpenNewTab: 'Open in new tab',
  frameSandboxTitle: 'Sandboxed external page',
  lockOverlayAria: 'My_Office Security Lock',
  lockOverlayTitle: 'My_Office Locked',
  lockCorruptedDesc:
    'Local access lock data is unreadable or corrupted. For safety, the view stays locked until the configuration is reset.',
  lockCorruptedReset: 'Reset Lock Configuration',
  lockLockedDesc: 'Enter your access code to unlock the office view and control panel.',
  lockCodeLabel: 'Access code',
  lockCodePlaceholder: 'Enter access code...',
  lockChecking: 'Verifying...',
  lockUnlockBtn: 'Unlock',
  lockWrongCode: 'Access code does not match.',
  lockCheckError: 'Failed to verify access code.',
}

const ROOM_LABELS_EN: Record<RoomId, { label: string; summary: string }> = {
  overview: {
    label: 'Full Office',
    summary: 'Overview of the 44m x 28m Tim Agent Iky 3D corporate studio with 15 rooms, 13 agents, and MCP Server Room.',
  },
  'orchestrator-suite': {
    label: 'Orchestrator Suite',
    summary: 'Executive Command Suite for 00-orchestrator: task decomposition, coordination, and approval gate for Iky.',
  },
  'room-video': {
    label: 'Video & Content Room (2 Agents)',
    summary: 'Studio for 06-video-motion (editing, motion, kinetic, subtitle) and 07-konten-edukasi-motivasi (hooks, scripts, calendar).',
  },
  'room-3d-uiux': {
    label: '3D & UI/UX Room (2 Agents)',
    summary: 'Design studio for 03-ui-ux (wireframes, design tokens, WCAG AA) and 05-3d-animasi (3D models, PBR, animation).',
  },
  'room-dokumen': {
    label: 'Document Room (1 Agent)',
    summary: 'Office for 04-dokumen crafting presentations, reports, proposals, technical READMEs, and study notes.',
  },
  'room-software-iot': {
    label: 'Software & IoT Lab (2 Agents)',
    summary: 'Engineering lab for 01-iot-mekatronika (ESP32, Arduino, LoRa, PCB) and 02-software-web (React, Vite, Supabase, API).',
  },
  'room-research': {
    label: 'Research Room (1 Agent)',
    summary: 'Research studio for 08-researcher-rekomendasi hunting local/online references, benchmarks, and trade-offs.',
  },
  'room-supervisor': {
    label: 'Supervisor Room (1 Agent)',
    summary: 'Final quality gate for 12-supervisor reviewing completeness, rule compliance, and PASS / REVISE / BLOCK verdicts.',
  },
  'room-file-manager': {
    label: 'File & Archive Room (1 Agent)',
    summary: 'Workspace for 09-file-manager governing snake_case folders, naming consistency, and _archive/ hygiene.',
  },
  'room-release': {
    label: 'Release & Deploy Room (1 Agent)',
    summary: 'Operations suite for 10-release managing Git workflows, CI/CD, Vercel/Cloudflare deploys, and rollback notes.',
  },
  'room-security': {
    label: 'Security Room (1 Agent)',
    summary: 'Security audit room for 11-security checking secrets, RLS, CSP, CORS, dependencies, and MCP safety.',
  },
  'server-room': {
    label: 'Server Room (MCP)',
    summary: 'Interactive MCP data center housing 6 server racks showing both healthy (green) and error (red) nodes.',
  },
  meeting: {
    label: 'Main Meeting Room',
    summary: 'Executive conference room where all 13 offline agents gather neatly and hold approval briefings for Iky.',
  },
  auditorium: {
    label: 'Auditorium / Town Hall',
    summary: 'Large presentation hall with timber stage, widescreen display, podium, and audience seating.',
  },
  pantry: {
    label: 'Office Pantry',
    summary: 'Modern coffee bar with espresso machine, refrigerator, water dispenser, sink, and bar island.',
  },
  lobby: {
    label: 'Lobby & Reception',
    summary: 'Marble main entrance with elegant reception counter and executive guest waiting lounge.',
  },
  'outdoor-pool': {
    label: 'Outdoor Pool & Deck',
    summary: 'West cedar timber deck featuring a shimmering swimming pool and poolside lounge chairs.',
  },
  'outdoor-garden': {
    label: 'Garden & Game Terrace',
    summary: 'Front lawn, stepping-stone path, bollard lights, and east terrace with billiard and ping-pong tables.',
  },
}

const TEAM_NAMES_EN: Record<string, string> = {
  orchestrator: 'Orchestrator',
  'room-software-iot': 'Engineering Lab (IoT & Web)',
  'room-3d-uiux': 'Design & 3D Studio',
  'room-video': 'Video & Content Studio',
  'room-dokumen': 'Documents & Presentations',
  'room-research': 'Research & Recommendations',
  'room-file-manager': 'Archives & File Manager',
  'room-release': 'Release & Deploy',
  'room-security': 'Security',
  'room-supervisor': 'Supervisor & QA',
}

interface AgentTranslation {
  name: string
  role: string
  summary: string
  nodes?: Record<string, { label: string; detail: string }>
}

const AGENT_EN: Record<string, AgentTranslation> = {
  '00-orchestrator': {
    name: 'Orchestrator',
    role: 'Team Lead & Coordinator',
    summary:
      'Receives goals from Iky, decomposes multi-agent tasks, tracks progress, ensures Security & Supervisor review, and requests explicit approval before public release.',
    nodes: {
      'sw-papan': { label: 'Team Task Board', detail: 'Coordinates 12 specialist agents cleanly and in parallel' },
      'sw-prd': { label: 'Brief & Work Plan', detail: 'Structures task breakdowns and acceptance criteria' },
      'pr-terima': { label: 'Receive Iky Goal', detail: 'Captures scope, target audience, and constraints' },
      'pr-prd': { label: 'Break Down Tasks', detail: 'Drafts clear briefs for every specialist agent' },
      'ho-tim': { label: 'Delegate Specialists', detail: 'Dispatches Researcher, UI/UX, Tech, Creative, Security & Supervisor' },
      'pr-approval': { label: 'Request Iky Approval', detail: 'Required before public push, deploy, or destructive changes' },
      'ar-ceklis': { label: 'Final Report', detail: 'Concise summary of deliverables and verification proof' },
    },
  },
  '01-iot-mekatronika': {
    name: 'IoT & Mechatronics',
    role: 'Embedded, Sensors, LoRa & PCB Specialist',
    summary: 'Handles ESP32, Arduino, sensors, actuators, LoRa/WiFi/MQTT telemetry, PCB/schematics, and payload formats.',
    nodes: {
      'iot-ide': { label: 'Embedded Firmware', detail: 'ESP32/Arduino C++/Rust code and pinout wiring' },
      'iot-wire': { label: 'Sensor & LoRa Wiring', detail: 'Reads sensors safely with defensive timeout handling' },
      'iot-payload': { label: 'JSON Telemetry Payload', detail: 'Structured sensor payload ready for web backend' },
      'iot-ho': { label: 'Send to Software/Web', detail: 'Hands payload contract to 02-software-web' },
    },
  },
  '02-software-web': {
    name: 'Software & Web',
    role: 'Frontend, Backend, API & Database Specialist',
    summary: 'Builds web apps, dashboards, REST APIs, Supabase/Postgres schemas, auth flows, and root-cause bug fixes.',
    nodes: {
      'web-stack': { label: 'React / Vite / API', detail: 'Clean modular TypeScript & Supabase architecture' },
      'web-build': { label: 'Build Web App', detail: 'Implements dashboards, endpoints, and RLS schemas' },
      'web-out': { label: 'Verified App Build', detail: 'Passing build and typecheck ready for audit' },
      'web-ho': { label: 'Send to Security', detail: 'Hands codebase to 11-security and 12-supervisor' },
    },
  },
  '03-ui-ux': {
    name: 'UI/UX Designer',
    role: 'Wireframe, Visual System & Accessibility Specialist',
    summary: 'Designs user flows, wireframes, design tokens, mobile responsiveness, and WCAG AA contrast checks.',
    nodes: {
      'ux-tokens': { label: 'Design Token System', detail: 'Color, typography, spacing, and component specs' },
      'ux-flow': { label: 'Wireframe & A11y', detail: 'User flow, responsive layout, and WCAG AA contrast check' },
      'ux-spec': { label: 'UI Specification', detail: 'Ready-to-implement interface guide for Software/Web' },
      'ux-ho': { label: 'Send to Software/Web', detail: 'Hands UI specs to 02-software-web' },
    },
  },
  '04-dokumen': {
    name: 'Document Writer',
    role: 'Presentations, Reports, Proposals & Study Notes',
    summary: 'Writes PowerPoint decks, project reports, proposals, technical READMEs, and structured study summaries.',
    nodes: {
      'dok-ws': { label: 'Docs & Slide Suite', detail: 'Google Docs/Slides/Sheets and HTML slide decks' },
      'dok-susun': { label: 'Draft Structured Docs', detail: 'Source-grounded reports, proposals, and READMEs' },
      'dok-out': { label: 'Final Document Pack', detail: 'Polished presentation and report ready for review' },
      'dok-ho': { label: 'Send to Supervisor', detail: 'Hands final documents to 12-supervisor' },
    },
  },
  '05-3d-animasi': {
    name: '3D & Animation',
    role: '3D Modeling, PBR Materials, Lighting & Character Animation',
    summary: 'Creates 3D scenes, Blender/Three.js models, lighting rigs, rigging, and smooth real-time character motion.',
    nodes: {
      'm3d-tool': { label: 'Blender & Three.js', detail: '3D geometry, PBR materials, lighting, and rigs' },
      'm3d-build': { label: 'Model & Animate', detail: 'Builds lightweight meshes and verified character animation' },
      'm3d-pack': { label: 'Optimized 3D Asset', detail: 'glTF/GLB and Three.js scene ready for web integration' },
      'm3d-ho': { label: 'Send to Web & QA', detail: 'Hands 3D assets to 02-software-web and 12-supervisor' },
    },
  },
  '06-video-motion': {
    name: 'Video & Motion',
    role: 'Editing, Clipping, Motion Graphics, Kinetic & Subtitles',
    summary: 'Edits videos, cuts short clips, crafts motion graphics, kinetic typography, lyric videos, and synced captions.',
    nodes: {
      'vid-suite': { label: 'FFmpeg & Motion Suite', detail: 'HyperFrames, Remotion, FFmpeg, and subtitle tools' },
      'vid-edit': { label: 'Edit & Kinetic Motion', detail: 'Assembles pacing, kinetic text, and high-contrast captions' },
      'vid-out': { label: 'Final Master Video', detail: 'Clean rendered video ready for visual QA check' },
      'vid-ho': { label: 'Send to Supervisor', detail: 'Hands render to 12-supervisor for video-check' },
    },
  },
  '07-konten-edukasi-motivasi': {
    name: 'Education & Motivation Content',
    role: 'Hooks, Scripts, Social Copy & Content Calendar',
    summary: 'Crafts engaging educational and motivational scripts, opening hooks, carousels, SEO copy, and content calendars.',
    nodes: {
      'knt-brief': { label: 'Audience & Hook Brief', detail: 'Target audience framing, tone, and sharp opening hooks' },
      'knt-write': { label: 'Write Script & Copy', detail: 'Anti-cliche educational scripts and social captions' },
      'knt-out': { label: 'Script & Calendar Pack', detail: 'Ready-to-shoot scripts and multi-platform copy' },
      'knt-ho': { label: 'Send to Video/Motion', detail: 'Hands final script to 06-video-motion' },
    },
  },
  '08-researcher-rekomendasi': {
    name: 'Researcher & Recommendations',
    role: 'Local/Online Reference Hunter, Benchmarks & Trade-offs',
    summary: 'Finds verified local and online references, compares technical/creative options, and delivers objective recommendations.',
    nodes: {
      'res-src': { label: 'Research & Reference Hub', detail: 'Web search, OpenAlex literature, and video breakdown' },
      'res-eval': { label: 'Compare Trade-offs', detail: 'Evaluates options with evidence and clear pros/cons' },
      'res-out': { label: 'Verified Research Brief', detail: 'Source-cited recommendations ready for specialist teams' },
      'res-ho': { label: 'Distribute Brief', detail: 'Shares brief with Orchestrator and specialist agents' },
    },
  },
  '09-file-manager': {
    name: 'File Manager',
    role: 'Folder Governance, snake_case Naming & Archiving',
    summary: 'Keeps repositories and Drive folders clean with snake_case naming, index maps, and safe _archive/ moves.',
    nodes: {
      'fm-rules': { label: 'Folder & Naming Policy', detail: 'snake_case convention, module governance, and doc index' },
      'fm-sort': { label: 'Organize & Archive', detail: 'Moves stale files to _archive/ without silent deletion' },
      'fm-out': { label: 'Clean Archive Index', detail: 'Structured directory tree and updated onboarding map' },
      'fm-ho': { label: 'Report to Orchestrator', detail: 'Confirms clean repo and archive structure' },
    },
  },
  '10-release': {
    name: 'Release & Deploy',
    role: 'Git Workflow, CI/CD, Production Deploy & Rollback',
    summary: 'Handles conventional English Git commits, branching, CI/CD pipelines, Vercel/Cloudflare deploys, and rollback plans.',
    nodes: {
      'rel-git': { label: 'Git & CI/CD Pipeline', detail: 'Clean branch history, env-vars hygiene, and build checks' },
      'rel-push': { label: 'Commit, Push & Deploy', detail: 'Ships verified release only after explicit Iky approval' },
      'rel-out': { label: 'Live Release & Rollback', detail: 'Healthy production URL with documented rollback steps' },
      'rel-ho': { label: 'Confirm to Orchestrator', detail: 'Reports live deployment status to 00-orchestrator' },
    },
  },
  '11-security': {
    name: 'Security Auditor',
    role: 'Secrets, RLS, CSP, CORS & Dependency Safety',
    summary: 'Audits code and configs for secret leaks, RLS policies, CSP/CORS headers, auth flaws, and unsafe dependencies.',
    nodes: {
      'sec-scan': { label: 'Security Checklist', detail: 'Secret scan, CSP/CORS, auth, RLS, and cookie checks' },
      'sec-check': { label: 'Audit Deliverables', detail: 'Flags critical vulnerabilities before any public release' },
      'sec-rep': { label: 'Security Audit Report', detail: 'Zero critical findings clearance for Supervisor gate' },
      'sec-ho': { label: 'Send to Supervisor', detail: 'Delivers security clearance to 12-supervisor' },
    },
  },
  '12-supervisor': {
    name: 'Supervisor',
    role: 'Final Quality Gate & PASS / REVISE / BLOCK Verdict',
    summary: 'Verifies deliverable completeness, test evidence, and Tim Agent Iky rules before issuing PASS, REVISE, or BLOCK.',
    nodes: {
      'sup-gate': { label: 'Verification Gate', detail: 'Checks tests, build, visual QA, and rule compliance' },
      'sup-rev': { label: 'Final Quality Review', detail: 'Inspects cross-agent outputs against acceptance criteria' },
      'sup-dec': { label: 'PASS / REVISE / BLOCK', detail: 'Issues clear verdict with actionable evidence' },
      'sup-ho': { label: 'Report to Orchestrator', detail: 'Hands PASS verdict to 00-orchestrator for Iky approval' },
    },
  },
}

const MCP_EN: Record<
  string,
  {
    name: string
    category: string
    summary: string
    diagnostic: string
    healthyDiagnostic: string
    errorDiagnostic: string
  }
> = {
  'mcp-filesystem': {
    name: 'MCP Filesystem & Assets',
    category: 'Storage & Media',
    summary: 'Provides fast read/write access to video assets, report templates, 3D libraries, and local studio files.',
    diagnostic: 'Local stdio connection & SSD cache healthy; 420 MB/s read throughput with zero I/O errors.',
    healthyDiagnostic: 'Local stdio connection & SSD cache healthy; 420 MB/s read throughput with zero I/O errors.',
    errorDiagnostic: 'Simulated I/O fault: asset mount locked (read/write timeout); restart MCP node to recover.',
  },
  'mcp-git-ci': {
    name: 'MCP Git & Deploy Bridge',
    category: 'Version Control & CI/CD',
    summary: 'Connects Deploy & Git agents to repositories, pull requests, release tags, and production CI/CD pipelines.',
    diagnostic: 'Repository webhooks and CI/CD runners online; 0 stalled build jobs.',
    healthyDiagnostic: 'Repository webhooks and CI/CD runners online; 0 stalled build jobs.',
    errorDiagnostic: 'Simulated gateway fault: CI/CD runner failed to answer repository webhook; node restart required.',
  },
  'mcp-render-gpu': {
    name: 'MCP Video Render & GPU',
    category: 'Media Transcoding',
    summary: 'GPU acceleration node for batch LUT color grading, motion graphics, kinetic typography, and transcoding.',
    diagnostic: 'Encoder worker hit VRAM out-of-memory during 4K render queue; restart node or clear GPU cache required.',
    healthyDiagnostic: 'GPU VRAM cache cleared and encoder worker recovered; LUT & motion pipelines ready for jobs.',
    errorDiagnostic: 'Encoder worker hit VRAM out-of-memory during 4K render queue; restart node or clear GPU cache required.',
  },
  'mcp-browser-research': {
    name: 'MCP Web Research & Trends',
    category: 'Research & Reference',
    summary: 'Gathers online/local video trend references, research literature, and verified citations for Research & Script.',
    diagnostic: 'Trend index and sandboxed crawler operating normally within safe domain allowlists.',
    healthyDiagnostic: 'Trend index and sandboxed crawler operating normally within safe domain allowlists.',
    errorDiagnostic: 'Simulated crawler fault: trend index rate quota exceeded and queue paused; restart node to recover.',
  },
  'mcp-design-hub': {
    name: 'MCP Design & 3D Asset Hub',
    category: 'Creative & Components',
    summary: 'Syncs PPT components, Canva templates, design tokens, and PBR 3D mesh packs for Team Design.',
    diagnostic: 'Component library sync and texture validation completing in under 20ms.',
    healthyDiagnostic: 'Component library sync and texture validation completing in under 20ms.',
    errorDiagnostic: 'Simulated sync fault: 3D asset & Canva template cache out of sync; node restart required.',
  },
  'mcp-security-scanner': {
    name: 'MCP Security & SAST Daemon',
    category: 'Security & Compliance',
    summary: 'Scans code vulnerabilities, secret leaks, CSP headers, and sandbox policies for the Security Team.',
    diagnostic: 'Internal mTLS scanner daemon certificate expired; certificate rotation needed to restore auto-scans.',
    healthyDiagnostic: 'mTLS certificate rotated and SAST/CSP scanner daemon is actively monitoring all deliverables.',
    errorDiagnostic: 'Internal mTLS scanner daemon certificate expired; certificate rotation needed to restore auto-scans.',
  },
}

const SCENARIO_TITLE_EN: Record<string, string> = {
  'Menerima permintaan baru': 'Receiving new request',
  'Researcher & UI/UX menyiapkan referensi dan spesifikasi desain':
    'Researcher & UI/UX preparing references and design specs',
  'Spesialis IoT, Software/Web, 3D, Video, Konten & Dokumen berproduksi':
    'IoT, Software/Web, 3D, Video, Content & Document specialists in production',
  'Security mengaudit keamanan & Supervisor melakukan review':
    'Security auditing safety & Supervisor reviewing deliverables',
  'Menunggu approval Iky sebelum Release publik':
    'Awaiting Iky approval before public Release',
  'Release melakukan push/deploy & File Manager merapikan arsip':
    'Release pushing/deploying & File Manager organizing archives',
  'Selesai: seluruh alur kerja Tim Agent Iky tervalidasi':
    'Completed: full Tim Agent Iky workflow validated',
}

const NOTE_EN: Record<string, string> = {
  'Memecah tugas dari Iky dan menyusun brief untuk 12 spesialis...':
    'Breaking down tasks from Iky and drafting briefs for 12 specialists...',
  'Menugaskan Researcher dan UI/UX lebih dulu...':
    'Assigning Researcher and UI/UX first...',
  'Mencari referensi lokal/online dan membandingkan trade-off...':
    'Searching local/online references and comparing trade-offs...',
  'Menyusun wireframe, design token, dan cek kontras WCAG AA...':
    'Building wireframes, design tokens, and WCAG AA contrast checks...',
  'Ringkasan riset dan sumber diserahkan.':
    'Research summary and cited sources delivered.',
  'Spesifikasi layar dan token desain siap dipakai.':
    'Screen specifications and design tokens ready for build.',
  'Menulis firmware ESP32/LoRa dan format payload data...':
    'Writing ESP32/LoRa firmware and telemetry payload schema...',
  'Membangun dashboard React/Vite dan integrasi Supabase...':
    'Building React/Vite dashboard and Supabase integration...',
  'Merapikan scene 3D, pencahayaan, dan animasi karakter...':
    'Polishing 3D scene, lighting rig, and character animation...',
  'Menulis naskah, hook, dan kalender konten edukasi...':
    'Writing educational scripts, hooks, and content calendar...',
  'Mengedit klip, kinetic typography, dan subtitle...':
    'Editing clips, kinetic typography, and synced subtitles...',
  'Menyusun PPT, laporan, dan README teknis bersumber...':
    'Compiling PPT decks, reports, and cited technical READMEs...',
  'Memeriksa secret, RLS, CSP, CORS, dan dependensi...':
    'Auditing secrets, RLS, CSP, CORS, and dependencies...',
  'Memeriksa kelengkapan hasil dan kepatuhan aturan tim...':
    'Reviewing deliverable completeness and team rule compliance...',
  '0 temuan kritis. Aman untuk rilis.':
    '0 critical findings. Clear for release.',
  'Keputusan: LOLOS. Siap diserahkan ke Orchestrator.':
    'Verdict: PASS. Ready to hand off to Orchestrator.',
  'Lolos Security & Supervisor. Menunggu persetujuan Iky untuk push/deploy...':
    'Passed Security & Supervisor. Awaiting Iky approval to push/deploy...',
  'Persetujuan Iky diterima. Memantau Release & File Manager...':
    'Iky approval received. Monitoring Release & File Manager...',
  'Commit bahasa Inggris, push ke repo, dan deploy produksi...':
    'English commit, repository push, and production deploy...',
  'Merapikan folder snake_case dan mengarsipkan ke _archive/...':
    'Organizing snake_case folders and archiving to _archive/...',
  'Laporan akhir siap untuk Iky.':
    'Final report ready for Iky.',
  'Rilis selesai dan catatan rollback tersimpan.':
    'Release completed and rollback notes saved.',
  'Struktur folder dan arsip rapi.':
    'Folder structure and archives cleanly organized.',
}

export function getDictionary(locale: Locale): UiDictionary {
  return locale === 'en' ? EN_DICT : ID_DICT
}

export function getRoomLabel(roomId: RoomId, fallbackLabel: string, locale: Locale): string {
  if (locale === 'en') {
    return ROOM_LABELS_EN[roomId]?.label ?? fallbackLabel
  }
  return fallbackLabel
}

export function getRoomSummary(roomId: RoomId, fallbackSummary: string, locale: Locale): string {
  if (locale === 'en') {
    return ROOM_LABELS_EN[roomId]?.summary ?? fallbackSummary
  }
  return fallbackSummary
}

export function getTeamName(teamId: string | undefined, fallbackName: string, locale: Locale): string {
  if (locale === 'en' && teamId && TEAM_NAMES_EN[teamId]) {
    return TEAM_NAMES_EN[teamId]!
  }
  return fallbackName
}

const SKILL_SUMMARY_EN: Record<string, string> = {
  // Orchestrator
  'writing-plans': 'Drafts PRDs, milestones, work plans, and cross-team dependencies.',
  'dispatching-parallel-agents': 'Dispatches independent tasks so specialist agent teams run in parallel.',
  'subagent-driven-development': 'Coordinates subagent delegation, proof audits, and structured handoffs.',
  'change-impact': 'Analyzes cross-module blast radius, data contracts, and ADR alignment.',
  'verification-before-completion': 'Enforces test and audit evidence gates before closing any milestone.',
  // VideoProducer
  ffmpeg: 'Local video/audio processing: cutting, speed ramps, concat, and transcoding.',
  'video-edit': 'Rapid timeline editing, short-form clipping, and JJ beat synchronization.',
  'talking-head-cut': 'Automatically trims pauses, filler words, and retakes in speaker recordings.',
  'shot-composition': 'Shapes shot framing, cut rhythm, and cohesive visual transitions.',
  'video-delivery-specs': 'Configures 16:9/9:16 aspect ratios, bitrates, and platform safe zones.',
  'visual-style': 'Calibrates cinematic color palettes, studio LUTs, and exposure balance.',
  'media-use': 'Applies color grading, fixes flat/dark footage looks, and balances audio.',
  'speech-to-text': 'High-accuracy audio transcription for multilingual captioning.',
  'remotion-captions': 'Frame-accurate SRT/VTT caption timing and screen legibility.',
  'caption-animation': 'High-contrast animated subtitle styling for vertical and horizontal video.',
  hyperframes: 'Builds and renders HTML/GSAP motion videos for explainers and promos.',
  'remotion-video-creation': 'Produces programmatic React/Remotion animations and dynamic data visuals.',
  'kinetic-typography': 'Creates kinetic typography and beat-synced lyric video animations.',
  'motion-graphics': 'Designs motion graphics, dynamic callouts, and visual explainer elements.',
  'lower-thirds': 'Builds speaker nameplates, segment titles, and broadcast lower-third overlays.',
  'svg-character-animation': 'Animates SVG character rigs with GSAP and frame-accurate control.',
  // Script & Technical Writer
  'video-breakdown': 'Analyzes reference videos shot-by-shot: transitions, pacing, text, and beats.',
  'video-understand': 'Extracts keyframes and local transcripts for rapid video study.',
  'video-download': 'Downloads reference videos and captions for local production research.',
  'style-sampling': 'Distills proven video style formulas into reusable team moodboards.',
  'reverse-any-video': 'Maps reference video structures into editable production blueprints.',
  'article-writing': 'Writes structured scripts, opening hooks, and consistent narrative arcs.',
  'antislop-copywriting': 'Polishes sharp, human-sounding copy free of generic AI phrasing.',
  'explainer-video': 'Crafts two-column scripts (narration + visual/audio cues) for explainers.',
  'prompt-optimizer': 'Designs clear, testable prompts and technical briefs across agents.',
  seo: 'Optimizes titles, descriptions, and keywords for stronger discoverability.',
  // Design
  'threejs-fundamentals': 'Sets up Three.js scenes, cameras, transforms, and clean resource disposal.',
  'threejs-geometry': 'Builds procedural geometry, instancing, and lightweight modular 3D components.',
  'threejs-materials': 'Tunes PBR materials, procedural textures, and surface lighting response.',
  'threejs-lighting': 'Configures studio lighting rigs, lightweight shadows, and day/evening moods.',
  'threejs-asset-pipeline': 'Optimizes and validates glTF/GLB 3D assets for fast web loading.',
  'canva-cli': 'Automates programmatic creation, editing, and export of Canva designs.',
  'canva-brand-check': 'Validates brand colors, typography, and layout consistency in Canva.',
  'uiux-slides': 'Designs strategic presentation decks with high-contrast visual hierarchy.',
  'frontend-slides': 'Builds and converts interactive PPT/HTML presentation decks.',
  'uiux-design-system': 'Architects three-layer design tokens, typography scales, and UI specs.',
  'antislop-ui': 'Crafts clean interfaces with measured contrast and responsive layout polish.',
  // Programmer Software
  'typescript-patterns': 'Applies strict TypeScript, safe type narrowing, and clean module boundaries.',
  'react-patterns': 'Builds React 18/19 component architectures with disciplined hooks and state.',
  'python-patterns': 'Writes idiomatic Python automation scripts and services with type hints.',
  'api-design': 'Designs clean API contracts, payload validation, and consistent error responses.',
  'coding-standards': 'Enforces naming, readability, immutability, and maintainability conventions.',
  'systematic-debugging': 'Performs structured root-cause investigation before applying bug fixes.',
  'threejs-performance': 'Optimizes WebGL draw calls, instancing, GPU memory, and 60 FPS stability.',
  'memory-leak-debugging': 'Audits heap snapshots and eliminates JS/WebGL memory leaks.',
  'debug-optimize-lcp': 'Profiles and accelerates initial load times and Core Web Vitals.',
  'error-handling': 'Implements typed errors, fallback boundaries, and resilient recovery paths.',
  // Research
  'research-ops': 'Conducts evidence-first current-state research with verified source attribution.',
  'deep-research': 'Runs multi-source deep dives, sub-question planning, and inline citations.',
  'exa-search': 'Executes precise neural searches across web, code, and technical benchmarks.',
  'market-research': 'Delivers competitive analysis, market sizing, and data-backed industry intel.',
  'scientific-db-openalex-database': 'Queries verified scientific literature and academic citations via OpenAlex.',
  'scientific-thinking-literature-review': 'Performs systematic thematic synthesis and evidence-gap mapping.',
  'scientific-thinking-scholar-evaluation': 'Evaluates methodological rigor, data bias, and confidence levels.',
  'beautiful-mermaid': 'Visualizes research flows, comparison matrices, and system diagrams.',
  brainstorming: 'Frames strategic solution options and trade-offs from verified findings.',
  // Reviewer
  'tdd-workflow': 'Builds automated unit, integration, and edge-case test suites with high coverage.',
  'react-testing': 'Tests React components, user flows, and accessibility with Testing Library.',
  'e2e-testing': 'Runs end-to-end Playwright browser tests across critical user journeys.',
  'verification-loop': 'Executes six-phase quality gates: build, typecheck, tests, security, and diff.',
  'python-testing': 'Verifies Python scripts and services automatically with pytest.',
  'a11y-debugging': 'Audits WCAG accessibility: color contrast, keyboard flow, focus, and ARIA.',
  'chrome-devtools': 'Inspects live browser rendering, console logs, network, and mobile layouts.',
  'video-check': 'Runs pre-release video QA for frame glitches, audio clipping, and legibility.',
  'antislop-human': 'Reviews readability, visual hierarchy, and human interaction affordances.',
  'requesting-code-review': 'Applies structured quality checklists before Orchestrator sign-off.',
  // Report
  'google-workspace-ops': 'Coordinates unified reporting workflows across Docs, Sheets, and Slides.',
  gdocs: 'Drafts structured executive reports, milestone recaps, and meeting minutes.',
  gsheets: 'Compiles project metrics, task progress, and measurable KPI tables.',
  gslides: 'Assembles executive milestone summary decks ready for briefings.',
  'docs-governance': 'Governs documentation structure, ADR indexes, link validity, and archives.',
  'codebase-onboarding': 'Produces architecture maps, onboarding guides, and AGENTS.md references.',
  slideshow: 'Maintains reusable presentation templates for briefings and recurring reports.',
  'writing-skills': 'Standardizes agent specifications, handoff templates, and reusable SOPs.',
  // Deploy & Git
  'git-workflow': 'Manages branching strategies, conventional commits, clean history, and merges.',
  'finishing-a-development-branch': 'Completes branch verification, PR checklists, and clean release tagging.',
  'using-git-worktrees': 'Isolates parallel branch workspaces without polluting the main tree.',
  artifacts: 'Manages versioned repository artifacts and secure Git remote operations.',
  'deployment-patterns': 'Implements CI/CD pipelines, health checks, rollback plans, and release gates.',
  'deployments-cicd': 'Configures production builds, release promotions, and Vercel CI/CD.',
  'docker-patterns': 'Builds secure, lightweight, deterministic container images.',
  wrangler: 'Handles edge deployments, preview environments, and Cloudflare configuration.',
  'env-vars': 'Manages production environment variables safely without exposing secrets.',
  // Security
  'security-review': 'Audits input handling, XSS/SSRF defenses, authentication, and API safety.',
  'client-side-security': 'Validates CSP headers, iframe sandboxing, URL policies, and browser safety.',
  'vercel-firewall': 'Configures web application firewall rules, rate limits, and perimeter defense.',
  'firebase-security-rules-auditor': 'Audits backend/storage access rules for least-privilege enforcement.',
  auth: 'Validates authentication flows, PBKDF2 access locks, and safe session boundaries.',
  'access-protected-vercel-deployment': 'Protects preview and production deployments against unauthorized exposure.',
  'cookie-debugging': 'Audits browser cookies, local storage hygiene, and privacy flags.',
  'cloudflare-one': 'Enforces zero-trust access policies, network protection, and MCP governance.',
  'firebase-auth-basics': 'Applies identity management standards, token controls, and secret hygiene.',
  // Additional Tim Agent Iky skills
  'cpp-coding-standards': 'Applies modern, safe C++ Core Guidelines for embedded firmware and ESP32/Arduino.',
  'rust-patterns': 'Writes idiomatic, memory-safe Rust for reliable systems and embedded tooling.',
  'cli-anything': 'Builds structured CLI wrappers and local device/tool automation scripts.',
  supabase: 'Configures Supabase Auth, Postgres, Edge Functions, and Row Level Security.',
  'postgres-patterns': 'Designs normalized PostgreSQL schemas, indexes, and performant RLS policies.',
  'antislop-layoutmobile': 'Ensures clean mobile-to-desktop reflow, zero horizontal overflow, and safe tap targets.',
  figma: 'Bridges Figma design systems, components, and layouts into production web code.',
  'threejs-animation': 'Implements keyframe, skeletal, procedural motion, and clip blending in Three.js.',
  'blender-motion-state-inspection': 'Inspects Blender character rigs, ground contact, facing direction, and motion alignment.',
  'canva-instagram-post': 'Designs editable Instagram feed posts, Stories, and carousels in Canva.',
  'module-governance': 'Maintains clean module boundaries, folder ownership, and dependency hygiene.',
  gdrive: 'Organizes, searches, and archives shared project assets in Google Drive.',
}

const EDGE_LABEL_EN: Record<string, string> = {
  template: 'template',
  draft: 'draft',
  'bantu pecah': 'split help',
  tiket: 'tickets',
  status: 'status',
  delegasi: 'delegate',
  bukti: 'evidence',
}

export function localizeAgent(agent: Agent, locale: Locale): Agent {
  if (locale === 'id') return agent
  const tr = AGENT_EN[agent.id]
  if (!tr) return agent
  return {
    ...agent,
    name: tr.name,
    role: tr.role,
    summary: tr.summary,
    teamName: agent.teamId ? TEAM_NAMES_EN[agent.teamId] ?? agent.teamName : agent.teamName,
    skills: agent.skills?.map((skill) => ({
      ...skill,
      summary: SKILL_SUMMARY_EN[skill.id] ?? skill.summary,
    })),
    graph: {
      nodes: agent.graph.nodes.map((node) => {
        const nodeTr = tr.nodes?.[node.id]
        return nodeTr ? { ...node, label: nodeTr.label, detail: nodeTr.detail } : node
      }),
      edges: agent.graph.edges.map((edge) =>
        edge.label && EDGE_LABEL_EN[edge.label]
          ? { ...edge, label: EDGE_LABEL_EN[edge.label] }
          : edge,
      ),
    },
  }
}

export function localizeMcpServer(server: McpServerNode, locale: Locale): McpServerNode {
  if (locale === 'id') return server
  const tr = MCP_EN[server.id]
  if (!tr) return server
  return {
    ...server,
    name: tr.name,
    category: tr.category,
    summary: tr.summary,
    diagnostic: tr.diagnostic,
    healthyDiagnostic: tr.healthyDiagnostic,
    errorDiagnostic: tr.errorDiagnostic,
  }
}

const URL_ERROR_EN: Record<UrlValidationErrorCode, string> = {
  EMPTY: 'Enter a target URL first.',
  TOO_LONG: 'URL exceeds the 2048-character limit.',
  CONTROL_CHAR: 'URL contains disallowed control characters.',
  DANGEROUS_SCHEME: 'This URL scheme is blocked for browser security.',
  INVALID_FORMAT: 'Invalid URL format.',
  DISALLOWED_PROTOCOL: 'Only HTTPS URLs are allowed in the browser panel.',
  EMBEDDED_CREDENTIALS: 'URLs with embedded username or password are rejected.',
  PRIVATE_NETWORK: 'Access to local or private network addresses is blocked.',
}

export function localizeUrlError(
  code: UrlValidationErrorCode,
  fallbackReason: string,
  locale: Locale,
): string {
  if (locale === 'en') {
    return URL_ERROR_EN[code] ?? fallbackReason
  }
  return fallbackReason
}

export function localizeStepTitle(title: string | null, locale: Locale): string | null {
  if (!title || locale === 'id') return title
  return SCENARIO_TITLE_EN[title] ?? title
}

export function localizeAgentNote(note: string | undefined, locale: Locale): string | undefined {
  if (!note || locale === 'id') return note
  return NOTE_EN[note] ?? note
}

export function readSavedLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return saved === 'en' ? 'en' : 'id'
  } catch {
    return 'id'
  }
}

export function saveLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale)
  } catch {
    // Ignore storage quota / private mode failures
  }
}
