import type { Agent } from './types'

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
