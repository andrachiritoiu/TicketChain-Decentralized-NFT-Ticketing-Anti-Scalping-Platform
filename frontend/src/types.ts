export type TicketColor = 'blue' | 'lilac' | 'green' | 'yellow' | 'peach'

export interface HistoryEntry {
  id: string
  date: Date
  text: string
}

// The public file of a ticket, usually kept on IPFS
export interface TicketMetadata {
  name: string
  description?: string
  image?: string
  category?: string
}

// What we know about an event, it will come from EventManager
export interface EventDetails {
  name: string
  venue: string
  photo?: string
  color: TicketColor
  startsAt: Date
  endsAt: Date
}

// All prices are in wei
export interface Ticket {
  id: bigint
  owner: string
  eventId: bigint
  eventName: string
  category: string
  venue: string
  photo?: string
  color: TicketColor
  startsAt: Date
  endsAt: Date
  originalPrice: bigint
  nonce: bigint
  used: boolean
  invalidated: boolean
  // The answer of EventManager, true while the check-in is open
  isEventActive: boolean
  // TODO: read it from the marketplace contract when it is ready
  listingPrice?: bigint
  // Set only after the check-in
  checkedInAt?: Date
  // Missing when the file could not be loaded or is not correct
  metadata?: TicketMetadata
}

// The message that the ticket owner signs, the same fields as in TicketNFT
export interface CheckInRequest {
  ticketId: bigint
  eventId: bigint
  nonce: bigint
  // In seconds, like the time of a block
  deadline: bigint
  // The wallet of the staff member who scans the ticket
  validator: string
}

// What the entry QR contains
export interface EntryCode {
  request: CheckInRequest
  signature: string
}

export interface CheckIn {
  id: string
  ticketId: bigint
  eventName: string
  date: Date
}

export interface Wallet {
  address: string
  // In wei, missing when the network does not answer
  balance?: bigint
}

export type WalletStatus =
  | 'loading'
  | 'notInstalled'
  | 'notConnected'
  | 'connecting'
  | 'rejected'
  | 'wrongNetwork'
  | 'connected'

export interface WalletState {
  status: WalletStatus
  // Set only when the status is "connected"
  wallet?: Wallet
  errorMessage?: string
}
