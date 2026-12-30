import type { RoomId } from '../data/rooms'
import type { TimeMode } from '../office3d/timeMode'
import type { Agent, McpAgentLink, McpAppState, McpHealthStatus, McpServerNode, NodeKind, SimulationPhase } from '../domain/types'

export type Locale = 'id' | 'en'

export const LANGUAGE_STORAGE_KEY = 'my_office_lang_v1'

export interface UiDictionary {
  appTitle: string
  appHint: string
  toolbarAria: string
  floorAria: string
  floorBtn: (floor: number, people: number) => string
  floorGroup: (floor: number) => string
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
  hideNamesLabel: string
  hideNamesDesc: string
  roomSelectAria: string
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
  timeModeAria: string
  timeModes: Record<TimeMode, string>
  languageLabel: string
  wallpaperDesc: string
  commandPanelBtn: string
  // Skill library
  libraryBtn: string
  libraryTitle: string
  libraryClose: string
  libraryIntro: (skills: number, shelves: number) => string
  librarySearch: string
  libraryShelfSelect: string
  libraryAllShelves: string
  libraryCount: (count: number) => string
  libraryOpenAgent: (name: string) => string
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
  // LiveBar
  liveBarAria: string
  liveConnected: (finishedToday: number) => string
  liveDisconnected: string
  liveNoTasks: string
  liveHowToConnect: string
  liveMore: (count: number) => string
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
  mcpStatus: Record<McpHealthStatus, string>
  mcpAppState: Record<McpAppState, string>
  mcpInstalledIn: string
  mcpNotInstalled: string
  mcpUsedBy: string
  mcpUsedByNobody: string
  mcpLinkSource: Record<McpAgentLink['source'], string>
  mcpCheckedAt: (time: string) => string
  mcpNextCheck: string
  mcpOpenAgent: (name: string) => string
  mcpOpenRack: (name: string) => string
  detailMcpHeading: (count: number) => string
  mcpSectionTitle: string
}

const ID_DICT: UiDictionary = {
  appTitle: 'Agent Office',
  appHint: 'Klik agen, monitor, rak buku, atau rak MCP untuk melihat detail',
  toolbarAria: 'Kontrol ruang kantor',
  floorAria: 'Pilih lantai',
  floorBtn: (floor, people) => `Lantai ${floor} ${floor === 1 ? 'Kantor' : 'Asrama'} (${people} agen)`,
  floorGroup: (floor) => (floor === 1 ? 'Lantai 1 · Kantor' : 'Lantai 2 · Asrama'),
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
  hideNamesLabel: 'Fitur Hide Name',
  hideNamesDesc: 'Sembunyikan label nama agen melayang di ruang 3D agar tampilan lebih bersih.',
  roomSelectAria: 'Pilih ruangan kamera',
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
  timeModeAria: 'Mode pencahayaan waktu',
  timeModes: { day: 'Siang', sunset: 'Sunset', evening: 'Malam', auto: 'Otomatis' },
  languageLabel: 'Bahasa',
  wallpaperDesc: 'Kamera berputar pelan tanpa tombol, cocok untuk latar layar.',
  commandPanelBtn: 'Panel',
  libraryBtn: 'Perpustakaan Skill',
  libraryTitle: 'Perpustakaan Skill',
  libraryClose: 'Tutup Perpustakaan',
  libraryIntro: (skills, shelves) => `${skills} skill di ${shelves} rak, satu rak untuk tiap agen.`,
  librarySearch: 'Cari skill',
  libraryShelfSelect: 'Pilih rak',
  libraryAllShelves: 'Semua rak',
  libraryCount: (count) => (count === 0 ? 'Tidak ada skill yang cocok' : `${count} skill ditampilkan`),
  libraryOpenAgent: (name) => `Buka detail ${name}`,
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
  liveBarAria: 'Pekerjaan nyata',
  liveConnected: (finishedToday) => `Live · ${finishedToday} selesai hari ini`,
  liveDisconnected: 'Live · belum tersambung',
  liveNoTasks: 'Belum ada tugas yang berjalan',
  liveHowToConnect: 'Buka lewat buka_kantor.cmd di folder My_Office',
  liveMore: (count) => `+${count} tugas lain`,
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
  mcpStatus: { healthy: 'Aktif', listed: 'Aktif, sambungan belum bisa dicek', login: 'Perlu login', error: 'Gagal tersambung', off: 'Tidak aktif' },
  mcpAppState: { connected: 'tersambung', busy: 'sedang dipakai program lain', listed: 'aktif, sambungan belum bisa dicek', login: 'perlu login', failed: 'gagal tersambung', off: 'dimatikan' },
  mcpInstalledIn: 'Terpasang di',
  mcpNotInstalled: 'Tidak ada di aplikasi mana pun.',
  mcpUsedBy: 'Agen terkait',
  mcpUsedByNobody: 'Belum dihubungkan ke agen mana pun.',
  mcpLinkSource: { spec: 'disebut di file agen', design: 'pasangan di kantor ini' },
  mcpCheckedAt: (time) => `Diperiksa di komputer Iky pada ${time}.`,
  mcpNextCheck: 'Buka kantor lewat buka_kantor.cmd agar status ini diperiksa ulang sendiri.',
  mcpOpenAgent: (name) => `Buka detail ${name}`,
  mcpOpenRack: (name) => `Buka rak MCP ${name}`,
  detailMcpHeading: (count) => `Server MCP (${count})`,
  mcpSectionTitle: 'Ruangan Server (MCP)',
}

