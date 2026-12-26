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
  { id: 'room-audio', name: 'Studio Audio & Suara', roomId: 'room-audio', accent: '#a21caf' },
  { id: 'room-backend', name: 'Lab Engineering (Backend)', roomId: 'room-backend', accent: '#0e7490' },
  { id: 'room-openmotion', name: 'Studio Video & Konten', roomId: 'room-openmotion', accent: '#e11d48' },
  { id: 'room-riset-akademik', name: 'Riset & Rekomendasi', roomId: 'room-riset-akademik', accent: '#4d7c0f' },
  { id: 'room-windows-ops', name: 'Arsip & File Manager', roomId: 'room-windows-ops', accent: '#0284c7' },
  { id: 'room-minecraft', name: 'Studio Video & Konten', roomId: 'room-minecraft', accent: '#5b8c2a' },
]

function deskOf(id: string): { x: number; z: number } {
  const route = AGENT_ROOM_ROUTES[id]
  if (!route) throw new Error(`Missing route for agent ${id}`)
  return { x: route.desk.x, z: route.desk.z }
}

/**
 * Tim Agent Iky: 19 agen (1 Orchestrator + 18 spesialis) dengan 75 skill dari gudang skill di komputer Iky.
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
      'Satu-satunya agent yang menerima tugas dari Iky, memecah sub-tugas, membagi brief ke 18 spesialis, dan melapor setelah lolos Supervisor.',
    desk: deskOf('00-orchestrator'),
    skills: [
      { id: 'writing-plans', name: 'Writing Plans', source: 'skills', summary: 'Menyusun rencana implementasi terstruktur dan milestone' },
      { id: 'brainstorming', name: 'Brainstorming', source: 'skills', summary: 'Menggali opsi desain dan spesifikasi sebelum eksekusi' },
      { id: 'dispatching-parallel-agents', name: 'Dispatching Parallel Agents', source: 'skills', summary: 'Membagi sub-tugas independen ke beberapa agent secara paralel' },
      { id: 'subagent-driven-development', name: 'Subagent-Driven Development', source: 'skills', summary: 'Mengorkestrasi eksekusi rencana lewat subagent spesialis' },
      { id: 'change-impact', name: 'Change Impact', source: 'skills', summary: 'Memetakan dampak perubahan lintas modul dan dependensi' },
    ],
    graph: {
      nodes: [
        { id: 'sw-papan', kind: 'software', label: 'Papan brief', column: 0, detail: 'Melacak tugas dan dependensi 18 agent spesialis' },
        { id: 'sw-prd', kind: 'software', label: 'Dokumen PRD', column: 0, detail: 'Rencana proyek dan kriteria selesai' },
        { id: 'pr-terima', kind: 'process', label: 'Terima permintaan', column: 1, detail: 'Membaca tugas dari Iky dan mengklarifikasi hal kurang jelas' },
        { id: 'pr-prd', kind: 'process', label: 'Susun PRD', column: 1, detail: 'Memecah tugas menjadi brief spesialis' },
        { id: 'pr-approval', kind: 'process', label: 'Minta approval', column: 1, detail: 'Meminta persetujuan eksplisit Iky untuk rilis/hapus' },
        { id: 'ho-tim', kind: 'handoff', label: 'Bagi brief tim', column: 2, detail: 'Menugaskan 18 spesialis sesuai urutan kerja' },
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
      { id: 'python-patterns', name: 'Python Patterns', source: 'skills', summary: 'Skrip kalibrasi serial, simulasi payload, dan pengujian alat' },
      { id: 'error-handling', name: 'Error Handling', source: 'skills', summary: 'Penanganan kegagalan sensor, timeout komunikasi, dan retry' },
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
      { id: 'supabase', name: 'Supabase', source: 'skills', summary: 'Integrasi database, auth, storage, dan edge functions Supabase' },
      { id: 'systematic-debugging', name: 'Systematic Debugging', source: 'skills', summary: 'Investigasi akar masalah bug secara sistematis sebelum patch' },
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
      { id: 'ui-ux-design', name: 'UI/UX Design', source: 'skills', summary: 'Alur pengguna, design token, tata letak responsif, dan spesifikasi komponen' },
      { id: 'antislop', name: 'Antislop', source: 'skills', summary: 'Menyaring tampilan yang generik agar antarmuka berkarakter dan mudah dibaca' },
      { id: 'a11y-debugging', name: 'A11y Debugging', source: 'skills', summary: 'Audit aksesibilitas HTML semantik, ARIA, dan navigasi keyboard' },
    ],
    graph: {
      nodes: [
        { id: 'ux-tokens', kind: 'software', label: 'Design Token', column: 0, detail: 'Palet warna, skala tipografi, dan komponen UI' },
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
      { id: 'frontend-slides', name: 'Frontend Slides', source: 'skills', summary: 'Pembuatan slide interaktif berbasis web/HTML yang rapi' },
      { id: 'ui-ux-design', name: 'UI/UX Design', source: 'skills', summary: 'Alur pengguna, design token, tata letak responsif, dan spesifikasi komponen' },
      { id: 'google-workspace', name: 'Google Workspace', source: 'skills', summary: 'Menulis dan merapikan dokumen, tabel, dan slide di Google Workspace' },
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
      { id: 'threejs', name: 'Three.js', source: 'skills', summary: 'Scene, geometri, material, cahaya, animasi, dan aset GLB untuk web' },
      { id: 'blender-motion-state-inspection', name: 'Blender Motion Inspection', source: 'skills', summary: 'Inspeksi rig, kontak lantai, dan arah hadap karakter 3D' },
      { id: 'sand3d', name: 'Sand3D', source: 'skills', summary: 'Alat bantu untuk pekerjaan model 3D' },
      { id: 'jolteon', name: 'Jolteon', source: 'skills', summary: 'Alat bantu pekerjaan 3D, dipakai bersama MCP jolteon' },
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
      { id: 'ffmpeg-video-editing', name: 'FFmpeg Video Editing', source: 'skills', summary: 'Memotong, menggabung, mengonversi, dan mengompres video lewat FFmpeg' },
      { id: 'hyperframes', name: 'HyperFrames', source: 'skills', summary: 'Render animasi HTML/CSS menjadi video motion graphic presisi' },
      { id: 'remotion', name: 'Remotion', source: 'skills', summary: 'Membuat video terprogram dan caption berbasis React' },
      { id: 'kinetic-typography', name: 'Kinetic Typography', source: 'skills', summary: 'Animasi tipografi kinetik dan video lirik tersinkronisasi beat' },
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
      { id: 'canva-instagram-post', name: 'Canva Instagram Post', source: 'skills', summary: 'Penyusunan materi visual feed/carousel/story edukasi di Canva' },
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
      { id: 'current-state-research', name: 'Current State Research', source: 'skills', summary: 'Memeriksa keadaan terbaru suatu topik dengan sumber bertanggal' },
      { id: 'deep-research', name: 'Deep Research', source: 'skills', summary: 'Investigasi mendalam multi-sumber untuk perbandingan teknis dan tren' },
      { id: 'exa-search', name: 'Exa Search', source: 'skills', summary: 'Pencarian neural untuk referensi web, repositori, dan studi kasus' },
      { id: 'market-research', name: 'Market Research', source: 'skills', summary: 'Analisis tren pasar, kompetitor, dan preferensi audiens' },
      { id: 'video-breakdown', name: 'Video Breakdown', source: 'skills', summary: 'Bedah referensi video tren shot-by-shot untuk tim konten dan video' },
    ],
    graph: {
      nodes: [
        { id: 'res-src', kind: 'software', label: 'Web & Exa', column: 0, detail: 'Sumber online, arsip lokal, dan video referensi' },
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
      { id: 'domain-modeling', name: 'Domain Modeling', source: 'skills', summary: 'Menyusun istilah, batas, dan hubungan antar bagian proyek' },
      { id: 'code-tour', name: 'Code Tour', source: 'skills', summary: 'Membuat tur berurutan untuk mengenal isi repositori' },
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
      { id: 'deployment-patterns', name: 'Deployment Patterns', source: 'skills', summary: 'Strategi rilis produksi, health check, dan checklist kesiapan deploy' },
      { id: 'deployments-cicd', name: 'Deployments CI/CD', source: 'skills', summary: 'Otomasi pipeline CI/CD, preview deploy, dan promosi produksi' },
      { id: 'wrangler', name: 'Cloudflare Wrangler', source: 'skills', summary: 'Build dan deploy aplikasi ke Cloudflare Workers / Pages' },
      { id: 'env-vars', name: 'Environment Variables', source: 'skills', summary: 'Pengelolaan variabel lingkungan dan secret deploy secara aman' },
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
      { id: 'auth', name: 'Auth Security', source: 'skills', summary: 'Pemeriksaan otentikasi, sesi, hash kata sandi, dan kontrol akses' },
      { id: 'client-side-security', name: 'Client-Side Security', source: 'skills', summary: 'Proteksi CSP, iframe sandbox, sanitasi DOM, dan keamanan sisi klien' },
      { id: 'firebase-security-rules-auditor', name: 'Security Rules Auditor', source: 'skills', summary: 'Audit aturan keamanan database dan kontrol izin akses data' },
      { id: 'cloudflare-one', name: 'Cloudflare One', source: 'skills', summary: 'Kebijakan akses zero-trust dan pengamanan endpoint jaringan' },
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
      { id: 'verification-before-completion', name: 'Verification Before Completion', source: 'skills', summary: 'Gerbang bukti nyata sebelum menyatakan pekerjaan selesai' },
      { id: 'verification-loop', name: 'Verification Loop', source: 'skills', summary: 'Siklus pemeriksaan menyeluruh tes, build, dan regresi' },
      { id: 'requesting-code-review', name: 'Requesting Code Review', source: 'skills', summary: 'Review terstruktur kualitas implementasi terhadap spesifikasi' },
      { id: 'code-review', name: 'Code Review', source: 'skills', summary: 'Memeriksa perubahan kode untuk mencari bug sebelum diloloskan' },
      { id: 'e2e-testing', name: 'E2E Testing', source: 'skills', summary: 'Pengujian alur ujung-ke-ujung di browser dengan Playwright' },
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
  {
    id: '13-audio-voice',
    name: 'Audio & Voice',
    role: 'Spesialis suara, narasi & sound design',
    teamId: 'room-audio',
    teamName: 'Studio Audio & Suara',
    roomId: 'room-audio',
    specFile: 'agents/13-audio-voice.md',
    summary:
      'Mengubah teks jadi suara, mentranskripsi rekaman, mengonversi dan mengisolasi suara, membuat narasi voice-over, serta menata sound design.',
    desk: deskOf('13-audio-voice'),
    skills: [
      { id: 'elevenlabs', name: 'ElevenLabs', source: 'skills', summary: 'Text-to-speech, transkripsi, konversi suara, dan isolasi suara' },
      { id: 'sound-effects', name: 'Sound Effects', source: 'skills', summary: 'Membuat dan menata efek suara untuk video dan game' },
    ],
    graph: {
      nodes: [
        { id: 'aud-src', kind: 'software', label: 'ElevenLabs & Efek', column: 0, detail: 'Suara sintetis, transkripsi, dan pustaka efek suara' },
        { id: 'aud-mix', kind: 'process', label: 'Rekam & Olah Suara', column: 1, detail: 'Membuat narasi, membersihkan suara, dan menata efek' },
        { id: 'aud-out', kind: 'artifact', label: 'Narasi & Audio Final', column: 2, detail: 'File suara siap pakai dan transkripnya' },
        { id: 'aud-ho', kind: 'handoff', label: 'Serah ke Video', column: 2, detail: 'Kirim audio ke Video & Motion untuk disatukan' },
      ],
      edges: [
        { from: 'aud-src', to: 'aud-mix' },
        { from: 'aud-mix', to: 'aud-out' },
        { from: 'aud-out', to: 'aud-ho' },
      ],
    },
  },
  {
    id: '14-backend-bahasa',
    name: 'Backend Multi-bahasa',
    role: 'Spesialis Go, Python, database & Docker',
    teamId: 'room-backend',
    teamName: 'Lab Engineering (Backend)',
    roomId: 'room-backend',
    specFile: 'agents/14-backend-bahasa.md',
    summary:
      'Membangun backend Go, Rust, Python, Java, Kotlin, .NET, dan PHP, mengelola PostgreSQL/MySQL dan Docker, serta memindahkan data.',
    desk: deskOf('14-backend-bahasa'),
    skills: [
      { id: 'golang-patterns', name: 'Golang Patterns', source: 'skills', summary: 'Pola layanan Go: paket, error, dan konkurensi' },
      { id: 'fastapi-patterns', name: 'FastAPI Patterns', source: 'skills', summary: 'API Python dengan FastAPI, validasi, dan dependensi' },
      { id: 'postgres-patterns', name: 'Postgres Patterns', source: 'skills', summary: 'Desain skema PostgreSQL, indeks, dan optimasi query' },
      { id: 'docker-patterns', name: 'Docker Patterns', source: 'skills', summary: 'Image dan Compose yang kecil, aman, dan bisa diulang' },
      { id: 'database-migrations', name: 'Database Migrations', source: 'skills', summary: 'Perubahan skema dan pemindahan data dengan jalur rollback' },
    ],
    graph: {
      nodes: [
        { id: 'bck-stack', kind: 'software', label: 'Go / FastAPI / Docker', column: 0, detail: 'Framework server, PostgreSQL, dan container' },
        { id: 'bck-build', kind: 'process', label: 'API & Migrasi Data', column: 1, detail: 'Menulis layanan, skema, dan migrasi yang bisa dibatalkan' },
        { id: 'bck-out', kind: 'artifact', label: 'Layanan & Skema', column: 2, detail: 'Kode backend, file migrasi, dan cara menjalankan' },
        { id: 'bck-ho', kind: 'handoff', label: 'Serah ke Security', column: 2, detail: 'Diperiksa Security sebelum Supervisor dan Release' },
      ],
      edges: [
        { from: 'bck-stack', to: 'bck-build' },
        { from: 'bck-build', to: 'bck-out' },
        { from: 'bck-out', to: 'bck-ho' },
      ],
    },
  },
  {
    id: '15-openmotion-game',
    name: 'OpenMotion & Game',
    role: 'Spesialis video motion & game browser',
    teamId: 'room-openmotion',
    teamName: 'Studio Video & Konten',
    roomId: 'room-openmotion',
    specFile: 'agents/15-openmotion-game.md',
    summary:
      'Merencanakan dan memproduksi video motion dan game browser di OpenMotion/OpenGame, termasuk remake referensi, template, dan aset media.',
    desk: deskOf('15-openmotion-game'),
    skills: [
      { id: 'openmotion-video', name: 'OpenMotion Video', source: 'skills', summary: 'Merencanakan dan memproduksi video motion di OpenMotion' },
      { id: 'openmotion-game', name: 'OpenMotion Game', source: 'skills', summary: 'Membuat game browser dan aset medianya di OpenMotion' },
    ],
    graph: {
      nodes: [
        { id: 'omg-tool', kind: 'software', label: 'OpenMotion / OpenGame', column: 0, detail: 'Studio video motion, game browser, dan template' },
        { id: 'omg-build', kind: 'process', label: 'Produksi & Uji Main', column: 1, detail: 'Menyusun scene atau level, lalu mencobanya' },
        { id: 'omg-out', kind: 'artifact', label: 'Video / Game Jadi', column: 2, detail: 'Proyek yang bisa diputar atau dimainkan beserta asetnya' },
        { id: 'omg-ho', kind: 'handoff', label: 'Serah ke Supervisor', column: 2, detail: 'Diperiksa sebelum diunggah oleh Release' },
      ],
      edges: [
        { from: 'omg-tool', to: 'omg-build' },
        { from: 'omg-build', to: 'omg-out' },
        { from: 'omg-out', to: 'omg-ho' },
      ],
    },
  },
  {
    id: '16-riset-akademik',
    name: 'Riset Akademik',
    role: 'Spesialis literatur ilmiah',
    teamId: 'room-riset-akademik',
    teamName: 'Riset & Rekomendasi',
    roomId: 'room-riset-akademik',
    specFile: 'agents/16-riset-akademik.md',
    summary:
      'Mencari literatur ilmiah di OpenAlex dan PubMed, menyusun literature review sistematis, dan menilai mutu karya ilmiah.',
    desk: deskOf('16-riset-akademik'),
    skills: [
      { id: 'academic-literature-search', name: 'Academic Literature Search', source: 'skills', summary: 'Mencari literatur ilmiah di OpenAlex dan PubMed' },
      { id: 'academic-review', name: 'Academic Review', source: 'skills', summary: 'Literature review sistematis dan penilaian mutu karya ilmiah' },
    ],
    graph: {
      nodes: [
        { id: 'aka-src', kind: 'software', label: 'OpenAlex & PubMed', column: 0, detail: 'Basis data makalah dan sitasi' },
        { id: 'aka-eval', kind: 'process', label: 'Saring & Nilai', column: 1, detail: 'Memilih makalah, menilai metode, dan mencatat bias' },
        { id: 'aka-out', kind: 'artifact', label: 'Literature Review', column: 2, detail: 'Ringkasan bersitasi beserta celah penelitian' },
        { id: 'aka-ho', kind: 'handoff', label: 'Serah ke Dokumen', column: 2, detail: 'Bahan bersumber untuk laporan dan makalah' },
      ],
      edges: [
        { from: 'aka-src', to: 'aka-eval' },
        { from: 'aka-eval', to: 'aka-out' },
        { from: 'aka-out', to: 'aka-ho' },
      ],
    },
  },
  {
    id: '17-windows-ops',
    name: 'Windows Ops',
    role: 'Spesialis perawatan Windows',
    teamId: 'room-windows-ops',
    teamName: 'Arsip & File Manager',
    roomId: 'room-windows-ops',
    specFile: 'agents/17-windows-ops.md',
    summary:
      'Membersihkan file dan disk, mengatur aplikasi, registry, startup, dan service Windows, serta memasang dan mencopot aplikasi sampai bersih.',
    desk: deskOf('17-windows-ops'),
    skills: [
      { id: 'windows-file-management', name: 'Windows File Management', source: 'skills', summary: 'Merapikan file dan ruang disk Windows dengan aman' },
      { id: 'app-installer-uninstaller', name: 'App Installer & Uninstaller', source: 'skills', summary: 'Memasang dan mencopot aplikasi Windows sampai bersih' },
    ],
    graph: {
      nodes: [
        { id: 'win-tool', kind: 'software', label: 'Alat Windows', column: 0, detail: 'File, registry, startup, service, dan installer' },
        { id: 'win-care', kind: 'process', label: 'Periksa & Rawat', column: 1, detail: 'Mencari penyebab, mencadangkan, lalu merapikan' },
        { id: 'win-out', kind: 'artifact', label: 'Laporan Perawatan', column: 2, detail: 'Daftar perubahan dan cara mengembalikannya' },
        { id: 'win-ho', kind: 'handoff', label: 'Lapor Orchestrator', column: 2, detail: 'Penghapusan menunggu persetujuan Iky' },
      ],
      edges: [
        { from: 'win-tool', to: 'win-care' },
        { from: 'win-care', to: 'win-out' },
        { from: 'win-out', to: 'win-ho' },
      ],
    },
  },
  {
    id: '18-minecraft-studio',
    name: 'Minecraft Studio',
    role: 'Spesialis aset & video Minecraft',
    teamId: 'room-minecraft',
    teamName: 'Studio Video & Konten',
    roomId: 'room-minecraft',
    specFile: 'agents/18-minecraft-studio.md',
    summary:
      'Membuat film/series, parodi klip, skin karakter, dan dunia atau latar 3D bergaya Minecraft.',
    desk: deskOf('18-minecraft-studio'),
    skills: [
      { id: 'minecraft-movie', name: 'Minecraft Movie', source: 'skills', summary: 'Produksi film atau series bergaya Minecraft' },
      { id: 'minecraft-parody', name: 'Minecraft Parody', source: 'skills', summary: 'Membuat ulang klip sebagai parodi bergaya Minecraft' },
      { id: 'minecraft-skin', name: 'Minecraft Skin', source: 'skills', summary: 'Membuat skin karakter Minecraft' },
      { id: 'minecraft-world', name: 'Minecraft World', source: 'skills', summary: 'Membangun dunia dan latar 3D bergaya Minecraft' },
    ],
    graph: {
      nodes: [
        { id: 'mcr-tool', kind: 'software', label: 'Blockbench & Blender', column: 0, detail: 'Model balok, skin, rig, dan latar 3D' },
        { id: 'mcr-build', kind: 'process', label: 'Skin, Dunia & Scene', column: 1, detail: 'Membuat karakter, membangun latar, dan menganimasikan' },
        { id: 'mcr-out', kind: 'artifact', label: 'Aset & Klip Minecraft', column: 2, detail: 'Skin, dunia, dan klip siap edit' },
        { id: 'mcr-ho', kind: 'handoff', label: 'Serah ke Video', column: 2, detail: 'Kirim render ke Video & Motion' },
      ],
      edges: [
        { from: 'mcr-tool', to: 'mcr-build' },
        { from: 'mcr-build', to: 'mcr-out' },
        { from: 'mcr-out', to: 'mcr-ho' },
      ],
    },
  },
]
