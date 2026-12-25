import { Icon as IconifyIcon } from '@iconify/react/offline'
import type { ButtonHTMLAttributes } from 'react'
import { soundEngine } from '../audio/soundEngine'
import type { IdleActivity } from '../data/idleSpots'
import type { AgentStatus } from '../domain/types'
import { ICON_DATA, type IconName } from './iconData'

export type { IconName }

export const STATUS_ICONS: Record<AgentStatus, IconName> = {
  off: 'coffee',
  ready: 'power',
  working: 'working',
  done: 'check',
  error: 'warning',
  waiting_approval: 'pause',
}

export const ACTIVITY_ICONS: Record<IdleActivity, IconName> = {
  rest: 'rest',
  stretch: 'stretch',
  phone: 'phone',
  coffee: 'coffee',
  order: 'coffee',
  barista: 'coffee',
  snack: 'drink',
  read: 'book',
  browse: 'books',
  relax: 'beanbag',
  beanbag: 'beanbag',
  chat: 'chat',
  sketch: 'pen',
  window: 'eye',
  water: 'water',
  tennis: 'tennis',
  lift: 'lift',
  sleep: 'bed',
  shop: 'cart',
  pay: 'receipt',
  eat: 'snack',
  tv: 'tv',
  toilet: 'toilet',
  wash: 'soap',
}

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <IconifyIcon icon={ICON_DATA[name]} width={size} height={size} className="icon" data-icon={name} aria-hidden="true" />
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  /** Accessible name; also shown as a tooltip on hover and keyboard focus */
  label: string
  iconSize?: number
  tooltip?: 'below' | 'above' | 'left' | 'right'
}

/** Icon-only button with a tooltip. */
export function IconButton({ icon, label, iconSize = 20, tooltip = 'below', className = '', ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      onMouseEnter={() => soundEngine.playHover()}
      {...rest}
      aria-label={label}
      data-tooltip={label}
      className={`icon-btn icon-btn--tip-${tooltip} ${className}`}
    >
      {/* A new key restarts the entrance animation when the icon changes, such as play to pause */}
      <Icon key={icon} name={icon} size={iconSize} />
    </button>
  )
}