const EN_DICT: UiDictionary = {
  appTitle: 'Agent Office',
  appHint: 'Click an agent, monitor, bookshelf, or MCP rack to inspect details',
  toolbarAria: 'Office workspace controls',
  floorAria: 'Choose floor',
  floorBtn: (floor, people) => `Floor ${floor} ${floor === 1 ? 'Office' : 'Dormitory'} (${people} agents)`,
  floorGroup: (floor) => (floor === 1 ? 'Floor 1 · Office' : 'Floor 2 · Dormitory'),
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
  hideNamesLabel: 'Hide Name Feature',
  hideNamesDesc: 'Hide floating 3D agent name labels for an uncluttered viewport.',
  roomSelectAria: 'Select camera room',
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
  timeModeAria: 'Time lighting mode',
  timeModes: { day: 'Day', sunset: 'Sunset', evening: 'Night', auto: 'Auto' },
  languageLabel: 'Language',
  wallpaperDesc: 'The camera drifts slowly with no controls, good as a screen backdrop.',
  commandPanelBtn: 'Panel',
  libraryBtn: 'Skill Library',
  libraryTitle: 'Skill Library',
  libraryClose: 'Close Library',
  libraryIntro: (skills, shelves) => `${skills} skills on ${shelves} shelves, one shelf per agent.`,
  librarySearch: 'Search skills',
  libraryShelfSelect: 'Choose a shelf',
  libraryAllShelves: 'All shelves',
  libraryCount: (count) => (count === 0 ? 'No matching skills' : `${count} ${count === 1 ? 'skill' : 'skills'} shown`),
  libraryOpenAgent: (name) => `Open ${name} details`,
  selectAgentAria: (name, status) => `Select agent ${name}, status ${status}`,
  statusLegendAria: 'Status legend',
  statusLegendHeading: 'Status',
  statusLegendCollapseAria: 'Collapse status legend',
  statusLegendExpandAria: 'Expand status legend',
  liveBarAria: 'Real work',
  liveConnected: (finishedToday) => `Live · ${finishedToday} done today`,
  liveDisconnected: 'Live · not connected',
  liveNoTasks: 'No task is running',
  liveHowToConnect: 'Open it with buka_kantor.cmd in the My_Office folder',
  liveMore: (count) => `+${count} more tasks`,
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
  mcpStatus: { healthy: 'Active', listed: 'Switched on, connection unknown', login: 'Needs a login', error: 'Fails to connect', off: 'Not active' },
  mcpAppState: { connected: 'connected', busy: 'in use by another program', listed: 'switched on, connection unknown', login: 'needs a login', failed: 'fails to connect', off: 'turned off' },
  mcpInstalledIn: 'Installed in',
  mcpNotInstalled: 'Not in any app.',
  mcpUsedBy: 'Related agents',
  mcpUsedByNobody: 'Not linked to any agent yet.',
  mcpLinkSource: { spec: 'named in the agent file', design: 'paired in this office' },
  mcpCheckedAt: (time) => `Checked on Iky\'s computer on ${time}.`,
  mcpNextCheck: 'Open the office with buka_kantor.cmd to have this checked again on its own.',
  mcpOpenAgent: (name) => `Open ${name} details`,
  mcpOpenRack: (name) => `Open the ${name} MCP rack`,
  detailMcpHeading: (count) => `MCP Servers (${count})`,
  mcpSectionTitle: 'Server Room (MCP)',
}

