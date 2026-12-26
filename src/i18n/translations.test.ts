import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { OFFICE_ROOMS } from '../data/rooms'
import { SCENARIO } from '../data/scenario'
import { STATUS_ORDER, getLocalizedStatusDisplay } from '../domain/statusPresentation'
import {
  getDictionary,
  getRoomLabel,
  getRoomSummary,
  localizeAgent,
  localizeAgentNote,
  localizeStepTitle,
} from './translations'

describe('i18n ID/EN completeness', () => {
  it('menyediakan kamus ID dan EN lengkap dengan seluruh kunci identik', () => {
    const idDict = getDictionary('id')
    const enDict = getDictionary('en')
    expect(Object.keys(enDict).sort()).toEqual(Object.keys(idDict).sort())
    expect(idDict.resetCamera).toBe('Reset Kamera')
    expect(enDict.resetCamera).toBe('Reset Camera')
    expect(idDict.resetCamera).toBe('Reset Kamera')
    expect(enDict.resetCamera).toBe('Reset Camera')
  })

  it('menerjemahkan seluruh ruangan dan label status ke EN tanpa kehilangan entri', () => {
    for (const room of OFFICE_ROOMS) {
      const enLabel = getRoomLabel(room.id, room.label, 'en')
      const enSummary = getRoomSummary(room.id, room.summary, 'en')
      expect(enLabel.length).toBeGreaterThan(2)
      expect(enSummary.length).toBeGreaterThan(5)
    }

    for (const status of STATUS_ORDER) {
      const idStatus = getLocalizedStatusDisplay(status, 'id')
      const enStatus = getLocalizedStatusDisplay(status, 'en')
      expect(idStatus.label.length).toBeGreaterThan(0)
      expect(enStatus.label.length).toBeGreaterThan(0)
      expect(enStatus.symbol).toBe(idStatus.symbol)
      expect(enStatus.color).toBe(idStatus.color)
    }
  })

  it('menerjemahkan seluruh agen, node workflow, dan langkah skenario ke EN', () => {
    for (const agent of AGENTS) {
      const enAgent = localizeAgent(agent, 'en')
      expect(enAgent.id).toBe(agent.id)
      expect(enAgent.role).not.toBe(agent.role)
      expect(enAgent.graph.nodes).toHaveLength(agent.graph.nodes.length)
      for (const node of enAgent.graph.nodes) {
        expect(node.label.length).toBeGreaterThan(0)
        expect(node.detail.length).toBeGreaterThan(0)
      }
      expect(enAgent.skills?.length ?? 0).toBeGreaterThanOrEqual(2)
      for (const skill of enAgent.skills ?? []) {
        const origSkill = agent.skills?.find((s) => s.id === skill.id)
        expect(origSkill).toBeTruthy()
        expect(skill.summary.length).toBeGreaterThan(10)
        expect(skill.summary).not.toBe(origSkill?.summary)
      }
    }

    for (const step of SCENARIO) {
      const enTitle = localizeStepTitle(step.title, 'en')
      expect(enTitle).toBeTruthy()
      expect(enTitle).not.toBe(step.title)
      for (const change of step.changes) {
        if (change.note) {
          const enNote = localizeAgentNote(change.note, 'en')
          expect(enNote).toBeTruthy()
          expect(enNote).not.toBe(change.note)
        }
      }
    }
  })
})
