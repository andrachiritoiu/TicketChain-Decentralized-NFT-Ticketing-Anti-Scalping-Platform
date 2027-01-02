import type { CheckInRequest, EntryCode, Ticket } from '../types'
import { CHECK_IN_TYPES, createCheckInDomain } from '../utils/checkInMessage'
import { AppError } from '../utils/errors'
import { findEvents, getProvider, getTicketNft } from './contracts'

// How long an entry code can be used, in seconds
export const CODE_LIFETIME = 120

const CHECK_IN_SEARCH_INTERVAL = 4000
// More than enough blocks for the time between two searches
const BLOCKS_TO_SEARCH = 100

// Asks the ticket owner to sign the check-in request, this is free
// validator = the gate address, the code works only there
export async function signEntryCode(ticket: Ticket, validator: string): Promise<EntryCode> {
  const provider = getProvider()
  const [nonce, block, { chainId }] = await Promise.all([
    getTicketNft().getNonce(ticket.id),
    provider.getBlock('latest'),
    provider.getNetwork(),
  ])

  const deadline = (block?.timestamp ?? 0) + CODE_LIFETIME
  if (deadline <= Date.now() / 1000) {
    throw new AppError('The network has no new blocks, so the code would already be expired. Try again in a moment.')
  }

  const request: CheckInRequest = {
    ticketId: ticket.id,
    eventId: ticket.eventId,
    nonce,
    deadline: BigInt(deadline),
    validator,
  }
  const signer = await provider.getSigner(ticket.owner)
  const signature = await signer.signTypedData(createCheckInDomain(chainId), CHECK_IN_TYPES, request)
  return { request, signature }
}

// Calls the function once, when TicketValidated is emitted for this ticket
// Returns a function that stops the search
export function onTicketValidated(ticketId: bigint, listener: () => void): () => void {
  const timer = setInterval(async () => {
    try {
      const ticketNft = getTicketNft()
      const checkIns = await findEvents(ticketNft, ticketNft.filters.TicketValidated(ticketId), BLOCKS_TO_SEARCH)
      if (checkIns.length === 0) return
      clearInterval(timer)
      listener()
    } catch {
      // The next search can work, so a failed one is ignored
    }
  }, CHECK_IN_SEARCH_INTERVAL)

  return () => clearInterval(timer)
}