const ROOM_LABELS_EN: Record<RoomId, { label: string; summary: string }> = {
  overview: {
    label: 'Full Office',
    summary: 'Overview of the 33m x 23m Tim Agent Iky 3D loft office with 19 agents, three desk blocks (3 in front, 3 behind), a security post, a waiting room, a skill library, a glass-walled cafe and kitchen, and the MCP Server Room.',
  },
  'orchestrator-suite': {
    label: 'Orchestrator Suite',
    summary: 'Executive Command Suite for 00-orchestrator: task decomposition, coordination, and approval gate for Iky.',
  },
  'room-video': {
    label: 'Video & Content Desks (2 Agents)',
    summary: 'Studio for 06-video-motion (editing, motion, kinetic, subtitle) and 07-konten-edukasi-motivasi (hooks, scripts, calendar).',
  },
  'room-3d-uiux': {
    label: '3D & UI/UX Desks (2 Agents)',
    summary: 'Design studio for 03-ui-ux (wireframes, design tokens, WCAG AA) and 05-3d-animasi (3D models, PBR, animation).',
  },
  'room-dokumen': {
    label: 'Document Desk (1 Agent)',
    summary: 'Office for 04-dokumen crafting presentations, reports, proposals, technical READMEs, and study notes.',
  },
  'room-software-iot': {
    label: 'Software & IoT Desks (2 Agents)',
    summary: 'Engineering lab for 01-iot-mekatronika (ESP32, Arduino, LoRa, PCB) and 02-software-web (React, Vite, Supabase, API).',
  },
  'room-research': {
    label: 'Research Desk (1 Agent)',
    summary: 'Research studio for 08-researcher-rekomendasi hunting local/online references, benchmarks, and trade-offs.',
  },
  'room-supervisor': {
    label: 'Supervisor Desk (1 Agent)',
    summary: 'Final quality gate for 12-supervisor reviewing completeness, rule compliance, and PASS / REVISE / BLOCK verdicts.',
  },
  'room-file-manager': {
    label: 'File Manager Desk (1 Agent)',
    summary: 'Desk of 09-file-manager governing snake_case folders and _archive/ hygiene.',
  },
  'room-release': {
    label: 'Release & Deploy Desk (1 Agent)',
    summary: 'Operations suite for 10-release managing Git workflows, CI/CD, Vercel/Cloudflare deploys, and rollback notes.',
  },
  'room-security': {
    label: 'Security Desk (1 Agent)',
    summary: 'Security audit room for 11-security checking secrets, RLS, CSP, CORS, dependencies, and MCP safety.',
  },
  'room-audio': {
    label: 'Audio & Voice Desk (1 Agent)',
    summary: 'Desk of 13-audio-voice for text-to-speech, transcription, voice-over, and sound design.',
  },
  'room-backend': {
    label: 'Backend Desk (1 Agent)',
    summary: 'Desk of 14-backend-bahasa for Go, Python, and other backends, databases, Docker, and data migration.',
  },
  'room-openmotion': {
    label: 'OpenMotion & Game Desk (1 Agent)',
    summary: 'Desk of 15-openmotion-game for motion videos and browser games in OpenMotion/OpenGame.',
  },
  'room-riset-akademik': {
    label: 'Academic Research Desk (1 Agent)',
    summary: 'Desk of 16-riset-akademik for literature search, systematic reviews, and appraisal of papers.',
  },
  'room-windows-ops': {
    label: 'Windows Ops Desk (1 Agent)',
    summary: 'Desk of 17-windows-ops for Windows files, disks, apps, registry, startup, and services.',
  },
  'room-minecraft': {
    label: 'Minecraft Studio Desk (1 Agent)',
    summary: 'Desk of 18-minecraft-studio for Minecraft-style films, parodies, skins, and worlds.',
  },
  'server-room': {
    label: 'Server Room (23 MCP Racks)',
    summary: 'One rack for every MCP server installed on Iky\'s computer. Click a rack to see the apps and agents that use it. A guard keeps watch outside the door.',
  },
  meeting: {
    label: 'Main Meeting Room',
    summary: '12-seat conference room behind closed walls and double wooden doors, for going over results with Iky.',
  },
  library: {
    label: 'Skill Library',
    summary: 'Home of the 180 team skills: one shelf per agent, a sofa, a reading table, and a catalogue screen. Click a shelf to open the skill list.',
  },
  pantry: {
    label: 'Cafe & Kitchen',
    summary: 'Glass-walled room with a full kitchen, a marble bar with an espresso machine and pastry case, and cafe seating, looked after by a barista.',
  },
  lounge: {
    label: 'Waiting Room',
    summary: 'Guest waiting room opposite the lift and next to the cafe, with two sofas, armchairs, a TV, an aquarium, and magazines.',
  },
  'break-area': {
    label: 'Break Area',
    summary: 'Where agents unwind: sofa and beanbags, a huddle table with a whiteboard, a vending machine, and window benches.',
  },
  lobby: {
    label: 'Elevator Lobby',
    summary: 'Office entrance in front of the elevators.',
  },
  'dorm-overview': {
    label: 'Full Floor 2',
    summary: "Dormitory above the office: men's and women's rooms, a common room, a minimarket beside the lift, toilets, cleaning service, and storage.",
  },
  'dorm-men': {
    label: "Men's Dormitory",
    summary: 'Twelve beds with a name each, bedside tables, wardrobes, and two study desks.',
  },
  'dorm-women': {
    label: "Women's Dormitory",
    summary: 'Seven beds, a dressing table, wardrobes, and two study desks at the window.',
  },
  'dorm-common': {
    label: 'Dormitory Common Room',
    summary: 'Sofa with a TV, a dining table, a kitchenette, washing machines, and beanbags at the window.',
  },
  minimarket: {
    label: 'Minimarket',
    summary: 'Small shop beside the lift with drink fridges, shelves, and a keeper at the till. Agents choose, queue, and pay.',
  },
  'toilet-men': { label: "Men's Toilet", summary: 'Modern toilet with no entrance door: three cubicles with signal lights, three urinals, two showers, and mirrored washbasins.' },
  'toilet-women': { label: "Women's Toilet", summary: 'Modern toilet with no entrance door: three cubicles with signal lights, two showers, washbasins, a dressing counter, and a baby changing table.' },
  'cleaning-room': {
    label: 'Cleaning Service',
    summary: 'Room of the cleaning staff: slop sink, supplies, trolley, mops, lockers, and a chair for breaks. The cleaner mops and wipes on both floors.',
  },
  'store-room': { label: 'Storage', summary: 'Stock of the dormitory and minimarket on steel racks and a pallet.' },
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
  'room-audio': 'Audio & Voice Studio',
  'room-backend': 'Engineering Lab (Backend)',
  'room-openmotion': 'Video & Content Studio',
  'room-riset-akademik': 'Research & Recommendations',
  'room-windows-ops': 'Archives & File Manager',
  'room-minecraft': 'Video & Content Studio',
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
      'sw-papan': { label: 'Team Task Board', detail: 'Coordinates 18 specialist agents cleanly and in parallel' },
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
      'vid-ho': { label: 'Send to Supervisor', detail: 'Hands render to 12-supervisor for review' },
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
      'res-src': { label: 'Research & Reference Hub', detail: 'Web search, local archives, and video breakdown' },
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
  '13-audio-voice': {
    name: 'Audio & Voice',
    role: 'Voice, Narration & Sound Design Specialist',
    summary: 'Turns text into speech, transcribes recordings, converts and isolates voices, and produces voice-over and sound design.',
    nodes: {
      'aud-src': { label: 'ElevenLabs & Effects', detail: 'Synthetic voices, transcription, and a sound effect library' },
      'aud-mix': { label: 'Record & Process', detail: 'Makes narration, cleans up voices, and places effects' },
      'aud-out': { label: 'Final Narration & Audio', detail: 'Ready-to-use sound files with their transcript' },
      'aud-ho': { label: 'Hand to Video', detail: 'Sends audio to Video & Motion for the final cut' },
    },
  },
  '14-backend-bahasa': {
    name: 'Multi-language Backend',
    role: 'Go, Python, Database & Docker Specialist',
    summary: 'Builds backends in Go, Rust, Python, Java, Kotlin, .NET, and PHP, runs PostgreSQL/MySQL and Docker, and migrates data.',
    nodes: {
      'bck-stack': { label: 'Go / FastAPI / Docker', detail: 'Server frameworks, PostgreSQL, and containers' },
      'bck-build': { label: 'API & Data Migration', detail: 'Writes services, schemas, and reversible migrations' },
      'bck-out': { label: 'Service & Schema', detail: 'Backend code, migration files, and run instructions' },
      'bck-ho': { label: 'Hand to Security', detail: 'Checked by Security before Supervisor and Release' },
    },
  },
  '15-openmotion-game': {
    name: 'OpenMotion & Game',
    role: 'Motion Video & Browser Game Specialist',
    summary: 'Plans and produces motion videos and browser games in OpenMotion/OpenGame, including remakes, templates, and media assets.',
    nodes: {
      'omg-tool': { label: 'OpenMotion / OpenGame', detail: 'Studio for motion video, browser games, and templates' },
      'omg-build': { label: 'Produce & Playtest', detail: 'Builds scenes or levels and tries them out' },
      'omg-out': { label: 'Finished Video / Game', detail: 'A project ready to watch or play, with its assets' },
      'omg-ho': { label: 'Hand to Supervisor', detail: 'Reviewed before Release uploads it' },
    },
  },
  '16-riset-akademik': {
    name: 'Academic Research',
    role: 'Scientific Literature Specialist',
    summary: 'Searches OpenAlex and PubMed, writes systematic literature reviews, and appraises academic work.',
    nodes: {
      'aka-src': { label: 'OpenAlex & PubMed', detail: 'Databases of papers and citations' },
      'aka-eval': { label: 'Screen & Appraise', detail: 'Selects papers, appraises methods, and notes bias' },
      'aka-out': { label: 'Literature Review', detail: 'A cited summary with the research gaps' },
      'aka-ho': { label: 'Hand to Documents', detail: 'Sourced material for reports and papers' },
    },
  },
  '17-windows-ops': {
    name: 'Windows Ops',
    role: 'Windows Maintenance Specialist',
    summary: 'Cleans files and disks, manages Windows apps, registry, startup, and services, and installs or removes apps cleanly.',
    nodes: {
      'win-tool': { label: 'Windows Tools', detail: 'Files, registry, startup, services, and installers' },
      'win-care': { label: 'Check & Maintain', detail: 'Finds the cause, backs up, then tidies' },
      'win-out': { label: 'Maintenance Report', detail: 'List of changes and how to undo them' },
      'win-ho': { label: 'Report to Orchestrator', detail: 'Deletions wait for approval from Iky' },
    },
  },
  '18-minecraft-studio': {
    name: 'Minecraft Studio',
    role: 'Minecraft Asset & Video Specialist',
    summary: 'Makes Minecraft-style films and series, clip parodies, character skins, and 3D worlds or sets.',
    nodes: {
      'mcr-tool': { label: 'Blockbench & Blender', detail: 'Block models, skins, rigs, and 3D sets' },
      'mcr-build': { label: 'Skins, Worlds & Scenes', detail: 'Makes characters, builds sets, and animates them' },
      'mcr-out': { label: 'Minecraft Assets & Clips', detail: 'Skins, worlds, and clips ready for editing' },
      'mcr-ho': { label: 'Hand to Video', detail: 'Sends renders to Video & Motion' },
    },
  },
}

