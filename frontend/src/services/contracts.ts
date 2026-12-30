import { BrowserProvider, Contract, isAddress, type DeferredTopicFilter, type EventLog } from 'ethers'
import { deploymentBlock, eventManagerAddress, network, ticketNftAddress } from '../config'
import { eventManagerAbi, ticketNftAbi } from '../contracts/abis'
import { AppError } from '../utils/errors'

// Public RPC providers refuse to search too many blocks at once
export const BLOCKS_PER_SEARCH = 5000

// All the reads go through MetaMask
function getProvider(): BrowserProvider {
  if (!window.ethereum) {
    throw new AppError('MetaMask was not found.')
  }
  return new BrowserProvider(window.ethereum)
}

function getContract(name: string, address: string, abi: object[]): Contract {
  if (!isAddress(address)) {
    throw new AppError(`The ${name} address is missing or wrong. Check the .env file.`)
  }
  return new Contract(address, abi, getProvider())
}

export function getTicketNft(): Contract {
  return getContract('TicketNFT', ticketNftAddress, ticketNftAbi)
}

export function getEventManager(): Contract {
  return getContract('EventManager', eventManagerAddress, eventManagerAbi)
}

// Without this check, a wrong address would look like an empty wallet
export async function requireTicketNftIsDeployed(): Promise<void> {
  const code = await getTicketNft().getDeployedCode()
  if (code === null) {
    throw new AppError(`TicketNFT was not found on ${network.name}. Check the address in the .env file.`)
  }
}

// Finds the events of TicketNFT, from its deployment until now
export async function findEvents(ticketNft: Contract, filter: DeferredTopicFilter): Promise<EventLog[]> {
  const latestBlock = await getProvider().getBlockNumber()
  const events: EventLog[] = []

  for (let from = deploymentBlock; from <= latestBlock; from += BLOCKS_PER_SEARCH) {
    const to = Math.min(from + BLOCKS_PER_SEARCH - 1, latestBlock)
    const found = await ticketNft.queryFilter(filter, from, to)
    events.push(...(found as EventLog[]))
  }

  return events
}
