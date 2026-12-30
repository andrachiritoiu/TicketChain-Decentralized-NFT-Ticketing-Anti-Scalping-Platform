import { beforeEach, expect, test, vi } from 'vitest'
import { getTicket, getTicketHistory, getTickets } from '../src/services/ticketService'
import { installFakeMetaMask, OTHER_WALLET, WALLET, type FakeMetaMask } from './fakeMetaMask'

let metaMask: FakeMetaMask

beforeEach(() => {
  metaMask = installFakeMetaMask()
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('No network')))
})

async function findIds(owner: string): Promise<bigint[]> {
  const tickets = await getTickets(owner)
  return tickets.map((ticket) => ticket.id)
}

test('a resold ticket moves from the seller to the buyer', async () => {
  metaMask.mint(1n, WALLET)
  metaMask.mint(2n, WALLET)
  metaMask.resell(1n, OTHER_WALLET)

  expect(await findIds(WALLET)).toEqual([2n])
  expect(await findIds(OTHER_WALLET)).toEqual([1n])
})

test('a ticket that was sold and bought back is found only once', async () => {
  metaMask.mint(1n, WALLET)
  metaMask.resell(1n, OTHER_WALLET)
  metaMask.resell(1n, WALLET)

  expect(await findIds(WALLET)).toEqual([1n])
})

test('the blocks are searched in small ranges without gaps', async () => {
  metaMask.mint(1n, WALLET)
  metaMask.latestBlock = 12_000

  expect(await findIds(WALLET)).toEqual([1n])
  expect(metaMask.searchedRanges).toEqual([
    [0, 4999],
    [5000, 9999],
    [10_000, 12_000],
  ])
})

test('the price stays in wei', async () => {
  metaMask.mint(1n, WALLET)

  const ticket = await getTicket(1n)
  expect(ticket?.originalPrice).toBe(120_000_000_000_000_000n)
})

test('the state of a ticket comes from the contracts', async () => {
  metaMask.mint(1n, WALLET, 1n)
  metaMask.mint(2n, WALLET)
  metaMask.mint(3n, WALLET)
  metaMask.activeEventIds = [1n]
  metaMask.checkIn(2n)
  metaMask.invalidate(3n)

  const [live, used, invalidated] = await getTickets(WALLET)
  expect(live).toMatchObject({ isEventActive: true, used: false, invalidated: false })
  expect(used).toMatchObject({ used: true, checkedInAt: expect.any(Date) })
  expect(invalidated).toMatchObject({ invalidated: true, used: false })
})

test('the history shows each event once, the oldest first', async () => {
  metaMask.mint(1n, WALLET)
  metaMask.checkIn(1n)

  const ticket = await getTicket(1n)
  const history = await getTicketHistory(ticket!, WALLET)
  expect(history.map((entry) => entry.text)).toEqual([
    'Created for you, original price 0.12 ETH',
    'Checked in at the entrance',
  ])
})

test('an address without a contract gives a clear error', async () => {
  metaMask.isContractDeployed = false

  await expect(getTickets(WALLET)).rejects.toThrow('TicketNFT was not found on Anvil')
})
