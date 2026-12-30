import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { AGENT_RADIUS, SECURITY_CHAIR, floorOf } from '../data/officeLayout'
import { AgentNavigationSystem, findIntersectingObstacle } from './agentNavigation'
import { Cleaner } from './cleaner'
import { SecurityGuard } from './guard'

const DT = 1 / 30

/** What a member of staff did, by walking through `minutes` of office life */
function live(minutes: number) {
  const nav = new AgentNavigationSystem(AGENTS.map((a) => a.id), { idleLife: true, seed: 5 })
  const guard = new SecurityGuard(nav)
  const cleaner = new Cleaner(nav)
  const jobs = { guard: new Set<string>(), cleaner: new Set<string>() }
  let sips = 0
  let guardInChair = 0
  const steps = (minutes * 60) / DT
  for (let i = 0; i < steps; i += 1) {
    guard.step(DT)
    cleaner.step(DT)
    nav.step(DT)
    for (const [name, staff] of [['guard', guard], ['cleaner', cleaner]] as const) {
      const { motion, working } = staff
      if (!working) continue
      const task = (staff as unknown as { chore: { task: string } }).chore.task
      jobs[name].add(`${floorOf(motion.x)} ${task}`)
      if (motion.dock === 'none') expect(findIntersectingObstacle(motion.x, motion.z, AGENT_RADIUS - 0.03), `${name} ${task}`).toBeFalsy()
    }
    if (guard.drinking) sips += DT
    if (guard.working && Math.hypot(guard.motion.x - SECURITY_CHAIR.x, guard.motion.z - SECURITY_CHAIR.z) < 0.4) guardInChair += DT
  }
  return { jobs, sips, share: guardInChair / (minutes * 60) }
}

describe('satpam dan cleaning service', () => {
  it('satpam lebih banyak di mejanya sambil ngopi, dan petugas kebersihan bekerja di kedua lantai', () => {
    const { jobs, sips, share } = live(12)
    expect([...jobs.guard].sort()).toEqual(['0 coffee', '0 log', '0 look', '0 phone', '0 radio', '0 stretch', '0 watch'])
    expect(share).toBeGreaterThan(0.45)
    expect(sips).toBeGreaterThan(30)
    for (const job of ['1 mop', '0 mop', '1 wipe', '0 wipe', '1 rinse', '1 rest']) expect(jobs.cleaner, job).toContain(job)
  }, 180_000)
})
