import type { TicketColor } from '../types'

// Tailwind finds only full class names, so they are written here
export const TICKET_BACKGROUNDS: Record<TicketColor, string> = {
  blue: 'bg-ticket-blue',
  lilac: 'bg-ticket-lilac',
  green: 'bg-ticket-green',
  yellow: 'bg-ticket-yellow',
  peach: 'bg-ticket-peach',
}
