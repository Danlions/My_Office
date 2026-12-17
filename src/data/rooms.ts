export type RoomId =
  | 'overview'
  | 'orchestrator-suite'
  | 'team-video'
  | 'team-script'
  | 'team-design'
  | 'team-dev'
  | 'team-research'
  | 'team-reviewer'
  | 'team-report'
  | 'team-deploy'
  | 'team-security'
  | 'server-room'
  | 'meeting'
  | 'auditorium'
  | 'pantry'
  | 'lobby'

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
      'Tampilan menyeluruh kantor korporat modern 44m x 28m dengan 15 ruang fungsional, 20 agen lintas 10 tim, dan Ruangan Server MCP.',
    cameraPos: [26.5, 25.5, 30.0],
    cameraTarget: [0, 0.7, 0.2],
  },
  {
    id: 'orchestrator-suite',
    label: 'Ruang Orchestrator',
    summary:
      'Executive Command Suite berpartisi kaca untuk menyusun planning, PRD, delegasi lintas tim, dan evaluasi hasil.',
    cameraPos: [-0.8, 8.2, -2.0],
    cameraTarget: [-4.6, 1.0, -9.8],
  },
  {
    id: 'team-video',
    label: 'Tim VideoProducer (3 Agen)',
    summary:
      'Studio produksi video untuk editing, color grading, subtitle, motion graphic, typography, kinetic, lyric, JJ, clipping, dan animasi.',
    cameraPos: [-13.2, 8.4, 8.8],
    cameraTarget: [-18.2, 0.9, 1.4],
  },
  {
    id: 'team-script',
    label: 'Tim Script & Technical Writer (2 Agen)',
    summary:
      'Ruang riset referensi video online/lokal berbasis tren terkini dan penulisan naskah untuk Tim VideoProducer.',
    cameraPos: [-6.6, 7.8, 8.4],
    cameraTarget: [-11.2, 0.9, 1.4],
  },
  {
    id: 'team-design',
    label: 'Team Design (2 Agen)',
    summary: 'Studio desain kreatif untuk PPT, Canva, 3D Modelling, komponen visual, dan sistem aset.',
    cameraPos: [-0.4, 7.8, 8.4],
    cameraTarget: [-5.0, 0.9, 1.4],
  },
  {
    id: 'team-dev',
    label: 'Tim Programmer Software (2 Agen)',
    summary: 'Ruang rekayasa perangkat lunak untuk menjalankan kode, otomasi, dan debugging menyeluruh.',
    cameraPos: [9.8, 7.8, 8.4],
    cameraTarget: [5.4, 0.9, 1.4],
  },
  {
    id: 'team-research',
    label: 'Tim Research (2 Agen)',
    summary: 'Ruang riset data, analisis sumber kredibel, dan sintesis wawasan strategis lintas proyek.',
    cameraPos: [16.8, 7.8, 8.4],
    cameraTarget: [12.2, 0.9, 1.4],
  },
  {
    id: 'team-reviewer',
    label: 'Tim Reviewer (2 Agen)',
    summary: 'Ruang QA dan validasi tempat agen mencoba, melihat detail visual, serta memvalidasi kelayakan rilis.',
    cameraPos: [23.6, 7.8, 8.4],
    cameraTarget: [19.0, 0.9, 1.4],
  },
  {
    id: 'team-report',
    label: 'Tim Report (2 Agen)',
    summary: 'Ruang penyusunan laporan eksekutif, templating dokumen, SOP, dan arsip proyek.',
    cameraPos: [-12.6, 8.2, 18.2],
    cameraTarget: [-17.8, 0.9, 10.6],
  },
  {
    id: 'team-deploy',
    label: 'Tim Deploy & Git (2 Agen)',
    summary: 'Ruang operasi Git, manajemen branch/rilis, serta pipeline CI/CD dan deployment produksi.',
    cameraPos: [-5.0, 8.2, 18.2],
    cameraTarget: [-9.8, 0.9, 10.6],
  },
  {
    id: 'team-security',
    label: 'Tim Security (2 Agen)',
    summary: 'Ruang audit keamanan untuk memeriksa keamanan kode, aset, rahasia, dan kepatuhan hasil kerja.',
    cameraPos: [14.4, 8.2, 18.2],
    cameraTarget: [9.8, 0.9, 10.6],
  },
  {
    id: 'server-room',
    label: 'Ruangan Server (MCP)',
    summary:
      'Pusat data MCP berisi 6 rak server MCP interaktif—menampilkan node sehat (hijau) maupun node error (merah) yang bisa diklik dan diinspeksi.',
    cameraPos: [23.2, 8.4, 18.0],
    cameraTarget: [18.0, 1.0, 10.6],
  },
  {
    id: 'meeting',
    label: 'Ruang Meeting Utama',
    summary:
      'Ruang rapat utama berkapasitas 20 kursi tempat seluruh agen berkumpul rapi saat offline dan melakukan presentasi approval.',
    cameraPos: [-8.2, 10.4, -0.4],
    cameraTarget: [-15.0, 0.9, -9.6],
  },
  {
    id: 'auditorium',
    label: 'Auditorium / Town Hall',
    summary: 'Ruang presentasi berskala besar dengan panggung kayu, layar lebar, podium, dan deretan kursi penonton.',
    cameraPos: [20.4, 10.2, 1.0],
    cameraTarget: [14.6, 1.0, -9.8],
  },
  {
    id: 'pantry',
    label: 'Dapur Kantor / Pantry',
    summary: 'Coffee bar modern dengan mesin espresso, kulkas, dispenser galon, wastafel, dan meja bar.',
    cameraPos: [6.4, 8.0, -1.6],
    cameraTarget: [2.6, 1.0, -10.2],
  },
  {
    id: 'lobby',
    label: 'Lobby & Resepsionis',
    summary: 'Area masuk utama berlantai marmer dengan meja resepsionis elegan dan sofa tunggu tamu.',
    cameraPos: [5.4, 8.6, 20.6],
    cameraTarget: [0.0, 0.8, 11.0],
  },
]
