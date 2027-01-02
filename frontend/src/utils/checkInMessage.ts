import type { TypedDataDomain } from 'ethers'
import { ticketNftAddress } from '../config'

// The EIP-712 description of the message, it must be the same as in TicketNFT

export const CHECK_IN_TYPES = {
  CheckInRequest: [
    { name: 'ticketId', type: 'uint256' },
    { name: 'eventId', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
    { name: 'validator', type: 'address' },
  ],
}

// The domain makes a signature useless on another network or for another contract
export function createCheckInDomain(chainId: bigint): TypedDataDomain {
  return { name: 'TicketChain', version: '1', chainId, verifyingContract: ticketNftAddress }
}
