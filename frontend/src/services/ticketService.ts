import type { EventLog } from 'ethers'
import type { HistoryEntry, Ticket } from '../types'
import { getErrorName } from '../utils/errors'
import { formatEth, shortAddress } from '../utils/format'
import { findEvents, getTicketNft, requireTicketNftIsDeployed } from './contracts'
import { getEventDetails, isEventActive } from './eventService'
import { getMetadata } from './metadataService'

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

// TicketNFT has no list of tickets for an owner, so we look for the tickets the wallet received
async function findTicketIds(owner: string): Promise<bigint[]> {
  const ticketNft = getTicketNft()
  const received = await findEvents(ticketNft, ticketNft.filters.Transfer(null, owner))

  // The same ticket can be received twice, a Set keeps it only once
  const ticketIds = [...new Set(received.map((event) => event.args.tokenId as bigint))]

  // A received ticket could be sold later, so we ask who owns it now
  const owners = await Promise.all(ticketIds.map((ticketId) => ticketNft.ownerOf(ticketId)))
  return ticketIds.filter((_, index) => owners[index] === owner)
}

export async function getEventDate(event: EventLog): Promise<Date> {
  const block = await event.getBlock()
  return new Date(block.timestamp * 1000)
}

async function findCheckInDate(ticketId: bigint): Promise<Date | undefined> {
  const ticketNft = getTicketNft()
  const [checkIn] = await findEvents(ticketNft, ticketNft.filters.TicketValidated(ticketId))
  return checkIn && getEventDate(checkIn)
}

async function readTicket(ticketId: bigint): Promise<Ticket> {
  const ticketNft = getTicketNft()
  const [data, nonce, tokenUri, owner] = await Promise.all([
    ticketNft.getTicket(ticketId),
    ticketNft.getNonce(ticketId),
    ticketNft.tokenURI(ticketId),
    ticketNft.ownerOf(ticketId),
  ])
  const [event, isActive, metadata, checkedInAt] = await Promise.all([
    getEventDetails(data.eventId),
    isEventActive(data.eventId),
    getMetadata(tokenUri),
    data.used ? findCheckInDate(ticketId) : undefined,
  ])

  return {
    id: ticketId,
    owner,
    eventId: data.eventId,
    eventName: event.name,
    category: metadata?.category ?? `Category ${data.categoryId}`,
    venue: event.venue,
    photo: event.photo ?? metadata?.image,
    color: event.color,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    originalPrice: data.originalPrice,
    nonce,
    used: data.used,
    invalidated: data.invalidated,
    isEventActive: isActive,
    checkedInAt,
    metadata,
  }
}

export async function getTickets(owner: string): Promise<Ticket[]> {
  await requireTicketNftIsDeployed()
  const ticketIds = await findTicketIds(owner)
  return Promise.all(ticketIds.map(readTicket))
}

// Returns undefined when the ticket does not exist
export async function getTicket(ticketId: bigint): Promise<Ticket | undefined> {
  await requireTicketNftIsDeployed()
  try {
    return await readTicket(ticketId)
  } catch (error) {
    const errorName = getErrorName(error)
    if (errorName === 'TicketDoesNotExist' || errorName === 'ERC721NonexistentToken') return undefined
    throw error
  }
}

// Returns what happened to a ticket, the oldest event is first
// wallet = the connected address, shown as "you"
export async function getTicketHistory(ticket: Ticket, wallet: string): Promise<HistoryEntry[]> {
  const ticketNft = getTicketNft()
  const { filters } = ticketNft
  const events = await Promise.all([
    findEvents(ticketNft, filters.TicketMinted(ticket.id)),
    findEvents(ticketNft, filters.Transfer(null, null, ticket.id)),
    findEvents(ticketNft, filters.TicketValidated(ticket.id)),
    findEvents(ticketNft, filters.TicketInvalidated(ticket.id)),
  ])

  const sorted = events
    .flat()
    // A mint is also a transfer from the zero address, and TicketMinted already shows it
    .filter((event) => event.eventName !== 'Transfer' || event.args.from !== ZERO_ADDRESS)
    .sort((a, b) => a.blockNumber - b.blockNumber || a.index - b.index)

  return Promise.all(
    sorted.map(async (event) => ({
      id: `${event.transactionHash}-${event.index}`,
      date: await getEventDate(event),
      text: describeEvent(event, ticket, wallet),
    })),
  )
}

function describeEvent(event: EventLog, ticket: Ticket, wallet: string): string {
  const nameOf = (address: string) => (address === wallet ? 'you' : shortAddress(address))

  switch (event.eventName) {
    case 'TicketMinted':
      return `Created for ${nameOf(event.args.owner)}, original price ${formatEth(ticket.originalPrice)}`
    case 'Transfer':
      return `Resold by ${nameOf(event.args.from)} to ${nameOf(event.args.to)}`
    case 'TicketValidated':
      return 'Checked in at the entrance'
    default:
      return 'Cancelled, it can no longer be used'
  }
}
