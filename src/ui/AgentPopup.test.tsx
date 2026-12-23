// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AGENTS } from '../data/agents'
import { LanguageProvider, useLanguage } from '../i18n/LanguageContext'
import { AgentPopup } from './AgentPopup'

afterEach(cleanup)

const agent = AGENTS[0]!

describe('AgentPopup', () => {
  it('menampilkan identitas, status, catatan, mesh, dan tombol Tutup', () => {
    const onClose = vi.fn()
    render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'], note: 'Menyusun PRD...' }} onClose={onClose} />)
    const dialog = screen.getByRole('dialog', { name: 'Detail Orchestrator' })
    expect(dialog).toBeTruthy()
    expect(screen.getByText('Pemimpin tim & koordinator')).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Memuat')
    expect(screen.getByText('Menyusun PRD...')).toBeTruthy()
    expect(screen.getByText('Susun PRD')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('menyorot node aktif di mesh', () => {
    const { container } = render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'] }} onClose={() => {}} />)
    expect(container.querySelector('[data-node-id="pr-prd"]')?.getAttribute('data-active')).toBe('true')
  })

  it('menyediakan Detail Info dan Detail Node dengan ikon panah yang dapat dilipat', () => {
    render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'], note: 'Menyusun PRD...' }} onClose={() => {}} />)
    const detailBtn = screen.getByRole('button', { name: /Detail Info/i })
    expect(detailBtn.getAttribute('aria-expanded')).toBe('true')
    expect(detailBtn.querySelector('[data-icon="caretDown"]')).toBeTruthy()

    fireEvent.click(detailBtn)
    expect(detailBtn.getAttribute('aria-expanded')).toBe('false')
    expect(detailBtn.querySelector('[data-icon="caretRight"]')).toBeTruthy()
    expect(screen.queryByText('Menyusun PRD...')).toBeNull()

    const nodeDetailsBtn = screen.getByRole('button', { name: /Detail Node/i })
    expect(nodeDetailsBtn.getAttribute('aria-expanded')).toBe('false')
    expect(nodeDetailsBtn.querySelector('[data-icon="caretRight"]')).toBeTruthy()
    fireEvent.click(nodeDetailsBtn)
    expect(nodeDetailsBtn.getAttribute('aria-expanded')).toBe('true')
    expect(nodeDetailsBtn.querySelector('[data-icon="caretDown"]')).toBeTruthy()
  })

  it('menampilkan daftar skill agen dan file spesifikasi yang dapat dilipat dengan ikon panah', () => {
    const videoMotion = AGENTS.find((a) => a.id === '06-video-motion')!
    render(<AgentPopup agent={videoMotion} state={{ status: 'ready', activeNodeIds: [] }} onClose={() => {}} />)

    expect(screen.getByText('agents/06-video-motion.md')).toBeTruthy()
    const skillsList = screen.getByTestId('agent-skills-list')
    expect(skillsList.querySelectorAll('[data-skill-id]').length).toBe(videoMotion.skills!.length)
    expect(screen.getByText('hyperframes')).toBeTruthy()
    expect(screen.getByText('remotion-video-creation')).toBeTruthy()

    const skillsBtn = screen.getByRole('button', { name: /Skill Agen/i })
    expect(skillsBtn.getAttribute('aria-expanded')).toBe('true')
    expect(skillsBtn.querySelector('[data-icon="caretDown"]')).toBeTruthy()

    fireEvent.click(skillsBtn)
    expect(skillsBtn.getAttribute('aria-expanded')).toBe('false')
    expect(skillsBtn.querySelector('[data-icon="caretRight"]')).toBeTruthy()
    expect(screen.queryByTestId('agent-skills-list')).toBeNull()
  })

  it('tidak merender bagian Skill Agen bila daftar skill kosong dan melokalkan skill saat locale EN', () => {
    const noSkillsAgent = { ...agent, skills: [] }
    const { unmount } = render(
      <AgentPopup agent={noSkillsAgent} state={{ status: 'ready', activeNodeIds: [] }} onClose={() => {}} />,
    )
    expect(screen.queryByRole('button', { name: /Skill Agen/i })).toBeNull()
    unmount()

    const securityAgent = AGENTS.find((a) => a.id === '11-security')!
    function ToggleToEnHarness() {
      const { toggleLocale } = useLanguage()
      return (
        <>
          <button type="button" onClick={toggleLocale}>
            switch-en
          </button>
          <AgentPopup agent={securityAgent} state={{ status: 'ready', activeNodeIds: [] }} onClose={() => {}} />
        </>
      )
    }

    render(
      <LanguageProvider>
        <ToggleToEnHarness />
      </LanguageProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'switch-en' }))
    expect(screen.getByRole('button', { name: /Agent Skills \(6\)/i })).toBeTruthy()
    expect(screen.getByText(/Audits input handling, XSS\/SSRF defenses/i)).toBeTruthy()
  })
})