const MCP_EN: Record<string, { category: string; summary: string }> = {
  'mcp-bbmodel': { category: '3D models', summary: 'Reads, creates, and exports Blockbench model files (.bbmodel).' },
  'mcp-blender': { category: '3D models', summary: 'Connects agents to Blender: scenes, objects, and renders.' },
  'mcp-blockbench': { category: '3D models', summary: 'Connects agents to the Blockbench app for block models and skins.' },
  'mcp-bonedry': { category: '3D models', summary: 'Rigs, animates, and simulates mechanical assemblies, robots, and characters.' },
  'mcp-browse': { category: 'Web', summary: 'Going by its name, it opens web pages. What it does exactly is not in the team list yet.' },
  'mcp-cadcraft': { category: 'Engineering design', summary: 'Going by its name, it is for CAD drawings or models. What it does exactly is not in the team list yet.' },
  'mcp-canva': { category: 'Design', summary: 'Creates, opens, and exports designs in Canva.' },
  'mcp-context7': { category: 'Documentation', summary: 'Fetches up-to-date documentation of code libraries.' },
  'mcp-craft-anything': { category: 'Not recorded', summary: 'Its function is not in the team list yet, so it is not guessed here.' },
  'mcp-deckcraft': { category: 'Documents', summary: 'Going by its name, it makes presentation decks. What it does exactly is not in the team list yet.' },
  'mcp-figcraft': { category: 'Design', summary: 'Going by its name, it makes figures. What it does exactly is not in the team list yet.' },
  'mcp-filmcraft': { category: 'Video', summary: 'Going by its name, it is for film or video production. What it does exactly is not in the team list yet.' },
  'mcp-github': { category: 'Code & release', summary: 'Reads and manages repositories, issues, and pull requests on GitHub.' },
  'mcp-gridcraft': { category: 'Documents', summary: 'Going by its name, it is for tables or grids. What it does exactly is not in the team list yet.' },
  'mcp-hullyeah': { category: '3D models', summary: 'Repairs, reduces, and prepares 3D meshes from scans or AI.' },
  'mcp-jolteon': { category: '3D models', summary: 'Renders and checks 3D scenes and assets without opening a 3D app.' },
  'mcp-openmotion': { category: 'Video & games', summary: 'Opens and edits video, design, and game projects in the OpenMotion studio.' },
  'mcp-pdfcraft': { category: 'Documents', summary: 'Going by its name, it makes or edits PDFs. What it does exactly is not in the team list yet.' },
  'mcp-playwright': { category: 'Testing', summary: 'Drives a browser to test app flows.' },
  'mcp-sculta': { category: '3D models', summary: 'Creates, edits, and exports polyhedral 3D models.' },
  'mcp-sequential-thinking': { category: 'Planning', summary: 'Helps break a problem into ordered steps.' },
  'mcp-soundcraft': { category: 'Audio', summary: 'Going by its name, it is for sound or music. What it does exactly is not in the team list yet.' },
  'mcp-whatsapp': { category: 'Communication', summary: 'Connects agents to WhatsApp.' },
}

