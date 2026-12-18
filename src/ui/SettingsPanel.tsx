import { soundEngine, type AudioSettings } from '../audio/soundEngine'
import { useLanguage } from '../i18n/LanguageContext'
import type { OfficeTheme } from '../office3d/OfficeScene'

interface SettingsPanelProps {
  isOpen: boolean
  hideLights: boolean
  onToggleHideLights: () => void
  hideNames: boolean
  onToggleHideNames: () => void
  theme: OfficeTheme
  onToggleTheme: () => void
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
  theme,
  onToggleTheme,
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
        <button
          type="button"
          className="agent-popup__close"
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick()
            onClose()
          }}
          aria-label={t.settingsClose}
        >
          {t.popupClose}
        </button>
      </header>

      <div className="settings-panel__body">
        <section className="settings-group">
          <h3 className="settings-group__title">{t.settingsDisplayGroup}</h3>

          <div className="settings-row">
            <div className="settings-row__info">
              <strong className="settings-row__label">{t.hideLightsLabel}</strong>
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
              {hideLights ? t.hideLightsBtnOn : t.hideLightsBtnOff}
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <strong className="settings-row__label">{t.hideNamesLabel}</strong>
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
              {hideNames ? t.hideNamesBtnOn : t.hideNamesBtnOff}
            </button>
          </div>

          <div className="settings-btn-row">
            <button
              type="button"
              className="hud-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick()
                onToggleTheme()
              }}
            >
              {theme === 'day' ? t.themeToNight : t.themeToDay}
            </button>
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
              {locale === 'id' ? 'ID / EN' : 'EN / ID'}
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
              {t.resetCamera}
            </button>
          </div>
        </section>
      </div>
    </aside>
  )
}
