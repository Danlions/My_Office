import type { AgentStatus } from './types'

export type SupportedLocale = 'id' | 'en'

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

const DISPLAY_ID: Record<AgentStatus, StatusDisplay> = {
  off: { label: 'Mati', symbol: '⏻', color: '#374151' },
  ready: { label: 'Siaga', symbol: '●', color: '#2563eb' },
  working: { label: 'Memuat', symbol: '◌', color: '#d97706' },
  done: { label: 'Selesai', symbol: '✓', color: '#16a34a' },
  error: { label: 'Error', symbol: '!', color: '#dc2626' },
  waiting_approval: { label: 'Menunggu approval', symbol: '⏸', color: '#7c3aed' },
}

const DISPLAY_EN: Record<AgentStatus, StatusDisplay> = {
  off: { label: 'Offline', symbol: '⏻', color: '#374151' },
  ready: { label: 'Ready', symbol: '●', color: '#2563eb' },
  working: { label: 'Working', symbol: '◌', color: '#d97706' },
  done: { label: 'Done', symbol: '✓', color: '#16a34a' },
  error: { label: 'Error', symbol: '!', color: '#dc2626' },
  waiting_approval: { label: 'Awaiting approval', symbol: '⏸', color: '#7c3aed' },
}

export function getLocalizedStatusDisplay(
  status: AgentStatus,
  locale: SupportedLocale = 'id',
): StatusDisplay {
  return locale === 'en' ? DISPLAY_EN[status] : DISPLAY_ID[status]
}

export function getStatusDisplay(status: AgentStatus): StatusDisplay {
  return DISPLAY_ID[status]
}