const MCP_TROUBLE_EN: Record<string, string> = {
  'mcp-blender': 'The Python module blender_mcp was not found on the computer.',
  'mcp-blockbench': 'The Blockbench app is not open, so nothing answers.',
  'mcp-canva': 'ClaudeCode needs to log in to Canva again.',
  'mcp-openmotion': 'It needs a new login to OpenMotion.',
}

const SCENARIO_TITLE_EN: Record<string, string> = {
  'Menerima permintaan baru': 'Receiving new request',
  'Researcher & UI/UX menyiapkan referensi dan spesifikasi desain':
    'Researcher & UI/UX preparing references and design specs',
  'Spesialis teknik, kreatif, konten & dokumen berproduksi':
    'Engineering, creative, content & document specialists in production',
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
  'Memecah tugas dari Iky dan menyusun brief untuk 18 spesialis...':
    'Breaking down tasks from Iky and drafting briefs for 18 specialists...',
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
  'Menyaring makalah OpenAlex dan PubMed yang relevan...':
    'Screening relevant OpenAlex and PubMed papers...',
  'Literature review diserahkan ke Dokumen.':
    'Literature review handed to Documents.',
  'Merekam narasi dan menata efek suara...':
    'Recording narration and placing sound effects...',
  'Menulis API dan migrasi database...':
    'Writing the API and database migrations...',
  'Menyusun scene OpenMotion dan mencoba game-nya...':
    'Building OpenMotion scenes and trying the game...',
  'Membuat skin dan latar bergaya Minecraft...':
    'Making Minecraft-style skins and sets...',
  'Memeriksa ruang disk dan aplikasi yang tidak dipakai...':
    'Checking disk space and unused apps...',
  'Laporan perawatan Windows siap.':
    'Windows maintenance report ready.',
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
  'writing-plans': 'Drafts PRDs, milestones, work plans, and cross-team dependencies.',
  brainstorming: 'Frames strategic solution options and trade-offs from verified findings.',
  'dispatching-parallel-agents': 'Dispatches independent tasks so specialist agent teams run in parallel.',
  'subagent-driven-development': 'Coordinates subagent delegation, proof audits, and structured handoffs.',
  'change-impact': 'Analyzes cross-module blast radius, data contracts, and ADR alignment.',
  'tim-agent-iky': 'The 8-step workflow, global rules, and folder structure of Tim Agent Iky.',
  'using-superpowers': 'Decides which skills to use before any work starts.',
  'writing-skills': 'Creates, edits, and tests skills before they are used.',
  'writing-for-agents': 'Writes documents that agents read, such as AGENTS.md and SKILL.md.',
  'executing-plans': 'Carries out a work plan step by step in the same session.',
  'claude-background-handoff': 'Hands the conversation to a background agent that carries on at once.',
  'conversation-to-spec': 'Turns a conversation into a spec in the issue tracker.',
  'decision-questionnaire': 'Turns an open decision into a questionnaire for someone else.',
  'executive-assistant': 'Takes on any errand and remembers what it learns.',
  grilling: 'Stress-tests a plan or idea with sharp questions.',
  'issue-triage': 'Sorts issues and pull requests and writes ready-to-work briefs.',
  'large-work-planning': 'Maps very large work as decision tickets solved one at a time.',
  'matt-pocock-skill-router': 'Picks the skill or flow that fits the situation.',
  'matt-pocock-skills-setup': 'Sets up the tracker, labels, and docs the engineering skills need.',
  'message-repitch': 'Explains a message again when it did not land.',
  'plan-grilling': 'A thorough interview that sharpens a plan or design.',
  'plan-grilling-with-docs': 'Sharpens a plan while recording decisions and terms.',
  'plan-to-tickets': 'Breaks a plan into tickets with their blocking order.',
  'prompt-optimizer': 'Checks a draft prompt and writes a more complete version.',
  'session-handoff': 'Condenses a conversation into a handoff document for another agent.',
  'software-factory': 'Shared terms for designing a software production line run by agents.',
  'workflow-spec-grilling': 'Draws out the specs of the workflows to be built.',
  'cpp-coding-standards': 'Applies modern, safe C++ Core Guidelines for embedded firmware and ESP32/Arduino.',
  'rust-patterns': 'Writes idiomatic, memory-safe Rust for reliable systems and embedded tooling.',
  'python-patterns': 'Writes idiomatic Python automation scripts and services with type hints.',
  'error-handling': 'Implements typed errors, fallback boundaries, and resilient recovery paths.',
  'cli-anything': 'Builds structured CLI wrappers and local device/tool automation scripts.',
  'vercel-web': 'Web and AI apps on Vercel: React, Next.js, the AI SDK, and agents.',
  'typescript-patterns': 'Applies strict TypeScript, safe type narrowing, and clean module boundaries.',
  'api-design': 'Designs clean API contracts, payload validation, and consistent error responses.',
  supabase: 'Configures Supabase Auth, Postgres, Edge Functions, and Row Level Security.',
  'systematic-debugging': 'Performs structured root-cause investigation before applying bug fixes.',
  'frontend-patterns': 'React and Next.js frontend patterns, state, and performance.',
  'nextjs-turbopack': 'Guidance for Next.js 16 and later with the Turbopack bundler.',
  'vue-patterns': 'Patterns for Vue 3, Pinia, Vue Router, and Nuxt.',
  'typescript-expert': 'Advanced types, performance, monorepos, and TypeScript migration.',
  'migrate-to-shoehorn': 'Replaces type assertions in test files with shoehorn.',
  'diagnosing-bugs': 'A diagnosis loop for hard bugs and performance regressions.',
  'spec-implementation': 'Builds a feature from a spec or a set of tickets.',
  'ticket-graph-implementation': 'Turns the tickets split from a plan into code.',
  'ui-ux-design': 'User flows, design tokens, responsive layout, and component specs.',
  antislop: 'Filters out generic visuals so the interface has character and reads well.',
  'a11y-debugging': 'Audits WCAG accessibility: color contrast, keyboard flow, focus, and ARIA.',
  'design-system': 'Builds or audits a design system from existing code.',
  unslop: 'Turns AI-looking UI into a design with its own character.',
  'ui-canvas': 'Shows component mockups in a browser canvas that can be edited directly.',
  'throwaway-prototype': 'A disposable prototype that answers a design question.',
  'visual-style': 'Stores and applies a visual style through a visual-style.md file.',
  'frontend-slides': 'Builds and converts interactive PPT/HTML presentation decks.',
  'google-workspace': 'Writes and tidies documents, sheets, and slides in Google Workspace.',
  'perfect-docs': 'Structures a documentation site: quick start, guides, and reference.',
  'beautiful-mermaid': 'Renders Mermaid diagrams as SVG and PNG images.',
  slideshow: 'HyperFrames slides with presenter mode and speaker notes.',
  threejs: 'Scenes, geometry, materials, light, animation, and GLB assets for the web.',
  'blender-motion-state-inspection': 'Inspects Blender character rigs, ground contact, facing direction, and motion alignment.',
  sand3d: 'Helper for 3D modelling work.',
  jolteon: 'Helper for 3D work, used with the jolteon MCP server.',
  'blockbench-plugins': 'Creates and debugs plugins for Blockbench.',
  bonedry: 'Rigs, animates, simulates, and exports mechanical assemblies and characters.',
  hullyeah: 'Repairs, reduces, and prepares 3D meshes from scans or AI.',
  sculta: 'Creates, edits, and exports polyhedral 3D models.',
  'character-rigging': '2D character rigs made of parts, pivots, and layers.',
  'pose-library-design': 'A library of poses, action cycles, and expressions for 2D characters.',
  'svg-character-animation': 'Animates SVG characters with GSAP, CSS, or Remotion.',
  'rig-2d-pngtuber': 'Splits a 2D avatar into layers and makes it turn, blink, and talk.',
  'ffmpeg-video-editing': 'Cuts, joins, converts, and compresses video with FFmpeg.',
  hyperframes: 'Builds and renders HTML/GSAP motion videos for explainers and promos.',
  remotion: 'Programmatic video and captions built with React.',
  'kinetic-typography': 'Creates kinetic typography and beat-synced lyric video animations.',
  'motion-graphic-3d': 'Educational 3D motion graphics in 16:9 and 9:16 with Remotion and Three.js.',
  'animation-principles': 'Makes motion feel natural instead of stiff or floaty.',
  'caption-animation': 'Animated captions: word by word, karaoke style, and highlights.',
  'dreamina-canvas-cli': 'Makes images, video, audio, and 3D models with Dreamina.',
  'editable-export': 'Delivers a copy of a video whose elements can still be edited.',
  figma: 'Brings Figma assets, tokens, and storyboards into HyperFrames videos.',
  'ghost-editor': 'Turns a raw talking recording into a finished vertical reel.',
  'heygen-avatar': 'Creates a HeyGen avatar with a lasting face and voice.',
  'heygen-translate': 'Translates and dubs videos with matching lip movement.',
  'heygen-video': 'Makes presenter videos with HeyGen.',
  'lower-thirds': 'Animated name tags and titles at the bottom of the screen.',
  'make-the-film': 'Makes a short film with picture and sound from an open brief.',
  'media-picker': 'Finds B-roll, music, photos, and sound effects that fit.',
  'motion-graphics': 'Short motion graphics for text, numbers, charts, and logos.',
  'runway-studio': 'Generates video, images, and audio with Runway.',
  'shot-composition': 'Arranges the frame, grid, and focal point of a shot.',
  'talking-head-cut': 'Removes pauses and false starts from talking recordings.',
  'tren-sync-sound': 'Matches trend videos to the timing of the original sound.',
  'video-check': 'Checks a finished video and fixes faults before it is sent.',
  'video-delivery-specs': 'Size, aspect ratio, and export settings for each platform.',
  'video-download': 'Downloads video and audio with yt-dlp.',
  'video-understand': 'Understands a video from its frames and transcript.',
  'media-use': 'Finds or makes media for HyperFrames videos.',
  'reverse-any-video': 'Rebuilds a video as an editable HyperFrames project.',
  'style-sampling': 'Makes a new episode in a proven video style.',
  'article-writing': 'Writes structured scripts, opening hooks, and consistent narrative arcs.',
  'antislop-copywriting': 'Polishes sharp, human-sounding copy free of generic AI phrasing.',
  'explainer-video': 'Crafts two-column scripts (narration + visual/audio cues) for explainers.',
  seo: 'Optimizes titles, descriptions, and keywords for stronger discoverability.',
  'canva-instagram-post': 'Designs editable Instagram feed posts, Stories, and carousels in Canva.',
  'long-form-writing': 'Shapes long pieces of writing from raw notes.',
  'interactive-teaching': 'Teaches a new skill or concept step by step.',
  'scaffold-exercises': 'Sets up exercise folders with problems, solutions, and explainers.',
  'current-state-research': 'Checks the latest state of a topic with dated sources.',
  'deep-research': 'Runs multi-source deep dives, sub-question planning, and inline citations.',
  'exa-search': 'Executes precise neural searches across web, code, and technical benchmarks.',
  'market-research': 'Delivers competitive analysis, market sizing, and data-backed industry intel.',
  'video-breakdown': 'Analyzes reference videos shot-by-shot: transitions, pacing, text, and beats.',
  'primary-source-research': 'Researches a question in primary sources and records the findings.',
  'docs-governance': 'Governs documentation structure, ADR indexes, link validity, and archives.',
  'module-governance': 'Maintains clean module boundaries, folder ownership, and dependency hygiene.',
  'codebase-onboarding': 'Produces architecture maps, onboarding guides, and AGENTS.md references.',
  'domain-modeling': 'Defines the terms, boundaries, and relations between parts of a project.',
  'code-tour': 'Builds a step-by-step tour through a repository.',
  'codebase-design': 'Designs deep modules with simple interfaces.',
  'improve-codebase-architecture': 'Finds parts of the code whose structure can be improved.',
  'typescript-deep-modules-setup': 'Guards the borders between TypeScript packages with dependency-cruiser.',
  'git-workflow': 'Manages branching strategies, conventional commits, clean history, and merges.',
  'deployment-patterns': 'Implements CI/CD pipelines, health checks, rollback plans, and release gates.',
  wrangler: 'Handles edge deployments, preview environments, and Cloudflare configuration.',
  'vercel-deploy': 'Deployments, environment variables, domains, and caching on Vercel.',
  'upload-and-release': 'Uploads videos to TikTok, YouTube, and Instagram after a checklist.',
  'git-guardrails-claude-code': 'Blocks dangerous git commands before they run.',
  'finishing-a-development-branch': 'Wraps up work on a branch once every test passes.',
  'using-git-worktrees': 'Isolates feature work with git worktrees.',
  'pull-request-writing': 'Writes clear pull request descriptions.',
  'bash-wizard-generator': 'Builds an interactive bash guide for steps only a person can do.',
  'terraform-patterns': 'Infrastructure as code with Terraform and OpenTofu.',
  'kubernetes-patterns': 'Workloads, access control, and debugging on Kubernetes.',
  'security-review': 'Audits input handling, XSS/SSRF defenses, authentication, and API safety.',
  'firebase-security-rules-auditor': 'Audits backend/storage access rules for least-privilege enforcement.',
  'cloudflare-one': 'Enforces zero-trust access policies, network protection, and MCP governance.',
  'vercel-security': 'Sign-in, CSP, bot protection, and the firewall on Vercel.',
  'cookie-debugging': 'Inspects cookies, sessions, and sign-in problems in the browser.',
  'verification-before-completion': 'Enforces test and audit evidence gates before closing any milestone.',
  'verification-loop': 'Executes six-phase quality gates: build, typecheck, tests, security, and diff.',
  'requesting-code-review': 'Applies structured quality checklists before Orchestrator sign-off.',
  'code-review': 'Checks code changes for bugs before they pass.',
  'e2e-testing': 'Runs end-to-end Playwright browser tests across critical user journeys.',
  'receiving-code-review': 'Weighs review feedback before applying it.',
  'session-retrospective': 'Looks back on a coding session to improve the next one.',
  'diagnosing-superpowers': 'Finds out why an agent session went wrong.',
  'tdd-testing': 'Writes a failing test first, then the code.',
  'python-testing': 'Python testing with pytest, fixtures, and mocking.',
  'react-testing': 'React component tests with Testing Library and Vitest.',
  elevenlabs: 'Text-to-speech, transcription, voice conversion, and voice isolation.',
  'sound-effects': 'Creates and arranges sound effects for video and games.',
  transcribe: 'Transcribes speech on the local machine with a time for every word.',
  'golang-patterns': 'Go service patterns: packages, errors, and concurrency.',
  'fastapi-patterns': 'Python APIs with FastAPI, validation, and dependencies.',
  'postgres-patterns': 'Designs normalized PostgreSQL schemas, indexes, and performant RLS policies.',
  'docker-patterns': 'Small, safe, repeatable images and Compose files.',
  'database-migrations': 'Schema changes and data moves with a rollback path.',
  'coding-standards': 'Baseline rules for naming, readability, and code quality.',
  'django-patterns': 'Django architecture, DRF APIs, and the ORM.',
  'dotnet-patterns': 'C# and .NET patterns, dependency injection, and async code.',
  'java-coding-standards': 'Java coding standards for Spring Boot and Quarkus.',
  'kotlin-patterns': 'Kotlin patterns, coroutines, and null safety.',
  'laravel-patterns': 'Laravel architecture, Eloquent, queues, and caching.',
  'nestjs-patterns': 'Modules, controllers, validation, and guards in NestJS.',
  'prisma-patterns': 'Schemas, queries, and transactions with the Prisma ORM.',
  'mysql-patterns': 'Schemas, indexes, and replication for MySQL or MariaDB.',
  'redis-patterns': 'Caching, locks, rate limits, and pub/sub with Redis.',
  'springboot-patterns': 'APIs, service layers, and data access in Spring Boot.',
  artifacts: 'Git-compatible versioned storage on Cloudflare.',
  'openmotion-video': 'Plans and produces motion videos in OpenMotion.',
  'openmotion-game': 'Builds browser games and their media assets in OpenMotion.',
  'academic-literature-search': 'Searches scientific literature in OpenAlex and PubMed.',
  'academic-review': 'Systematic literature reviews and appraisal of academic work.',
  'windows-file-management': 'Tidies Windows files and disk space safely.',
  'app-installer-uninstaller': 'Installs and cleanly removes Windows apps.',
  'minecraft-movie': 'Produces Minecraft-style films and series.',
  'minecraft-parody': 'Remakes clips as Minecraft-style parodies.',
  'minecraft-skin': 'Makes Minecraft character skins.',
  'minecraft-world': 'Builds Minecraft-style worlds and 3D sets.',
  'avatar-2d-canvas': 'Makes 2D anime avatars from Minecraft skins.',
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
  return { ...server, ...tr, trouble: server.trouble && MCP_TROUBLE_EN[server.id] }
}

