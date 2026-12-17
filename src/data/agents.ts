import type { Agent, TeamDefinition } from '../domain/types'
import { AGENT_ROOM_ROUTES } from './officeLayout'

export const TEAM_DEFINITIONS: readonly TeamDefinition[] = [
  { id: 'orchestrator', name: 'Orchestrator', roomId: 'orchestrator-suite', accent: '#175940' },
  { id: 'room-video', name: 'Studio Video & Konten', roomId: 'room-video', accent: '#c2410c' },
  { id: 'room-3d-uiux', name: 'Studio Desain & 3D', roomId: 'room-3d-uiux', accent: '#2563eb' },
  { id: 'room-dokumen', name: 'Dokumen & Presentasi', roomId: 'room-dokumen', accent: '#b45309' },
  { id: 'room-software-iot', name: 'Lab Engineering (IoT & Web)', roomId: 'room-software-iot', accent: '#0369a1' },
  { id: 'room-research', name: 'Riset & Rekomendasi', roomId: 'room-research', accent: '#0f766e' },
  { id: 'room-supervisor', name: 'Supervisor & QA', roomId: 'room-supervisor', accent: '#4f46e5' },
  { id: 'room-file-manager', name: 'Arsip & File Manager', roomId: 'room-file-manager', accent: '#64748b' },
  { id: 'room-release', name: 'Release & Deploy', roomId: 'room-release', accent: '#047857' },
  { id: 'room-security', name: 'Security', roomId: 'room-security', accent: '#b91c1c' },
]

function deskOf(id: string): { x: number; z: number } {
  const route = AGENT_ROOM_ROUTES[id]
  if (!route) throw new Error(`Missing route for agent ${id}`)
  return { x: route.desk.x, z: route.desk.z }
}

/**
 * Tim Agent Iky: 13 agen (1 Orchestrator + 12 spesialis) dengan 77 skill unik terverifikasi.
 * AGENTS[0] tetap 00-orchestrator.
 */
