import type { Agent } from '../domain/types'

export const AGENTS: Agent[] = [
  {
    id: 'orchestrator',
    name: 'Orchestrator',
    role: 'Koordinator tugas',
    summary:
      'Menerima permintaan, menyusun PRD, memecahnya menjadi tugas, meminta approval manusia, lalu memantau sampai selesai.',
    desk: { x: 0, z: 0 },
    graph: {
      nodes: [
        { id: 'sw-papan', kind: 'software', label: 'Papan tugas', column: 0, detail: 'Tempat tiket tugas dicatat dan dipantau' },
        { id: 'sw-prd', kind: 'software', label: 'Dokumen PRD', column: 0, detail: 'Tempat menulis dokumen kebutuhan produk' },
        { id: 'sw-llm', kind: 'software', label: 'Asisten LLM', column: 0, detail: 'Dipakai menyusun draft PRD dan memecah tugas' },
        { id: 'pr-terima', kind: 'process', label: 'Terima permintaan', column: 1, detail: 'Membaca permintaan masuk dan tujuannya' },
        { id: 'pr-prd', kind: 'process', label: 'Susun PRD', column: 1, detail: 'Menulis kebutuhan, ruang lingkup, kriteria selesai' },
        { id: 'pr-pecah', kind: 'process', label: 'Pecah tugas', column: 1, detail: 'Memecah PRD menjadi daftar tugas' },
        { id: 'pr-approval', kind: 'process', label: 'Minta approval', column: 1, detail: 'Berhenti dan menunggu persetujuan manusia' },
        { id: 'pr-evaluasi', kind: 'process', label: 'Pantau & evaluasi', column: 1, detail: 'Memeriksa hasil kerja lalu menutup tugas' },
        { id: 'ar-prd', kind: 'artifact', label: 'PRD', column: 2, detail: 'Dokumen kebutuhan produk yang disetujui' },
        { id: 'ar-tugas', kind: 'artifact', label: 'Daftar tugas', column: 2, detail: 'Tiket tugas turunan dari PRD' },
        { id: 'ar-ceklis', kind: 'artifact', label: 'Laporan ceklis', column: 2, detail: 'Ringkasan hasil dan bukti tugas selesai' },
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
        { from: 'pr-pecah', to: 'pr-approval' },
        { from: 'pr-approval', to: 'pr-evaluasi' },
        { from: 'pr-evaluasi', to: 'ar-ceklis' },
      ],
    },
  },
]
