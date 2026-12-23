import { getLocalizedStatusDisplay } from '../domain/statusPresentation'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeAgentNote } from '../i18n/translations'
import type { LiveInfo } from '../services/LiveSource'

/** What to show first: whatever needs the person, then trouble, then work */
const URGENCY = ['waiting_approval', 'error', 'working', 'done']

export function LiveBar({ info }: { info: LiveInfo }) {
  const { locale, t } = useLanguage()
  const tasks = [...info.tasks].sort((a, b) => URGENCY.indexOf(a.status) - URGENCY.indexOf(b.status))

  return (
    <section className="simulation-bar live-bar" aria-label={t.liveBarAria}>
      <div className="simulation-bar__info">
        <span className={`simulation-bar__phase ${info.connected ? 'simulation-bar__phase--finished' : ''}`}>
          {info.connected ? t.liveConnected(info.finishedToday) : t.liveDisconnected}
        </span>
        {tasks.length === 0 && (
          <span className="simulation-bar__step">{info.connected ? t.liveNoTasks : t.liveHowToConnect}</span>
        )}
        {tasks.slice(0, 3).map((task, index) => (
          <span key={index} className="simulation-bar__step live-bar__task">
            <span
              className="command-agent-row__dot"
              style={{ background: getLocalizedStatusDisplay(task.status, locale).color }}
            />
            {/* A waiting or failed task already names its app */}
            {!['waiting_approval', 'error'].includes(task.status) && `${task.app} · `}
            {localizeAgentNote(task.note, locale)}
          </span>
        ))}
        {tasks.length > 3 && <span className="simulation-bar__phase">{t.liveMore(tasks.length - 3)}</span>}
      </div>
    </section>
  )
}
