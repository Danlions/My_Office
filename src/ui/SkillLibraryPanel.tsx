import { useMemo, useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { TEAM_DEFINITIONS } from '../data/agents'
import type { Agent } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgent } from '../i18n/translations'
import { Icon, IconButton } from './Icon'

interface SkillLibraryPanelProps {
  agents: Agent[]
  /** Shelf to open: an agent id, or null for the whole catalogue */
  shelfId: string | null
  onSelectShelf: (agentId: string | null) => void
  onOpenAgent: (agentId: string) => void
  onClose: () => void
}

/** Catalogue of every team skill, grouped by the shelf (agent) it stands on. */
export function SkillLibraryPanel({ agents, shelfId, onSelectShelf, onOpenAgent, onClose }: SkillLibraryPanelProps) {
  const { locale, t } = useLanguage()
  const [query, setQuery] = useState('')

  const shelves = useMemo(
    () =>
      agents.map((agent) => {
        const localized = localizeAgent(agent, locale)
        return {
          id: agent.id,
          name: localized.name,
          accent: TEAM_DEFINITIONS.find((team) => team.id === agent.teamId)?.accent ?? '#175940',
          skills: localized.skills ?? [],
        }
      }),
    [agents, locale],
  )
  const total = new Set(shelves.flatMap((shelf) => shelf.skills.map((skill) => skill.id))).size
  const needle = query.trim().toLowerCase()
  const visible = shelves
    .filter((shelf) => shelfId === null || shelf.id === shelfId)
    .map((shelf) => ({
      ...shelf,
      skills: needle
        ? shelf.skills.filter((skill) => `${skill.name} ${skill.id} ${skill.source} ${skill.summary}`.toLowerCase().includes(needle))
        : shelf.skills,
    }))
    .filter((shelf) => shelf.skills.length > 0)
  const found = new Set(visible.flatMap((shelf) => shelf.skills.map((skill) => skill.id))).size

  return (
    <aside role="dialog" aria-label={t.libraryTitle} className="settings-panel library-panel">
      <header className="settings-panel__header">
        <h2 className="settings-panel__title settings-panel__title--icon">
          <Icon name="books" size={20} />
          {t.libraryTitle}
        </h2>
        <IconButton
          icon="close"
          iconSize={16}
          tooltip="left"
          label={t.libraryClose}
          onClick={() => {
            soundEngine.playClick()
            onClose()
          }}
        />
      </header>
      <p className="library-panel__intro">{t.libraryIntro(total, shelves.length)}</p>
      <div className="library-panel__filters">
        <div className="library-search">
          <Icon name="search" size={16} />
          <input type="search" value={query} placeholder={t.librarySearch} aria-label={t.librarySearch} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="hud-select" aria-label={t.libraryShelfSelect} value={shelfId ?? ''} onChange={(e) => onSelectShelf(e.target.value || null)}>
          <option value="">{t.libraryAllShelves}</option>
          {shelves.map((shelf) => (
            <option key={shelf.id} value={shelf.id}>
              {shelf.id.slice(0, 2)} {shelf.name}
            </option>
          ))}
        </select>
      </div>
      <p className="library-panel__count" role="status">
        {t.libraryCount(found)}
      </p>
      {visible.map((shelf) => (
        <section key={shelf.id} className="library-shelf" aria-label={shelf.name} style={{ borderLeftColor: shelf.accent }}>
          <div className="library-shelf__head">
            <h3>
              {shelf.id.slice(0, 2)} {shelf.name} <span>({shelf.skills.length})</span>
            </h3>
            <IconButton
              icon="user"
              iconSize={16}
              tooltip="left"
              label={t.libraryOpenAgent(shelf.name)}
              onClick={() => {
                soundEngine.playSelect()
                onOpenAgent(shelf.id)
              }}
            />
          </div>
          <ul className="agent-skill-list">
            {shelf.skills.map((skill) => (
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
        </section>
      ))}
    </aside>
  )
}
