import { expect, it } from 'vitest'
import type { AgentStatus } from '../domain/types'
import { placeLabels } from './labelPlacement'

const item = (agentId: string, status: AgentStatus, y: number, x = 100) => ({ agentId, status, x, y, visible: true, nameLength: 8 })

it('agen yang sibuk atau menunggu approval tidak pernah disembunyikan oleh agen santai', () => {
  const [idle, working, waiting, away] = placeLabels([
    item('santai', 'off', 200),
    item('kerja', 'working', 205),
    item('tunggu', 'waiting_approval', 210),
    { ...item('luar', 'error', 200), visible: false },
  ])
  expect(waiting).toMatchObject({ visible: true, y: 210 })
  expect(working!.visible).toBe(true)
  expect(Math.abs(working!.y - 210)).toBeGreaterThanOrEqual(54)
  expect(idle!.visible).toBe(false)
  expect(away!.visible).toBe(false)
})

it('label yang berjauhan tetap di tempatnya', () => {
  const items = [item('a', 'off', 100, 0), item('b', 'working', 100, 400)]
  expect(placeLabels(items)).toEqual(items)
})
