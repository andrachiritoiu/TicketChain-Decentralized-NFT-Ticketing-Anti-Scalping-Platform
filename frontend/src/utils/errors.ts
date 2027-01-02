import { Interface, isError } from 'ethers'
import { ticketNftAbi } from '../contracts/abis'

const ticketNft = new Interface(ticketNftAbi)

// An error with a message that we wrote for the user
export class AppError extends Error {}

// The codes used by MetaMask
const REJECTED_BY_USER = 4001
const REQUEST_ALREADY_OPEN = -32002

// The errors of TicketNFT in simple words
const CONTRACT_MESSAGES: Record<string, string> = {
  TicketDoesNotExist: 'This ticket does not exist.',
  ERC721NonexistentToken: 'This ticket does not exist.',
  TransferNotAllowed: 'Tickets can only be sold on the marketplace.',
  ResaleNotAllowed: 'This event does not allow resale.',
  TicketAlreadyUsed: 'This ticket was already used.',
  TicketAlreadyInvalidated: 'This ticket was cancelled.',
  EventNotActive: 'Check-in is not open for this event.',
  CallerIsNotValidator: 'This wallet is not allowed to scan tickets.',
  WrongValidator: 'This entry code was made for another scanner.',
  WrongEvent: 'This ticket is for another event.',
  RequestExpired: 'This entry code has expired.',
  WrongNonce: 'This entry code is no longer valid.',
  InvalidSignature: 'This entry code was not signed by the ticket owner.',
}

export function getErrorCode(error: unknown): unknown {
  return (error as { code?: unknown } | null)?.code
}

// The name of the contract error, for example TicketDoesNotExist
export function getErrorName(error: unknown): string | undefined {
  if (!isError(error, 'CALL_EXCEPTION')) return undefined
  if (error.revert) return error.revert.name
  // For a transaction ethers gives only the raw data of the error
  return error.data ? ticketNft.parseError(error.data)?.name : undefined
}

export function isRejectedByUser(error: unknown): boolean {
  return getErrorCode(error) === REJECTED_BY_USER || isError(error, 'ACTION_REJECTED')
}

// The staff sent another transaction in its place, or cancelled it
export function isReplaced(error: unknown): boolean {
  return isError(error, 'TRANSACTION_REPLACED')
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message
  if (isRejectedByUser(error)) return 'You rejected the request in MetaMask.'
  if (getErrorCode(error) === REQUEST_ALREADY_OPEN) {
    return 'MetaMask is already waiting for your answer. Open it from the browser toolbar.'
  }
  // An address without a contract gives an empty answer
  if (isError(error, 'BAD_DATA')) return 'The contract did not answer. Check the addresses in the .env file.'

  const errorName = getErrorName(error)
  if (errorName && errorName in CONTRACT_MESSAGES) return CONTRACT_MESSAGES[errorName]

  return 'We could not read the blockchain. Check your connection and try again.'
}
