import { parseEther } from 'ethers'
import type { Ticket } from '../src/types'

// The tests use a fixed current date, so the results never change
export const NOW = new Date(2026, 11, 30, 21, 0)

// Creates an upcoming ticket, each test changes only what it needs
export function createTicket(changes: Partial<Ticket> = {}): Ticket {
  return {
    id: 7n,
    owner: '0x71C4a90E5b2D7f1836Cc04eB92A5d8F60b3E9A3e',
    eventId: 3n,
    eventName: 'Harbour Lights',
    category: 'VIP',
    venue: 'Old Port Hall, Constanța',
    color: 'lilac',
    startsAt: new Date(2027, 1, 13, 19, 30),
    endsAt: new Date(2027, 1, 13, 23, 30),
    originalPrice: parseEther('0.12'),
    nonce: 0n,
    used: false,
    invalidated: false,
    isEventActive: false,
    ...changes,
  }
}
