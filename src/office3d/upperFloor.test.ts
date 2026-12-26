import { describe, expect, it } from 'vitest'
import { AGENTS } from '../data/agents'
import { AGENT_RADIUS, LIFT_LOBBY, MIN_AGENT_SEPARATION, UPPER_OFFSET, floorOf } from '../data/officeLayout'
import {
  BEDS,
  FLOOR_OBSTACLES,
  LIFT_WAITING_SPOTS,
  MARKET_QUEUE_SPOTS,
  MENS_TOILET,
  MINIMARKET,
  TOILET_ENTRANCES,
  UPPER_DOORS,
  UPPER_OBSTACLES,
  UPPER_SPOTS,
  WOMENS_TOILET,
  liftFront,
} from '../data/upperFloor'
import { AgentNavigationSystem, buildAgentPath, findIntersectingObstacle } from './agentNavigation'
import { Shopkeeper } from './shopkeeper'

const IDS = AGENTS.map((a) => a.id)

describe('denah lantai 2', () => {
  it('setiap agen punya satu ranjang', () => {
    expect(BEDS.map((bed) => bed.agentId).sort()).toEqual([...IDS].sort())
    expect(new Set(BEDS.map((bed) => bed.wing)).size).toBe(2)
  })

  it('minimarket tepat di samping lobi lift dan toilet pria serta wanita terpisah', () => {
    expect(MINIMARKET.minX).toBe(LIFT_LOBBY.maxX)
    expect(MENS_TOILET.maxX).toBeLessThanOrEqual(WOMENS_TOILET.minX)
  })

  it('setiap tempat di lantai 2 bisa dicapai dari lift tanpa menembus perabot', () => {
    for (const s of UPPER_SPOTS) {
      const floor = s.approach ?? s
      const hit = findIntersectingObstacle(floor.x, floor.z, AGENT_RADIUS, FLOOR_OBSTACLES[1])
      expect(hit, `${s.id} terhalang ${hit?.id}`).toBeNull()
      expect(buildAgentPath(liftFront(0, 1), floor).at(-1), s.id).toEqual({ x: floor.x, z: floor.z })
    }
  })

  it('toilet tanpa pintu masuk: portal selebar 2 meter, isinya tertutup dinding penyekat', () => {
    expect(UPPER_DOORS.some((door) => door.id.includes('toilet'))).toBe(false)
    for (const { from, to, screen, wing } of TOILET_ENTRANCES) {
      expect(to - from).toBeGreaterThanOrEqual(2)
      const room = wing === 'men' ? MENS_TOILET : WOMENS_TOILET
      const middle = (from + to) / 2
      expect(findIntersectingObstacle(middle, -5, AGENT_RADIUS, UPPER_OBSTACLES)).toBeNull()
      // Straight in from the corridor nobody sees the cubicles
      for (const x of [from, middle, to]) expect(x > screen.from && x < screen.to).toBe(true)
      expect(screen.z).toBeGreaterThan(room.minZ + 3)
    }
  })

  it('pintu, tempat tunggu lift, dan antrean kasir bebas halangan', () => {
    for (const door of UPPER_DOORS) {
      const middle = (door.from + door.to) / 2
      const p = door.wall === 'x' ? { x: middle, z: door.line } : { x: door.line, z: middle }
      expect(findIntersectingObstacle(p.x, p.z, AGENT_RADIUS, UPPER_OBSTACLES), door.id).toBeNull()
    }
    for (const line of [LIFT_WAITING_SPOTS[0], LIFT_WAITING_SPOTS[1], MARKET_QUEUE_SPOTS]) {
      line.forEach((p, i) => {
        expect(findIntersectingObstacle(p.x, p.z, AGENT_RADIUS, FLOOR_OBSTACLES[floorOf(p.x)])).toBeNull()
        for (const q of line.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(MIN_AGENT_SEPARATION)
      })
    }
  })
})

describe('lift', () => {
  it('mengantar agen ke asrama lalu kembali ke meja, naik hanya di dalam kabin', () => {
    const nav = new AgentNavigationSystem(IDS)
    const id = IDS[2]!
    const agent = nav.getAgent(id)!
    nav.setAgentStatus(id, 'off')
    const bed = UPPER_SPOTS.find((s) => s.activity === 'sleep')!
    let rode = false
    const run = (until: () => boolean): number => {
      let last = floorOf(agent.x)
      for (let t = 0; t < 120; t += 1 / 60) {
        nav.step(1 / 60)
        const floor = floorOf(agent.x)
        const between = agent.y > 0.05 && agent.y < 3.8
        if (floor !== last || between) {
          rode = true
          expect(nav.lifts.inCab(agent)).toBe(true)
        }
        last = floor
        if (until()) return t
      }
      throw new Error(`tidak sampai: ${agent.x.toFixed(1)}, ${agent.z.toFixed(1)}`)
    }
    nav.stroll(id, { ...bed, seated: true }, 'sleep')
    run(() => agent.arrived)
    expect(rode).toBe(true)
    expect(agent.x).toBeGreaterThan(UPPER_OFFSET / 2)
    expect(agent.x).toBeCloseTo(bed.x, 1)

    rode = false
    nav.setAgentStatus(id, 'working')
    run(() => agent.arrived)
    expect(rode).toBe(true)
    expect(floorOf(agent.x)).toBe(0)
    const desk = nav.deskTarget(id)
    expect(Math.hypot(agent.x - desk.x, agent.z - desk.z)).toBeLessThan(0.15)
  })

  it('melayani semua agen yang naik bersamaan', () => {
    const nav = new AgentNavigationSystem(IDS)
    const beds = UPPER_SPOTS.filter((s) => s.activity === 'sleep')
    IDS.forEach((id, i) => {
      nav.setAgentStatus(id, 'off')
      nav.stroll(id, { ...beds[i]!, seated: true }, 'sleep')
    })
    let t = 0
    while (!nav.getAllAgents().every((a) => a.arrived) && t < 300) {
      nav.step(1 / 60)
      t += 1 / 60
      for (const car of nav.lifts.cars) expect(car.slots.filter(Boolean).length).toBeLessThanOrEqual(4)
    }
    expect(t).toBeLessThan(300)
    expect(nav.getAllAgents().every((a) => floorOf(a.x) === 1)).toBe(true)
  }, 60000)
})

describe('minimarket', () => {
  it('penjaga melayani pembeli pertama di kasir dan tetap di balik meja', () => {
    const nav = new AgentNavigationSystem(IDS)
    const keeper = new Shopkeeper(nav)
    nav.market.join('pembeli')
    let paid = false
    for (let t = 0; t < 40 && !paid; t += 1 / 30) {
      nav.step(1 / 30)
      keeper.update(t, 1 / 30, false)
      paid = nav.market.waitForSale(1 / 30)
      expect(keeper.position.z).toBeLessThan(-7.4)
    }
    expect(paid).toBe(true)
    nav.market.leave('pembeli')
    expect(nav.market.sale).toBe('none')
  })

  it('tanpa penjaga pembeli memakai kasir mandiri', () => {
    const { market } = new AgentNavigationSystem(IDS)
    market.join('pembeli')
    let seconds = 0
    while (!market.waitForSale(0.1) && seconds < 20) seconds += 0.1
    expect(seconds).toBeLessThan(6)
  })
})
