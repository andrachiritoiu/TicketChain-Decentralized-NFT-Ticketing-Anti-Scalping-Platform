import { verifyTypedData, type TransactionResponse } from 'ethers'
import type { CheckIn, EntryCode } from '../types'
import { CHECK_IN_TYPES, createCheckInDomain } from '../utils/checkInMessage'
import { AppError, getErrorName, isReplaced } from '../utils/errors'
import { findEvents, getProvider, getTicketNft, requireTicketNftIsDeployed } from './contracts'
import { getEventDetails, isAuthorizedValidator, isEventActive } from './eventService'
import { getEventDate } from './ticketService'

const MAX_RECENT_CHECK_INS = 10

export type CheckInProblem =
  | 'notValidator'
  | 'noTicket'
  | 'wrongGate'
  | 'wrongEvent'
  | 'used'
  | 'invalidated'
  | 'notActive'
  | 'expired'
  | 'oldNonce'
  | 'notOwner'

// Finds the address that signed the code, or undefined for a broken signature
async function findSigner({ request, signature }: EntryCode): Promise<string | undefined> {
  const { chainId } = await getProvider().getNetwork()
  try {
    return verifyTypedData(createCheckInDomain(chainId), CHECK_IN_TYPES, request, signature)
  } catch {
    return undefined
  }
}

// Makes the same checks as validateTicket, in the same order, so the staff can see the reason
// The contract checks everything again and makes the final decision
export async function findProblem(code: EntryCode, validator: string): Promise<CheckInProblem | undefined> {
  const { request } = code
  await requireTicketNftIsDeployed()
  if (!(await isAuthorizedValidator(request.eventId, validator))) return 'notValidator'

  const ticketNft = getTicketNft()
  let ticket
  try {
    ticket = await ticketNft.getTicket(request.ticketId)
  } catch (error) {
    if (getErrorName(error) === 'TicketDoesNotExist') return 'noTicket'
    throw error
  }

  if (request.validator !== validator) return 'wrongGate'
  if (request.eventId !== ticket.eventId) return 'wrongEvent'
  if (ticket.used) return 'used'
  if (ticket.invalidated) return 'invalidated'

  const [isActive, block, nonce, owner, signer] = await Promise.all([
    isEventActive(request.eventId),
    getProvider().getBlock('latest'),
    ticketNft.getNonce(request.ticketId),
    ticketNft.ownerOf(request.ticketId),
    findSigner(code),
  ])
  if (!isActive) return 'notActive'
  if (block && BigInt(block.timestamp) > request.deadline) return 'expired'
  if (request.nonce !== nonce) return 'oldNonce'
  if (signer !== owner) return 'notOwner'
  return undefined
}

// Returns the estimated price of the check-in transaction, in wei
export async function estimateCheckInCost(code: EntryCode, validator: string): Promise<bigint> {
  const provider = getProvider()
  const [gas, { gasPrice }] = await Promise.all([
    getTicketNft().validateTicket.estimateGas(code.request, code.signature, { from: validator }),
    provider.getFeeData(),
  ])
  return gas * (gasPrice ?? 0n)
}

// Sends the check-in and returns only after the network confirmed it with success
// onSent = called when the transaction was approved in MetaMask, but is not confirmed yet
export async function sendCheckIn(code: EntryCode, validator: string, onSent: () => void): Promise<void> {
  const signer = await getProvider().getSigner(validator)
  const transaction = await getTicketNft(signer).validateTicket(code.request, code.signature)
  onSent()

  if (!(await isConfirmed(transaction, code, validator))) {
    throw new AppError('We could not confirm the check-in. Keep the attendee at the gate and scan the code again.')
  }
}

async function isConfirmed(transaction: TransactionResponse, code: EntryCode, validator: string): Promise<boolean> {
  try {
    const receipt = await transaction.wait()
    return receipt?.status === 1
  } catch (error) {
    // The staff can make the transaction faster in MetaMask, then its copy is confirmed
    return isReplaced(error) && isCheckedInBy(code, validator)
  }
}

async function isCheckedInBy(code: EntryCode, validator: string): Promise<boolean> {
  const ticketNft = getTicketNft()
  const filter = ticketNft.filters.TicketValidated(code.request.ticketId, validator)
  try {
    return (await findEvents(ticketNft, filter)).length > 0
  } catch {
    return false
  }
}

// Returns the last tickets checked in by this validator, the newest is first
export async function getRecentCheckIns(validator: string): Promise<CheckIn[]> {
  await requireTicketNftIsDeployed()
  const ticketNft = getTicketNft()
  const events = await findEvents(ticketNft, ticketNft.filters.TicketValidated(null, validator))

  return Promise.all(
    events
      .slice(-MAX_RECENT_CHECK_INS)
      .reverse()
      .map(async (event) => {
        const { ticketId } = event.args
        const { eventId } = await ticketNft.getTicket(ticketId)
        return {
          id: event.transactionHash,
          ticketId,
          eventName: (await getEventDetails(eventId)).name,
          date: await getEventDate(event),
        }
      }),
  )
}
