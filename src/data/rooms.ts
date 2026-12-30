import { AGENT_ROOM_ROUTES, CAFE_ROOM, CEO_DESK, LOUNGE_X, MEETING_TABLE, WAITING_ROOM, type FloorIndex, type Point2D } from './officeLayout'
import { MCP_SERVERS } from './mcpServers'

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
  | 'room-audio'
  | 'room-backend'
  | 'room-openmotion'
  | 'room-riset-akademik'
  | 'room-windows-ops'
  | 'room-minecraft'
  | 'server-room'
  | 'meeting'
  | 'library'
  | 'pantry'
  | 'lounge'
  | 'break-area'
  | 'lobby'
  | 'dorm-overview'
  | 'dorm-men'
  | 'dorm-women'
  | 'dorm-common'
  | 'minimarket'
  | 'toilet-men'
  | 'toilet-women'
  | 'cleaning-room'
  | 'store-room'

export interface RoomPreset {
  id: RoomId
  label: string
  summary: string
  /** 0 is the office, 1 the dormitory above it; camera heights count from that floor */
  floor?: FloorIndex
  cameraPos: [number, number, number]
  cameraTarget: [number, number, number]
}

type CameraPreset = Pick<RoomPreset, 'cameraPos' | 'cameraTarget'>

/** Camera looking at the middle of `points` from the south-east, far enough to frame all of them. */
function frame(points: readonly Point2D[], steep = false): CameraPreset {
  const xs = points.map((p) => p.x)
  const zs = points.map((p) => p.z)
  const x = (Math.min(...xs) + Math.max(...xs)) / 2
  const z = (Math.min(...zs) + Math.max(...zs)) / 2
  const spread = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs))
  const scale = 1 + spread / 16
  // Walled rooms need a steeper view so the front wall does not hide the inside
  const [dx, dy, dz] = steep ? [1.6, 10.2, 6.2] : [4.2, 6.6, 6.4]
  return {
    cameraPos: [x + dx * scale, 0.9 + dy * scale, z + dz * scale],
    cameraTarget: [x, 0.9, z],
  }
}

function frameDesks(...agentIds: string[]): CameraPreset {
  return frame(agentIds.map((id) => AGENT_ROOM_ROUTES[id]!.desk))
}

