import { getAddress, isAddress, MaxUint256 } from 'ethers'
import type { EntryCode } from '../types'

// The text inside the entry QR

const VERSION = 1
// A correct code has about 370 characters
export const MAX_CODE_LENGTH = 1000

// JSON has no bigint, so the numbers are sent as text
export function encodeEntryCode({ request, signature }: EntryCode): string {
  return JSON.stringify({
    v: VERSION,
    request: {
      ticketId: request.ticketId.toString(),
      eventId: request.eventId.toString(),
      nonce: request.nonce.toString(),
      deadline: request.deadline.toString(),
      validator: request.validator,
    },
    signature,
  })
}

function parseUint256(value: unknown): bigint {
  if (typeof value !== 'string' || !/^\d{1,78}$/.test(value)) throw new Error('Not a number')
  const number = BigInt(value)
  if (number > MaxUint256) throw new Error('Too large')
  return number
}

function parseAddress(value: unknown): string {
  if (!isAddress(value)) throw new Error('Not an address')
  return getAddress(value)
}

function parseSignature(value: unknown): string {
  // 65 bytes written as hex
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{130}$/.test(value)) throw new Error('Not a signature')
  return value
}

// Anyone can show any QR to the scanner, so every field is checked
// Returns undefined when the text is not a correct entry code
export function decodeEntryCode(text: string): EntryCode | undefined {
  if (text.length > MAX_CODE_LENGTH) return undefined

  try {
    const { v, request, signature } = JSON.parse(text)
    if (v !== VERSION) return undefined

    return {
      request: {
        ticketId: parseUint256(request.ticketId),
        eventId: parseUint256(request.eventId),
        nonce: parseUint256(request.nonce),
        deadline: parseUint256(request.deadline),
        validator: parseAddress(request.validator),
      },
      signature: parseSignature(signature),
    }
  } catch {
    return undefined
  }
}
