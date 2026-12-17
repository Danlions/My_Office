export type RoomId =
  | 'overview'
  | 'orchestrator-suite'
  | 'room-video'
  | 'room-3d-uiux'
  | 'room-dokumen'
  | 'room-software-iot'
  | 'room-research'
  | 'room-supervisor'
  | 'room-file-manager'
  | 'room-release'
  | 'room-security'
  | 'server-room'
  | 'meeting'
  | 'auditorium'
  | 'pantry'
  | 'lobby'
  | 'outdoor-pool'
  | 'outdoor-garden'

export interface RoomPreset {
  id: RoomId
  label: string
  summary: string
  cameraPos: [number, number, number]
  cameraTarget: [number, number, number]
}

export const OFFICE_ROOMS: readonly RoomPreset[] = [
  {
    id: 'overview',
    label: 'Seluruh Kantor',
    summary:
      'Tampilan menyeluruh kantor korporat modern 44m x 28m dengan 15 ruang fungsional, 13 agen Tim Agent Iky (77 skill terverifikasi), dan Ruangan Server MCP.',
    cameraPos: [26.5, 25.5, 30.0],
    cameraTarget: [0, 0.7, 0.2],
  },
  {
    id: 'orchestrator-suite',
    label: 'Ruang Orchestrator (00)',
    summary:
      'Executive Command Suite berpartisi kaca bagi Orchestrator untuk memecah tugas, membagi brief, dan melapor ke Iky.',
    cameraPos: [-0.8, 8.2, -2.0],
    cameraTarget: [-4.6, 1.0, -9.8],
  },
  {
    id: 'room-video',
    label: 'Studio Video & Konten (06-07)',
    summary:
      'Ruang produksi Video & Motion serta Konten Edukasi & Motivasi: editing, kinetic typography, subtitle, hook, dan kalender konten.',
    cameraPos: [-13.2, 8.4, 8.8],
    cameraTarget: [-18.2, 0.9, 1.4],
  },
  {
    id: 'room-3d-uiux',
    label: 'Studio Desain & 3D (03, 05)',
    summary:
      'Studio kreatif UI/UX dan 3D & Animasi: wireframe, design token, aksesibilitas, model 3D, pencahayaan, dan kamera.',
    cameraPos: [-6.6, 7.8, 8.4],
    cameraTarget: [-11.2, 0.9, 1.4],
  },
  {
    id: 'room-dokumen',
    label: 'Ruang Dokumen (04)',
    summary: 'Ruang penyusunan PPT, laporan, proposal, notulen rapat (MoM), README, dan dokumentasi teknis.',
    cameraPos: [-0.4, 7.8, 8.4],
    cameraTarget: [-5.0, 0.9, 1.4],
  },
  {
    id: 'room-software-iot',
    label: 'Lab IoT & Software Web (01-02)',
    summary:
      'Lab rekayasa IoT & Mekatronika (ESP32/LoRa, wiring, payload) bersama Software & Web (React/Vite, API, Supabase).',
    cameraPos: [9.8, 7.8, 8.4],
    cameraTarget: [5.4, 0.9, 1.4],
  },
  {
    id: 'room-research',
    label: 'Ruang Researcher (08)',
    summary: 'Ruang riset referensi lokal & online, pemantauan tren teknologi/konten, dan rekomendasi bersumber.',
    cameraPos: [16.8, 7.8, 8.4],
    cameraTarget: [12.2, 0.9, 1.4],
  },
  {
    id: 'room-supervisor',
    label: 'Ruang Supervisor (12)',
    summary: 'Ruang pengawasan kualitas dan proses tim yang memberi keputusan LOLOS, REVISI, atau TOLAK.',
    cameraPos: [23.6, 7.8, 8.4],
    cameraTarget: [19.0, 0.9, 1.4],
  },
  {
    id: 'room-file-manager',
    label: 'Ruang File Manager (09)',
    summary: 'Ruang tata kelola struktur folder snake_case, pengarsipan ke _archive/, dan pencatatan docs/decisions/.',
    cameraPos: [-12.6, 8.2, 18.2],
    cameraTarget: [-17.8, 0.9, 10.6],
  },
  {
    id: 'room-release',
    label: 'Ruang Release (10)',
    summary: 'Ruang commit conventional bahasa Inggris, push repo, deploy produksi, unggah publik, dan catatan rollback.',
    cameraPos: [-5.0, 8.2, 18.2],
    cameraTarget: [-9.8, 0.9, 10.6],
  },
  {
    id: 'room-security',
    label: 'Ruang Security (11)',
    summary: 'Ruang audit keamanan kode, deteksi rahasia bocor, RLS/CORS, dependensi, dan konfigurasi deploy.',
    cameraPos: [14.4, 8.2, 18.2],
    cameraTarget: [9.8, 0.9, 10.6],
  },
  {
    id: 'server-room',
    label: 'Ruangan Server (MCP)',
    summary:
      'Pusat data MCP berisi 6 rak server MCP interaktif yang menampilkan node sehat (hijau) maupun node error (merah).',
    cameraPos: [23.2, 8.4, 18.0],
    cameraTarget: [18.0, 1.0, 10.6],
  },
  {
    id: 'meeting',
    label: 'Ruang Meeting Utama',
    summary:
      'Ruang konferensi eksekutif tempat seluruh 13 agen berkumpul rapi saat offline dan melakukan briefing persetujuan.',
    cameraPos: [-8.6, 9.6, -0.4],
    cameraTarget: [-15.8, 1.0, -9.6],
  },
  {
    id: 'auditorium',
    label: 'Auditorium / Town Hall',
    summary: 'Aula presentasi dengan panggung kayu akustik, layar lebar, podium, dan deretan kursi penonton.',
    cameraPos: [14.5, 9.8, -0.2],
    cameraTarget: [14.5, 1.2, -10.5],
  },
  {
    id: 'pantry',
    label: 'Dapur Kantor / Pantry',
    summary: 'Coffee bar modern dengan mesin espresso, kulkas, dispenser galon, wastafel, dan meja island.',
    cameraPos: [3.4, 7.6, -2.0],
    cameraTarget: [2.6, 1.0, -10.2],
  },
  {
    id: 'lobby',
    label: 'Lobby & Resepsionis',
    summary: 'Pintu masuk utama berlantai marmer dengan meja resepsionis elegan dan lounge tamu.',
    cameraPos: [0.0, 8.0, 19.6],
    cameraTarget: [0.0, 0.9, 10.8],
  },
  {
    id: 'outdoor-pool',
    label: 'Kolam & Santai Outdoor',
    summary: 'Dek kayu cedar di sisi barat lengkap dengan kolam renang berkilau dan kursi santai.',
    cameraPos: [-32.5, 9.2, 12.0],
    cameraTarget: [-25.8, 0.4, 0.5],
  },
  {
    id: 'outdoor-garden',
    label: 'Taman & Teras Game',
    summary: 'Halaman rumput, jalan setapak, lampu taman, serta teras timur berisi meja biliar dan pingpong.',
    cameraPos: [32.5, 9.5, 13.5],
    cameraTarget: [25.6, 0.8, 0.0],
  },
]
