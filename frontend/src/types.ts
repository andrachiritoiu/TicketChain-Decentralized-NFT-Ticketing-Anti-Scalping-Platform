export type TicketColor = 'blue' | 'lilac' | 'green' | 'yellow' | 'peach'

export interface HistoryEntry {
  date: Date
  text: string
}

export interface Ticket {
  id: number
  owner: string
  eventId: number
  eventName: string
  category: string
  venue: string
  photo?: string
  color: TicketColor
  startsAt: Date
  endsAt: Date
  originalPrice: string
  nonce: number
  // Set only when the ticket is for sale on the marketplace
  listingPrice?: string
  // Set only after the check-in
  checkedInAt?: Date
  // True when the event was cancelled and the money was returned
  refunded: boolean
  history: HistoryEntry[]
}

export interface Wallet {
  address: string
  balance: string
  network: string
}
