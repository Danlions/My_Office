import type { Agent, ScenarioStep } from './types'

export function validateAgents(agents: Agent[]): string[] {
  const errors: string[] = []
  const agentIds = new Set<string>()

  for (const agent of agents) {
    if (agentIds.has(agent.id)) errors.push(`id agen ganda: ${agent.id}`)
    agentIds.add(agent.id)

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
