// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SettingsPanel } from './SettingsPanel'

afterEach(cleanup)

describe('SettingsPanel', () => {
  it('memuat toggle Mode Hide Lampu, Fitur Hide Name, dan pintasan Server MCP', () => {
    const onToggleHideLights = vi.fn()
    const onToggleHideNames = vi.fn()
    const onJumpToServerRoom = vi.fn()
    const onClose = vi.fn()
    const onTimeModeChange = vi.fn()

    render(
      <SettingsPanel
        isOpen
        hideLights={false}
        onToggleHideLights={onToggleHideLights}
        hideNames={false}
        onToggleHideNames={onToggleHideNames}
        timeMode="day"
        onTimeModeChange={onTimeModeChange}
        onEnterWallpaper={vi.fn()}
        audioSettings={{ muted: false, volume: 0.45, ambientEnabled: false }}
        onJumpToServerRoom={onJumpToServerRoom}
        onResetCamera={vi.fn()}
        onClose={onClose}
      />,
    )

    const lightsSwitch = screen.getByRole('switch', { name: 'Mode Hide Lampu' })
    expect(lightsSwitch.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(lightsSwitch)
    expect(onToggleHideLights).toHaveBeenCalledTimes(1)

    const namesSwitch = screen.getByRole('switch', { name: 'Fitur Hide Name' })
    expect(namesSwitch.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(namesSwitch)
    expect(onToggleHideNames).toHaveBeenCalledTimes(1)

    expect(screen.getByRole('button', { name: 'Siang' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Malam' }))
    expect(onTimeModeChange).toHaveBeenCalledWith('evening')

    fireEvent.click(screen.getByRole('button', { name: 'Server MCP' }))
    expect(onJumpToServerRoom).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
