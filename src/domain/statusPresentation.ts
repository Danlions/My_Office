import type { AgentStatus } from './types'

export interface StatusDisplay {
  label: string
  symbol: string
  color: string
}

export const STATUS_ORDER: AgentStatus[] = [
  'off',
  'ready',
  'working',
  'done',
  'error',
  'waiting_approval',
]

const DISPLAY: Record<AgentStatus, StatusDisplay> = {
  off: { label: 'Mati', symbol: '⏻', color: '#374151' },
  ready: { label: 'Siaga', symbol: '●', color: '#2563eb' },
  working: { label: 'Memuat', symbol: '◌', color: '#d97706' },
  done: { label: 'Selesai', symbol: '✓', color: '#16a34a' },
  error: { label: 'Error', symbol: '!', color: '#dc2626' },
  waiting_approval: { label: 'Menunggu approval', symbol: '⏸', color: '#7c3aed' },
}

export function getStatusDisplay(status: AgentStatus): StatusDisplay {
  return DISPLAY[status]
}
