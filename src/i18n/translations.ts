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
    summary: 'Overview of the 44m x 28m modern corporate studio with 15 rooms, 20 agents, and MCP Server Room.',
  },
  'orchestrator-suite': {
    label: 'Orchestrator Suite',
    summary: 'Glass-walled Executive Command Suite for project planning, PRD drafting, and multi-team coordination.',
  },
  'team-video': {
    label: 'VideoProducer Team (3 Agents)',
    summary: 'Video studio for editing, color grading, subtitles, motion graphics, kinetic typography, lyric, JJ, clipping, and animation.',
  },
  'team-script': {
    label: 'Script & Technical Writer (2 Agents)',
    summary: 'Trend hunting room for online/local video references and scriptwriting for the VideoProducer team.',
  },
  'team-design': {
    label: 'Design Team (2 Agents)',
    summary: 'Creative studio for PPT decks, Canva layouts, 3D modeling, components, and visual asset systems.',
  },
  'team-dev': {
    label: 'Software Programmer Team (2 Agents)',
    summary: 'Software engineering suite for running code, building modules, debugging, and runtime optimization.',
  },
  'team-research': {
    label: 'Research Team (2 Agents)',
    summary: 'Research lab for data exploration, source validation, and strategic insight synthesis.',
  },
  'team-reviewer': {
    label: 'Reviewer Team (2 Agents)',
    summary: 'QA and review lab where agents test features, inspect visuals, and validate release readiness.',
  },
  'team-report': {
    label: 'Report Team (2 Agents)',
    summary: 'Reporting and templating office for executive summaries, SOP templates, and structured archives.',
  },
  'team-deploy': {
    label: 'Deploy & Git Team (2 Agents)',
    summary: 'Operations suite for Git version control, branching, CI/CD pipelines, and production deployment.',
  },
  'team-security': {
    label: 'Security Team (2 Agents)',
    summary: 'Security audit room inspecting code safety, secret redaction, CSP compliance, and MCP integrity.',
  },
  'server-room': {
    label: 'Server Room (MCP)',
    summary: 'Interactive MCP data center housing 6 server racks showing both healthy (green) and error (red) nodes.',
  },
  meeting: {
    label: 'Main Meeting Room',
    summary: '20-seat executive conference room where all offline agents gather neatly and hold approval briefings.',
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
}

const TEAM_NAMES_EN: Record<string, string> = {
  orchestrator: 'Orchestrator',
  'team-video': 'VideoProducer Team',
  'team-script': 'Script & Technical Writer Team',
  'team-design': 'Design Team',
  'team-dev': 'Software Programmer Team',
  'team-research': 'Research Team',
  'team-reviewer': 'Reviewer Team',
  'team-report': 'Report Team',
  'team-deploy': 'Deploy & Git Team',
  'team-security': 'Security Team',
}

interface AgentTranslation {
  name: string
  role: string
  summary: string
  nodes?: Record<string, { label: string; detail: string }>
}

