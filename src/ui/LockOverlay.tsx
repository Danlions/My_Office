import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { useLanguage } from '../i18n/LanguageContext'
import { AccessLockError, type AccessLockManager } from '../security/accessLock'
import { securityMonitor } from '../security/securityMonitor'
import type { AccessLockStatus } from '../security/securityMonitor'

interface LockOverlayProps {
  status: Extract<AccessLockStatus, 'locked' | 'corrupted'>
  lockManager: AccessLockManager
  onUnlock: () => void
}

export function LockOverlay({ status, lockManager, onUnlock }: LockOverlayProps) {
  const { t } = useLanguage()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleUnlock = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const ok = await lockManager.unlock(code)
      if (!ok) {
        soundEngine.playStatusNotification('error')
        securityMonitor.recordEvent('warn', 'auth', 'Kode akses salah saat membuka kunci.')
        setError(t.lockWrongCode)
      } else {
        soundEngine.playSelect()
        setCode('')
        securityMonitor.recordEvent('info', 'auth', 'Sesi kunci akses dibuka.')
        onUnlock()
      }
    } catch (err) {
      soundEngine.playStatusNotification('error')
      securityMonitor.recordEvent('warn', 'auth', 'Percobaan buka kunci dibatasi throttle.')
      setError(err instanceof AccessLockError ? err.message : t.lockCheckError)
    } finally {
      setBusy(false)
    }
  }

  const handleEmergencyReset = () => {
    soundEngine.playClick()
    lockManager.resetCorrupted()
    securityMonitor.recordEvent('warn', 'auth', 'Konfigurasi kunci rusak direset.')
    onUnlock()
  }

  return (
    <div className="lock-overlay" role="dialog" aria-modal="true" aria-label={t.lockOverlayAria}>
      <div className="lock-card">
        <h2 className="lock-card__title">{t.lockOverlayTitle}</h2>
        {status === 'corrupted' ? (
          <div className="lock-card__body">
            <p className="lock-card__desc">{t.lockCorruptedDesc}</p>
            <button
              type="button"
              className="sim-btn sim-btn--primary"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleEmergencyReset}
            >
              {t.lockCorruptedReset}
            </button>
          </div>
        ) : (
          <form className="lock-card__form" onSubmit={handleUnlock}>
            <p className="lock-card__desc">{t.lockLockedDesc}</p>
            <label htmlFor="lock-screen-code" className="lock-field-label">
              {t.lockCodeLabel}
            </label>
            <input
              id="lock-screen-code"
              type="password"
              className="center-browser__url-input"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t.lockCodePlaceholder}
              autoComplete="current-password"
              autoFocus
            />
            {error ? (
              <p role="alert" className="security-feedback security-feedback--err">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              className="sim-btn sim-btn--primary"
              disabled={busy}
              onMouseEnter={() => soundEngine.playHover()}
            >
              {busy ? t.lockChecking : t.lockUnlockBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