export const OFFICE_ROOMS: readonly RoomPreset[] = [
  {
    id: 'overview',
    label: 'Seluruh Kantor',
    summary:
      'Tampilan menyeluruh kantor loft 33m x 23m dengan ruang Orchestrator, ruang meeting, perpustakaan skill, tiga blok meja kerja (masing-masing 3 depan dan 3 belakang), ruang tunggu, kafe dan dapur di ruangan kaca, area santai, 19 agen Tim Agent Iky dengan 180 skill, pos satpam, dan Ruangan Server berisi 23 rak MCP.',
    cameraPos: [26.5, 25.5, 30.0],
    cameraTarget: [0, 0.7, 0.2],
  },
  {
    id: 'orchestrator-suite',
    label: 'Ruang Orchestrator (00)',
    summary:
      'Ruang kerja tertutup dengan pintu kayu ganda bagi Orchestrator untuk memecah tugas, membagi brief, dan melapor ke Iky.',
    ...frame([CEO_DESK], true),
  },
  {
    id: 'room-video',
    label: 'Meja Video & Konten (06-07)',
    summary:
      'Area kerja produksi Video & Motion serta Konten Edukasi & Motivasi: editing, kinetic typography, subtitle, hook, dan kalender konten.',
    ...frameDesks('06-video-motion', '07-konten-edukasi-motivasi'),
  },
  {
    id: 'room-3d-uiux',
    label: 'Meja Desain & 3D (03, 05)',
    summary:
      'Studio kreatif UI/UX dan 3D & Animasi: wireframe, design token, aksesibilitas, model 3D, pencahayaan, dan kamera.',
    ...frameDesks('03-ui-ux', '05-3d-animasi'),
  },
  {
    id: 'room-dokumen',
    label: 'Meja Dokumen (04)',
    summary: 'Area kerja penyusunan PPT, laporan, proposal, notulen rapat (MoM), README, dan dokumentasi teknis.',
    ...frameDesks('04-dokumen'),
  },
  {
    id: 'room-software-iot',
    label: 'Meja IoT & Software Web (01-02)',
    summary:
      'Lab rekayasa IoT & Mekatronika (ESP32/LoRa, wiring, payload) bersama Software & Web (React/Vite, API, Supabase).',
    ...frameDesks('01-iot-mekatronika', '02-software-web'),
  },
  {
    id: 'room-research',
    label: 'Meja Researcher (08)',
    summary: 'Area kerja riset referensi lokal & online, pemantauan tren teknologi/konten, dan rekomendasi bersumber.',
    ...frameDesks('08-researcher-rekomendasi'),
  },
  {
    id: 'room-supervisor',
    label: 'Meja Supervisor (12)',
    summary: 'Area kerja pengawasan kualitas dan proses tim yang memberi keputusan LOLOS, REVISI, atau TOLAK.',
    ...frameDesks('12-supervisor'),
  },
  {
    id: 'room-file-manager',
    label: 'Meja File Manager (09)',
    summary:
      'Meja tata kelola folder snake_case dan pengarsipan ke _archive/.',
    ...frameDesks('09-file-manager'),
  },
  {
    id: 'room-release',
    label: 'Meja Release (10)',
    summary: 'Area kerja commit conventional bahasa Inggris, push repo, deploy produksi, unggah publik, dan catatan rollback.',
    ...frameDesks('10-release'),
  },
  {
    id: 'room-security',
    label: 'Meja Security (11)',
    summary: 'Area kerja audit keamanan kode, deteksi rahasia bocor, RLS/CORS, dependensi, dan konfigurasi deploy.',
    ...frameDesks('11-security'),
  },
  {
    id: 'room-audio',
    label: 'Meja Audio & Voice (13)',
    summary: 'Area kerja text-to-speech, transkripsi, narasi voice-over, dan sound design.',
    ...frameDesks('13-audio-voice'),
  },
  {
    id: 'room-backend',
    label: 'Meja Backend (14)',
    summary: 'Area kerja backend Go, Python, dan bahasa lain, database, Docker, serta migrasi data.',
    ...frameDesks('14-backend-bahasa'),
  },
  {
    id: 'room-openmotion',
    label: 'Meja OpenMotion & Game (15)',
    summary: 'Area kerja video motion dan game browser di OpenMotion/OpenGame.',
    ...frameDesks('15-openmotion-game'),
  },
  {
    id: 'room-riset-akademik',
    label: 'Meja Riset Akademik (16)',
    summary: 'Area kerja pencarian literatur ilmiah, literature review, dan penilaian karya ilmiah.',
    ...frameDesks('16-riset-akademik'),
  },
  {
    id: 'room-windows-ops',
    label: 'Meja Windows Ops (17)',
    summary: 'Area kerja perawatan Windows: file dan disk, aplikasi, registry, startup, dan service.',
    ...frameDesks('17-windows-ops'),
  },
  {
    id: 'room-minecraft',
    label: 'Meja Minecraft Studio (18)',
    summary: 'Area kerja film, parodi, skin, dan dunia bergaya Minecraft.',
    ...frameDesks('18-minecraft-studio'),
  },
  {
    id: 'server-room',
    label: 'Ruangan Server (23 Rak MCP)',
    summary:
      'Satu rak untuk tiap server MCP yang terpasang di komputer Iky. Klik rak untuk melihat aplikasi dan agen yang memakainya. Satpam berjaga di depan pintunya.',
    ...frame(MCP_SERVERS.map((server) => server.position), true),
  },
  {
    id: 'meeting',
    label: 'Ruang Meeting Utama',
    summary:
      'Ruang konferensi berisi 12 kursi di balik dinding tertutup dan pintu kayu ganda, untuk membahas hasil kerja bersama Iky.',
    ...frame([MEETING_TABLE], true),
  },
  {
    id: 'library',
    label: 'Perpustakaan Skill',
    summary: 'Tempat 180 skill tim: satu rak untuk tiap agen, sofa, meja baca, dan layar katalog. Klik rak untuk membuka daftar skill.',
    cameraPos: [2.4, 10.2, -1.2],
    cameraTarget: [1.6, 0.9, -8.9],
  },
  {
    id: 'pantry',
    label: 'Kafe & Dapur',
    summary: 'Ruangan kaca berisi dapur lengkap, meja bar marmer dengan mesin espresso dan etalase kue, serta area duduk kafe. Barista berjaga di balik bar.',
    ...frame([{ x: CAFE_ROOM.minX + 2, z: 1 }, { x: CAFE_ROOM.maxX - 2, z: 8 }], true),
  },
  {
    id: 'lounge',
    label: 'Ruang Tunggu',
    summary: 'Ruang tunggu tamu di depan lift dan di sebelah kafe: dua sofa, kursi santai, TV, akuarium, dan rak majalah.',
    ...frame([{ x: (WAITING_ROOM.minX + WAITING_ROOM.maxX) / 2, z: (WAITING_ROOM.minZ + WAITING_ROOM.maxZ) / 2 }], true),
  },
  {
    id: 'break-area',
    label: 'Area Santai',
    summary: 'Tempat agen beristirahat: sofa dan beanbag, meja diskusi dengan papan tulis, mesin minuman, dan bangku dekat jendela.',
    ...frame([{ x: LOUNGE_X, z: 7.6 }, { x: 4, z: 7.6 }]),
  },
  {
    id: 'lobby',
    label: 'Lobby Lift',
    summary: 'Area masuk kantor di depan lift.',
    ...frame([{ x: 7.5, z: -7 }]),
  },
  {
    id: 'dorm-overview',
    label: 'Seluruh Lantai 2',
    summary: 'Asrama di atas kantor: kamar laki-laki dan perempuan, ruang santai, minimarket di samping lift, toilet, cleaning service, dan gudang.',
    floor: 1,
    cameraPos: [26.5, 25.5, 30.0],
    cameraTarget: [0.4, -1.3, 1.2],
  },
  {
    id: 'dorm-men',
    label: 'Asrama Laki-laki',
    summary: 'Dua belas tempat tidur dengan nama penghuninya, meja samping, lemari, dan dua meja belajar.',
    floor: 1,
    cameraPos: [-7.6, 13.2, 14.6],
    cameraTarget: [-10.3, 0.6, 4.2],
  },
  {
    id: 'dorm-women',
    label: 'Asrama Perempuan',
    summary: 'Tujuh tempat tidur, meja rias, lemari, dan dua meja belajar di dekat jendela.',
    floor: 1,
    cameraPos: [14.6, 12.4, 14.4],
    cameraTarget: [12, 0.6, 4.2],
  },
  {
    id: 'dorm-common',
    label: 'Ruang Santai Asrama',
    summary: 'Sofa dengan TV, meja makan, dapur kecil, mesin cuci, dan beanbag di dekat jendela.',
    floor: 1,
    cameraPos: [3.4, 11.6, 14.6],
    cameraTarget: [1.8, 0.6, 4.4],
  },
  {
    id: 'minimarket',
    label: 'Minimarket',
    summary: 'Toko kecil di samping lift dengan kulkas minuman, rak barang, dan penjaga di kasir. Agen memilih, antre, lalu membayar.',
    floor: 1,
    cameraPos: [14.2, 7.6, -0.6],
    cameraTarget: [13.2, 0.8, -8.2],
  },
  {
    id: 'toilet-men',
    label: 'Toilet Laki-laki',
    summary: 'Toilet modern tanpa pintu masuk: tiga bilik dengan lampu penanda, tiga urinoar, dua pancuran, dan wastafel bercermin.',
    floor: 1,
    ...frame([{ x: -4.25, z: -8.4 }], true),
  },
  {
    id: 'toilet-women',
    label: 'Toilet Perempuan',
    summary: 'Toilet modern tanpa pintu masuk: tiga bilik dengan lampu penanda, dua pancuran, wastafel, meja rias, dan meja ganti bayi.',
    floor: 1,
    ...frame([{ x: 2.05, z: -8.4 }], true),
  },
  {
    id: 'cleaning-room',
    label: 'Cleaning Service',
    summary: 'Ruang petugas kebersihan: bak cuci, rak pembersih, troli, alat pel, loker, dan kursi istirahat. Petugasnya mengepel dan mengelap di kedua lantai.',
    floor: 1,
    ...frame([{ x: -9.4, z: -8.4 }], true),
  },
  {
    id: 'store-room',
    label: 'Gudang',
    summary: 'Penyimpanan stok asrama dan minimarket pada rak baja dan palet.',
    floor: 1,
    ...frame([{ x: -14, z: -8.4 }], true),
  },
]

export const FLOOR_OVERVIEWS: readonly [RoomId, RoomId] = ['overview', 'dorm-overview']