export const AGENTS: Agent[] = [
  {
    id: '00-orchestrator',
    name: 'Orchestrator',
    role: 'Pemimpin tim & koordinator',
    teamId: 'orchestrator',
    teamName: 'Orchestrator',
    roomId: 'orchestrator-suite',
    specFile: 'agents/00-orchestrator.md',
    summary:
      'Satu-satunya agent yang menerima tugas dari Iky, memecah sub-tugas, membagi brief ke 12 spesialis, dan melapor setelah lolos Supervisor.',
    desk: deskOf('00-orchestrator'),
    skills: [
      { id: 'writing-plans', name: 'Writing Plans', source: 'plugin/superpowers', summary: 'Menyusun rencana implementasi terstruktur dan milestone' },
      { id: 'dispatching-parallel-agents', name: 'Dispatching Parallel Agents', source: 'plugin/superpowers', summary: 'Membagi sub-tugas independen ke beberapa agent secara paralel' },
      { id: 'subagent-driven-development', name: 'Subagent-Driven Development', source: 'plugin/superpowers', summary: 'Mengorkestrasi eksekusi rencana lewat subagent spesialis' },
      { id: 'brainstorming', name: 'Brainstorming', source: 'plugin/superpowers', summary: 'Menggali opsi desain dan spesifikasi sebelum eksekusi' },
      { id: 'change-impact', name: 'Change Impact', source: 'skills', summary: 'Memetakan dampak perubahan lintas modul dan dependensi' },
    ],
    graph: {
      nodes: [
        { id: 'sw-papan', kind: 'software', label: 'Papan brief', column: 0, detail: 'Melacak tugas dan dependensi 12 agent spesialis' },
        { id: 'sw-prd', kind: 'software', label: 'Dokumen PRD', column: 0, detail: 'Rencana proyek dan kriteria selesai' },
        { id: 'pr-terima', kind: 'process', label: 'Terima permintaan', column: 1, detail: 'Membaca tugas dari Iky dan mengklarifikasi hal kurang jelas' },
        { id: 'pr-prd', kind: 'process', label: 'Susun PRD', column: 1, detail: 'Memecah tugas menjadi brief spesialis' },
        { id: 'pr-approval', kind: 'process', label: 'Minta approval', column: 1, detail: 'Meminta persetujuan eksplisit Iky untuk rilis/hapus' },
        { id: 'ho-tim', kind: 'handoff', label: 'Bagi brief tim', column: 2, detail: 'Menugaskan 12 spesialis sesuai urutan kerja' },
        { id: 'ar-ceklis', kind: 'artifact', label: 'Laporan ke Iky', column: 2, detail: 'Ringkasan, File/Lokasi, Asumsi, Yang perlu diperiksa' },
      ],
      edges: [
        { from: 'sw-prd', to: 'pr-prd', label: 'template' },
        { from: 'sw-papan', to: 'ho-tim', label: 'tiket' },
        { from: 'pr-terima', to: 'pr-prd' },
        { from: 'pr-prd', to: 'ho-tim', label: 'delegasi' },
        { from: 'ho-tim', to: 'pr-approval', label: 'bukti' },
        { from: 'pr-approval', to: 'ar-ceklis' },
      ],
    },
  },
  {
    id: '01-iot-mekatronika',
    name: 'IoT & Mekatronika',
    role: 'Spesialis perangkat keras & firmware',
    teamId: 'room-software-iot',
    teamName: 'Lab Engineering (IoT & Web)',
    roomId: 'room-software-iot',
    specFile: 'agents/01-iot-mekatronika.md',
    summary:
      'Menulis firmware ESP32/LoRa (Arduino IDE, RadioLib), merancang wiring sensor, logika kontrol alat, dan format payload data.',
    desk: deskOf('01-iot-mekatronika'),
    skills: [
      { id: 'cpp-coding-standards', name: 'C++ Coding Standards', source: 'skills', summary: 'Standar C++ modern yang aman untuk firmware ESP32/Arduino' },
      { id: 'rust-patterns', name: 'Rust Patterns', source: 'skills', summary: 'Pola pemrograman sistem/embedded yang aman memori' },
      { id: 'error-handling', name: 'Error Handling', source: 'skills', summary: 'Penanganan kegagalan sensor, timeout komunikasi, dan retry' },
      { id: 'python-patterns', name: 'Python Patterns', source: 'skills', summary: 'Skrip kalibrasi serial, simulasi payload, dan pengujian alat' },
      { id: 'cli-anything', name: 'CLI Anything', source: 'skills', summary: 'Otomasi utilitas baris perintah untuk flashing dan log serial' },
    ],
    graph: {
      nodes: [
        { id: 'iot-ide', kind: 'software', label: 'Arduino / RadioLib', column: 0, detail: 'Toolchain firmware ESP32, LoRa, dan monitor serial' },
        { id: 'iot-wire', kind: 'process', label: 'Wiring & Firmware', column: 1, detail: 'Rangkaian sensor, kalibrasi, dan logika kontrol alat' },
        { id: 'iot-payload', kind: 'artifact', label: 'Firmware & Payload', column: 2, detail: 'Kode firmware, diagram wiring, dan contoh payload JSON' },
        { id: 'iot-ho', kind: 'handoff', label: 'Serah ke Web & Dok', column: 2, detail: 'Kirim format payload ke Software & Web dan spek ke Dokumen' },
      ],
      edges: [
        { from: 'iot-ide', to: 'iot-wire' },
        { from: 'iot-wire', to: 'iot-payload' },
        { from: 'iot-payload', to: 'iot-ho' },
      ],
    },
  },
  {
    id: '02-software-web',
    name: 'Software & Web',
    role: 'Spesialis dashboard, API & database',
    teamId: 'room-software-iot',
    teamName: 'Lab Engineering (IoT & Web)',
    roomId: 'room-software-iot',
    specFile: 'agents/02-software-web.md',
    summary:
      'Membangun dashboard dan website React/Vite, API backend, skema database, integrasi Supabase, perbaikan bug, dan tes dasar.',
    desk: deskOf('02-software-web'),
    skills: [
      { id: 'react-patterns', name: 'React Patterns', source: 'skills', summary: 'Pola React 18/19, hooks, state management, dan komposisi bersih' },
      { id: 'typescript-patterns', name: 'TypeScript Patterns', source: 'skills', summary: 'Tipe ketat, kontrak domain eksplisit, dan arsitektur TypeScript' },
      { id: 'api-design', name: 'API Design', source: 'skills', summary: 'Desain endpoint REST, validasi payload, paginasi, dan kode status' },
      { id: 'supabase', name: 'Supabase', source: 'plugin/supabase', summary: 'Integrasi database, auth, storage, dan edge functions Supabase' },
      { id: 'postgres-patterns', name: 'Postgres Patterns', source: 'skills', summary: 'Desain skema PostgreSQL, indeks, dan optimasi query' },
      { id: 'systematic-debugging', name: 'Systematic Debugging', source: 'plugin/superpowers', summary: 'Investigasi akar masalah bug secara sistematis sebelum patch' },
    ],
    graph: {
      nodes: [
        { id: 'web-stack', kind: 'software', label: 'React / Vite / Supabase', column: 0, detail: 'Stack frontend, API backend, dan database PostgreSQL' },
        { id: 'web-build', kind: 'process', label: 'Implementasi & Debug', column: 1, detail: 'Membangun fitur sesuai desain UI/UX dan payload IoT' },
        { id: 'web-out', kind: 'artifact', label: 'Kode & Skema DB', column: 2, detail: 'Kode sumber, migrasi database, dan README menjalankan' },
        { id: 'web-ho', kind: 'handoff', label: 'Serah ke Security', column: 2, detail: 'Wajib diperiksa Security sebelum Supervisor dan Release' },
      ],
      edges: [
        { from: 'web-stack', to: 'web-build' },
        { from: 'web-build', to: 'web-out' },
        { from: 'web-out', to: 'web-ho' },
      ],
    },
  },
  {
    id: '03-ui-ux',
    name: 'UI/UX',
    role: 'Spesialis antarmuka & aksesibilitas',
    teamId: 'room-3d-uiux',
    teamName: 'Studio Desain & 3D',
    roomId: 'room-3d-uiux',
    specFile: 'agents/03-ui-ux.md',
    summary:
      'Membuat wireframe, alur pengguna, design token, menjaga kontras/aksesibilitas, dan mereview tampilan hasil Software & Web.',
    desk: deskOf('03-ui-ux'),
    skills: [
      { id: 'uiux-design-system', name: 'UI/UX Design System', source: 'skills', summary: 'Arsitektur design token 3-lapis, skala spasi, dan spesifikasi komponen' },
      { id: 'antislop-ui', name: 'Antislop UI', source: 'skills', summary: 'Filter anti-slop visual agar antarmuka berkarakter dan terarah' },
      { id: 'antislop-human', name: 'Antislop Human', source: 'skills', summary: 'Verifikasi kontras WCAG AA, fokus keyboard, dan affordance interaksi' },
      { id: 'antislop-layoutmobile', name: 'Antislop Layout Mobile', source: 'skills', summary: 'Tata letak responsif phone-ke-desktop tanpa overflow dan tap >= 44px' },
      { id: 'figma', name: 'Figma', source: 'skills', summary: 'Pemetaan desain Figma ke spesifikasi layar dan komponen' },
      { id: 'a11y-debugging', name: 'A11y Debugging', source: 'plugin/chrome-devtools-plugin', summary: 'Audit aksesibilitas HTML semantik, ARIA, dan navigasi keyboard' },
    ],
    graph: {
      nodes: [
        { id: 'ux-tokens', kind: 'software', label: 'Figma & Design Token', column: 0, detail: 'Palet warna, skala tipografi, dan komponen UI' },
        { id: 'ux-flow', kind: 'process', label: 'Wireframe & A11y', column: 1, detail: 'Merancang alur layar, kontras WCAG AA, dan ukuran tap' },
        { id: 'ux-spec', kind: 'artifact', label: 'Spesifikasi Layar', column: 2, detail: 'Panduan komponen, warna, dan catatan interaksi' },
        { id: 'ux-ho', kind: 'handoff', label: 'Serah ke Web & 3D', column: 2, detail: 'Pemasok spesifikasi desain untuk Software, 3D, dan Dokumen' },
      ],
      edges: [
        { from: 'ux-tokens', to: 'ux-flow' },
        { from: 'ux-flow', to: 'ux-spec' },
        { from: 'ux-spec', to: 'ux-ho' },
      ],
    },
  },
  {
    id: '04-dokumen',
    name: 'Dokumen',
    role: 'Spesialis PPT, laporan & dokumentasi',
    teamId: 'room-dokumen',
    teamName: 'Dokumen & Presentasi',
    roomId: 'room-dokumen',
    specFile: 'agents/04-dokumen.md',
    summary:
      'Menyusun PPT, laporan, proposal, notulen rapat (MoM), README, dan dokumentasi teknis bersumber dengan format rapi.',
    desk: deskOf('04-dokumen'),
    skills: [
      { id: 'uiux-slides', name: 'UI/UX Slides', source: 'skills', summary: 'Penyusunan deck presentasi strategis dan grafik terstruktur' },
      { id: 'frontend-slides', name: 'Frontend Slides', source: 'skills', summary: 'Pembuatan slide interaktif berbasis web/HTML yang rapi' },
      { id: 'google-workspace-ops', name: 'Google Workspace Ops', source: 'skills', summary: 'Alur kerja dokumen terpadu lintas Docs, Sheets, dan Slides' },
      { id: 'gdocs', name: 'Google Docs', source: 'plugin/gdocs', summary: 'Penulisan dan pemformatan dokumen laporan/proposal Google Docs' },
      { id: 'gslides', name: 'Google Slides', source: 'plugin/gslides', summary: 'Pembuatan dan pembaruan deck presentasi Google Slides' },
      { id: 'gsheets', name: 'Google Sheets', source: 'plugin/gsheets', summary: 'Penyusunan tabel metrik, rekap data, dan pelaporan Google Sheets' },
    ],
    graph: {
      nodes: [
        { id: 'dok-ws', kind: 'software', label: 'Docs / Slides / MD', column: 0, detail: 'Template PPT, laporan, proposal, dan dokumentasi teknis' },
        { id: 'dok-susun', kind: 'process', label: 'Susun & Rapikan', column: 1, detail: 'Menyusun struktur, bahasa, dan validasi sumber angka' },
        { id: 'dok-out', kind: 'artifact', label: 'Deck & Laporan', column: 2, detail: 'File siap pakai (pptx/pdf/docx/md) + daftar sumber' },
        { id: 'dok-ho', kind: 'handoff', label: 'Serah ke Supervisor', column: 2, detail: 'Review kualitas lalu simpan lewat File Manager' },
      ],
      edges: [
        { from: 'dok-ws', to: 'dok-susun' },
        { from: 'dok-susun', to: 'dok-out' },
        { from: 'dok-out', to: 'dok-ho' },
      ],
    },
  },
  {
    id: '05-3d-animasi',
    name: '3D & Animasi',
    role: 'Spesialis model 3D, scene & animasi',
    teamId: 'room-3d-uiux',
    teamName: 'Studio Desain & 3D',
    roomId: 'room-3d-uiux',
    specFile: 'agents/05-3d-animasi.md',
    summary:
      'Membuat model 3D (termasuk kantor 3D), menyusun scene Three.js, pencahayaan, kamera, animasi karakter, dan ekspor GLB/OBJ.',
    desk: deskOf('05-3d-animasi'),
    skills: [
      { id: 'threejs-fundamentals', name: 'Three.js Fundamentals', source: 'skills', summary: 'Arsitektur scene graph, kamera, dan render loop Three.js' },
      { id: 'threejs-geometry', name: 'Three.js Geometry', source: 'skills', summary: 'Geometri prosedural, instancing, dan optimasi poligon' },
      { id: 'threejs-materials', name: 'Three.js Materials', source: 'skills', summary: 'Material PBR, kaca transparan, dan tekstur kanvas prosedural' },
      { id: 'threejs-lighting', name: 'Three.js Lighting', source: 'skills', summary: 'Pencahayaan fisik, shadow map, dan mode siang/malam' },
      { id: 'threejs-animation', name: 'Three.js Animation', source: 'skills', summary: 'Animasi karakter, keyframe, dan transisi kamera halus' },
      { id: 'threejs-asset-pipeline', name: 'Three.js Asset Pipeline', source: 'skills', summary: 'Pipeline ekspor/optimasi aset glTF/GLB untuk web' },
      { id: 'blender-motion-state-inspection', name: 'Blender Motion Inspection', source: 'skills', summary: 'Inspeksi rig, kontak lantai, dan arah hadap karakter 3D' },
    ],
    graph: {
      nodes: [
        { id: 'm3d-tool', kind: 'software', label: 'Three.js & Blender', column: 0, detail: 'Modeling low-poly, PBR material, dan inspeksi rig' },
        { id: 'm3d-build', kind: 'process', label: 'Model & Animasi', column: 1, detail: 'Bangun ruangan 1 unit = 1m, cahaya, dan animasi ringan' },
        { id: 'm3d-pack', kind: 'artifact', label: 'Scene & Aset GLB', column: 2, detail: 'Model 3D ringan + catatan lisensi LICENSES.md' },
        { id: 'm3d-ho', kind: 'handoff', label: 'Serah ke Web & Video', column: 2, detail: 'Integrasi ke Software & Web atau render ke Video & Motion' },
      ],
      edges: [
        { from: 'm3d-tool', to: 'm3d-build' },
        { from: 'm3d-build', to: 'm3d-pack' },
        { from: 'm3d-pack', to: 'm3d-ho' },
      ],
    },
  },
  {
    id: '06-video-motion',
    name: 'Video & Motion',
    role: 'Spesialis editing video & motion graphic',
    teamId: 'room-video',
    teamName: 'Studio Video & Konten',
    roomId: 'room-video',
    specFile: 'agents/06-video-motion.md',
    summary:
      'Mengedit klip mabar dan video proyek, membuat motion graphic, kinetic typography, video lirik, storyboard, timing, dan subtitle.',
    desk: deskOf('06-video-motion'),
    skills: [
      { id: 'ffmpeg', name: 'FFmpeg', source: 'skills', summary: 'Pemotongan, konversi, kompresi, dan ekstraksi audio/video FFmpeg' },
      { id: 'video-edit', name: 'Video Edit', source: 'skills', summary: 'Penyusunan timeline, pacing potongan klip, dan komposisi edit' },
      { id: 'hyperframes', name: 'HyperFrames', source: 'skills', summary: 'Render animasi HTML/CSS menjadi video motion graphic presisi' },
      { id: 'remotion-video-creation', name: 'Remotion Video Creation', source: 'skills', summary: 'Produksi video programatik berbasis React/Remotion' },
      { id: 'kinetic-typography', name: 'Kinetic Typography', source: 'skills', summary: 'Animasi tipografi kinetik dan video lirik tersinkronisasi beat' },
      { id: 'motion-graphics', name: 'Motion Graphics', source: 'skills', summary: 'Komposisi elemen grafis bergerak, transisi, dan overlay visual' },
      { id: 'remotion-captions', name: 'Remotion Captions', source: 'skills', summary: 'Sinkronisasi, tampilan, dan animasi subtitle/caption video' },
    ],
    graph: {
      nodes: [
        { id: 'vid-suite', kind: 'software', label: 'FFmpeg / Remotion', column: 0, detail: 'Timeline editing, motion graphic, dan caption engine' },
        { id: 'vid-edit', kind: 'process', label: 'Edit, Motion & Sub', column: 1, detail: 'Cutting klip, kinetic typography, video lirik, dan subtitle' },
        { id: 'vid-out', kind: 'artifact', label: 'Master Video', column: 2, detail: 'Rencana edit, timeline, file proyek, dan video siap review' },
        { id: 'vid-ho', kind: 'handoff', label: 'Serah ke Supervisor', column: 2, detail: 'Validasi visual & timing sebelum Release mengunggah' },
      ],
      edges: [
        { from: 'vid-suite', to: 'vid-edit' },
        { from: 'vid-edit', to: 'vid-out' },
        { from: 'vid-out', to: 'vid-ho' },
      ],
    },
  },
  {
    id: '07-konten-edukasi-motivasi',
    name: 'Konten Edukasi & Motivasi',
    role: 'Spesialis ide, naskah & strategi konten',
    teamId: 'room-video',
    teamName: 'Studio Video & Konten',
    roomId: 'room-video',
    specFile: 'agents/07-konten-edukasi-motivasi.md',
    summary:
      'Menulis naskah, hook, dan judul video motivasi/edukasi orisinal serta merencanakan kalender konten lintas platform.',
    desk: deskOf('07-konten-edukasi-motivasi'),
    skills: [
      { id: 'article-writing', name: 'Article Writing', source: 'skills', summary: 'Penulisan naskah edukasi dan narasi terstruktur yang mudah diikuti' },
      { id: 'antislop-copywriting', name: 'Antislop Copywriting', source: 'skills', summary: 'Copywriting tajam bebas klise AI, buzzword, dan kalimat generik' },
      { id: 'explainer-video', name: 'Explainer Video', source: 'skills', summary: 'Struktur naskah video penjelasan singkat dengan hook dan alur scene' },
      { id: 'seo', name: 'SEO', source: 'skills', summary: 'Optimasi judul, kata kunci, dan deskripsi konten agar mudah ditemukan' },
      { id: 'canva-instagram-post', name: 'Canva Instagram Post', source: 'plugin/canva', summary: 'Penyusunan materi visual feed/carousel/story edukasi di Canva' },
      { id: 'prompt-optimizer', name: 'Prompt Optimizer', source: 'skills', summary: 'Perumusan prompt kreatif yang presisi untuk riset dan draf konten' },
    ],
    graph: {
      nodes: [
        { id: 'knt-brief', kind: 'software', label: 'Kalender & Riset', column: 0, detail: 'Fakta dari Researcher, topik, dan format platform' },
        { id: 'knt-write', kind: 'process', label: 'Hook & Naskah', column: 1, detail: 'Menulis naskah orisinal, outline scene, dan variasi judul' },
        { id: 'knt-out', kind: 'artifact', label: 'Naskah & Kalender', column: 2, detail: 'Naskah siap produksi, hook, dan jadwal tayang' },
        { id: 'knt-ho', kind: 'handoff', label: 'Serah ke Video', column: 2, detail: 'Kirim naskah ke Video & Motion untuk diproduksi' },
      ],
      edges: [
        { from: 'knt-brief', to: 'knt-write' },
        { from: 'knt-write', to: 'knt-out' },
        { from: 'knt-out', to: 'knt-ho' },
      ],
    },
  },
  {
    id: '08-researcher-rekomendasi',
    name: 'Researcher & Rekomendasi',
    role: 'Spesialis riset, tren & rekomendasi',
    teamId: 'room-research',
    teamName: 'Riset & Rekomendasi',
    roomId: 'room-research',
    specFile: 'agents/08-researcher-rekomendasi.md',
    summary:
      'Mencari referensi lokal dan online, memantau tren teknologi/konten, serta memberi rekomendasi berperingkat lengkap dengan sumber.',
    desk: deskOf('08-researcher-rekomendasi'),
    skills: [
      { id: 'research-ops', name: 'Research Ops', source: 'skills', summary: 'Alur kerja riset berbasis bukti terkini dengan sitasi jelas' },
      { id: 'deep-research', name: 'Deep Research', source: 'skills', summary: 'Investigasi mendalam multi-sumber untuk perbandingan teknis dan tren' },
      { id: 'exa-search', name: 'Exa Search', source: 'skills', summary: 'Pencarian neural untuk referensi web, repositori, dan studi kasus' },
      { id: 'market-research', name: 'Market Research', source: 'skills', summary: 'Analisis tren pasar, kompetitor, dan preferensi audiens' },
      { id: 'video-breakdown', name: 'Video Breakdown', source: 'skills', summary: 'Bedah referensi video tren shot-by-shot untuk tim konten dan video' },
      { id: 'scientific-db-openalex-database', name: 'OpenAlex Scientific DB', source: 'skills', summary: 'Pencarian literatur ilmiah dan paper terverifikasi via OpenAlex' },
    ],
    graph: {
      nodes: [
        { id: 'res-src', kind: 'software', label: 'Web & OpenAlex', column: 0, detail: 'Sumber online, arsip lokal, dan database literatur' },
        { id: 'res-eval', kind: 'process', label: 'Riset & Trade-off', column: 1, detail: 'Memilah fakta, opini, tanggal versi, dan perbandingan opsi' },
        { id: 'res-out', kind: 'artifact', label: 'Ringkasan & Sumber', column: 2, detail: 'Rekomendasi berperingkat dengan tautan sumber terverifikasi' },
        { id: 'res-ho', kind: 'handoff', label: 'Pasok ke Tim', column: 2, detail: 'Menyuplai referensi ke seluruh agent spesialis' },
      ],
      edges: [
        { from: 'res-src', to: 'res-eval' },
        { from: 'res-eval', to: 'res-out' },
        { from: 'res-out', to: 'res-ho' },
      ],
    },
  },
  {
    id: '09-file-manager',
    name: 'File & Folder Manager',
    role: 'Spesialis struktur folder & arsip',
    teamId: 'room-file-manager',
    teamName: 'Arsip & File Manager',
    roomId: 'room-file-manager',
    specFile: 'agents/09-file-manager.md',
    summary:
      'Menjaga struktur folder standar snake_case, mengarsipkan versi lama ke _archive/, dan mencatat keputusan di docs/decisions/.',
    desk: deskOf('09-file-manager'),
    skills: [
      { id: 'docs-governance', name: 'Docs Governance', source: 'skills', summary: 'Tata kelola struktur dokumentasi, versi, dan indeks keputusan' },
      { id: 'module-governance', name: 'Module Governance', source: 'skills', summary: 'Penataan batas direktori dan konvensi penamaan modul proyek' },
      { id: 'codebase-onboarding', name: 'Codebase Onboarding', source: 'skills', summary: 'Pemetaan struktur repositori, titik masuk, dan peta arsip proyek' },
      { id: 'gdrive', name: 'Google Drive', source: 'plugin/gdrive', summary: 'Pengorganisasian dan pencadangan folder aset proyek di Google Drive' },
      { id: 'artifacts', name: 'Cloudflare Artifacts', source: 'plugin/cloudflare', summary: 'Penyimpanan artefak rilis dan arsip versi proyek berbasis Git' },
    ],
    graph: {
      nodes: [
        { id: 'fm-rules', kind: 'software', label: 'Aturan snake_case', column: 0, detail: 'Konvensi folder src/docs/assets/exports/reports/_archive' },
        { id: 'fm-sort', kind: 'process', label: 'Rapikan & Arsip', column: 1, detail: 'Menata lokasi file, pindah versi lama ke _archive/ tanpa hapus diam-diam' },
        { id: 'fm-out', kind: 'artifact', label: 'Indeks & Log Arsip', column: 2, detail: 'Struktur folder rapi, indeks file, dan log perubahan nama' },
        { id: 'fm-ho', kind: 'handoff', label: 'Serah ke Release', column: 2, detail: 'Struktur bersih siap commit dan rilis' },
      ],
      edges: [
        { from: 'fm-rules', to: 'fm-sort' },
        { from: 'fm-sort', to: 'fm-out' },
        { from: 'fm-out', to: 'fm-ho' },
      ],
    },
  },
  {
    id: '10-release',
    name: 'Release',
    role: 'Spesialis commit, push, deploy & upload',
    teamId: 'room-release',
    teamName: 'Release & Deploy',
    roomId: 'room-release',
    specFile: 'agents/10-release.md',
    summary:
      'Membuat commit konvensional bahasa Inggris, push repo, deploy hosting, unggah hasil, serta menjaga catatan rilis dan rollback.',
    desk: deskOf('10-release'),
    skills: [
      { id: 'git-workflow', name: 'Git Workflow', source: 'skills', summary: 'Branching, commit konvensional bahasa Inggris, tagging, dan rollback' },
      { id: 'finishing-a-development-branch', name: 'Finishing Branch', source: 'plugin/superpowers', summary: 'Verifikasi akhir dan penggabungan branch sebelum rilis' },
      { id: 'deployment-patterns', name: 'Deployment Patterns', source: 'skills', summary: 'Strategi rilis produksi, health check, dan checklist kesiapan deploy' },
      { id: 'deployments-cicd', name: 'Deployments CI/CD', source: 'plugin/vercel-plugin', summary: 'Otomasi pipeline CI/CD, preview deploy, dan promosi produksi' },
      { id: 'wrangler', name: 'Cloudflare Wrangler', source: 'plugin/cloudflare', summary: 'Build dan deploy aplikasi ke Cloudflare Workers / Pages' },
      { id: 'env-vars', name: 'Environment Variables', source: 'plugin/vercel-plugin', summary: 'Pengelolaan variabel lingkungan dan secret deploy secara aman' },
    ],
    graph: {
      nodes: [
        { id: 'rel-git', kind: 'software', label: 'Git / Wrangler / CI', column: 0, detail: 'GitHub, Cloudflare Workers, Vercel, dan variabel env aman' },
        { id: 'rel-push', kind: 'process', label: 'Commit & Deploy', column: 1, detail: 'Commit bahasa Inggris, push, dan deploy setelah izin Iky' },
        { id: 'rel-out', kind: 'artifact', label: 'Rilis & Rollback', column: 2, detail: 'Hash commit, tautan produksi, dan panduan rollback' },
        { id: 'rel-ho', kind: 'handoff', label: 'Serah ke File Mgr', column: 2, detail: 'Arsip catatan rilis bersama File & Folder Manager' },
      ],
      edges: [
        { from: 'rel-git', to: 'rel-push' },
        { from: 'rel-push', to: 'rel-out' },
        { from: 'rel-out', to: 'rel-ho' },
      ],
    },
  },
  {
    id: '11-security',
    name: 'Security',
    role: 'Spesialis pemeriksaan keamanan',
    teamId: 'room-security',
    teamName: 'Security',
    roomId: 'room-security',
    specFile: 'agents/11-security.md',
    summary:
      'Mencari rahasia bocor di kode & riwayat git, memeriksa RLS/CORS/CSP, audit dependensi rentan, dan menahan rilis bila ada temuan kritis.',
    desk: deskOf('11-security'),
    skills: [
      { id: 'security-review', name: 'Security Review', source: 'skills', summary: 'Checklist audit keamanan menyeluruh: secret, input, XSS, CSRF, dan header' },
      { id: 'client-side-security', name: 'Client-Side Security', source: 'plugin/vercel-plugin', summary: 'Proteksi CSP, iframe sandbox, sanitasi DOM, dan keamanan sisi klien' },
      { id: 'auth', name: 'Auth Security', source: 'plugin/vercel-plugin', summary: 'Pemeriksaan otentikasi, sesi, hash kata sandi, dan kontrol akses' },
      { id: 'firebase-security-rules-auditor', name: 'Security Rules Auditor', source: 'plugin/firebase', summary: 'Audit aturan keamanan database dan kontrol izin akses data' },
      { id: 'cloudflare-one', name: 'Cloudflare One', source: 'plugin/cloudflare', summary: 'Kebijakan akses zero-trust dan pengamanan endpoint jaringan' },
      { id: 'cookie-debugging', name: 'Cookie Debugging', source: 'plugin/chrome-devtools-plugin', summary: 'Verifikasi atribut cookie aman (HttpOnly, SameSite, Secure)' },
    ],
    graph: {
      nodes: [
        { id: 'sec-scan', kind: 'software', label: 'Secret & CSP Audit', column: 0, detail: 'Pemindai token bocor, RLS Supabase, CORS, dan dependensi' },
        { id: 'sec-check', kind: 'process', label: 'Audit Keamanan', column: 1, detail: 'Menilai temuan kritis/tinggi/sedang/rendah sebelum rilis' },
        { id: 'sec-rep', kind: 'artifact', label: 'Laporan Temuan', column: 2, detail: 'Daftar temuan berperingkat dan saran perbaikan' },
        { id: 'sec-ho', kind: 'handoff', label: 'Serah ke Supervisor', column: 2, detail: 'Hasil audit wajib sebelum Supervisor memberi LOLOS' },
      ],
      edges: [
        { from: 'sec-scan', to: 'sec-check' },
        { from: 'sec-check', to: 'sec-rep' },
        { from: 'sec-rep', to: 'sec-ho' },
      ],
    },
  },
  {
    id: '12-supervisor',
    name: 'Supervisor',
    role: 'Pengawas kualitas & proses tim',
    teamId: 'room-supervisor',
    teamName: 'Supervisor & QA',
    roomId: 'room-supervisor',
    specFile: 'agents/12-supervisor.md',
    summary:
      'Mereview hasil akhir terhadap permintaan awal, mengawasi kepatuhan proses seluruh agent, dan memberi keputusan LOLOS / REVISI / TOLAK.',
    desk: deskOf('12-supervisor'),
    skills: [
      { id: 'verification-before-completion', name: 'Verification Before Completion', source: 'plugin/superpowers', summary: 'Gerbang bukti nyata sebelum menyatakan pekerjaan selesai' },
      { id: 'verification-loop', name: 'Verification Loop', source: 'skills', summary: 'Siklus pemeriksaan menyeluruh tes, build, dan regresi' },
      { id: 'requesting-code-review', name: 'Requesting Code Review', source: 'plugin/superpowers', summary: 'Review terstruktur kualitas implementasi terhadap spesifikasi' },
      { id: 'e2e-testing', name: 'E2E Testing', source: 'skills', summary: 'Pengujian alur ujung-ke-ujung di browser dengan Playwright' },
      { id: 'react-testing', name: 'React Testing', source: 'skills', summary: 'Pengujian komponen React dan interaksi pengguna dengan Vitest/RTL' },
      { id: 'video-check', name: 'Video Check', source: 'skills', summary: 'Inspeksi kualitas render video, frame, dan sinkronisasi subtitle' },
    ],
    graph: {
      nodes: [
        { id: 'sup-gate', kind: 'software', label: 'Vitest / Playwright', column: 0, detail: 'Bukti tes otomatis, build, visual, dan laporan Security' },
        { id: 'sup-rev', kind: 'process', label: 'Review Kualitas', column: 1, detail: 'Verifikasi kelengkapan hasil dan kepatuhan aturan tim' },
        { id: 'sup-dec', kind: 'artifact', label: 'Keputusan LOLOS', column: 2, detail: 'Lembar review LOLOS / REVISI / TOLAK beserta alasan' },
        { id: 'sup-ho', kind: 'handoff', label: 'Lapor ke Orchestrator', column: 2, detail: 'Menyerahkan keputusan akhir untuk diteruskan ke Iky' },
      ],
      edges: [
        { from: 'sup-gate', to: 'sup-rev' },
        { from: 'sup-rev', to: 'sup-dec' },
        { from: 'sup-dec', to: 'sup-ho' },
      ],
    },
  },
]
