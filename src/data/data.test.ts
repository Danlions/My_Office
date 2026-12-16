import { describe, expect, it } from 'vitest'
import { AGENTS } from './agents'
import { validateAgents } from '../domain/validate'

describe('data agen', () => {
  it('AGENTS valid', () => {
    expect(validateAgents(AGENTS)).toEqual([])
  })
  it('ada agen orchestrator', () => {
    expect(AGENTS.some((a) => a.id === 'orchestrator')).toBe(true)
  })
})
