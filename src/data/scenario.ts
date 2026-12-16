import type { ScenarioStep } from '../domain/types'

export const SCENARIO: ScenarioStep[] = [
  {
    id: 'terima',
    title: 'Menerima permintaan baru',
    durationMs: 8000,
    changes: [
      { agentId: 'orchestrator', status: 'working', activeNodeIds: ['pr-terima'], note: 'Membaca permintaan masuk...' },
    ],
  },
  {
    id: 'prd',
    title: 'Menyusun PRD',
    durationMs: 10000,
    changes: [
      { agentId: 'orchestrator', status: 'working', activeNodeIds: ['sw-llm', 'pr-prd'], note: 'Menyusun PRD...' },
    ],
  },
  {
    id: 'pecah',
    title: 'Memecah PRD menjadi daftar tugas',
    durationMs: 8000,
    changes: [
      { agentId: 'orchestrator', status: 'working', activeNodeIds: ['pr-pecah', 'ar-tugas'], note: 'Memecah pekerjaan menjadi tiket...' },
    ],
  },
  {
    id: 'approval',
    title: 'Menunggu approval manusia',
    durationMs: 0,
    waitForApproval: true,
    changes: [
      { agentId: 'orchestrator', status: 'waiting_approval', activeNodeIds: ['pr-approval'], note: 'Menunggu persetujuanmu...' },
    ],
  },
  {
    id: 'evaluasi',
    title: 'Memantau & mengevaluasi hasil',
    durationMs: 8000,
    changes: [
      { agentId: 'orchestrator', status: 'working', activeNodeIds: ['pr-evaluasi'], note: 'Memeriksa hasil kerja...' },
    ],
  },
  {
    id: 'selesai',
    title: 'Selesai — laporan ceklis siap',
    durationMs: 5000,
    changes: [
      { agentId: 'orchestrator', status: 'done', activeNodeIds: ['ar-ceklis'], note: 'Semua tugas tervalidasi.' },
    ],
  },
]
