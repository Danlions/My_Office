import type { Agent } from '../domain/types'
import { AGENT_ROOM_ROUTES } from './officeLayout'

export interface TeamDefinition {
  id: string
  name: string
  roomId: string
  accent: string
}

export const TEAM_DEFINITIONS: readonly TeamDefinition[] = [
  { id: 'orchestrator', name: 'Orchestrator', roomId: 'orchestrator-suite', accent: '#175940' },
  { id: 'team-video', name: 'Tim VideoProducer', roomId: 'team-video', accent: '#c2410c' },
  { id: 'team-script', name: 'Tim Script & Technical Writer', roomId: 'team-script', accent: '#9333ea' },
  { id: 'team-design', name: 'Team Design', roomId: 'team-design', accent: '#2563eb' },
  { id: 'team-dev', name: 'Tim Programmer Software', roomId: 'team-dev', accent: '#0284c7' },
  { id: 'team-research', name: 'Tim Research', roomId: 'team-research', accent: '#0f766e' },
  { id: 'team-reviewer', name: 'Tim Reviewer', roomId: 'team-reviewer', accent: '#4f46e5' },
  { id: 'team-report', name: 'Tim Report', roomId: 'team-report', accent: '#b45309' },
  { id: 'team-deploy', name: 'Tim Deploy & Git', roomId: 'team-deploy', accent: '#059669' },
  { id: 'team-security', name: 'Tim Security', roomId: 'team-security', accent: '#dc2626' },
]

