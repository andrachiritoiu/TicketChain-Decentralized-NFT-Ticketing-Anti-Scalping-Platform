import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { Contract, ContractFactory, JsonRpcProvider } from 'ethers'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

// These tests use the real contract on a local blockchain
// They are skipped without Foundry or without the output of "forge build"

const FOUNDRY_OUTPUT = '../blockchain/out'
const canRun = spawnSync('anvil', ['--version']).status === 0 && existsSync(`${FOUNDRY_OUTPUT}/TicketNFT.sol`)

function readContract(name: string) {
  return JSON.parse(readFileSync(`${FOUNDRY_OUTPUT}/${name}.sol/${name}.json`, 'utf8'))
}

describe.skipIf(!canRun)('check-in on Anvil', () => {
  let anvil: ChildProcess
  let provider: JsonRpcProvider
  let ticketNft: Contract
  let attendee: string
  let validator: string

  // Port 0 lets the system choose a free port
  async function startAnvil(): Promise<string> {
    anvil = spawn('anvil', ['--port', '0'])
    return new Promise((resolve, reject) => {
      anvil.on('error', reject)
      anvil.stdout!.on('data', (text) => {
        const address = /Listening on (\S+)/.exec(String(text))?.[1]
        if (address) resolve(`http://${address}`)
      })
    })
  }

  beforeAll(async () => {
    provider = new JsonRpcProvider(await startAnvil(), undefined, { cacheTimeout: -1 })
    const deployer = await provider.getSigner(0)
    attendee = (await provider.getSigner(1)).address
    validator = (await provider.getSigner(2)).address

    const managerFile = readContract('MockEventManager')
    const ticketFile = readContract('TicketNFT')
    const manager = await new ContractFactory(managerFile.abi, managerFile.bytecode.object, deployer).deploy()
    const managerAddress = await manager.getAddress()
    const nft = await new ContractFactory(ticketFile.abi, ticketFile.bytecode.object, deployer).deploy(managerAddress)
    const nftAddress = await nft.getAddress()
    ticketNft = new Contract(nftAddress, ticketFile.abi, provider)

    const mock = new Contract(managerAddress, managerFile.abi, deployer)
    await (await mock.setEventActive(true)).wait()
    await (await mock.setValidatorAuthorized(true)).wait()
    await (await mock.mint(nftAddress, attendee, 1, 1, 1000, 'ipfs://TicketFile')).wait()

    vi.stubEnv('VITE_TICKET_NFT_ADDRESS', nftAddress)
    vi.stubEnv('VITE_EVENT_MANAGER_ADDRESS', managerAddress)
  }, 30_000)

  // The other tests remove window.ethereum after each test
  beforeEach(() => {
    window.ethereum = {
      isMetaMask: true,
      request: ({ method, params }) => provider.send(method, params ?? []),
      on: () => {},
      removeListener: () => {},
    }
  })

  afterAll(() => {
    provider?.destroy()
    anvil?.kill()
    vi.unstubAllEnvs()
  })

  test('the contract accepts the signed request and the ticket is used once', async () => {
    // Imported here, because the settings must be ready first
    const { signEntryCode } = await import('../src/services/entryService')
    const { estimateCheckInCost, findProblem, sendCheckIn } = await import('../src/services/checkInService')
    const { CHECK_IN_TYPES, createCheckInDomain } = await import('../src/utils/checkInMessage')
    const { TypedDataEncoder, recoverAddress } = await import('ethers')
    const { getErrorMessage } = await import('../src/utils/errors')
    const { getTicket } = await import('../src/services/ticketService')

    const ticket = await getTicket(1n)
    const code = await signEntryCode(ticket!, validator)

    // The app and the contract must calculate the same hash
    const contractHash = await ticketNft.hashCheckInRequest(code.request)
    expect(TypedDataEncoder.hash(createCheckInDomain(31337n), CHECK_IN_TYPES, code.request)).toBe(contractHash)
    expect(recoverAddress(contractHash, code.signature)).toBe(attendee)

    expect(await findProblem(code, validator)).toBeUndefined()
    expect(await estimateCheckInCost(code, validator)).toBeGreaterThan(0n)

    const onSent = vi.fn()
    await sendCheckIn(code, validator, onSent)
    expect(onSent).toHaveBeenCalledOnce()
    expect((await ticketNft.getTicket(1)).used).toBe(true)
    expect(await findProblem(code, validator)).toBe('used')

    // The contract refuses it too, even if the staff skip the checks of the app
    const error = await sendCheckIn(code, validator, onSent).catch((reason) => reason)
    expect(getErrorMessage(error)).toBe('This ticket was already used.')
    expect(onSent).toHaveBeenCalledOnce()
  }, 30_000)
})
