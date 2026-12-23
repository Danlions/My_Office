import { AGENT_ROOM_ROUTES, CAFE_ROOM, CEO_DESK, LOUNGE_X, MEETING_TABLE, WAITING_ROOM, type Point2D } from './officeLayout'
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
  | 'server-room'
  | 'meeting'
  | 'library'
  | 'pantry'
  | 'lounge'
  | 'break-area'
  | 'lobby'

export interface RoomPreset {
  id: RoomId
  label: string
  summary: string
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
      'Tampilan menyeluruh kantor loft 33m x 23m dengan ruang Orchestrator, ruang meeting, perpustakaan skill, dua blok meja kerja (masing-masing 3 depan dan 3 belakang), ruang tunggu, kafe dan dapur di ruangan kaca, area santai, 13 agen Tim Agent Iky (77 skill terverifikasi), dan Ruangan Server MCP.',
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
    id: 'server-room',
    label: 'Ruangan Server (12 Rak MCP)',
    summary:
      'Pusat data MCP tertutup berisi 12 rak server interaktif dalam 3 baris yang menampilkan node sehat (hijau) maupun error (merah).',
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
    summary: 'Tempat 77 skill tim: satu rak untuk tiap agen, sofa, meja baca, dan layar katalog. Klik rak untuk membuka daftar skill.',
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
    summary: 'Tempat agen beristirahat: sofa dan beanbag, meja diskusi, tenis meja, mesin minuman, dan bangku dekat jendela.',
    ...frame([{ x: LOUNGE_X + 1, z: 7.6 }, { x: 2, z: 7.6 }]),
  },
  {
    id: 'lobby',
    label: 'Lobby Lift',
    summary: 'Area masuk kantor di depan lift.',
    ...frame([{ x: 7.5, z: -7 }]),
  },
]
