import { useState } from 'react'
import { soundEngine } from '../audio/soundEngine'
import { STATUS_ORDER, getLocalizedStatusDisplay } from '../domain/statusPresentation'
import { useLanguage } from '../i18n/LanguageContext'
import { Icon, STATUS_ICONS } from './Icon'

export function StatusLegend() {
  const { locale, t } = useLanguage()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <section
      className={`status-legend-panel ${collapsed ? 'status-legend-panel--collapsed' : ''}`}
      aria-label={t.statusLegendAria}
    >
      <button
        type="button"
        className="status-legend-panel__toggle"
        aria-expanded={!collapsed}
        aria-label={collapsed ? t.statusLegendExpandAria : t.statusLegendCollapseAria}
        onMouseEnter={() => soundEngine.playHover()}
        onClick={() => {
          soundEngine.playClick()
          setCollapsed((prev) => !prev)
        }}
      >
        <span className="triangle-marker" aria-hidden="true">
          <Icon name={collapsed ? 'caretRight' : 'caretDown'} size={12} />
        </span>
        <span className="status-legend-panel__title">{t.statusLegendHeading}</span>
        <span className="status-legend-panel__count">{STATUS_ORDER.length}</span>
      </button>

      {!collapsed && (
        <ul className="status-legend" aria-label={t.statusLegendAria}>
          {STATUS_ORDER.map((status) => {
            const display = getLocalizedStatusDisplay(status, locale)
            return (
              <li key={status} data-status={status} className="status-legend__item">
                <span
                  className="status-legend__swatch"
                  style={{ background: display.color }}
                  aria-hidden="true"
                >
                  <Icon name={STATUS_ICONS[status]} size={14} />
                </span>
                <span className="status-legend__label">{display.label}</span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
