import { describe, expect, it } from 'vitest'
import { AGENTS } from './agents'
import { SCENARIO } from './scenario'
import { validateAgents, validateScenario } from '../domain/validate'

describe('data agen', () => {
  it('AGENTS valid', () => {
    expect(validateAgents(AGENTS)).toEqual([])
  })
  it('ada agen orchestrator', () => {
    expect(AGENTS.some((a) => a.id === 'orchestrator')).toBe(true)
  })
  it('SCENARIO valid untuk AGENTS', () => {
    expect(validateScenario(SCENARIO, AGENTS)).toEqual([])
  })
})