export const AGENTS: Agent[] = [
  // 0. Orchestrator (Ruang Khusus Orchestrator)
  {
    id: 'orchestrator',
    name: 'Orchestrator',
    role: 'Koordinator tugas',
    teamId: 'orchestrator',
    teamName: 'Orchestrator',
    roomId: 'orchestrator-suite',
    specFile: 'agents/orchestrator.md',
    skills: [
      { id: 'writing-plans', name: 'Writing Plans', source: 'superpowers', summary: 'Menyusun PRD, milestone, rencana kerja, dan dependensi lintas tim.' },
      { id: 'dispatching-parallel-agents', name: 'Dispatching Parallel Agents', source: 'superpowers', summary: 'Membagi tugas independen agar beberapa tim spesialis bekerja paralel.' },
      { id: 'subagent-driven-development', name: 'Subagent-Driven Dev', source: 'superpowers', summary: 'Mengoordinasikan delegasi subagent, audit bukti, dan serah-terima handoff.' },
      { id: 'change-impact', name: 'Change Impact Analysis', source: 'skills', summary: 'Menganalisis dampak perubahan lintas modul, kontrak data, dan keputusan ADR.' },
      { id: 'verification-before-completion', name: 'Verification Gate', source: 'superpowers', summary: 'Memastikan bukti tes dan audit lengkap sebelum menutup milestone.' },
    ],
    summary:
      'Executive Command Suite: menyusun planning, merumuskan PRD, mendelegasikan tugas ke seluruh tim multi-agen, memantau keamanan & mutu, lalu mempresentasikan hasil untuk approval.',
    desk: { ...AGENT_ROOM_ROUTES.orchestrator!.desk },
    graph: {
      nodes: [
        { id: 'sw-papan', kind: 'software', label: 'Papan tugas', column: 0, detail: 'Tempat tiket dan milestone lintas 9 tim spesialis dipantau' },
        { id: 'sw-prd', kind: 'software', label: 'Dokumen PRD', column: 0, detail: 'Rencana strategis di docs/plan/plan.md dan decisions.md' },
        { id: 'sw-llm', kind: 'software', label: 'Asisten LLM', column: 0, detail: 'Dipakai merumuskan planning dan memecah tugas multi-agen' },
        { id: 'pr-terima', kind: 'process', label: 'Terima permintaan', column: 1, detail: 'Membaca tujuan proyek dan batasan dari pengguna' },
        { id: 'pr-prd', kind: 'process', label: 'Susun PRD', column: 1, detail: 'Menyusun planning, ruang lingkup, dan kriteria selesai' },
        { id: 'pr-pecah', kind: 'process', label: 'Pecah tugas', column: 1, detail: 'Mendelegasikan pekerjaan ke seluruh tim spesialis' },
        { id: 'pr-approval', kind: 'process', label: 'Minta approval', column: 1, detail: 'Mempresentasikan hasil akhir di Ruang Meeting Utama' },
        { id: 'pr-evaluasi', kind: 'process', label: 'Pantau & evaluasi', column: 1, detail: 'Memeriksa bukti review, audit keamanan, lalu menutup milestone' },
        { id: 'ho-tim', kind: 'handoff', label: 'Delegasi ke tim', column: 2, detail: 'Menugaskan Video, Script, Design, Dev, Research, Security, Reviewer, Deploy, dan Report' },
        { id: 'ar-prd', kind: 'artifact', label: 'PRD', column: 2, detail: 'Dokumen rencana dan keputusan arsitektur' },
        { id: 'ar-tugas', kind: 'artifact', label: 'Daftar tugas', column: 2, detail: 'Tiket kerja terukur untuk setiap agen spesialis' },
        { id: 'ar-ceklis', kind: 'artifact', label: 'Laporan ceklis', column: 2, detail: 'Ringkasan hasil dan bukti milestone selesai' },
      ],
      edges: [
        { from: 'sw-prd', to: 'pr-prd', label: 'template' },
        { from: 'sw-llm', to: 'pr-prd', label: 'draft' },
        { from: 'sw-llm', to: 'pr-pecah', label: 'bantu pecah' },
        { from: 'sw-papan', to: 'pr-pecah', label: 'tiket' },
        { from: 'sw-papan', to: 'pr-evaluasi', label: 'status' },
        { from: 'pr-terima', to: 'pr-prd' },
        { from: 'pr-prd', to: 'ar-prd' },
        { from: 'pr-prd', to: 'pr-pecah' },
        { from: 'pr-pecah', to: 'ar-tugas' },
        { from: 'pr-pecah', to: 'ho-tim', label: 'delegasi' },
        { from: 'ho-tim', to: 'pr-approval', label: 'bukti' },
        { from: 'pr-approval', to: 'pr-evaluasi' },
        { from: 'pr-evaluasi', to: 'ar-ceklis' },
      ],
    },
  },

  // 1. Tim VideoProducer (3 Agen)
  {
    id: 'video-editor',
    name: 'Video Editor & Clipper',
    role: 'Spesialis editing, JJ & clipping',
    teamId: 'team-video',
    teamName: 'Tim VideoProducer',
    roomId: 'team-video',
    specFile: 'agents/video-editor.md',
    skills: [
      { id: 'ffmpeg', name: 'FFmpeg Processing', source: 'skills', summary: 'Pemrosesan video/audio lokal: pemotongan, speed ramp, penggabungan, dan transcoding.' },
      { id: 'video-edit', name: 'Video Edit & Clipping', source: 'skills', summary: 'Editing timeline cepat, clipping klip pendek, dan sinkronisasi beat JJ.' },
      { id: 'talking-head-cut', name: 'Talking-Head Cut', source: 'skills', summary: 'Pemotongan otomatis jeda, filler, dan pengulangan pada rekaman narasumber.' },
      { id: 'shot-composition', name: 'Shot Composition', source: 'skills', summary: 'Pengaturan framing, ritme potongan, dan transisi alur cerita.' },
      { id: 'video-delivery-specs', name: 'Video Delivery Specs', source: 'skills', summary: 'Pengaturan rasio aspek 16:9/9:16, bitrate, dan zona aman tiap platform.' },
    ],
    summary:
      'Menyunting berbagai format video, memotong klip pendek (clipping), menyusun beat JJ (Jedag-Jedug), transisi ritmis, dan pacing alur cerita.',
    desk: { ...AGENT_ROOM_ROUTES['video-editor']!.desk },
    graph: {
      nodes: [
        { id: 've-nle', kind: 'software', label: 'Suite NLE Multi-Track', column: 0, detail: 'Timeline penyuntingan video, beat marker JJ, dan cutting cepat' },
        { id: 've-clip', kind: 'process', label: 'Clipping & Beat Cut', column: 1, detail: 'Memilih momen kunci, klip pendek, dan sinkronisasi ritme audio' },
        { id: 've-rough', kind: 'artifact', label: 'Rough & JJ Cut', column: 2, detail: 'Susunan timeline utama siap lanjut ke colorist & motion' },
        { id: 've-handoff', kind: 'handoff', label: 'Kirim ke Colorist', column: 2, detail: 'Menyerahkan timeline terkunci untuk grading dan subtitle' },
      ],
      edges: [
        { from: 've-nle', to: 've-clip' },
        { from: 've-clip', to: 've-rough' },
        { from: 've-rough', to: 've-handoff' },
      ],
    },
  },
  {
    id: 'video-colorist',
    name: 'Colorist & Subtitler',
    role: 'Spesialis color grading & subtitle',
    teamId: 'team-video',
    teamName: 'Tim VideoProducer',
    roomId: 'team-video',
    specFile: 'agents/video-colorist.md',
    skills: [
      { id: 'visual-style', name: 'Visual Style & LUT', source: 'skills', summary: 'Kalibrasi palet warna sinematik, LUT konsisten, dan koreksi eksposur.' },
      { id: 'media-use', name: 'Media Grading & Audio', source: 'skills', summary: 'Color grading, penyelarasan look footage datar/gelap, dan balancing audio.' },
      { id: 'speech-to-text', name: 'Speech-to-Text', source: 'skills', summary: 'Transkripsi audio presisi tinggi untuk pembuatan takarir/subtitle multibahasa.' },
      { id: 'remotion-captions', name: 'Remotion Captions', source: 'skills', summary: 'Sinkronisasi waktu subtitle SRT/VTT dan keterbacaan takarir di layar.' },
      { id: 'caption-animation', name: 'Caption Animation', source: 'skills', summary: 'Gaya visual dan animasi subtitle berkontras tinggi untuk format vertikal/horizontal.' },
    ],
    summary:
      'Menyelaraskan color grading sinematik, LUT konsisten, koreksi eksposur, serta subtitle multibahasa yang presisi waktunya.',
    desk: { ...AGENT_ROOM_ROUTES['video-colorist']!.desk },
    graph: {
      nodes: [
        { id: 'vc-lut', kind: 'software', label: 'Panel Color Grading', column: 0, detail: 'Kalibrasi warna, kurva tone, dan profil LUT studio' },
        { id: 'vc-sub', kind: 'software', label: 'Mesin Subtitle SRT', column: 0, detail: 'Sinkronisasi takarir, gaya font, dan keterbacaan kontras' },
        { id: 'vc-grade', kind: 'process', label: 'Grading & Subtitle', column: 1, detail: 'Menyamakan warna antar klip dan menyusun subtitle presisi' },
        { id: 'vc-master', kind: 'artifact', label: 'Master Graded + Sub', column: 2, detail: 'Video tergrading dengan subtitle rapi siap rilis' },
      ],
      edges: [
        { from: 'vc-lut', to: 'vc-grade' },
        { from: 'vc-sub', to: 'vc-grade' },
        { from: 'vc-grade', to: 'vc-master' },
      ],
    },
  },
  {
    id: 'video-motion',
    name: 'Motion & Kinetic Artist',
    role: 'Spesialis motion graphic, kinetic & animasi',
    teamId: 'team-video',
    teamName: 'Tim VideoProducer',
    roomId: 'team-video',
    specFile: 'agents/video-motion.md',
    skills: [
      { id: 'hyperframes', name: 'HyperFrames Motion', source: 'skills', summary: 'Pembuatan dan render video motion berbasis HTML/GSAP untuk explainer dan promo.' },
      { id: 'remotion-video-creation', name: 'Remotion Video', source: 'skills', summary: 'Produksi animasi terprogram React/Remotion untuk video data dan grafis dinamis.' },
      { id: 'kinetic-typography', name: 'Kinetic Typography', source: 'skills', summary: 'Animasi tipografi kinetik dan lyric video tersinkronisasi ketukan audio.' },
      { id: 'motion-graphics', name: 'Motion Graphics', source: 'skills', summary: 'Desain grafis gerak, callout dinamis, dan elemen visual penjelas.' },
      { id: 'lower-thirds', name: 'Lower Thirds', source: 'skills', summary: 'Overlay identitas narasumber, judul segmen, dan grafis informasi layar.' },
      { id: 'svg-character-animation', name: 'SVG Character Rig', source: 'skills', summary: 'Animasi karakter vektor SVG dengan GSAP dan kontrol frame presisi.' },
    ],
    summary:
      'Membuat motion graphic, kinetic typography, lyric video, animasi vektor/3D, lower-third, dan efek visual dinamis.',
    desk: { ...AGENT_ROOM_ROUTES['video-motion']!.desk },
    graph: {
      nodes: [
        { id: 'vm-ae', kind: 'software', label: 'Compositor Motion', column: 0, detail: 'Animasi keyframe, ekspresi kinetic typography, dan lyric sync' },
        { id: 'vm-anim', kind: 'process', label: 'Motion & Typography', column: 1, detail: 'Merancang animasi kinetik, lirik, dan grafis penjelas' },
        { id: 'vm-render', kind: 'artifact', label: 'Paket Animasi Final', column: 2, detail: 'Overlay motion graphic, animasi, dan video final HD' },
        { id: 'vm-handoff', kind: 'handoff', label: 'Kirim ke Reviewer', column: 2, detail: 'Menyerahkan video final untuk validasi visual & audio' },
      ],
      edges: [
        { from: 'vm-ae', to: 'vm-anim' },
        { from: 'vm-anim', to: 'vm-render' },
        { from: 'vm-render', to: 'vm-handoff' },
      ],
    },
  },

  // 2. Tim Script & Technical Writer (2 Agen)
  {
    id: 'script-trend',
    name: 'Trend & Reference Hunter',
    role: 'Pencari referensi video online & lokal',
    teamId: 'team-script',
    teamName: 'Tim Script & Technical Writer',
    roomId: 'team-script',
    specFile: 'agents/script-trend.md',
    skills: [
      { id: 'video-breakdown', name: 'Video Breakdown', source: 'skills', summary: 'Menganalisis video referensi shot-by-shot: transisi, pacing, teks, dan beat.' },
      { id: 'video-understand', name: 'Video Understand', source: 'skills', summary: 'Mengekstrak frame kunci dan transkrip video lokal untuk kajian cepat.' },
      { id: 'video-download', name: 'Video Reference Fetch', source: 'skills', summary: 'Mengunduh referensi video dan subtitle untuk arsip riset produksi lokal.' },
      { id: 'style-sampling', name: 'Style Sampling', source: 'skills', summary: 'Menyaring formula gaya video populer menjadi acuan moodboard tim.' },
      { id: 'reverse-any-video', name: 'Reverse Any Video', source: 'skills', summary: 'Memetakan struktur video acuan menjadi cetak biru produksi yang bisa diedit.' },
    ],
    summary:
      'Mencari berbagai referensi video dari sumber online maupun arsip lokal berdasarkan tren terkini untuk inspirasi visual & format.',
    desk: { ...AGENT_ROOM_ROUTES['script-trend']!.desk },
    graph: {
      nodes: [
        { id: 'st-radar', kind: 'software', label: 'Radar Tren & Arsip', column: 0, detail: 'Pemantau tren video online dan katalog referensi lokal' },
        { id: 'st-curate', kind: 'process', label: 'Kurasi Referensi', column: 1, detail: 'Menyaring gaya editing, hook viral, dan referensi relevan' },
        { id: 'st-board', kind: 'artifact', label: 'Moodboard Referensi', column: 2, detail: 'Daftar klip acuan online & lokal bertanda waktu' },
        { id: 'st-handoff', kind: 'handoff', label: 'Serah ke Script Writer', column: 2, detail: 'Mengirim acuan tren sebagai bahan penulisan naskah' },
      ],
      edges: [
        { from: 'st-radar', to: 'st-curate' },
        { from: 'st-curate', to: 'st-board' },
        { from: 'st-board', to: 'st-handoff' },
      ],
    },
  },
  {
    id: 'script-writer',
    name: 'Script & Technical Writer',
    role: 'Penulis naskah video & dokumentasi teknis',
    teamId: 'team-script',
    teamName: 'Tim Script & Technical Writer',
    roomId: 'team-script',
    specFile: 'agents/script-writer.md',
    skills: [
      { id: 'article-writing', name: 'Article & Script Writing', source: 'skills', summary: 'Penulisan naskah terstruktur, hook pembuka, dan narasi yang konsisten.' },
      { id: 'antislop-copywriting', name: 'Anti-Slop Copywriting', source: 'skills', summary: 'Penyuntingan copy dan naskah bebas klise AI dengan diksi tajam dan natural.' },
      { id: 'explainer-video', name: 'Explainer Script', source: 'skills', summary: 'Penyusunan skrip dua kolom (narasi + cue visual/audio) untuk video penjelas.' },
      { id: 'prompt-optimizer', name: 'Prompt & Brief Optimizer', source: 'skills', summary: 'Penyusunan prompt dan instruksi teknis terukur untuk produksi lintas agen.' },
      { id: 'seo', name: 'SEO & Metadata', source: 'skills', summary: 'Optimasi judul, deskripsi, dan kata kunci konten agar mudah ditemukan.' },
    ],
    summary:
      'Menyusun naskah video terstruktur, hook pembuka, cue visual/audio, serta panduan teknis untuk dieksekusi Tim VideoProducer.',
    desk: { ...AGENT_ROOM_ROUTES['script-writer']!.desk },
    graph: {
      nodes: [
        { id: 'sw-editor', kind: 'software', label: 'Editor Naskah & Shotlist', column: 0, detail: 'Format skrip dua kolom: narasi, visual cue, dan durasi' },
        { id: 'sw-draft', kind: 'process', label: 'Susun Script Video', column: 1, detail: 'Mengubah referensi tren menjadi skrip dan storyboard jelas' },
        { id: 'sw-script', kind: 'artifact', label: 'Naskah Final Video', column: 2, detail: 'Script siap produksi lengkap dengan cue subtitle & motion' },
        { id: 'sw-handoff', kind: 'handoff', label: 'Kirim ke VideoProducer', column: 2, detail: 'Menyerahkan naskah terkunci ke tim produksi video' },
      ],
      edges: [
        { from: 'sw-editor', to: 'sw-draft' },
        { from: 'sw-draft', to: 'sw-script' },
        { from: 'sw-script', to: 'sw-handoff' },
      ],
    },
  },

  // 3. Team Design (2 Agen)
  {
    id: 'design-3d',
    name: '3D & Component Designer',
    role: 'Desainer 3D modelling & komponen',
    teamId: 'team-design',
    teamName: 'Team Design',
    roomId: 'team-design',
    specFile: 'agents/design-3d.md',
    skills: [
      { id: 'threejs-fundamentals', name: 'Three.js Fundamentals', source: 'skills', summary: 'Setup scene Three.js, kamera, transformasi hierarki, dan manajemen memori.' },
      { id: 'threejs-geometry', name: 'Three.js Geometry', source: 'skills', summary: 'Pembuatan geometri prosedural, instancing, dan komponen 3D modular ringan.' },
      { id: 'threejs-materials', name: 'Three.js Materials', source: 'skills', summary: 'Konfigurasi material PBR, tekstur prosedural, dan respons pencahayaan.' },
      { id: 'threejs-lighting', name: 'Three.js Lighting', source: 'skills', summary: 'Penataan cahaya studio, bayangan ringan, dan suasana siang/malam.' },
      { id: 'threejs-asset-pipeline', name: '3D Asset Pipeline', source: 'skills', summary: 'Optimasi dan validasi aset glTF/GLB agar tetap ringan di browser.' },
    ],
    summary:
      'Merancang model 3D, komponen UI/3D reusable, material PBR, pencahayaan ringan, dan aset visual interaktif.',
    desk: { ...AGENT_ROOM_ROUTES['design-3d']!.desk },
    graph: {
      nodes: [
        { id: 'd3-tool', kind: 'software', label: 'Blender & Three.js', column: 0, detail: 'Pemodelan 3D, sistem komponen, dan optimasi geometri' },
        { id: 'd3-build', kind: 'process', label: 'Bangun 3D & Komponen', column: 1, detail: 'Menyusun mesh ringan, tekstur, dan komponen modular' },
        { id: 'd3-pack', kind: 'artifact', label: 'Paket Aset 3D', column: 2, detail: 'Komponen dan model 3D siap pakai lintas tim' },
      ],
      edges: [
        { from: 'd3-tool', to: 'd3-build' },
        { from: 'd3-build', to: 'd3-pack' },
      ],
    },
  },
  {
    id: 'design-visual',
    name: 'PPT & Canva Designer',
    role: 'Desainer slide PPT & aset Canva',
    teamId: 'team-design',
    teamName: 'Team Design',
    roomId: 'team-design',
    specFile: 'agents/design-visual.md',
    skills: [
      { id: 'canva-cli', name: 'Canva CLI', source: 'canva', summary: 'Otomasi pembuatan, pengeditan, dan ekspor desain Canva secara terprogram.' },
      { id: 'canva-brand-check', name: 'Canva Brand Check', source: 'canva', summary: 'Validasi konsistensi warna, tipografi, dan identitas brand pada desain Canva.' },
      { id: 'uiux-slides', name: 'UI/UX Strategic Slides', source: 'skills', summary: 'Perancangan slide presentasi strategis dengan tata letak visual kontras tinggi.' },
      { id: 'frontend-slides', name: 'Frontend Slides & PPT', source: 'skills', summary: 'Konversi dan pembuatan presentasi PPT/HTML interaktif siap tayang.' },
      { id: 'uiux-design-system', name: 'Design System Tokens', source: 'skills', summary: 'Arsitektur token warna, tipografi, spacing, dan spesifikasi komponen UI.' },
      { id: 'antislop-ui', name: 'Anti-Slop UI Craft', source: 'skills', summary: 'Desain antarmuka bersih, kontras terukur, dan tata letak responsif.' },
    ],
    summary:
      'Membuat presentasi PPT eksekutif, desain Canva, infografis, thumbnail, dan sistem visual brand yang konsisten.',
    desk: { ...AGENT_ROOM_ROUTES['design-visual']!.desk },
    graph: {
      nodes: [
        { id: 'dv-canva', kind: 'software', label: 'Studio PPT & Canva', column: 0, detail: 'Grid presentasi, template Canva, dan palet tipografi' },
        { id: 'dv-layout', kind: 'process', label: 'Tata Visual & Slide', column: 1, detail: 'Merancang hierarki informasi dan kontras slide tinggi' },
        { id: 'dv-deck', kind: 'artifact', label: 'Deck PPT & Kit Canva', column: 2, detail: 'Presentasi final dan paket grafis siap tayang' },
        { id: 'dv-handoff', kind: 'handoff', label: 'Serah ke Report & Lead', column: 2, detail: 'Mengirim visual deck untuk briefing dan laporan' },
      ],
      edges: [
        { from: 'dv-canva', to: 'dv-layout' },
        { from: 'dv-layout', to: 'dv-deck' },
        { from: 'dv-deck', to: 'dv-handoff' },
      ],
    },
  },

  // 4. Tim Programmer Software (2 Agen)
  {
    id: 'dev-coder',
    name: 'Software Engineer',
    role: 'Pengembang fitur & eksekusi kode',
    teamId: 'team-dev',
    teamName: 'Tim Programmer Software',
    roomId: 'team-dev',
    specFile: 'agents/dev-coder.md',
    skills: [
      { id: 'typescript-patterns', name: 'TypeScript Patterns', source: 'skills', summary: 'Pengembangan TypeScript ketat, desain tipe aman, dan batas modul bersih.' },
      { id: 'react-patterns', name: 'React Patterns', source: 'skills', summary: 'Arsitektur komponen React 18/19, disiplin hooks, dan manajemen state.' },
      { id: 'python-patterns', name: 'Python Patterns', source: 'skills', summary: 'Penulisan skrip otomasi dan layanan Python idiomatis dengan type hints.' },
      { id: 'api-design', name: 'API Design', source: 'skills', summary: 'Perancangan kontrak API, validasi payload, dan respons error konsisten.' },
      { id: 'coding-standards', name: 'Coding Standards', source: 'skills', summary: 'Standar penamaan, keterbacaan, imutabilitas, dan kebersihan kode lintas proyek.' },
    ],
    summary:
      'Menulis, menjalankan kode aplikasi, membangun modul TypeScript/React/Three.js, dan menjalankan skrip otomasi build.',
    desk: { ...AGENT_ROOM_ROUTES['dev-coder']!.desk },
    graph: {
      nodes: [
        { id: 'dc-ide', kind: 'software', label: 'IDE & Runtime CLI', column: 0, detail: 'Editor kode, TypeScript compiler, dan terminal eksekusi' },
        { id: 'dc-code', kind: 'process', label: 'Tulis & Jalankan Kode', column: 1, detail: 'Mengimplementasikan fitur, komponen, dan integrasi API' },
        { id: 'dc-build', kind: 'artifact', label: 'Build Modul Aplikasi', column: 2, detail: 'Kode terkompilasi rapi dan siap diuji debugger' },
      ],
      edges: [
        { from: 'dc-ide', to: 'dc-code' },
        { from: 'dc-code', to: 'dc-build' },
      ],
    },
  },
  {
    id: 'dev-debugger',
    name: 'Debug & Runtime Engineer',
    role: 'Spesialis debugging & optimasi performa',
    teamId: 'team-dev',
    teamName: 'Tim Programmer Software',
    roomId: 'team-dev',
    specFile: 'agents/dev-debugger.md',
    skills: [
      { id: 'systematic-debugging', name: 'Systematic Debugging', source: 'superpowers', summary: 'Investigasi akar masalah bug secara sistematis sebelum menerapkan perbaikan.' },
      { id: 'threejs-performance', name: 'Three.js Performance', source: 'skills', summary: 'Optimasi draw call, instancing, memori GPU, dan stabilitas 60 FPS WebGL.' },
      { id: 'memory-leak-debugging', name: 'Memory Leak Debugging', source: 'chrome-devtools-plugin', summary: 'Deteksi kebocoran memori heap dan resource disposal pada aplikasi JS/WebGL.' },
      { id: 'debug-optimize-lcp', name: 'LCP & Load Optimizer', source: 'chrome-devtools-plugin', summary: 'Audit dan percepatan waktu muat awal serta metrik performa web.' },
      { id: 'error-handling', name: 'Error Handling', source: 'skills', summary: 'Pola penanganan error terketik, boundary fallback, dan pemulihan aman.' },
    ],
    summary:
      'Melakukan debugging mendalam, analisis stack trace, perbaikan bug, serta optimasi draw call dan memori agar web tetap ringan.',
    desk: { ...AGENT_ROOM_ROUTES['dev-debugger']!.desk },
    graph: {
      nodes: [
        { id: 'dd-prof', kind: 'software', label: 'Debugger & Profiler', column: 0, detail: 'Pelacak breakpoint, profiler FPS, dan pemantau memori' },
        { id: 'dd-fix', kind: 'process', label: 'Debugging & Optimasi', column: 1, detail: 'Menemukan akar masalah bug dan memangkas beban render' },
        { id: 'dd-patch', kind: 'artifact', label: 'Patch Stabil & Ringan', column: 2, detail: 'Perbaikan terverifikasi tanpa error konsol' },
        { id: 'dd-handoff', kind: 'handoff', label: 'Kirim ke Security & QA', column: 2, detail: 'Menyerahkan build stabil untuk audit keamanan & review' },
      ],
      edges: [
        { from: 'dd-prof', to: 'dd-fix' },
        { from: 'dd-fix', to: 'dd-patch' },
        { from: 'dd-patch', to: 'dd-handoff' },
      ],
    },
  },

  // 5. Tim Research (2 Agen)
  {
    id: 'research-analyst',
    name: 'Research Analyst',
    role: 'Analis riset & pengumpul sumber',
    teamId: 'team-research',
    teamName: 'Tim Research',
    roomId: 'team-research',
    specFile: 'agents/research-analyst.md',
    skills: [
      { id: 'research-ops', name: 'Research Ops', source: 'skills', summary: 'Riset berbasis bukti terkini dengan atribusi sumber yang terverifikasi.' },
      { id: 'deep-research', name: 'Deep Research', source: 'skills', summary: 'Investigasi multi-sumber mendalam, pemecahan sub-pertanyaan, dan sitasi.' },
      { id: 'exa-search', name: 'Exa Neural Search', source: 'skills', summary: 'Pencarian neural web, kode, dan benchmark teknis secara presisi.' },
      { id: 'market-research', name: 'Market Research', source: 'skills', summary: 'Analisis kompetitor, ukuran pasar, dan inteligensi industri berbasis data.' },
      { id: 'scientific-db-openalex-database', name: 'OpenAlex Literature', source: 'skills', summary: 'Penelusuran literatur ilmiah dan sitasi akademik terverifikasi.' },
    ],
    summary:
      'Mengumpulkan referensi ilmiah, benchmark teknis, studi pasar, dan memverifikasi kredibilitas setiap sumber data.',
    desk: { ...AGENT_ROOM_ROUTES['research-analyst']!.desk },
    graph: {
      nodes: [
        { id: 'ra-db', kind: 'software', label: 'Basis Data Riset', column: 0, detail: 'Indeks literatur, arsip benchmark, dan MCP web search' },
        { id: 'ra-gather', kind: 'process', label: 'Kumpulkan Sumber', column: 1, detail: 'Menyaring data relevan dan memeriksa validitas rujukan' },
        { id: 'ra-raw', kind: 'artifact', label: 'Daftar Bukti Valid', column: 2, detail: 'Kumpulan data dan kutipan terverifikasi' },
      ],
      edges: [
        { from: 'ra-db', to: 'ra-gather' },
        { from: 'ra-gather', to: 'ra-raw' },
      ],
    },
  },
  {
    id: 'research-synth',
    name: 'Data Synthesizer',
    role: 'Sintesis data & wawasan strategis',
    teamId: 'team-research',
    teamName: 'Tim Research',
    roomId: 'team-research',
    specFile: 'agents/research-synth.md',
    skills: [
      { id: 'scientific-thinking-literature-review', name: 'Literature Review', source: 'skills', summary: 'Sintesis tematik lintas sumber dan identifikasi celah bukti secara sistematis.' },
      { id: 'scientific-thinking-scholar-evaluation', name: 'Evidence Evaluation', source: 'skills', summary: 'Evaluasi kredibilitas metodologi, bias data, dan tingkat kepercayaan temuan.' },
      { id: 'beautiful-mermaid', name: 'Mermaid Diagrams', source: 'skills', summary: 'Visualisasi diagram alur, matriks perbandingan, dan arsitektur hasil riset.' },
      { id: 'brainstorming', name: 'Strategic Brainstorming', source: 'superpowers', summary: 'Merumuskan opsi solusi strategis dan trade-off dari temuan riset.' },
    ],
    summary:
      'Mengubah temuan riset mentah menjadi ringkasan brief terstruktur yang langsung dapat ditindaklanjuti seluruh tim.',
    desk: { ...AGENT_ROOM_ROUTES['research-synth']!.desk },
    graph: {
      nodes: [
        { id: 'rs-board', kind: 'software', label: 'Papan Sintesis', column: 0, detail: 'Pemetaan korelasi data, hipotesis, dan kesimpulan inti' },
        { id: 'rs-synth', kind: 'process', label: 'Sintesis Temuan', column: 1, detail: 'Menyusun rekomendasi strategis berbasis bukti terukur' },
        { id: 'rs-brief', kind: 'artifact', label: 'Brief Riset Valid', column: 2, detail: 'Dokumen wawasan faktual lintas tim' },
        { id: 'rs-handoff', kind: 'handoff', label: 'Distribusi ke Tim', column: 2, detail: 'Mengirim brief ke Orchestrator, Script, Design, dan Dev' },
      ],
      edges: [
        { from: 'rs-board', to: 'rs-synth' },
        { from: 'rs-synth', to: 'rs-brief' },
        { from: 'rs-brief', to: 'rs-handoff' },
      ],
    },
  },

  // 6. Tim Reviewer (2 Agen)
  {
    id: 'reviewer-qa',
    name: 'QA & Functional Tester',
    role: 'Penguji fungsi & skenario edge case',
    teamId: 'team-reviewer',
    teamName: 'Tim Reviewer',
    roomId: 'team-reviewer',
    specFile: 'agents/reviewer-qa.md',
    skills: [
      { id: 'tdd-workflow', name: 'TDD Workflow', source: 'skills', summary: 'Pengujian otomatis unit, integrasi, dan edge case dengan cakupan tinggi.' },
      { id: 'react-testing', name: 'React Testing', source: 'skills', summary: 'Uji komponen React, interaksi pengguna, dan aksesibilitas via Testing Library.' },
      { id: 'e2e-testing', name: 'Playwright E2E Testing', source: 'skills', summary: 'Pengujian end-to-end browser Playwright untuk seluruh alur kritis.' },
      { id: 'verification-loop', name: 'Verification Loop', source: 'skills', summary: 'Gerbang verifikasi menyeluruh: build, typecheck, tes, security grep, dan diff.' },
      { id: 'python-testing', name: 'Python Testing (pytest)', source: 'skills', summary: 'Verifikasi skrip otomasi dan layanan Python dengan pytest.' },
    ],
    summary:
      'Mencoba langsung seluruh fitur, menjalankan unit test dan simulasi, serta memastikan tidak ada regresi atau tabrakan.',
    desk: { ...AGENT_ROOM_ROUTES['reviewer-qa']!.desk },
    graph: {
      nodes: [
        { id: 'rq-suite', kind: 'software', label: 'Suite Pengujian Vitest', column: 0, detail: 'Pengujian otomatis domain, navigasi, keamanan, dan UI' },
        { id: 'rq-try', kind: 'process', label: 'Coba & Uji Fitur', column: 1, detail: 'Menguji alur utama, tombol, serta kasus batas' },
        { id: 'rq-log', kind: 'artifact', label: 'Hasil Uji Fungsional', column: 2, detail: 'Bukti tes lulus tanpa galat kritis' },
      ],
      edges: [
        { from: 'rq-suite', to: 'rq-try' },
        { from: 'rq-try', to: 'rq-log' },
      ],
    },
  },
  {
    id: 'reviewer-ux',
    name: 'Visual & Quality Validator',
    role: 'Validator tampilan & kualitas akhir',
    teamId: 'team-reviewer',
    teamName: 'Tim Reviewer',
    roomId: 'team-reviewer',
    specFile: 'agents/reviewer-ux.md',
    skills: [
      { id: 'a11y-debugging', name: 'Accessibility Debugging', source: 'chrome-devtools-plugin', summary: 'Audit aksesibilitas WCAG: kontras warna, navigasi keyboard, fokus, dan ARIA.' },
      { id: 'chrome-devtools', name: 'Chrome DevTools Audit', source: 'chrome-devtools-plugin', summary: 'Inspeksi visual browser, error konsol, jaringan, dan responsivitas mobile.' },
      { id: 'video-check', name: 'Video Render QA', source: 'skills', summary: 'Validasi kualitas render video: glitch frame, audio clipping, dan keterbacaan teks.' },
      { id: 'antislop-human', name: 'Human Visual Polish', source: 'skills', summary: 'Pengecekan keterbacaan, hierarki visual, dan kenyamanan interaksi manusia.' },
      { id: 'requesting-code-review', name: 'Quality Code Review', source: 'superpowers', summary: 'Audit ceklis mutu lintas hasil kerja sebelum disetujui Orchestrator.' },
    ],
    summary:
      'Melihat detail visual 3D, video, desain, kontras, serta memvalidasi kelayakan seluruh hasil kerja sebelum rilis.',
    desk: { ...AGENT_ROOM_ROUTES['reviewer-ux']!.desk },
    graph: {
      nodes: [
        { id: 'ru-check', kind: 'software', label: 'Ceklis Kualitas Visual', column: 0, detail: 'Inspeksi kontras, tata letak, dan konsistensi bahasa' },
        { id: 'ru-val', kind: 'process', label: 'Lihat & Validasi Mutu', column: 1, detail: 'Meninjau output akhir lintas tim secara menyeluruh' },
        { id: 'ru-sign', kind: 'artifact', label: 'Stempel Lolos Review', column: 2, detail: 'Persetujuan mutu siap lanjut ke approval & deploy' },
        { id: 'ru-handoff', kind: 'handoff', label: 'Lapor ke Orchestrator', column: 2, detail: 'Mengirim hasil validasi ke Ruang Meeting Utama' },
      ],
      edges: [
        { from: 'ru-check', to: 'ru-val' },
        { from: 'ru-val', to: 'ru-sign' },
        { from: 'ru-sign', to: 'ru-handoff' },
      ],
    },
  },

  // 7. Tim Report (2 Agen)
  {
    id: 'report-analyst',
    name: 'Report & Analytics Writer',
    role: 'Penyusun laporan & analitik proyek',
    teamId: 'team-report',
    teamName: 'Tim Report',
    roomId: 'team-report',
    specFile: 'agents/report-analyst.md',
    skills: [
      { id: 'google-workspace-ops', name: 'Google Workspace Ops', source: 'skills', summary: 'Kompilasi laporan lintas Docs, Sheets, dan Slides secara terpadu.' },
      { id: 'gdocs', name: 'Google Docs Reports', source: 'gdocs', summary: 'Penyusunan laporan eksekutif, ringkasan milestone, dan catatan rapat rapi.' },
      { id: 'gsheets', name: 'Google Sheets Metrics', source: 'gsheets', summary: 'Rekap metrik proyek, progres tugas, dan tabel KPI terukur.' },
      { id: 'gslides', name: 'Google Slides Decks', source: 'gslides', summary: 'Penyusunan deck ringkasan capaian proyek siap dipresentasikan.' },
    ],
    summary:
      'Membuat laporan eksekutif, rekap capaian milestone, metrik terukur, dan ringkasan hasil lintas departemen.',
    desk: { ...AGENT_ROOM_ROUTES['report-analyst']!.desk },
    graph: {
      nodes: [
        { id: 'rp-bi', kind: 'software', label: 'Portal Analitik Laporan', column: 0, detail: 'Kompilasi metrik, progres tugas, dan hasil pengujian' },
        { id: 'rp-compile', kind: 'process', label: 'Susun Laporan Final', column: 1, detail: 'Menulis laporan rapi berbasis bukti kerja nyata' },
        { id: 'rp-doc', kind: 'artifact', label: 'Laporan Eksekutif', column: 2, detail: 'Dokumen ringkasan siap diarsip dan dipresentasikan' },
      ],
      edges: [
        { from: 'rp-bi', to: 'rp-compile' },
        { from: 'rp-compile', to: 'rp-doc' },
      ],
    },
  },
  {
    id: 'report-template',
    name: 'Template & Docs Architect',
    role: 'Perancang templating & arsip standar',
    teamId: 'team-report',
    teamName: 'Tim Report',
    roomId: 'team-report',
    specFile: 'agents/report-template.md',
    skills: [
      { id: 'docs-governance', name: 'Docs Governance', source: 'skills', summary: 'Tata kelola dokumentasi, indeks ADR, validitas tautan, dan standar arsip.' },
      { id: 'codebase-onboarding', name: 'Codebase Onboarding', source: 'skills', summary: 'Pembuatan peta arsitektur, panduan struktur proyek, dan referensi AGENTS.md.' },
      { id: 'slideshow', name: 'Slideshow Templates', source: 'skills', summary: 'Template presentasi standar untuk briefing tim dan laporan berkala.' },
      { id: 'writing-skills', name: 'SOP & Skill Authoring', source: 'superpowers', summary: 'Standarisasi format spesifikasi agen, template handoff, dan SOP reusable.' },
    ],
    summary:
      'Merancang sistem templating laporan, format handoff standar, SOP operasional, dan pengarsipan dokumen terstruktur.',
    desk: { ...AGENT_ROOM_ROUTES['report-template']!.desk },
    graph: {
      nodes: [
        { id: 'rt-lib', kind: 'software', label: 'Pustaka Templating', column: 0, detail: 'Template Markdown, deck laporan, dan struktur arsip' },
        { id: 'rt-format', kind: 'process', label: 'Standarisasi Template', column: 1, detail: 'Menyelaraskan gaya dokumen dan kelengkapan lampiran' },
        { id: 'rt-pack', kind: 'artifact', label: 'Paket Template & Arsip', column: 2, detail: 'Arsip dokumentasi terstandar siap diaudit' },
        { id: 'rt-handoff', kind: 'handoff', label: 'Arsip ke Orchestrator', column: 2, detail: 'Menyerahkan bundel laporan final ke pimpinan proyek' },
      ],
      edges: [
        { from: 'rt-lib', to: 'rt-format' },
        { from: 'rt-format', to: 'rt-pack' },
        { from: 'rt-pack', to: 'rt-handoff' },
      ],
    },
  },

  // 8. Tim Deploy & Git (2 Agen)
  {
    id: 'deploy-git',
    name: 'Git & Release Manager',
    role: 'Pengelola Git, branch & versi rilis',
    teamId: 'team-deploy',
    teamName: 'Tim Deploy & Git',
    roomId: 'team-deploy',
    specFile: 'agents/deploy-git.md',
    skills: [
      { id: 'git-workflow', name: 'Git Workflow', source: 'skills', summary: 'Strategi branching, commit konvensional, kebersihan histori, dan resolusi konflik.' },
      { id: 'finishing-a-development-branch', name: 'Branch Integration', source: 'superpowers', summary: 'Verifikasi akhir branch, ceklis integrasi PR, dan tagging rilis bersih.' },
      { id: 'using-git-worktrees', name: 'Git Worktrees', source: 'superpowers', summary: 'Isolasi workspace branch paralel tanpa mencampur perubahan lokal.' },
      { id: 'artifacts', name: 'Git Artifacts', source: 'cloudflare', summary: 'Manajemen artefak repositori versi dan integrasi Git remote aman.' },
    ],
    summary:
      'Mengelola commit konvensional, branch fitur, merge request, tagging versi rilis, serta catatan perubahan repositori.',
    desk: { ...AGENT_ROOM_ROUTES['deploy-git']!.desk },
    graph: {
      nodes: [
        { id: 'dg-cli', kind: 'software', label: 'Git & Branch Guard', column: 0, detail: 'Kontrol versi, proteksi branch utama, dan diff audit' },
        { id: 'dg-merge', kind: 'process', label: 'Commit, Merge & Tag', column: 1, detail: 'Menggabungkan perubahan tervalidasi dengan riwayat bersih' },
        { id: 'dg-tag', kind: 'artifact', label: 'Tag Rilis Git', column: 2, detail: 'Versi rilis terkunci siap masuk pipeline deploy' },
      ],
      edges: [
        { from: 'dg-cli', to: 'dg-merge' },
        { from: 'dg-merge', to: 'dg-tag' },
      ],
    },
  },
  {
    id: 'deploy-ops',
    name: 'CI/CD & Deploy Engineer',
    role: 'Spesialis pipeline deploy & produksi',
    teamId: 'team-deploy',
    teamName: 'Tim Deploy & Git',
    roomId: 'team-deploy',
    specFile: 'agents/deploy-ops.md',
    skills: [
      { id: 'deployment-patterns', name: 'Deployment Patterns', source: 'skills', summary: 'Pipeline CI/CD, health check produksi, kesiapan rollback, dan ceklis rilis.' },
      { id: 'deployments-cicd', name: 'Vercel CI/CD', source: 'vercel-plugin', summary: 'Konfigurasi build produksi, promosi rilis, dan alur CI/CD di Vercel.' },
      { id: 'docker-patterns', name: 'Docker Patterns', source: 'skills', summary: 'Kontainerisasi aplikasi yang aman, ringan, dan deterministik.' },
      { id: 'wrangler', name: 'Cloudflare Wrangler', source: 'cloudflare', summary: 'Deployment edge, preview environment, dan manajemen konfigurasi Cloudflare.' },
      { id: 'env-vars', name: 'Env Vars Hygiene', source: 'vercel-plugin', summary: 'Pengelolaan variabel lingkungan produksi yang aman tanpa membocorkan rahasia.' },
    ],
    summary:
      'Menjalankan build produksi, pipeline CI/CD, deployment ke server/edge, pemantauan pasca-rilis, dan kesiapan rollback.',
    desk: { ...AGENT_ROOM_ROUTES['deploy-ops']!.desk },
    graph: {
      nodes: [
        { id: 'do-pipe', kind: 'software', label: 'Pipeline CI/CD', column: 0, detail: 'Otomasi build Vite, verifikasi header CSP, dan deploy' },
        { id: 'do-ship', kind: 'process', label: 'Deploy Produksi', column: 1, detail: 'Menerbitkan artefak produksi dan cek health endpoint' },
        { id: 'do-live', kind: 'artifact', label: 'Rilis Live Terpantau', column: 2, detail: 'Aplikasi aktif dengan status sehat' },
        { id: 'do-handoff', kind: 'handoff', label: 'Konfirmasi Rilis', column: 2, detail: 'Melaporkan status rilis sukses ke Report & Orchestrator' },
      ],
      edges: [
        { from: 'do-pipe', to: 'do-ship' },
        { from: 'do-ship', to: 'do-live' },
        { from: 'do-live', to: 'do-handoff' },
      ],
    },
  },

  // 9. Tim Security (2 Agen)
  {
    id: 'sec-auditor',
    name: 'Security Auditor',
    role: 'Pemeriksa keamanan kode & hasil kerja',
    teamId: 'team-security',
    teamName: 'Tim Security',
    roomId: 'team-security',
    specFile: 'agents/sec-auditor.md',
    skills: [
      { id: 'security-review', name: 'Security Review', source: 'skills', summary: 'Audit keamanan menyeluruh untuk input pengguna, XSS/SSRF, auth, dan endpoint.' },
      { id: 'client-side-security', name: 'Client-Side Security', source: 'vercel-plugin', summary: 'Validasi CSP, iframe sandbox, kebijakan URL, dan keamanan sisi browser.' },
      { id: 'vercel-firewall', name: 'Web Firewall & Rate Limit', source: 'vercel-plugin', summary: 'Perlindungan perimeter aplikasi, rate limiting, dan aturan firewall web.' },
      { id: 'firebase-security-rules-auditor', name: 'Security Rules Auditor', source: 'firebase', summary: 'Audit aturan akses data dan prinsip least-privilege pada backend/storage.' },
    ],
    summary:
      'Mengecek keamanan seluruh hasil kerja: validasi URL, sandbox iframe, header CSP, dependensi, dan potensi celah XSS/SSRF.',
    desk: { ...AGENT_ROOM_ROUTES['sec-auditor']!.desk },
    graph: {
      nodes: [
        { id: 'sa-sast', kind: 'software', label: 'Pemindai SAST & CSP', column: 0, detail: 'Audit keamanan statis, urlPolicy, dan header keamanan' },
        { id: 'sa-scan', kind: 'process', label: 'Cek Keamanan Kerja', column: 1, detail: 'Memindai kode, artefak, serta koneksi MCP dari celah' },
        { id: 'sa-report', kind: 'artifact', label: 'Laporan Audit Aman', column: 2, detail: 'Daftar verifikasi bebas kerentanan kritis' },
      ],
      edges: [
        { from: 'sa-sast', to: 'sa-scan' },
        { from: 'sa-scan', to: 'sa-report' },
      ],
    },
  },
  {
    id: 'sec-compliance',
    name: 'Privacy & Compliance Guard',
    role: 'Penjaga redaksi rahasia & kepatuhan',
    teamId: 'team-security',
    teamName: 'Tim Security',
    roomId: 'team-security',
    specFile: 'agents/sec-compliance.md',
    skills: [
      { id: 'auth', name: 'Auth & Access Control', source: 'vercel-plugin', summary: 'Validasi mekanisme otentikasi, PBKDF2 access lock, dan batas sesi aman.' },
      { id: 'access-protected-vercel-deployment', name: 'Protected Deployments', source: 'vercel-plugin', summary: 'Proteksi akses deployment preview/produksi agar tidak terekspos publik.' },
      { id: 'cookie-debugging', name: 'Cookie & Privacy Audit', source: 'chrome-devtools-plugin', summary: 'Pemeriksaan keamanan cookie, storage lokal, dan jejak privasi browser.' },
      { id: 'cloudflare-one', name: 'Zero-Trust Governance', source: 'cloudflare', summary: 'Kebijakan akses zero-trust, proteksi jaringan, dan audit konektivitas MCP.' },
      { id: 'firebase-auth-basics', name: 'Identity & Secret Hygiene', source: 'firebase', summary: 'Standar manajemen identitas pengguna, kontrol token, dan pencegahan kebocoran kunci.' },
    ],
    summary:
      'Memastikan tidak ada token/API key bocor, menguji kunci akses PBKDF2, serta memverifikasi kepatuhan privasi dan status MCP.',
    desk: { ...AGENT_ROOM_ROUTES['sec-compliance']!.desk },
    graph: {
      nodes: [
        { id: 'sc-dlp', kind: 'software', label: 'Filter Redaksi Rahasia', column: 0, detail: 'Detektor pola token, sandi, dan audit log akses' },
        { id: 'sc-verify', kind: 'process', label: 'Audit Privasi & MCP', column: 1, detail: 'Memastikan seluruh output dan node MCP patuh kebijakan' },
        { id: 'sc-cert', kind: 'artifact', label: 'Izin Rilis Aman', column: 2, detail: 'Persetujuan keamanan untuk tahap Review & Deploy' },
        { id: 'sc-handoff', kind: 'handoff', label: 'Teruskan ke Reviewer', column: 2, detail: 'Memberi lampu hijau keamanan sebelum finalisasi' },
      ],
      edges: [
        { from: 'sc-dlp', to: 'sc-verify' },
        { from: 'sc-verify', to: 'sc-cert' },
        { from: 'sc-cert', to: 'sc-handoff' },
      ],
    },
  },
]
