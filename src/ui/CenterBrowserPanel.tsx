import { useState, useSyncExternalStore } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { AGENTS, TEAM_DEFINITIONS } from '../data/agents'
import { getInitialMcpStatuses, MCP_SERVERS } from '../data/mcpServers'
import type { McpHealthStatus } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { getTeamName, localizeAgent, localizeMcpServer, localizeUrlError } from '../i18n/translations'
import {
  AccessLockError,
  generateAccessCode,
  type AccessLockManager,
} from '../security/accessLock'
import { securityMonitor } from '../security/securityMonitor'
import {
  INTERNAL_SECURITY_URL,
  SAFE_BOOKMARKS,
  validateBrowserUrl,
  type UrlValidationErrorCode,
} from '../security/urlPolicy'

export type BrowserWindowSize = 'normal' | 'expanded' | 'minimized'

interface CenterBrowserPanelProps {
  isOpen: boolean
  initialUrl?: string
  lockManager: AccessLockManager
  onLockStateChange: () => void
  onSelectAgent?: (id: string) => void
  onSelectOrchestrator: () => void
  mcpStatuses?: Record<string, McpHealthStatus>
  onSelectMcp?: (id: string) => void
  onJumpToServerRoom?: () => void
  onClose: () => void
}

export function CenterBrowserPanel({
  isOpen,
  initialUrl = INTERNAL_SECURITY_URL,
  lockManager,
  onLockStateChange,
  onSelectAgent,
  onSelectOrchestrator,
  mcpStatuses,
  onSelectMcp,
  onJumpToServerRoom,
  onClose,
}: CenterBrowserPanelProps) {
  const { locale, t } = useLanguage()
  const secSnapshot = useSyncExternalStore(
    securityMonitor.subscribe,
    securityMonitor.getSnapshot,
  )

  const [history, setHistory] = useState<string[]>([initialUrl])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [addressInput, setAddressInput] = useState(initialUrl)
  const [urlError, setUrlError] = useState<{ code: UrlValidationErrorCode; reason: string } | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [windowSize, setWindowSize] = useState<BrowserWindowSize>('normal')
  const [teamsExpanded, setTeamsExpanded] = useState(false)
  const [mcpExpanded, setMcpExpanded] = useState(true)

  const resolvedMcpStatuses = mcpStatuses ?? getInitialMcpStatuses()
  const healthyMcpCount = MCP_SERVERS.filter((s) => (resolvedMcpStatuses[s.id] ?? s.initialStatus) === 'healthy').length
  const errorMcpCount = MCP_SERVERS.length - healthyMcpCount

  // Access lock management state inside Security Center
  const [newCodeInput, setNewCodeInput] = useState('')
  const [disableCodeInput, setDisableCodeInput] = useState('')
  const [lockMessage, setLockMessage] = useState<string | null>(null)
  const [lockError, setLockError] = useState<string | null>(null)
  const [generatedPreview, setGeneratedPreview] = useState<string | null>(null)

  if (!isOpen) return null

  const currentUrl = history[historyIndex] ?? INTERNAL_SECURITY_URL
  const isInternal = currentUrl === INTERNAL_SECURITY_URL
  const canGoBack = historyIndex > 0
  const canGoForward = historyIndex < history.length - 1

  const getBookmarkLabel = (id: string, fallback: string) => {
    if (id === 'security') return t.bookmarkSecurityLabel
    if (id === 'osm') return t.bookmarkOsmLabel
    return fallback
  }

  const navigateTo = (rawUrl: string) => {
    const result = validateBrowserUrl(rawUrl)
    if (!result.ok) {
      soundEngine.playStatusNotification('error')
      setUrlError({ code: result.code, reason: result.reason })
      securityMonitor.recordEvent('block', 'url', `URL ditolak (${result.code}): ${rawUrl.slice(0, 80)}`)
      return
    }
    soundEngine.playClick()
    setUrlError(null)
    const nextHistory = [...history.slice(0, historyIndex + 1), result.normalizedUrl]
    setHistory(nextHistory)
    setHistoryIndex(nextHistory.length - 1)
    setAddressInput(result.normalizedUrl)
    if (windowSize === 'minimized') {
      setWindowSize('normal')
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    navigateTo(addressInput)
  }

  const handleBack = () => {
    if (!canGoBack) return
    soundEngine.playClick()
    const nextIdx = historyIndex - 1
    setHistoryIndex(nextIdx)
    setAddressInput(history[nextIdx] ?? INTERNAL_SECURITY_URL)
    setUrlError(null)
  }

  const handleForward = () => {
    if (!canGoForward) return
    soundEngine.playClick()
    const nextIdx = historyIndex + 1
    setHistoryIndex(nextIdx)
    setAddressInput(history[nextIdx] ?? INTERNAL_SECURITY_URL)
    setUrlError(null)
  }

  const handleReload = () => {
    soundEngine.playClick()
    setReloadKey((k) => k + 1)
  }

  const handleGenerateCode = () => {
    soundEngine.playClick()
    const generated = generateAccessCode()
    setNewCodeInput(generated)
    setGeneratedPreview(generated)
    setLockError(null)
    setLockMessage(t.lockGeneratedMsg)
  }

  const handleEnableLock = async (event: React.FormEvent) => {
    event.preventDefault()
    setLockError(null)
    setLockMessage(null)
    try {
      await lockManager.setup(newCodeInput)
      soundEngine.playSelect()
      setNewCodeInput('')
      setDisableCodeInput('')
      setGeneratedPreview(null)
      securityMonitor.recordEvent('info', 'auth', 'Kunci akses lokal diaktifkan.')
      setLockMessage(t.lockEnabledMsg)
      onLockStateChange()
    } catch (err) {
      soundEngine.playStatusNotification('error')
      setLockError(err instanceof AccessLockError ? err.message : t.lockEnableFailed)
    }
  }

  const handleDisableLock = async (event: React.FormEvent) => {
    event.preventDefault()
    setLockError(null)
    setLockMessage(null)
    try {
      await lockManager.disable(disableCodeInput)
      soundEngine.playClick()
      setDisableCodeInput('')
      securityMonitor.recordEvent('info', 'auth', 'Kunci akses dinonaktifkan.')
      setLockMessage(t.lockDisabledMsg)
      onLockStateChange()
    } catch (err) {
      soundEngine.playStatusNotification('error')
      securityMonitor.recordEvent('warn', 'auth', 'Percobaan mematikan kunci akses gagal.')
      setLockError(err instanceof AccessLockError ? err.message : t.lockDisableFailed)
    }
  }

  const handleLockNow = () => {
    soundEngine.playClick()
    lockManager.lock()
    securityMonitor.recordEvent('info', 'auth', 'Layar dikunci manual oleh pengguna.')
    onLockStateChange()
  }

  return (
    <section
      role="region"
      aria-label={t.browserRegionAria}
      className={`center-browser center-browser--${windowSize}`}
    >
      <header className="center-browser__chrome">
        <div className="center-browser__title-row">
          <div className="center-browser__identity">
            <span className="center-browser__title">{t.browserTitle}</span>
            <span className={`security-pill ${isInternal ? 'security-pill--safe' : 'security-pill--sandbox'}`}>
              {isInternal ? t.pillInternalSafe : t.pillHttpsSandbox}
            </span>
          </div>
          <div className="center-browser__window-actions">
            <button
              type="button"
              className="browser-icon-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                setWindowSize(windowSize === 'minimized' ? 'normal' : 'minimized')
              }}
              aria-label={windowSize === 'minimized' ? t.ariaRestore : t.ariaMinimize}
            >
              {windowSize === 'minimized' ? t.btnRestore : t.btnMinimize}
            </button>
            <button
              type="button"
              className="browser-icon-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                setWindowSize(windowSize === 'expanded' ? 'normal' : 'expanded')
              }}
              aria-label={windowSize === 'expanded' ? t.ariaNormal : t.ariaExpand}
            >
              {windowSize === 'expanded' ? t.btnNormal : t.btnExpand}
            </button>
            <button
              type="button"
              className="browser-icon-btn browser-icon-btn--close"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onClose()
              }}
              aria-label={t.ariaClose}
            >
              {t.btnClose}
            </button>
          </div>
        </div>

        <div className="center-browser__toolbar">
          <div className="center-browser__nav-btns">
            <button
              type="button"
              className="browser-nav-btn"
              onMouseEnter={() => {
                if (canGoBack) soundEngine.playHover()
              }}
              onClick={handleBack}
              disabled={!canGoBack}
              aria-label={t.ariaBack}
            >
              {t.btnBack}
            </button>
            <button
              type="button"
              className="browser-nav-btn"
              onMouseEnter={() => {
                if (canGoForward) soundEngine.playHover()
              }}
              onClick={handleForward}
              disabled={!canGoForward}
              aria-label={t.ariaForward}
            >
              {t.btnForward}
            </button>
            <button
              type="button"
              className="browser-nav-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleReload}
              aria-label={t.ariaReload}
            >
              {t.btnReload}
            </button>
          </div>

          <form className="center-browser__address-form" onSubmit={handleSubmit}>
            <label htmlFor="center-browser-url" className="sr-only">
              {t.ariaUrlInput}
            </label>
            <input
              id="center-browser-url"
              type="text"
              className="center-browser__url-input"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder={t.urlPlaceholder}
              spellCheck={false}
              autoComplete="off"
            />
            <button
              type="submit"
              className="browser-go-btn"
              onMouseEnter={() => soundEngine.playHover()}
            >
              {t.btnGo}
            </button>
          </form>
        </div>

        <nav className="center-browser__bookmarks" aria-label={t.bookmarksAria}>
          {SAFE_BOOKMARKS.map((bm) => {
            const active = currentUrl === bm.url
            return (
              <button
                key={bm.id}
                type="button"
                className={`bookmark-chip ${active ? 'bookmark-chip--active' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => navigateTo(bm.url)}
                aria-pressed={active}
              >
                {getBookmarkLabel(bm.id, bm.label)}
              </button>
            )
          })}
        </nav>

        {urlError ? (
          <p role="alert" className="center-browser__alert">
            {localizeUrlError(urlError.code, urlError.reason, locale)}
          </p>
        ) : null}
      </header>

      {windowSize !== 'minimized' && (
        <div className="center-browser__viewport">
          {isInternal ? (
            <div className="security-hub">
              <div className="security-hub__intro">
                <div>
                  <h2 className="security-hub__heading">{t.secHubHeading}</h2>
                  <p className="security-hub__sub">{t.secHubSubtitle(AGENTS.length, TEAM_DEFINITIONS.length)}</p>
                </div>
                <button
                  type="button"
                  className="browser-go-btn"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playSelect()
                    onSelectOrchestrator()
                  }}
                >
                  {t.btnViewOrchestrator}
                </button>
              </div>

              <section className="security-section" aria-label={t.mcpSectionTitle}>
                <div className="security-section__head">
                  <button
                    type="button"
                    className="detail-disclosure__trigger detail-disclosure__trigger--compact"
                    aria-expanded={mcpExpanded}
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => {
                      soundEngine.playClick()
                      setMcpExpanded((prev) => !prev)
                    }}
                  >
                    <span className="triangle-marker" aria-hidden="true">
                      {mcpExpanded ? '▾' : '▸'}
                    </span>
                    <span>{t.mcpSectionTitle} ({t.mcpSummaryLine(healthyMcpCount, errorMcpCount)})</span>
                  </button>
                  {onJumpToServerRoom && (
                    <button
                      type="button"
                      className="browser-nav-btn"
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => {
                        soundEngine.playSelect()
                        onJumpToServerRoom()
                      }}
                    >
                      {t.serverRoomBtn}
                    </button>
                  )}
                </div>
                {mcpExpanded && (
                  <div className="crew-chip-list">
                    {MCP_SERVERS.map((server) => {
                      const st = resolvedMcpStatuses[server.id] ?? server.initialStatus
                      const localized = localizeMcpServer(server, locale)
                      return (
                        <button
                          key={server.id}
                          type="button"
                          className={`bookmark-chip mcp-chip ${st === 'healthy' ? 'mcp-chip--healthy' : 'mcp-chip--error'}`}
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={() => {
                            soundEngine.playSelect()
                            onSelectMcp?.(server.id)
                          }}
                        >
                          <span aria-hidden="true">{st === 'healthy' ? '●' : '▲'}</span> {localized.name}
                        </button>
                      )
                    })}
                  </div>
                )}
              </section>

              <section className="security-section" aria-label={t.crewListAria}>
                <button
                  type="button"
                  className="detail-disclosure__trigger detail-disclosure__trigger--compact"
                  aria-expanded={teamsExpanded}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick()
                    setTeamsExpanded((prev) => !prev)
                  }}
                >
                  <span className="triangle-marker" aria-hidden="true">
                    {teamsExpanded ? '▾' : '▸'}
                  </span>
                  <span>{t.crewTeamsTitle} ({TEAM_DEFINITIONS.length} · {AGENTS.length})</span>
                </button>
                {teamsExpanded && (
                  <div className="team-groups-grid">
                    {TEAM_DEFINITIONS.map((team) => {
                      const members = AGENTS.filter((a) => a.teamId === team.id)
                      return (
                        <div key={team.id} className="team-group-card">
                          <div className="team-group-card__title">
                            <span
                              className="team-group-card__dot"
                              style={{ background: team.accent }}
                              aria-hidden="true"
                            />
                            <strong>{getTeamName(team.id, team.name, locale)}</strong>
                            <span className="team-group-card__count">({members.length})</span>
                          </div>
                          <div className="crew-chip-list">
                            {members.map((agent) => {
                              const localized = localizeAgent(agent, locale)
                              return (
                                <button
                                  key={agent.id}
                                  type="button"
                                  className="bookmark-chip"
                                  onMouseEnter={() => soundEngine.playHover()}
                                  onClick={() => {
                                    soundEngine.playSelect()
                                    if (onSelectAgent) onSelectAgent(agent.id)
                                    else onSelectOrchestrator()
                                  }}
                                >
                                  {localized.name}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>

              <div className="security-grid">
                <div className="security-card">
                  <span className="security-card__label">{t.cardDataIntegrity}</span>
                  <strong className="security-card__value">
                    {secSnapshot.dataIntegrity === 'valid' ? t.cardDataValid : t.cardDataInvalid}
                  </strong>
                </div>
                <div className="security-card">
                  <span className="security-card__label">{t.cardSandbox}</span>
                  <strong className="security-card__value">
                    {secSnapshot.sandboxEnforced ? t.cardSandboxOn : t.cardSandboxOff}
                  </strong>
                </div>
                <div className="security-card">
                  <span className="security-card__label">{t.cardBlockedUrls}</span>
                  <strong className="security-card__value">{secSnapshot.blockedUrlCount}</strong>
                </div>
                <div className="security-card">
                  <span className="security-card__label">{t.cardRedactedSecrets}</span>
                  <strong className="security-card__value">{secSnapshot.redactedSecretCount}</strong>
                </div>
              </div>

              <section className="security-section" aria-label={t.lockSectionAria}>
                <h3 className="security-section__title">{t.lockSectionTitle}</h3>
                <p className="security-section__desc">{t.lockSectionDesc}</p>

                {secSnapshot.accessLockStatus === 'disabled' ? (
                  <form className="lock-setup-form" onSubmit={handleEnableLock}>
                    <div className="lock-setup-row">
                      <label htmlFor="new-access-code" className="lock-field-label">
                        {t.lockCreateLabel}
                      </label>
                      <div className="lock-input-group">
                        <input
                          id="new-access-code"
                          type="password"
                          className="center-browser__url-input"
                          value={newCodeInput}
                          onChange={(e) => setNewCodeInput(e.target.value)}
                          placeholder={t.lockCreatePlaceholder}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          className="browser-nav-btn"
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={handleGenerateCode}
                        >
                          {t.lockGenRandom}
                        </button>
                        <button
                          type="submit"
                          className="browser-go-btn"
                          onMouseEnter={() => soundEngine.playHover()}
                        >
                          {t.lockEnableBtn}
                        </button>
                      </div>
                    </div>
                    {generatedPreview ? (
                      <p className="security-code-preview">
                        {t.lockGeneratedPrefix} <code>{generatedPreview}</code>
                      </p>
                    ) : null}
                  </form>
                ) : (
                  <div className="lock-active-controls">
                    <div className="lock-active-actions">
                      <span className="security-status-text">
                        {t.lockStatusPrefix} <strong>{t.lockStatusActive}</strong>
                      </span>
                      <button
                        type="button"
                        className="browser-nav-btn"
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={handleLockNow}
                      >
                        {t.lockNowBtn}
                      </button>
                    </div>
                    <form className="lock-disable-form" onSubmit={handleDisableLock}>
                      <label htmlFor="disable-access-code" className="lock-field-label">
                        {t.lockDisableLabel}
                      </label>
                      <div className="lock-input-group">
                        <input
                          id="disable-access-code"
                          type="password"
                          className="center-browser__url-input"
                          value={disableCodeInput}
                          onChange={(e) => setDisableCodeInput(e.target.value)}
                          placeholder={t.lockDisablePlaceholder}
                          autoComplete="current-password"
                        />
                        <button
                          type="submit"
                          className="browser-nav-btn"
                          onMouseEnter={() => soundEngine.playHover()}
                        >
                          {t.lockDisableBtn}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {lockMessage ? <p className="security-feedback security-feedback--ok">{lockMessage}</p> : null}
                {lockError ? <p role="alert" className="security-feedback security-feedback--err">{lockError}</p> : null}
              </section>

              <section className="security-section" aria-label={t.auditSectionAria}>
                <div className="security-section__head">
                  <h3 className="security-section__title">{t.auditSectionTitle}</h3>
                  <button
                    type="button"
                    className="browser-nav-btn"
                    onMouseEnter={() => {
                      if (secSnapshot.events.length > 0) soundEngine.playHover()
                    }}
                    onClick={() => {
                      soundEngine.playClick()
                      securityMonitor.clearEvents()
                    }}
                    disabled={secSnapshot.events.length === 0}
                  >
                    {t.auditClearBtn}
                  </button>
                </div>
                {secSnapshot.events.length === 0 ? (
                  <p className="security-empty">{t.auditEmpty}</p>
                ) : (
                  <ul className="security-log-list">
                    {secSnapshot.events.map((ev) => (
                      <li key={ev.id} className={`security-log-item security-log-item--${ev.level}`}>
                        <span className="security-log-tag">{ev.level.toUpperCase()}</span>
                        <span className="security-log-msg">{ev.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : (
            <div className="center-browser__frame-wrap">
              <div className="center-browser__frame-bar">
                <span>{t.frameShowing(currentUrl)}</span>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="center-browser__ext-link"
                >
                  {t.frameOpenNewTab}
                </a>
              </div>
              <iframe
                key={`${currentUrl}-${reloadKey}`}
                title={t.frameSandboxTitle}
                src={currentUrl}
                className="center-browser__iframe"
                sandbox="allow-scripts allow-forms allow-same-origin"
                referrerPolicy="no-referrer"
                allow="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'; usb 'none'"
              />
            </div>
          )}
        </div>
      )}
    </section>
  )
}
