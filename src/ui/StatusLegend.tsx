import { STATUS_ORDER, getStatusDisplay } from '../domain/statusPresentation'

export function StatusLegend() {
  return (
    <ul className="status-legend" aria-label="Legenda status">
      {STATUS_ORDER.map((status) => {
        const display = getStatusDisplay(status)
        return (
          <li key={status} data-status={status} className="status-legend__item">
            <span
              className="status-legend__swatch"
              style={{ background: display.color }}
              aria-hidden="true"
            >
              {display.symbol}
            </span>
            <span className="status-legend__label">{display.label}</span>
          </li>
        )
      })}
    </ul>
  )
}
