import { soundEngine } from '../audio/soundEngine'
import type { OfficeSnapshot, SimulationControls } from '../domain/types'
import { useLanguage } from '../i18n/LanguageContext'
import { localizeStepTitle } from '../i18n/translations'
import { Icon, IconButton } from './Icon'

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
          <IconButton
            icon="pause"
            label={t.simPause}
            tooltip="above"
            className="sim-btn sim-btn--primary"
            onClick={() => {
              soundEngine.playClick()
              controls.pause()
            }}
          />
        )}
        {phase === 'paused' && (
          <IconButton
            icon="play"
            label={t.simResume}
            tooltip="above"
            className="sim-btn sim-btn--primary"
            onClick={() => {
              soundEngine.playClick()
              controls.play()
            }}
          />
        )}
        {(phase === 'idle' || phase === 'finished' || phase === null) && (
          <IconButton
            icon="play"
            label={t.simPlay}
            tooltip="above"
            className="sim-btn sim-btn--primary"
            onClick={() => {
              soundEngine.playClick()
              controls.play()
            }}
          />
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
            <Icon name="approve" size={18} />
            {t.simApprove}
          </button>
        )}
        <IconButton
          icon="reset"
          label={t.simReset}
          tooltip="above"
          className="sim-btn"
          onMouseEnter={() => {
            if (phase !== 'idle') soundEngine.playHover()
          }}
          onClick={() => {
            soundEngine.playClick()
            controls.reset()
          }}
          disabled={phase === 'idle'}
        />
      </div>
    </section>
  )
}
