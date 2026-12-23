import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import type { McpHealthStatus, McpServerNode } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeMcpServer } from '../i18n/translations'
import { Icon, IconButton } from './Icon'

interface McpPopupProps {
  server: McpServerNode
  status: McpHealthStatus
  onToggleStatus: (mcpId: string) => void
  onClose: () => void
}

export function McpPopup({ server, status, onToggleStatus, onClose }: McpPopupProps) {
  const { locale, t } = useLanguage()
  const localized = localizeMcpServer(server, locale)
  const [detailOpen, setDetailOpen] = useState(true)

  const isHealthy = status === 'healthy'
  const activeLatency = isHealthy
    ? (server.healthyLatencyMs ?? (server.initialStatus === 'healthy' ? server.latencyMs : 22) ?? 18)
    : (server.errorLatencyMs !== undefined
        ? server.errorLatencyMs
        : server.initialStatus === 'error'
          ? server.latencyMs
          : null)
  const latencyLabel = activeLatency === null ? t.mcpTimeout : `${activeLatency} ms`
  const uptimeLabel = isHealthy
    ? (server.healthyUptime ?? server.uptime)
    : (server.errorUptime ?? server.uptime)
  const diagnosticText = isHealthy
    ? (localized.healthyDiagnostic ?? localized.diagnostic)
    : (localized.errorDiagnostic ?? localized.diagnostic)

  return (
    <aside role="dialog" aria-label={t.mcpPopupAria(localized.name)} className="agent-popup mcp-popup">
      <header className="agent-popup__header">
        <div>
          <span className="agent-popup__team">{localized.category}</span>
          <h2 className="agent-popup__name">{localized.name}</h2>
          <p className="agent-popup__role">{server.endpoint}</p>
        </div>
        <IconButton
          icon="close"
          iconSize={16}
          tooltip="left"
          label={t.popupClose}
          onClick={() => {
            soundEngine.playClick()
            onClose()
          }}
        />
      </header>

      <div className="mcp-popup__status-row">
        <span
          className={`agent-popup__badge ${isHealthy ? 'mcp-badge--healthy' : 'mcp-badge--error'}`}
          data-testid="mcp-status-badge"
        >
          <Icon name={isHealthy ? 'check' : 'warning'} size={14} /> {isHealthy ? t.mcpHealthy : t.mcpError}
        </span>
        <button
          type="button"
          className={`hud-btn ${isHealthy ? '' : 'hud-btn--active'}`}
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            if (isHealthy) soundEngine.playStatusNotification('error')
            else soundEngine.playStatusNotification('done')
            onToggleStatus(server.id)
          }}
        >
          <Icon name={isHealthy ? 'warning' : 'refresh'} size={16} />
          {isHealthy ? t.mcpSimulateErrorBtn : t.mcpRestartBtn}
        </button>
      </div>

      <section className="detail-disclosure">
        <button
          type="button"
          className="detail-disclosure__trigger"
          aria-expanded={detailOpen}
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick()
            setDetailOpen((prev) => !prev)
          }}
        >
          <span className="triangle-marker" aria-hidden="true">
            <Icon name={detailOpen ? 'caretDown' : 'caretRight'} size={12} />
          </span>
          <span>{t.detailInfoHeading}</span>
        </button>

        {detailOpen && (
          <div className="detail-disclosure__body">
            <p className="agent-popup__summary">{localized.summary}</p>
            <dl className="mcp-metrics-grid">
              <div className="mcp-metric-card">
                <dt>{t.mcpLatencyLabel}</dt>
                <dd>{latencyLabel}</dd>
              </div>
              <div className="mcp-metric-card">
                <dt>{t.mcpUptimeLabel}</dt>
                <dd>{uptimeLabel}</dd>
              </div>
              {!isHealthy && (
                <div className="mcp-metric-card mcp-metric-card--err">
                  <dt>{t.mcpErrorCodeLabel}</dt>
                  <dd>{server.errorCode ?? 'ERR_MCP_UNREACHABLE'}</dd>
                </div>
              )}
            </dl>
            <p className={`mcp-diagnostic ${isHealthy ? 'mcp-diagnostic--ok' : 'mcp-diagnostic--err'}`}>
              <strong>{t.mcpDiagnosticLabel}:</strong> {diagnosticText}
            </p>
          </div>
        )}
      </section>
    </aside>
  )
}
