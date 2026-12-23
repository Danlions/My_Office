import { soundEngine, type AudioSettings } from '../audio/soundEngine'
import { useLanguage } from '../i18n/LanguageContext'
import type { TimeMode } from '../office3d/timeMode'
import { Icon, IconButton, type IconName } from './Icon'

const TIME_MODES: readonly { mode: TimeMode; icon: IconName }[] = [
  { mode: 'day', icon: 'day' },
  { mode: 'sunset', icon: 'sunset' },
  { mode: 'evening', icon: 'night' },
  { mode: 'auto', icon: 'autoTime' },
]

interface SettingsPanelProps {
  isOpen: boolean
  hideLights: boolean
  onToggleHideLights: () => void
  hideNames: boolean
  onToggleHideNames: () => void
  timeMode: TimeMode
  onTimeModeChange: (mode: TimeMode) => void
  onEnterWallpaper: () => void
  audioSettings: AudioSettings
  onJumpToServerRoom: () => void
  onResetCamera: () => void
  onClose: () => void
}

export function SettingsPanel({
  isOpen,
  hideLights,
  onToggleHideLights,
  hideNames,
  onToggleHideNames,
  timeMode,
  onTimeModeChange,
  onEnterWallpaper,
  audioSettings,
  onJumpToServerRoom,
  onResetCamera,
  onClose,
}: SettingsPanelProps) {
  const { locale, toggleLocale, t } = useLanguage()

  if (!isOpen) return null

  return (
    <aside
      role="dialog"
      aria-label={t.settingsAria}
      className="settings-panel"
    >
      <header className="settings-panel__header">
        <h2 className="settings-panel__title">{t.settingsTitle}</h2>
        <IconButton
          icon="close"
          iconSize={16}
          tooltip="left"
          label={t.settingsClose}
          onClick={() => {
            soundEngine.playClick()
            onClose()
          }}
        />
      </header>

      <div className="settings-panel__body">
        <section className="settings-group">
          <h3 className="settings-group__title">{t.settingsDisplayGroup}</h3>

          <div className="time-modes" role="group" aria-label={t.timeModeAria}>
            {TIME_MODES.map(({ mode, icon }) => (
              <button
                key={mode}
                type="button"
                className={`time-mode ${timeMode === mode ? 'time-mode--active' : ''}`}
                aria-pressed={timeMode === mode}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick()
                  onTimeModeChange(mode)
                }}
              >
                <Icon name={icon} size={20} />
                {t.timeModes[mode]}
              </button>
            ))}
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <strong className="settings-row__label"><Icon name="lamp" size={16} /> {t.hideLightsLabel}</strong>
              <p className="settings-row__desc">{t.hideLightsDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hideLights}
              aria-label={t.hideLightsLabel}
              className={`settings-switch ${hideLights ? 'settings-switch--on' : ''}`}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onToggleHideLights()
              }}
            >
              <span className="settings-switch__knob">
                <Icon name={hideLights ? 'check' : 'close'} size={12} />
              </span>
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <strong className="settings-row__label"><Icon name="names" size={16} /> {t.hideNamesLabel}</strong>
              <p className="settings-row__desc">{t.hideNamesDesc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hideNames}
              aria-label={t.hideNamesLabel}
              className={`settings-switch ${hideNames ? 'settings-switch--on' : ''}`}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onToggleHideNames()
              }}
            >
              <span className="settings-switch__knob">
                <Icon name={hideNames ? 'check' : 'close'} size={12} />
              </span>
            </button>
          </div>

          <div className="settings-btn-row">
            <button
              type="button"
              className="hud-btn hud-btn--lang"
              aria-label={t.langToggleAria}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                toggleLocale()
              }}
            >
              <Icon name="language" size={16} />
              {locale === 'id' ? 'ID / EN' : 'EN / ID'}
            </button>
            <button
              type="button"
              className="hud-btn"
              title={t.wallpaperDesc}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onEnterWallpaper()
              }}
            >
              <Icon name="wallpaper" size={16} />
              {t.wallpaperEnter}
            </button>
          </div>
        </section>

        <section className="settings-group">
          <h3 className="settings-group__title">{t.settingsAudioGroup}</h3>
          <div className="settings-btn-row">
            <button
              type="button"
              className={`hud-btn ${!audioSettings.muted ? 'hud-btn--subtle-on' : ''}`}
              aria-pressed={!audioSettings.muted}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.toggleMuted()
                soundEngine.playClick()
              }}
            >
              <Icon name={audioSettings.muted ? 'soundOff' : 'soundOn'} size={16} />
              {audioSettings.muted ? t.soundMuted : t.soundOn}
            </button>
            <button
              type="button"
              className={`hud-btn ${audioSettings.ambientEnabled && !audioSettings.muted ? 'hud-btn--active' : ''}`}
              aria-pressed={audioSettings.ambientEnabled}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                soundEngine.toggleAmbient()
              }}
            >
              <Icon name="ambient" size={16} />
              {audioSettings.ambientEnabled ? t.ambientOn : t.ambientOff}
            </button>
          </div>
          <label className="settings-slider-row">
            <span>{t.soundVolumeAria}: {Math.round(audioSettings.volume * 100)}%</span>
            <input
              type="range"
              className="hud-volume-slider hud-volume-slider--wide"
              min={0}
              max={100}
              step={5}
              value={Math.round(audioSettings.volume * 100)}
              onChange={(e) => soundEngine.setVolume(Number(e.target.value) / 100)}
            />
          </label>
        </section>

        <section className="settings-group">
          <h3 className="settings-group__title">{t.settingsQuickNavGroup}</h3>
          <div className="settings-btn-row">
            <button
              type="button"
              className="hud-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playSelect()
                onJumpToServerRoom()
                onClose()
              }}
            >
              <Icon name="server" size={16} />
              {t.serverRoomBtn}
            </button>
            <button
              type="button"
              className="hud-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onResetCamera()
                onClose()
              }}
            >
              <Icon name="resetCamera" size={16} />
              {t.resetCamera}
            </button>
          </div>
        </section>
      </div>
    </aside>
  )
}
