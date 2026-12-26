import type { ScenarioStep } from '../domain/types'

/**
 * Skenario simulasi Alur Kerja Tim Agent Iky (19 agen):
 * 1. Iky -> Orchestrator
 * 2. Researcher, Riset Akademik & UI/UX lebih dulu
 * 3. Spesialis produksi (IoT, Web, Backend, 3D, Video, Audio, Game, Minecraft, Konten, Dokumen)
 * 4. Security memeriksa
 * 5. Supervisor memberi keputusan LOLOS
 * 6. Approval eksplisit Iky sebelum Release publik
 * 7. Release, File Manager & Windows Ops
 * 8. Selesai — laporan ke Iky
 */
export const SCENARIO: ScenarioStep[] = [
  {
    id: 'terima',
    title: 'Menerima permintaan baru',
    durationMs: 6500,
    changes: [
      { agentId: '00-orchestrator', status: 'working', activeNodeIds: ['pr-terima', 'sw-prd', 'pr-prd'], note: 'Memecah tugas dari Iky dan menyusun brief untuk 18 spesialis...' },
      { agentId: '08-researcher-rekomendasi', status: 'ready', activeNodeIds: ['res-src'] },
      { agentId: '03-ui-ux', status: 'ready', activeNodeIds: ['ux-tokens'] },
      { agentId: '01-iot-mekatronika', status: 'ready', activeNodeIds: ['iot-ide'] },
      { agentId: '02-software-web', status: 'ready', activeNodeIds: ['web-stack'] },
      { agentId: '04-dokumen', status: 'ready', activeNodeIds: ['dok-ws'] },
      { agentId: '05-3d-animasi', status: 'ready', activeNodeIds: ['m3d-tool'] },
      { agentId: '06-video-motion', status: 'ready', activeNodeIds: ['vid-suite'] },
      { agentId: '07-konten-edukasi-motivasi', status: 'ready', activeNodeIds: ['knt-brief'] },
      { agentId: '09-file-manager', status: 'ready', activeNodeIds: ['fm-rules'] },
      { agentId: '10-release', status: 'ready', activeNodeIds: ['rel-git'] },
      { agentId: '11-security', status: 'ready', activeNodeIds: ['sec-scan'] },
      { agentId: '12-supervisor', status: 'ready', activeNodeIds: ['sup-gate'] },
      { agentId: '13-audio-voice', status: 'ready', activeNodeIds: ['aud-src'] },
      { agentId: '14-backend-bahasa', status: 'ready', activeNodeIds: ['bck-stack'] },
      { agentId: '15-openmotion-game', status: 'ready', activeNodeIds: ['omg-tool'] },
      { agentId: '16-riset-akademik', status: 'ready', activeNodeIds: ['aka-src'] },
      { agentId: '17-windows-ops', status: 'ready', activeNodeIds: ['win-tool'] },
      { agentId: '18-minecraft-studio', status: 'ready', activeNodeIds: ['mcr-tool'] },
    ],
  },
  {
    id: 'riset-uiux',
    title: 'Researcher & UI/UX menyiapkan referensi dan spesifikasi desain',
    durationMs: 7000,
    changes: [
      { agentId: '00-orchestrator', status: 'working', activeNodeIds: ['ho-tim'], note: 'Menugaskan Researcher dan UI/UX lebih dulu...' },
      { agentId: '08-researcher-rekomendasi', status: 'working', activeNodeIds: ['res-eval', 'res-out'], note: 'Mencari referensi lokal/online dan membandingkan trade-off...' },
      { agentId: '16-riset-akademik', status: 'working', activeNodeIds: ['aka-eval', 'aka-out'], note: 'Menyaring makalah OpenAlex dan PubMed yang relevan...' },
      { agentId: '03-ui-ux', status: 'working', activeNodeIds: ['ux-flow', 'ux-spec'], note: 'Menyusun wireframe, design token, dan cek kontras WCAG AA...' },
    ],
  },
  {
    id: 'produksi',
    title: 'Spesialis teknik, kreatif, konten & dokumen berproduksi',
    durationMs: 8000,
    changes: [
      { agentId: '08-researcher-rekomendasi', status: 'done', activeNodeIds: ['res-ho'], note: 'Ringkasan riset dan sumber diserahkan.' },
      { agentId: '03-ui-ux', status: 'done', activeNodeIds: ['ux-ho'], note: 'Spesifikasi layar dan token desain siap dipakai.' },
      { agentId: '01-iot-mekatronika', status: 'working', activeNodeIds: ['iot-wire', 'iot-payload'], note: 'Menulis firmware ESP32/LoRa dan format payload data...' },
      { agentId: '02-software-web', status: 'working', activeNodeIds: ['web-build', 'web-out'], note: 'Membangun dashboard React/Vite dan integrasi Supabase...' },
      { agentId: '05-3d-animasi', status: 'working', activeNodeIds: ['m3d-build', 'm3d-pack'], note: 'Merapikan scene 3D, pencahayaan, dan animasi karakter...' },
      { agentId: '07-konten-edukasi-motivasi', status: 'working', activeNodeIds: ['knt-write', 'knt-out'], note: 'Menulis naskah, hook, dan kalender konten edukasi...' },
      { agentId: '06-video-motion', status: 'working', activeNodeIds: ['vid-edit', 'vid-out'], note: 'Mengedit klip, kinetic typography, dan subtitle...' },
      { agentId: '04-dokumen', status: 'working', activeNodeIds: ['dok-susun', 'dok-out'], note: 'Menyusun PPT, laporan, dan README teknis bersumber...' },
      { agentId: '16-riset-akademik', status: 'done', activeNodeIds: ['aka-ho'], note: 'Literature review diserahkan ke Dokumen.' },
      { agentId: '13-audio-voice', status: 'working', activeNodeIds: ['aud-mix', 'aud-out'], note: 'Merekam narasi dan menata efek suara...' },
      { agentId: '14-backend-bahasa', status: 'working', activeNodeIds: ['bck-build', 'bck-out'], note: 'Menulis API dan migrasi database...' },
      { agentId: '15-openmotion-game', status: 'working', activeNodeIds: ['omg-build', 'omg-out'], note: 'Menyusun scene OpenMotion dan mencoba game-nya...' },
      { agentId: '18-minecraft-studio', status: 'working', activeNodeIds: ['mcr-build', 'mcr-out'], note: 'Membuat skin dan latar bergaya Minecraft...' },
    ],
  },
  {
    id: 'security-supervisor',
    title: 'Security mengaudit keamanan & Supervisor melakukan review',
    durationMs: 7000,
    changes: [
      { agentId: '01-iot-mekatronika', status: 'done', activeNodeIds: ['iot-ho'] },
      { agentId: '02-software-web', status: 'done', activeNodeIds: ['web-ho'] },
      { agentId: '05-3d-animasi', status: 'done', activeNodeIds: ['m3d-ho'] },
      { agentId: '07-konten-edukasi-motivasi', status: 'done', activeNodeIds: ['knt-ho'] },
      { agentId: '06-video-motion', status: 'done', activeNodeIds: ['vid-ho'] },
      { agentId: '04-dokumen', status: 'done', activeNodeIds: ['dok-ho'] },
      { agentId: '13-audio-voice', status: 'done', activeNodeIds: ['aud-ho'] },
      { agentId: '14-backend-bahasa', status: 'done', activeNodeIds: ['bck-ho'] },
      { agentId: '15-openmotion-game', status: 'done', activeNodeIds: ['omg-ho'] },
      { agentId: '18-minecraft-studio', status: 'done', activeNodeIds: ['mcr-ho'] },
      { agentId: '11-security', status: 'working', activeNodeIds: ['sec-check', 'sec-rep'], note: 'Memeriksa secret, RLS, CSP, CORS, dan dependensi...' },
      { agentId: '12-supervisor', status: 'working', activeNodeIds: ['sup-rev', 'sup-dec'], note: 'Memeriksa kelengkapan hasil dan kepatuhan aturan tim...' },
    ],
  },
  {
    id: 'approval',
    title: 'Menunggu approval Iky sebelum Release publik',
    durationMs: 0,
    waitForApproval: true,
    changes: [
      { agentId: '11-security', status: 'done', activeNodeIds: ['sec-ho'], note: '0 temuan kritis. Aman untuk rilis.' },
      { agentId: '12-supervisor', status: 'done', activeNodeIds: ['sup-ho'], note: 'Keputusan: LOLOS. Siap diserahkan ke Orchestrator.' },
      { agentId: '00-orchestrator', status: 'waiting_approval', activeNodeIds: ['pr-approval'], note: 'Lolos Security & Supervisor. Menunggu persetujuan Iky untuk push/deploy...' },
    ],
  },
  {
    id: 'release-arsip',
    title: 'Release melakukan push/deploy & File Manager merapikan arsip',
    durationMs: 6000,
    changes: [
      { agentId: '00-orchestrator', status: 'working', activeNodeIds: ['ar-ceklis'], note: 'Persetujuan Iky diterima. Memantau Release & File Manager...' },
      { agentId: '10-release', status: 'working', activeNodeIds: ['rel-push', 'rel-out'], note: 'Commit bahasa Inggris, push ke repo, dan deploy produksi...' },
      { agentId: '09-file-manager', status: 'working', activeNodeIds: ['fm-sort', 'fm-out'], note: 'Merapikan folder snake_case dan mengarsipkan ke _archive/...' },
      { agentId: '17-windows-ops', status: 'working', activeNodeIds: ['win-care', 'win-out'], note: 'Memeriksa ruang disk dan aplikasi yang tidak dipakai...' },
    ],
  },
  {
    id: 'selesai',
    title: 'Selesai: seluruh alur kerja Tim Agent Iky tervalidasi',
    durationMs: 5000,
    changes: [
      { agentId: '00-orchestrator', status: 'done', activeNodeIds: ['ar-ceklis'], note: 'Laporan akhir siap untuk Iky.' },
      { agentId: '10-release', status: 'done', activeNodeIds: ['rel-ho'], note: 'Rilis selesai dan catatan rollback tersimpan.' },
      { agentId: '09-file-manager', status: 'done', activeNodeIds: ['fm-ho'], note: 'Struktur folder dan arsip rapi.' },
      { agentId: '17-windows-ops', status: 'done', activeNodeIds: ['win-ho'], note: 'Laporan perawatan Windows siap.' },
    ],
  },
]
