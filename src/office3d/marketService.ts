/** What customers and keeper of the minimarket share: the line at the till and the sale in progress. */
export class MarketService {
  /** Customers in line; the first one is at the till */
  readonly queue: string[] = []
  sale: 'none' | 'waiting' | 'serving' | 'paid' = 'none'
  /** Without a keeper on duty customers use the self-checkout */
  staffed = false
  private waited = 0

  join(agentId: string): void {
    if (!this.queue.includes(agentId)) this.queue.push(agentId)
  }

  leave(agentId: string): void {
    const index = this.queue.indexOf(agentId)
    if (index === -1) return
    this.queue.splice(index, 1)
    if (index === 0) this.sale = 'none'
  }

  /** Called while the first customer stands at the till. True once everything is paid. */
  waitForSale(dt: number): boolean {
    if (this.sale === 'none') {
      this.sale = 'waiting'
      this.waited = 0
    }
    this.waited += dt
    if (!this.staffed && this.waited > 5) this.sale = 'paid'
    return this.sale === 'paid'
  }
}