export function localizeStepTitle(title: string | null, locale: Locale): string | null {
  if (!title || locale === 'id') return title
  return SCENARIO_TITLE_EN[title] ?? title
}

/** Live notes carry file and project names, so only their fixed words are translated. */
const LIVE_NOTE_EN: readonly [string, string][] = [
  ['Berpikir', 'Thinking'],
  ['Memimpin tugas', 'Leading the task'],
  ['Membagi tugas', 'Delegating'],
  ['Mengedit', 'Editing'],
  ['Membaca', 'Reading'],
  ['Mencari di web', 'Searching the web'],
  ['Menjalankan perintah', 'Running a command'],
  ['Menyimpan dan merilis', 'Committing and releasing'],
  ['Memeriksa keamanan', 'Checking security'],
  ['Menjalankan tes', 'Running tests'],
  ['Merender', 'Rendering'],
  ['Mengerjakan firmware', 'Working on firmware'],
  ['Membangun aplikasi', 'Building the app'],
  ['Merapikan file', 'Tidying files'],
  ['Memakai skill', 'Using skill'],
  ['Memakai alat MCP', 'Using an MCP tool'],
  ['Berhenti karena error di', 'Stopped by an error in'],
]

export function localizeAgentNote(note: string | undefined, locale: Locale): string | undefined {
  if (!note || locale === 'id') return note
  if (NOTE_EN[note]) return NOTE_EN[note]
  const [, prefix = '', waiting = '', text = ''] = /^(\[[^\]]*\] )?(Menunggu jawabanmu di [^:]+: )?(.*)$/s.exec(note) ?? []
  const phrase = LIVE_NOTE_EN.find(([id]) => text === id || text.startsWith(`${id} `))
  if (!phrase) return note
  return `${prefix}${waiting.replace('Menunggu jawabanmu di', 'Waiting for your answer in')}${phrase[1]}${text.slice(phrase[0].length)}`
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
