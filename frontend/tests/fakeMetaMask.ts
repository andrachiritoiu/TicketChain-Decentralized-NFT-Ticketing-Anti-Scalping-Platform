import { AbiCoder, Interface, toQuantity, ZeroAddress, zeroPadValue } from 'ethers'
import { eventManagerAbi, ticketNftAbi } from '../src/contracts/abis'

export const WALLET = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
export const OTHER_WALLET = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'

const TICKET_NFT = '0x1111111111111111111111111111111111111111'
const ticketNft = new Interface(ticketNftAbi)
const eventManager = new Interface(eventManagerAbi)

// A block hash here is only the block number plus this value
const HASH_START = 0x1000

interface FakeTicket {
  eventId: bigint
  used: boolean
  invalidated: boolean
  owner: string
  nonce: bigint
}

interface FakeLog {
  blockNumber: number
  topics: string[]
  data: string
}

// Works like MetaMask connected to a very small blockchain, but nothing leaves the test
export class FakeMetaMask {
  isMetaMask = true
  chainId = 31337
  // The accounts that the user already allowed
  accounts: string[] = []
  // What the user does when MetaMask asks for the connection
  answer: 'approve' | 'reject' | 'wait' = 'approve'
  isOffline = false
  isContractDeployed = true
  activeEventIds: bigint[] = []
  latestBlock = 1
  searchedRanges: [number, number][] = []

  private tickets = new Map<bigint, FakeTicket>()
  private logs: FakeLog[] = []
  private listeners: Record<string, (() => void)[]> = {}

  on(eventName: string, listener: () => void) {
    this.listeners[eventName] = [...(this.listeners[eventName] ?? []), listener]
  }

  removeListener(eventName: string, listener: () => void) {
    this.listeners[eventName] = (this.listeners[eventName] ?? []).filter((saved) => saved !== listener)
  }

  changeAccounts(accounts: string[]) {
    this.accounts = accounts
    this.listeners.accountsChanged?.forEach((listener) => listener())
  }

  changeNetwork(chainId: number) {
    this.chainId = chainId
    this.listeners.chainChanged?.forEach((listener) => listener())
  }

  mint(ticketId: bigint, owner: string, eventId = 3n) {
    this.tickets.set(ticketId, { eventId, owner, used: false, invalidated: false, nonce: 0n })
    this.addLog('TicketMinted', [ticketId, eventId, owner])
    this.addLog('Transfer', [ZeroAddress, owner, ticketId])
  }

  resell(ticketId: bigint, buyer: string) {
    const ticket = this.tickets.get(ticketId)!
    this.addLog('Transfer', [ticket.owner, buyer, ticketId])
    ticket.owner = buyer
    ticket.nonce++
  }

  checkIn(ticketId: bigint) {
    this.tickets.get(ticketId)!.used = true
    this.addLog('TicketValidated', [ticketId, OTHER_WALLET])
  }

  invalidate(ticketId: bigint) {
    this.tickets.get(ticketId)!.invalidated = true
    this.addLog('TicketInvalidated', [ticketId])
  }

  async request({ method, params = [] }: { method: string; params?: unknown[] }): Promise<unknown> {
    switch (method) {
      case 'eth_accounts':
        return this.accounts
      case 'eth_requestAccounts':
        return this.requestAccounts()
      case 'eth_chainId':
        return toQuantity(this.chainId)
      case 'wallet_switchEthereumChain':
        this.changeNetwork(Number((params[0] as { chainId: string }).chainId))
        return null
    }

    if (this.isOffline) throw { code: -32603, message: 'Failed to fetch' }

    switch (method) {
      case 'eth_getBalance':
        return toQuantity(1_500_000_000_000_000_000n)
      case 'eth_blockNumber':
        return toQuantity(this.latestBlock)
      case 'eth_getCode':
        return this.isContractDeployed ? '0x60' : '0x'
      case 'eth_getLogs':
        return this.findLogs(params[0] as LogFilter)
      case 'eth_getBlockByNumber':
        return this.createBlock(Number(params[0]))
      case 'eth_getBlockByHash':
        return this.createBlock(Number(params[0]) - HASH_START)
      case 'eth_call':
        return this.call(params[0] as { to: string; data: string })
      default:
        throw new Error(`The fake MetaMask does not know ${method}`)
    }
  }

  private async requestAccounts(): Promise<string[]> {
    if (this.answer === 'wait') return new Promise(() => {})
    if (this.answer === 'reject') throw { code: 4001, message: 'User rejected the request.' }
    this.accounts = this.accounts.length > 0 ? this.accounts : [WALLET.toLowerCase()]
    return this.accounts
  }

  private addLog(eventName: string, values: unknown[]) {
    this.latestBlock++
    const { topics, data } = ticketNft.encodeEventLog(eventName, values)
    this.logs.push({ blockNumber: this.latestBlock, topics, data })
  }

  private findLogs({ fromBlock, toBlock, topics }: LogFilter) {
    this.searchedRanges.push([Number(fromBlock), Number(toBlock)])
    return this.logs
      .filter((log) => log.blockNumber >= Number(fromBlock) && log.blockNumber <= Number(toBlock))
      .filter((log) => topics.every((topic, index) => topic === null || topic === log.topics[index]))
      .map((log) => ({
        address: TICKET_NFT,
        topics: log.topics,
        data: log.data,
        blockNumber: toQuantity(log.blockNumber),
        blockHash: createHash(log.blockNumber),
        transactionHash: createHash(log.blockNumber),
        transactionIndex: '0x0',
        logIndex: '0x0',
        removed: false,
      }))
  }

  private createBlock(blockNumber: number) {
    return {
      number: toQuantity(blockNumber),
      hash: createHash(blockNumber),
      parentHash: createHash(blockNumber - 1),
      timestamp: toQuantity(Date.UTC(2026, 11, 1, 12) / 1000 + blockNumber),
      nonce: '0x0000000000000000',
      difficulty: '0x0',
      gasLimit: '0x0',
      gasUsed: '0x0',
      miner: ZeroAddress,
      extraData: '0x',
      transactions: [],
    }
  }

  private call({ to, data }: { to: string; data: string }): string {
    if (to.toLowerCase() !== TICKET_NFT) {
      const [eventId] = eventManager.decodeFunctionData('isEventActive', data)
      return AbiCoder.defaultAbiCoder().encode(['bool'], [this.activeEventIds.includes(eventId)])
    }

    const { name, args } = ticketNft.parseTransaction({ data })!
    const ticket = this.tickets.get(args[0])
    if (!ticket) {
      const revertData = ticketNft.encodeErrorResult('TicketDoesNotExist', [args[0]])
      throw { code: 3, message: 'execution reverted', data: revertData }
    }

    const results: Record<string, unknown> = {
      ownerOf: ticket.owner,
      tokenURI: 'ipfs://TicketFile',
      getNonce: ticket.nonce,
      getTicket: [ticket.eventId, 1n, 120_000_000_000_000_000n, ticket.used, ticket.invalidated],
    }
    return ticketNft.encodeFunctionResult(name, [results[name]])
  }
}

interface LogFilter {
  fromBlock: string
  toBlock: string
  topics: (string | null)[]
}

function createHash(value: number): string {
  return zeroPadValue(toQuantity(value + HASH_START), 32)
}

export function installFakeMetaMask(): FakeMetaMask {
  const metaMask = new FakeMetaMask()
  window.ethereum = metaMask
  return metaMask
}
