import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { AGENTS } from '../data/agents'
import type { McpHealthStatus, McpServerNode } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgent, localizeMcpServer } from '../i18n/translations'
import { Icon, IconButton } from './Icon'

interface McpPopupProps {
  server: McpServerNode
  status: McpHealthStatus
  onToggleStatus: (mcpId: string) => void
  onOpenAgent?: (agentId: string) => void
  onClose: () => void
}

export function McpPopup({ server, status, onToggleStatus, onOpenAgent, onClose }: McpPopupProps) {
  const { locale, t } = useLanguage()
  const localized = localizeMcpServer(server, locale)
  const [detailOpen, setDetailOpen] = useState(true)

  const isHealthy = status === 'healthy'
  const linked = server.agents.flatMap(({ id, source }) => {
    const agent = AGENTS.find((a) => a.id === id)
    return agent ? [{ id, source, name: localizeAgent(agent, locale).name }] : []
  })

  return (
    <aside role="dialog" aria-label={t.mcpPopupAria(localized.name)} className="agent-popup mcp-popup">
      <header className="agent-popup__header">
        <div>
          <span className="agent-popup__team">{localized.category}</span>
          <h2 className="agent-popup__name">{localized.name}</h2>
          <p className="agent-popup__role">MCP server</p>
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
            <dl className="mcp-facts">
              <dt>{t.mcpInstalledIn}</dt>
              <dd className="mcp-facts__chips">
                {server.apps.map((app) => (
                  <span key={app.name} className={`mcp-app${app.off ? ' mcp-app--off' : ''}`}>
                    {app.name}
                    {app.off && ` (${t.mcpOff})`}
                  </span>
                ))}
              </dd>
              <dt>{t.mcpUsedBy}</dt>
              <dd>
                {linked.length === 0 ? (
                  t.mcpUsedByNobody
                ) : (
                  <ul className="mcp-links">
                    {linked.map(({ id, source, name }) => (
                      <li key={id}>
                        <button
                          type="button"
                          className="mcp-link"
                          aria-label={t.mcpOpenAgent(name)}
                          onClick={() => {
                            soundEngine.playClick()
                            onOpenAgent?.(id)
                          }}
                        >
                          {id.slice(0, 2)} {name}
                        </button>
                        <span className="mcp-links__source">{t.mcpLinkSource[source]}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </dl>
            <p className={`mcp-diagnostic ${isHealthy ? 'mcp-diagnostic--ok' : 'mcp-diagnostic--err'}`}>
              {isHealthy ? t.mcpNotChecked : t.mcpFaultNote}
            </p>
          </div>
        )}
      </section>
    </aside>
  )
}
