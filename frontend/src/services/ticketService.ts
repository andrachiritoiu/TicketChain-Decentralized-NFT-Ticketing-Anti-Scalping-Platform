import { sampleTickets } from '../data/sampleData'
import type { Ticket } from '../types'

// These functions return promises because contract calls will do the same

export async function getTickets(owner: string): Promise<Ticket[]> {
  return sampleTickets.filter((ticket) => ticket.owner === owner)
}

export async function getTicket(ticketId: number): Promise<Ticket | undefined> {
  return sampleTickets.find((ticket) => ticket.id === ticketId)
}
