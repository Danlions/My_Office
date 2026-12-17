import { soundEngine } from '../audio/soundEngine'
import type { OfficeSnapshot, SimulationControls } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeStepTitle } from '../i18n/translations'

interface SimulationBarProps {
  snapshot: OfficeSnapshot
  controls: SimulationControls
}

export function SimulationBar({ snapshot, controls }: SimulationBarProps) {
  const { locale, t } = useLanguage()
  const phase = snapshot.phase
  const localizedTitle = localizeStepTitle(snapshot.stepTitle, locale)
  const stepText =
    localizedTitle ?? (phase === 'finished' ? t.simFinishedDefault : t.simReadyDefault)
  const phaseText = phase ? t.simPhases[phase] : t.simPhases.idle

  return (
    <section className="simulation-bar" aria-label={t.simControlAria}>
      <div className="simulation-bar__info">
        <span className={`simulation-bar__phase simulation-bar__phase--${phase ?? 'idle'}`}>
          {phaseText}
        </span>
        <span className="simulation-bar__step">{stepText}</span>
      </div>
      <div className="simulation-bar__actions">
        {phase === 'running' && (
          <button
            type="button"
            className="sim-btn sim-btn--primary"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick()
              controls.pause()
            }}
          >
            {t.simPause}
          </button>
        )}
        {phase === 'paused' && (
          <button
            type="button"
            className="sim-btn sim-btn--primary"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick()
              controls.play()
            }}
          >
            {t.simResume}
          </button>
        )}
        {(phase === 'idle' || phase === 'finished' || phase === null) && (
          <button
            type="button"
            className="sim-btn sim-btn--primary"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick()
              controls.play()
            }}
          >
            {t.simPlay}
          </button>
        )}
        {phase === 'waiting_approval' && (
          <button
            type="button"
            className="sim-btn sim-btn--approve"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playSelect()
              controls.approve()
            }}
          >
            {t.simApprove}
          </button>
        )}
        <button
          type="button"
          className="sim-btn"
          onMouseEnter={() => {
            if (phase !== 'idle') soundEngine.playHover()
          }}
          onClick={() => {
            soundEngine.playClick()
            controls.reset()
          }}
          disabled={phase === 'idle'}
        >
          {t.simReset}
        </button>
      </div>
    </section>
  )
}
