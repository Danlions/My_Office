import type { Agent, ScenarioStep } from './types'

const SPEC_FILE_RE = /^agents\/[a-z0-9-]+\.md$/

export function validateAgents(agents: Agent[]): string[] {
  const errors: string[] = []
  const agentIds = new Set<string>()
  const summaries = new Map<string, string>()

  for (const agent of agents) {
    if (agentIds.has(agent.id)) errors.push(`id agen ganda: ${agent.id}`)
    agentIds.add(agent.id)

    if (agent.specFile !== undefined) {
      const spec = agent.specFile.trim()
      if (!spec || !SPEC_FILE_RE.test(spec)) {
        errors.push(`agen ${agent.id}: specFile tidak valid: ${agent.specFile}`)
      }
    }

    if (agent.graph.nodes.length === 0) {
      errors.push(`agen ${agent.id}: graf kosong`)
    }

    const nodeIds = new Set<string>()
    for (const node of agent.graph.nodes) {
      if (nodeIds.has(node.id)) errors.push(`agen ${agent.id}: id node ganda: ${node.id}`)
      nodeIds.add(node.id)
    }

    for (const edge of agent.graph.edges) {
      if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
        errors.push(`agen ${agent.id}: edge ${edge.from}→${edge.to} menunjuk node tak dikenal`)
      }
    }

    if (agent.skills) {
      const skillIds = new Set<string>()
      for (const skill of agent.skills) {
        const sid = skill.id.trim()
        if (!sid) {
          errors.push(`agen ${agent.id}: id skill kosong`)
          continue
        }
        if (skillIds.has(sid)) {
          errors.push(`agen ${agent.id}: id skill ganda: ${sid}`)
        } else {
          // Agents may share a skill, but then it has to be described the same way
          const known = summaries.get(sid)
          if (known !== undefined && known !== skill.summary) errors.push(`agen ${agent.id}: keterangan skill ${sid} berbeda dari agen lain`)
          summaries.set(sid, skill.summary)
        }
        skillIds.add(sid)
        if (!skill.name.trim() || !skill.source.trim() || !skill.summary.trim()) {
          errors.push(`agen ${agent.id}: metadata skill tidak lengkap: ${sid}`)
        }
      }
    }
  }

  return errors
}

export function validateScenario(steps: ScenarioStep[], agents: Agent[]): string[] {
  if (steps.length === 0) return ['skenario kosong']

  const errors: string[] = []
  const agentsById = new Map(agents.map((agent) => [agent.id, agent]))
  const stepIds = new Set<string>()

  for (const step of steps) {
    if (stepIds.has(step.id)) errors.push(`id langkah ganda: ${step.id}`)
    stepIds.add(step.id)

    if (step.waitForApproval) {
      if (step.durationMs !== 0) {
        errors.push(`langkah ${step.id}: durationMs harus 0 untuk langkah approval`)
      }
    } else if (!(step.durationMs > 0)) {
      errors.push(`langkah ${step.id}: durationMs harus > 0`)
    }

    for (const change of step.changes) {
      const agent = agentsById.get(change.agentId)
      if (!agent) {
        errors.push(`langkah ${step.id}: agen tak dikenal: ${change.agentId}`)
        continue
      }
      const nodeIds = new Set(agent.graph.nodes.map((node) => node.id))
      for (const nodeId of change.activeNodeIds) {
        if (!nodeIds.has(nodeId)) {
          errors.push(`langkah ${step.id}: node tak dikenal: ${nodeId} (agen ${change.agentId})`)
        }
      }
    }
  }

  return errors
}