const AGENT_EN: Record<string, AgentTranslation> = {
  orchestrator: {
    name: 'Orchestrator',
    role: 'Task Coordinator',
    summary:
      'Executive Command Suite: creates project plans, drafts PRDs, delegates across 9 multi-agent teams, tracks quality & security, and presents outcomes for approval.',
    nodes: {
      'sw-papan': { label: 'Task board', detail: 'Tracks cross-team tickets and milestones across 9 teams' },
      'sw-prd': { label: 'PRD Document', detail: 'Strategic plan in docs/plan/plan.md and decisions.md' },
      'sw-llm': { label: 'LLM Assistant', detail: 'Formulates plans and decomposes multi-agent tasks' },
      'pr-terima': { label: 'Receive request', detail: 'Reads project goals and user constraints' },
      'pr-prd': { label: 'Draft PRD', detail: 'Creates planning scope and completion criteria' },
      'pr-pecah': { label: 'Break down tasks', detail: 'Delegates work across specialist teams' },
      'pr-approval': { label: 'Request approval', detail: 'Presents final outcomes in the Main Meeting Room' },
      'pr-evaluasi': { label: 'Review & evaluate', detail: 'Verifies QA, security audits, and closes milestone' },
      'ho-tim': { label: 'Delegate to teams', detail: 'Dispatches Video, Script, Design, Dev, Research, Security, Reviewer, Deploy & Report' },
      'ar-prd': { label: 'PRD', detail: 'Plan document and architectural decisions' },
      'ar-tugas': { label: 'Task list', detail: 'Measurable work tickets for each specialist agent' },
      'ar-ceklis': { label: 'Checklist report', detail: 'Summary of outcomes and verified milestone proof' },
    },
  },
  'video-editor': {
    name: 'Video Editor & Clipper',
    role: 'Editing, JJ & Clipping Specialist',
    summary: 'Edits multi-format videos, cuts short clips, crafts JJ beat-synced transitions, and shapes narrative pacing.',
    nodes: {
      've-nle': { label: 'Multi-Track NLE Suite', detail: 'Video editing timeline, JJ beat markers, and rapid cutting' },
      've-clip': { label: 'Clipping & Beat Cut', detail: 'Selects key moments, short clips, and audio rhythm sync' },
      've-rough': { label: 'Rough & JJ Cut', detail: 'Locked timeline ready for grading and motion graphics' },
      've-handoff': { label: 'Send to Colorist', detail: 'Delivers locked timeline for color grading and subtitles' },
    },
  },
  'video-colorist': {
    name: 'Colorist & Subtitler',
    role: 'Color Grading & Subtitle Specialist',
    summary: 'Applies cinematic LUT color grading, exposure balancing, and frame-accurate multilingual subtitles.',
    nodes: {
      'vc-lut': { label: 'Color Grading Panel', detail: 'Color calibration, tone curves, and studio LUT profiles' },
      'vc-sub': { label: 'SRT Subtitle Engine', detail: 'Caption timing sync, typography styling, and contrast checks' },
      'vc-grade': { label: 'Grading & Subtitles', detail: 'Matches clip colors and builds readable precision captions' },
      'vc-master': { label: 'Graded + Sub Master', detail: 'Color-graded video with clean subtitles ready for finish' },
    },
  },
  'video-motion': {
    name: 'Motion & Kinetic Artist',
    role: 'Motion Graphics, Kinetic & Animation Specialist',
    summary: 'Produces motion graphics, kinetic typography, lyric videos, vector/3D animations, and visual effects.',
    nodes: {
      'vm-ae': { label: 'Motion Compositor', detail: 'Keyframe animation, kinetic typography, and lyric sync' },
      'vm-anim': { label: 'Motion & Typography', detail: 'Builds kinetic text, lyric animations, and explainer graphics' },
      'vm-render': { label: 'Final Animation Pack', detail: 'Motion overlays, animations, and HD final master' },
      'vm-handoff': { label: 'Send to Reviewer', detail: 'Delivers finished video for visual and audio validation' },
    },
  },
  'script-trend': {
    name: 'Trend & Reference Hunter',
    role: 'Online & Local Video Reference Researcher',
    summary: 'Discovers video references from online trends and local archives to inspire visual pacing and formats.',
    nodes: {
      'st-radar': { label: 'Trend & Archive Radar', detail: 'Tracks current online video trends and local reference libraries' },
      'st-curate': { label: 'Curate References', detail: 'Filters editing styles, viral hooks, and relevant samples' },
      'st-board': { label: 'Reference Moodboard', detail: 'Timestamped online and local reference clip list' },
      'st-handoff': { label: 'Hand to Script Writer', detail: 'Supplies trend references as foundation for scriptwriting' },
    },
  },
  'script-writer': {
    name: 'Script & Technical Writer',
    role: 'Video Script & Technical Documentation Writer',
    summary: 'Writes structured video scripts, hooks, visual/audio cues, and technical guides for VideoProducer.',
    nodes: {
      'sw-editor': { label: 'Script & Shotlist Editor', detail: 'Two-column script format with narration, visual cues, and timing' },
      'sw-draft': { label: 'Draft Video Script', detail: 'Turns trend references into production-ready scripts & storyboards' },
      'sw-script': { label: 'Final Video Script', detail: 'Complete script with subtitle and motion graphic cues' },
      'sw-handoff': { label: 'Send to VideoProducer', detail: 'Delivers locked script to the video production team' },
    },
  },
  'design-3d': {
    name: '3D & Component Designer',
    role: '3D Modeling & Component Designer',
    summary: 'Crafts 3D models, reusable UI/3D components, PBR materials, lightweight lighting, and interactive assets.',
    nodes: {
      'd3-tool': { label: 'Blender & Three.js', detail: '3D modeling, component systems, and geometry optimization' },
      'd3-build': { label: 'Build 3D & Components', detail: 'Constructs lightweight meshes, textures, and modular parts' },
      'd3-pack': { label: '3D Asset Pack', detail: 'Ready-to-use 3D models and reusable components' },
    },
  },
  'design-visual': {
    name: 'PPT & Canva Designer',
    role: 'Presentation Deck & Canva Designer',
    summary: 'Designs executive PPT decks, Canva layouts, infographics, thumbnails, and cohesive brand visual kits.',
    nodes: {
      'dv-canva': { label: 'PPT & Canva Studio', detail: 'Slide grids, Canva templates, and typography palettes' },
      'dv-layout': { label: 'Visual & Slide Layout', detail: 'Shapes clear information hierarchy and high-contrast slides' },
      'dv-deck': { label: 'PPT Deck & Canva Kit', detail: 'Final presentation deck and ready-to-share graphics pack' },
      'dv-handoff': { label: 'Deliver to Report & Lead', detail: 'Hands deck visuals to briefing and reporting teams' },
    },
  },
  'dev-coder': {
    name: 'Software Engineer',
    role: 'Feature Developer & Code Runner',
    summary: 'Writes and executes application code, builds TypeScript/React/Three.js modules, and automates builds.',
    nodes: {
      'dc-ide': { label: 'IDE & Runtime CLI', detail: 'Code editor, TypeScript compiler, and execution terminal' },
      'dc-code': { label: 'Write & Run Code', detail: 'Implements features, components, and API integrations' },
      'dc-build': { label: 'App Module Build', detail: 'Cleanly compiled bundle ready for debugger verification' },
    },
  },
  'dev-debugger': {
    name: 'Debug & Runtime Engineer',
    role: 'Debugging & Performance Optimization Specialist',
    summary: 'Performs deep debugging, stack-trace analysis, bug fixes, and WebGL draw-call/memory optimizations.',
    nodes: {
      'dd-prof': { label: 'Debugger & Profiler', detail: 'Breakpoint tracing, FPS profiler, and memory inspector' },
      'dd-fix': { label: 'Debug & Optimize', detail: 'Isolates root causes and slashes rendering overhead' },
      'dd-patch': { label: 'Stable Light Patch', detail: 'Verified fixes with zero console errors' },
      'dd-handoff': { label: 'Send to Security & QA', detail: 'Hands stable build for security audit and QA review' },
    },
  },
  'research-analyst': {
    name: 'Research Analyst',
    role: 'Research Analyst & Source Collector',
    summary: 'Collects technical benchmarks, literature, market data, and validates source credibility.',
    nodes: {
      'ra-db': { label: 'Research Database', detail: 'Literature index, benchmark archives, and MCP web search' },
      'ra-gather': { label: 'Collect Sources', detail: 'Filters relevant evidence and validates citations' },
      'ra-raw': { label: 'Verified Evidence List', detail: 'Curated set of factual references and figures' },
    },
  },
  'research-synth': {
    name: 'Data Synthesizer',
    role: 'Data Synthesis & Strategic Insights Analyst',
    summary: 'Transforms raw research findings into structured actionable briefs for every specialist team.',
    nodes: {
      'rs-board': { label: 'Synthesis Board', detail: 'Maps data correlations, hypotheses, and core takeaways' },
      'rs-synth': { label: 'Synthesize Findings', detail: 'Drafts evidence-backed strategic recommendations' },
      'rs-brief': { label: 'Verified Research Brief', detail: 'Factual cross-team insight document' },
      'rs-handoff': { label: 'Distribute to Teams', detail: 'Shares brief with Orchestrator, Script, Design, and Dev' },
    },
  },
  'reviewer-qa': {
    name: 'QA & Functional Tester',
    role: 'Functional & Edge-Case Tester',
    summary: 'Tests every feature hands-on, runs automated unit tests and simulations, and prevents regressions.',
    nodes: {
      'rq-suite': { label: 'Vitest Test Suite', detail: 'Automated domain, navigation, security, and UI tests' },
      'rq-try': { label: 'Test & Probe Features', detail: 'Exercises user flows, controls, and boundary edge cases' },
      'rq-log': { label: 'Functional Test Proof', detail: 'Verified passing test run with zero critical defects' },
    },
  },
  'reviewer-ux': {
    name: 'Visual & Quality Validator',
    role: 'Visual & Final Quality Validator',
    summary: 'Inspects 3D scenes, video outputs, contrast, and accessibility to validate release quality.',
    nodes: {
      'ru-check': { label: 'Visual Quality Checklist', detail: 'Checks contrast, layout responsiveness, and i18n consistency' },
      'ru-val': { label: 'Inspect & Validate', detail: 'Reviews final deliverables across all specialist teams' },
      'ru-sign': { label: 'Review Sign-off', detail: 'Quality approval ready for human sign-off and deploy' },
      'ru-handoff': { label: 'Report to Orchestrator', detail: 'Delivers validation stamp to the Main Meeting Room' },
    },
  },
  'report-analyst': {
    name: 'Report & Analytics Writer',
    role: 'Project Report & Analytics Writer',
    summary: 'Compiles executive reports, milestone summaries, measured metrics, and cross-team results.',
    nodes: {
      'rp-bi': { label: 'Reporting Analytics Portal', detail: 'Aggregates metrics, task progress, and test outputs' },
      'rp-compile': { label: 'Compile Final Report', detail: 'Drafts crisp executive report grounded in real evidence' },
      'rp-doc': { label: 'Executive Report', detail: 'Final summary document ready for archive and briefing' },
    },
  },
  'report-template': {
    name: 'Template & Docs Architect',
    role: 'Templating & Archive Standards Designer',
    summary: 'Creates report templates, standardized handoff formats, SOPs, and auditable document archives.',
    nodes: {
      'rt-lib': { label: 'Template Library', detail: 'Markdown templates, report decks, and archive blueprints' },
      'rt-format': { label: 'Standardize Templates', detail: 'Unifies styling and verifies attachment completeness' },
      'rt-pack': { label: 'Template & Archive Pack', detail: 'Standardized documentation bundle ready for audit' },
      'rt-handoff': { label: 'Archive to Orchestrator', detail: 'Delivers final report package to project lead' },
    },
  },
  'deploy-git': {
    name: 'Git & Release Manager',
    role: 'Git, Branch & Release Version Manager',
    summary: 'Manages conventional commits, feature branches, merges, release tags, and repository changelogs.',
    nodes: {
      'dg-cli': { label: 'Git & Branch Guard', detail: 'Version control, main branch protection, and diff audit' },
      'dg-merge': { label: 'Commit, Merge & Tag', detail: 'Merges verified changes with a clean commit history' },
      'dg-tag': { label: 'Git Release Tag', detail: 'Locked release tag ready for deployment pipeline' },
    },
  },
  'deploy-ops': {
    name: 'CI/CD & Deploy Engineer',
    role: 'Production Deployment & CI/CD Specialist',
    summary: 'Executes production builds, CI/CD pipelines, edge deployments, post-release monitoring, and rollbacks.',
    nodes: {
      'do-pipe': { label: 'CI/CD Pipeline', detail: 'Automated Vite builds, CSP header checks, and deployment' },
      'do-ship': { label: 'Production Deploy', detail: 'Publishes production bundle and checks health endpoints' },
      'do-live': { label: 'Monitored Live Release', detail: 'Production app online with verified health status' },
      'do-handoff': { label: 'Confirm Release', detail: 'Confirms healthy deployment to Report and Orchestrator' },
    },
  },
  'sec-auditor': {
    name: 'Security Auditor',
    role: 'Code & Deliverable Security Checker',
    summary: 'Audits all deliverables for security: URL policy, iframe sandbox, CSP headers, and XSS/SSRF safety.',
    nodes: {
      'sa-sast': { label: 'SAST & CSP Scanner', detail: 'Static security audit, urlPolicy checks, and HTTP headers' },
      'sa-scan': { label: 'Audit Deliverable Safety', detail: 'Scans code, artifacts, and MCP links for vulnerabilities' },
      'sa-report': { label: 'Security Audit Report', detail: 'Verified checklist free of critical vulnerabilities' },
    },
  },
  'sec-compliance': {
    name: 'Privacy & Compliance Guard',
    role: 'Secret Redaction & Compliance Guardian',
    summary: 'Prevents token/key leaks, validates PBKDF2 access locks, and verifies privacy & MCP compliance.',
    nodes: {
      'sc-dlp': { label: 'Secret Redaction Filter', detail: 'Token/password redaction detector and access audit logs' },
      'sc-verify': { label: 'Privacy & MCP Audit', detail: 'Verifies all outputs and MCP server nodes follow policy' },
      'sc-cert': { label: 'Safe Release Clearance', detail: 'Security clearance for Reviewer and Deploy stages' },
      'sc-handoff': { label: 'Forward to Reviewer', detail: 'Grants security green light before final release' },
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
  'Tim Research & Script mencari referensi tren dan menyusun naskah':
    'Research & Script teams hunting trend references and drafting scripts',
  'Tim VideoProducer, Design & Software menjalankan produksi penuh':
    'VideoProducer, Design & Software teams running full production',
  'Tim Security & Reviewer memeriksa keamanan serta memvalidasi hasil kerja':
    'Security & Reviewer teams auditing safety and validating deliverables',
  'Menunggu approval manusia di Ruang Meeting Utama':
    'Awaiting human approval in the Main Meeting Room',
  'Tim Deploy & Git merilis ke produksi sementara Tim Report merangkum laporan':
    'Deploy & Git teams shipping to production while Report team compiles final docs',
  'Selesai: seluruh hasil tim tervalidasi dan dirilis':
    'Completed: all team deliverables validated and released',
}

const NOTE_EN: Record<string, string> = {
  'Menyusun planning proyek dan membagi tugas ke 9 tim spesialis multi-agen...':
    'Drafting project plan and delegating tasks across 9 multi-agent specialist teams...',
  'Menuju ruang riset untuk menyiapkan daftar sumber referensi.':
    'Heading to the research room to prepare verified reference sources.',
  'Menyiapkan papan sintesis temuan strategis.': 'Preparing strategic findings synthesis board.',
  'Membuka radar tren video online dan arsip referensi lokal.':
    'Opening online video trend radar and local reference archive.',
  'Menyiapkan format naskah video dan shotlist.': 'Preparing video script format and shotlist.',
  'Menyiapkan proyek 3D modelling dan komponen visual.': 'Preparing 3D modeling and visual component workspace.',
  'Menyiapkan template PPT dan papan Canva.': 'Preparing PPT templates and Canva artboards.',
  'Menyiapkan timeline NLE untuk editing dan clipping.': 'Setting up NLE timeline for editing and clipping.',
  'Menyiapkan profil LUT color grading dan subtitle.': 'Preparing color grading LUT profiles and subtitles.',
  'Menyiapkan komposisi motion graphic dan kinetic typography.':
    'Preparing motion graphics and kinetic typography compositions.',
  'Membuka workspace kode dan runtime build.': 'Opening code workspace and build runtime.',
  'Menyiapkan profiler performa dan debugger.': 'Preparing performance profiler and debugger.',
  'Menyiapkan pemindai keamanan hasil kerja.': 'Preparing deliverable security scanner.',
  'Memantau filter redaksi rahasia dan status MCP.': 'Monitoring secret redaction filters and MCP node status.',
  'Menyiapkan skenario pengujian fungsional.': 'Preparing functional test scenarios.',
  'Menyiapkan daftar validasi visual dan mutu.': 'Preparing visual and quality validation checklist.',
  'Menyiapkan struktur laporan analitik proyek.': 'Preparing project analytics report structure.',
  'Menyiapkan template laporan standar.': 'Preparing standardized report templates.',
  'Menyiapkan branch rilis dan kontrol versi Git.': 'Preparing release branch and Git version control.',
  'Menyiapkan pipeline CI/CD produksi.': 'Preparing production CI/CD pipeline.',
  'Mendelegasikan riset data serta pencarian referensi tren video...':
    'Delegating data research and video trend reference discovery...',
  'Mengumpulkan data benchmark dan referensi kredibel...': 'Collecting benchmark data and credible references...',
  'Menyusun brief riset valid lintas departemen...': 'Compiling verified research brief across departments...',
  'Mengkurasi referensi video tren online dan arsip lokal...':
    'Curating trending online video references and local archives...',
  'Menulis script video, hook, dan cue visual untuk Tim VideoProducer...':
    'Writing video scripts, hooks, and visual cues for VideoProducer...',
  'Daftar bukti riset valid telah dibagikan.': 'Verified research evidence list has been shared.',
  'Brief riset selesai dikirim ke seluruh tim.': 'Research brief delivered to all teams.',
  'Moodboard referensi tren diserahkan ke Script Writer.': 'Trend reference moodboard handed to Script Writer.',
  'Naskah final video selesai dikirim ke Tim VideoProducer.': 'Final video script delivered to VideoProducer.',
  'Melakukan editing video, clipping, dan ritme JJ...': 'Performing video editing, clipping, and JJ beat cuts...',
  'Menyelaraskan color grading sinematik dan subtitle presisi...':
    'Balancing cinematic color grading and precision subtitles...',
  'Membuat motion graphic, kinetic typography, lyric, dan animasi...':
    'Creating motion graphics, kinetic typography, lyric videos, and animations...',
  'Membangun model 3D ringan dan komponen modular...': 'Building lightweight 3D models and modular components...',
  'Merancang deck PPT eksekutif dan aset visual Canva...': 'Designing executive PPT decks and Canva visual assets...',
  'Menjalankan kode modul aplikasi dan build produksi...': 'Running application modules and production builds...',
  'Melakukan debugging dan memangkas beban render WebGL...': 'Debugging and trimming WebGL rendering overhead...',
  'Timeline utama dan klip JJ selesai.': 'Master timeline and JJ clips completed.',
  'Color grading dan subtitle final selesai.': 'Final color grading and subtitles completed.',
  'Motion graphic dan animasi diserahkan ke Reviewer.': 'Motion graphics and animations handed to Reviewer.',
  'Paket model 3D dan komponen selesai.': '3D model and component pack completed.',
  'Deck PPT dan aset Canva siap dibawakan.': 'PPT deck and Canva assets ready for presentation.',
  'Build aplikasi selesai dikompilasi.': 'Application build cleanly compiled.',
  'Debugging tuntas dengan performa ringan.': 'Debugging complete with lightweight performance.',
  'Mengecek keamanan kode, kebijakan URL, CSP, dan aset...': 'Auditing code security, URL policy, CSP, and assets...',
  'Memverifikasi redaksi rahasia serta mendeteksi error node MCP...':
    'Verifying secret redaction and inspecting MCP node errors...',
  'Mencoba seluruh fitur, tombol, dan skenario edge case...': 'Testing all features, controls, and edge-case flows...',
  'Melihat detail visual dan memvalidasi kualitas akhir...': 'Inspecting visual details and validating final quality...',
  'Audit keamanan lulus tanpa celah kritis.': 'Security audit passed with zero critical findings.',
  'Izin keamanan diterbitkan untuk tahap rilis.': 'Security clearance issued for release stage.',
  'Seluruh pengujian fungsional dinyatakan lulus.': 'All functional tests passed successfully.',
  'Validasi visual dan mutu lengkap diterima.': 'Full visual and quality validation approved.',
  'Mempresentasikan seluruh hasil tim di Ruang Meeting Utama. Menunggu persetujuanmu sebelum deploy...':
    'Presenting all team outcomes in the Main Meeting Room. Awaiting your approval before deploy...',
  'Approval diterima! Memantau proses Git release, deploy, dan laporan akhir...':
    'Approval granted! Tracking Git release, deployment, and final reports...',
  'Melakukan merge branch bersih dan membuat tag versi Git...': 'Merging clean branch and creating Git release tag...',
  'Menjalankan pipeline CI/CD dan deploy ke produksi...': 'Running CI/CD pipeline and deploying to production...',
  'Menyusun laporan analitik dan metrik akhir proyek...': 'Compiling final analytics report and project metrics...',
  'Merapikan templating dokumen dan mengarsipkan bukti...': 'Finalizing document templates and archiving evidence...',
  'Milestone disetujui, rilis aktif, dan laporan ceklis resmi ditutup.':
    'Milestone approved, release live, and checklist report officially closed.',
  'Tag rilis Git resmi tercatat.': 'Git release tag officially recorded.',
  'Deployment produksi live dan terpantau sehat.': 'Production deployment is live and monitored healthy.',
  'Laporan eksekutif final telah selesai.': 'Final executive report completed.',
  'Paket template dan arsip proyek telah diserahkan.': 'Template bundle and project archive delivered.',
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
