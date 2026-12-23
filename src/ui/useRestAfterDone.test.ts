// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { AgentState, AgentStatus } from '../domain/types'
import { DONE_REST_MS, useRestAfterDone } from './useRestAfterDone'

const states = (status: AgentStatus): Record<string, AgentState> => ({ a: { status, activeNodeIds: [] }, b: { status: 'working', activeNodeIds: [] } })

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

it('agen yang selesai menjadi santai setelah peregangan dan siap menerima tugas berikutnya', () => {
  const { result, rerender } = renderHook(({ s }) => useRestAfterDone(s), { initialProps: { s: states('done') } })
  expect(result.current.a!.status).toBe('done')
  act(() => void vi.advanceTimersByTime(DONE_REST_MS - 1))
  // A new snapshot with the same status does not start the wait again
  rerender({ s: states('done') })
  expect(result.current.a!.status).toBe('done')
  act(() => void vi.advanceTimersByTime(1))
  expect(result.current.a!.status).toBe('off')
  expect(result.current.b!.status).toBe('working')

  rerender({ s: states('working') })
  expect(result.current.a!.status).toBe('working')
  rerender({ s: states('done') })
  expect(result.current.a!.status).toBe('done')
  act(() => void vi.advanceTimersByTime(DONE_REST_MS))
  expect(result.current.a!.status).toBe('off')
})
