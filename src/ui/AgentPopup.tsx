import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { mcpServersOf } from '../data/mcpServers'
import { getLocalizedStatusDisplay } from '../domain/statusPresentation'
import type { Agent, AgentState, McpHealthStatus, NodeKind } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgent, localizeAgentNote } from '../i18n/translations'
import { Icon, IconButton, STATUS_ICONS } from './Icon'
import { WorkflowMesh } from './WorkflowMesh'

interface AgentPopupProps {
  agent: Agent
  state: AgentState
  /** What the agent does in its free time, already localized */
  activityLabel?: string | null
  mcpStatuses?: Record<string, McpHealthStatus>
  onOpenMcp?: (mcpId: string) => void
  onClose: () => void
}

const KIND_ORDER: NodeKind[] = ['software', 'process', 'artifact', 'handoff']

export function AgentPopup({ agent, state, activityLabel, mcpStatuses, onOpenMcp, onClose }: AgentPopupProps) {
  const { locale, t } = useLanguage()
  const localizedAgent = localizeAgent(agent, locale)
  const display = getLocalizedStatusDisplay(state.status, locale)
  const note = localizeAgentNote(state.note, locale)

  const [detailInfoOpen, setDetailInfoOpen] = useState(true)
  const [skillsOpen, setSkillsOpen] = useState(true)
  const [meshOpen, setMeshOpen] = useState(true)
  const [nodeListOpen, setNodeListOpen] = useState(false)
  const skills = localizedAgent.skills ?? []
  const servers = mcpServersOf(agent.id)

  return (
    <aside role="dialog" aria-label={t.popupAria(localizedAgent.name)} className="agent-popup">
      <header className="agent-popup__header">
        <div>
          {localizedAgent.teamName && (
            <span className="agent-popup__team">
              {/^(tim|team)\b/i.test(localizedAgent.teamName)
                ? localizedAgent.teamName
                : `${t.teamBadgePrefix}: ${localizedAgent.teamName}`}
            </span>
          )}
          <h2 className="agent-popup__name">{localizedAgent.name}</h2>
          <p className="agent-popup__role">{localizedAgent.role}</p>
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

      <span
        className="agent-popup__badge"
        data-testid="status-badge"
        style={{ background: display.color }}
      >
        <Icon name={STATUS_ICONS[state.status]} size={14} /> {display.label}
        {activityLabel && ` · ${activityLabel}`}
      </span>

      {/* Collapsible Detail Info section with triangle marker */}
      <section className="detail-disclosure">
        <button
          type="button"
          className="detail-disclosure__trigger"
          aria-expanded={detailInfoOpen}
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick()
            setDetailInfoOpen((prev) => !prev)
          }}
        >
          <span className="triangle-marker" aria-hidden="true">
            <Icon name={detailInfoOpen ? 'caretDown' : 'caretRight'} size={12} />
          </span>
          <span>{t.detailInfoHeading}</span>
        </button>

        {detailInfoOpen && (
          <div className="detail-disclosure__body">
            <p className="agent-popup__summary">{localizedAgent.summary}</p>
            {localizedAgent.specFile && (
              <p className="agent-popup__spec">
                <span>{t.specFileLabel}:</span> <code>{localizedAgent.specFile}</code>
              </p>
            )}
            {note ? <p className="agent-popup__note">{note}</p> : null}
          </div>
        )}
      </section>

      {/* Collapsible Agent Skills section with triangle marker */}
      {skills.length > 0 && (
        <section className="detail-disclosure" aria-label={t.detailSkillsHeading(skills.length)}>
          <button
            type="button"
            className="detail-disclosure__trigger"
            aria-expanded={skillsOpen}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick()
              setSkillsOpen((prev) => !prev)
            }}
          >
            <span className="triangle-marker" aria-hidden="true">
              <Icon name={skillsOpen ? 'caretDown' : 'caretRight'} size={12} />
            </span>
            <span>{t.detailSkillsHeading(skills.length)}</span>
          </button>

          {skillsOpen && (
            <ul className="agent-skill-list" data-testid="agent-skills-list">
              {skills.map((skill) => (
                <li key={skill.id} className="agent-skill-item" data-skill-id={skill.id}>
                  <div className="agent-skill-item__head">
                    <strong className="agent-skill-item__name">{skill.name}</strong>
                    <span className="agent-skill-item__badges">
                      <code className="agent-skill-item__id">{skill.id}</code>
                      <span className="agent-skill-item__source">{skill.source}</span>
                    </span>
                  </div>
                  <p className="agent-skill-item__desc">{skill.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {servers.length > 0 && (
        <section className="agent-mcp" aria-label={t.detailMcpHeading(servers.length)}>
          <h3 className="agent-mcp__heading">{t.detailMcpHeading(servers.length)}</h3>
          <ul className="mcp-links">
            {servers.map((server) => (
              <li key={server.id}>
                <button
                  type="button"
                  className="mcp-link"
                  aria-label={t.mcpOpenRack(server.name)}
                  onClick={() => {
                    soundEngine.playClick()
                    onOpenMcp?.(server.id)
                  }}
                >
                  <i className={`mcp-app__dot mcp-app__dot--${mcpStatuses?.[server.id] ?? server.initialStatus}`} aria-hidden="true" />
                  {server.name}
                </button>
                <span className="mcp-links__source">
                  {t.mcpStatus[mcpStatuses?.[server.id] ?? server.initialStatus]} · {t.mcpLinkSource[server.agents.find((link) => link.id === agent.id)!.source]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Collapsible Workflow Mesh section with triangle marker */}
      <section className="agent-popup__mesh" aria-label={t.popupMeshAria}>
        <div className="agent-popup__mesh-head">
          <button
            type="button"
            className="detail-disclosure__trigger detail-disclosure__trigger--compact"
            aria-expanded={meshOpen}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick()
              setMeshOpen((prev) => !prev)
            }}
          >
            <span className="triangle-marker" aria-hidden="true">
              <Icon name={meshOpen ? 'caretDown' : 'caretRight'} size={12} />
            </span>
            <span>{t.popupMeshHeading}</span>
          </button>
          {meshOpen && (
            <ul className="mesh-kind-legend" aria-label={t.popupKindLegendAria}>
              {KIND_ORDER.map((kind) => (
                <li key={kind} className={`mesh-kind mesh-kind--${kind}`}>
                  <span className="mesh-kind__dot" aria-hidden="true" />
                  {t.nodeKinds[kind]}
                </li>
              ))}
            </ul>
          )}
        </div>
        {meshOpen && (
          <WorkflowMesh graph={localizedAgent.graph} activeNodeIds={state.activeNodeIds} />
        )}
      </section>

      {/* Collapsible Node Details breakdown with triangle marker */}
      <section className="detail-disclosure detail-disclosure--spaced">
        <button
          type="button"
          className="detail-disclosure__trigger"
          aria-expanded={nodeListOpen}
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick()
            setNodeListOpen((prev) => !prev)
          }}
        >
          <span className="triangle-marker" aria-hidden="true">
            <Icon name={nodeListOpen ? 'caretDown' : 'caretRight'} size={12} />
          </span>
          <span>{t.detailNodesHeading(localizedAgent.graph.nodes.length)}</span>
        </button>

        {nodeListOpen && (
          <ul className="node-detail-list">
            {localizedAgent.graph.nodes.map((node) => {
              const active = state.activeNodeIds.includes(node.id)
              return (
                <li
                  key={node.id}
                  className={`node-detail-item ${active ? 'node-detail-item--active' : ''}`}
                >
                  <div className="node-detail-item__head">
                    <strong>{node.label}</strong>
                    <span className={`mesh-kind mesh-kind--${node.kind}`}>
                      <span className="mesh-kind__dot" aria-hidden="true" />
                      {t.nodeKinds[node.kind]}
                    </span>
                  </div>
                  <p className="node-detail-item__desc">{node.detail}</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </aside>
  )
}
