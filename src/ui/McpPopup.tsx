import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { AGENTS } from '../data/agents'
import type { McpHealthStatus, McpServerNode } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgent, localizeMcpServer } from '../i18n/translations'
import { Icon, IconButton, type IconName } from './Icon'

const STATUS_ICONS: Record<McpHealthStatus, IconName> = { healthy: 'check', listed: 'server', login: 'names', error: 'warning', off: 'power' }

interface McpPopupProps {
  server: McpServerNode
  /** When the states of the server were read */
  checkedAt: number
  /** The local bridge keeps checking on its own */
  live?: boolean
  onOpenAgent?: (agentId: string) => void
  onClose: () => void
}

export function McpPopup({ server, checkedAt, live = false, onOpenAgent, onClose }: McpPopupProps) {
  const { locale, t } = useLanguage()
  const localized = localizeMcpServer(server, locale)
  const [detailOpen, setDetailOpen] = useState(true)

  const status = server.initialStatus
  const time = new Date(checkedAt).toLocaleString(locale === 'id' ? 'id-ID' : 'en-GB', { dateStyle: 'long', timeStyle: 'short' })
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
          className={`agent-popup__badge mcp-badge--${status}`}
          data-testid="mcp-status-badge"
        >
          <Icon name={STATUS_ICONS[status]} size={14} /> {t.mcpStatus[status]}
        </span>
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
            {localized.trouble && <p className="mcp-diagnostic mcp-diagnostic--err">{localized.trouble}</p>}
            <dl className="mcp-facts">
              <dt>{t.mcpInstalledIn}</dt>
              <dd className="mcp-facts__chips">
                {server.apps.length === 0 && t.mcpNotInstalled}
                {server.apps.map((app) => (
                  <span key={app.name} className={`mcp-app mcp-app--${app.state}`}>
                    <i className="mcp-app__dot" aria-hidden="true" />
                    {app.name} <small>{t.mcpAppState[app.state]}</small>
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
            <p className="mcp-diagnostic">
              {t.mcpCheckedAt(time)}
              {!live && ` ${t.mcpNextCheck}`}
            </p>
          </div>
        )}
      </section>
    </aside>
  )
}
