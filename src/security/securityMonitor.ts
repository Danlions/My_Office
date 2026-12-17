export type SecurityEventLevel = 'info' | 'warn' | 'block'
export type SecurityCategory = 'url' | 'redaction' | 'auth' | 'integrity'

export interface SecurityEvent {
  id: string
  timestamp: string
  level: SecurityEventLevel
  category: SecurityCategory
  message: string
}

export type AccessLockStatus = 'disabled' | 'locked' | 'unlocked' | 'corrupted'

export interface SecuritySnapshot {
  dataIntegrity: 'valid' | 'invalid'
  integrityErrors: string[]
  sandboxEnforced: boolean
  accessLockEnabled: boolean
  accessLockStatus: AccessLockStatus
  blockedUrlCount: number
  redactedSecretCount: number
  failedUnlockCount: number
  events: SecurityEvent[]
}

const MAX_EVENTS = 50

export class SecurityMonitor {
  private readonly listeners = new Set<() => void>()
  private sequence = 0
  private snapshot: SecuritySnapshot = {
    dataIntegrity: 'valid',
    integrityErrors: [],
    sandboxEnforced: true,
    accessLockEnabled: false,
    accessLockStatus: 'disabled',
    blockedUrlCount: 0,
    redactedSecretCount: 0,
    failedUnlockCount: 0,
    events: [],
  }

  getSnapshot = (): SecuritySnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setIntegrity(valid: boolean, errors: string[]): void {
    const nextIntegrity: 'valid' | 'invalid' = valid ? 'valid' : 'invalid'
    const errorsSame =
      this.snapshot.integrityErrors.length === errors.length &&
      this.snapshot.integrityErrors.every((item, idx) => item === errors[idx])
    if (this.snapshot.dataIntegrity === nextIntegrity && errorsSame) return

    this.snapshot = {
      ...this.snapshot,
      dataIntegrity: nextIntegrity,
      integrityErrors: [...errors],
    }
    this.emit()
    if (!valid && errors.length > 0) {
      this.recordEvent('block', 'integrity', `Validasi data gagal: ${errors[0]}`)
    }
  }

  setLockState(status: AccessLockStatus): void {
    const enabled = status !== 'disabled'
    if (this.snapshot.accessLockStatus === status && this.snapshot.accessLockEnabled === enabled) {
      return
    }
    this.snapshot = {
      ...this.snapshot,
      accessLockEnabled: enabled,
      accessLockStatus: status,
    }
    this.emit()
  }

  recordEvent(level: SecurityEventLevel, category: SecurityCategory, message: string, count = 1): void {
    this.sequence += 1
    const event: SecurityEvent = {
      id: `sec-${this.sequence}`,
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
    }

    const events = [event, ...this.snapshot.events].slice(0, MAX_EVENTS)
    let blockedUrlCount = this.snapshot.blockedUrlCount
    let redactedSecretCount = this.snapshot.redactedSecretCount
    let failedUnlockCount = this.snapshot.failedUnlockCount

    if (level === 'block' && category === 'url') blockedUrlCount += count
    if (category === 'redaction') redactedSecretCount += count
    if (level === 'warn' && category === 'auth') failedUnlockCount += count

    this.snapshot = {
      ...this.snapshot,
      blockedUrlCount,
      redactedSecretCount,
      failedUnlockCount,
      events,
    }
    this.emit()
  }

  clearEvents(): void {
    if (this.snapshot.events.length === 0) return
    this.snapshot = {
      ...this.snapshot,
      events: [],
    }
    this.emit()
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener()
  }
}

export const securityMonitor = new SecurityMonitor()
