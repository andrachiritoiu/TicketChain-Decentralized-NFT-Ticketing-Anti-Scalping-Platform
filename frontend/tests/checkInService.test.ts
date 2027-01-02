import { id, Wallet } from 'ethers'
import { beforeEach, expect, test, vi } from 'vitest'
import { findProblem, getRecentCheckIns } from '../src/services/checkInService'
import { signEntryCode } from '../src/services/entryService'
import { getTicket } from '../src/services/ticketService'
import type { EntryCode } from '../src/types'
import { installFakeMetaMask, OTHER_WALLET, type FakeMetaMask } from './fakeMetaMask'

const VALIDATOR = OTHER_WALLET
const EVENT_ID = 1n
// The keys are made from a text, so they are only for these tests
const attendee = new Wallet(id('test attendee'))
const stranger = new Wallet(id('test stranger'))

let metaMask: FakeMetaMask

beforeEach(() => {
  metaMask = installFakeMetaMask()
  metaMask.startTime = Math.floor(Date.now() / 1000)
  metaMask.accounts = [attendee.address]
  metaMask.signer = attendee
  metaMask.activeEventIds = [EVENT_ID]
  metaMask.mint(1n, attendee.address, EVENT_ID)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('No network')))
})

async function makeCode(): Promise<EntryCode> {
  const ticket = await getTicket(1n)
  return signEntryCode(ticket!, VALIDATOR)
}

test('a correct code has no problem', async () => {
  expect(await findProblem(await makeCode(), VALIDATOR)).toBeUndefined()
})

test('the code is valid for 120 seconds after the latest block', async () => {
  const { request } = await makeCode()
  expect(request.deadline).toBe(BigInt(metaMask.startTime + metaMask.latestBlock + 120))
})

test('no code is made when the network has no new blocks', async () => {
  metaMask.startTime -= 1000
  await expect(makeCode()).rejects.toThrow('The network has no new blocks')
})

test('a wallet that is not a validator is rejected', async () => {
  const code = await makeCode()
  metaMask.isValidatorAuthorized = false
  expect(await findProblem(code, VALIDATOR)).toBe('notValidator')
})

test('a ticket that does not exist is rejected', async () => {
  const code = await makeCode()
  code.request.ticketId = 99n
  expect(await findProblem(code, VALIDATOR)).toBe('noTicket')
})

test('a code made for another gate is rejected', async () => {
  expect(await findProblem(await makeCode(), attendee.address)).toBe('wrongGate')
})

test('a code for another event is rejected', async () => {
  const code = await makeCode()
  code.request.eventId = 2n
  expect(await findProblem(code, VALIDATOR)).toBe('wrongEvent')
})

test('a used ticket is rejected', async () => {
  const code = await makeCode()
  metaMask.checkIn(1n)
  expect(await findProblem(code, VALIDATOR)).toBe('used')
})

test('an invalidated ticket is rejected', async () => {
  const code = await makeCode()
  metaMask.invalidate(1n)
  expect(await findProblem(code, VALIDATOR)).toBe('invalidated')
})

test('a ticket is rejected when the event is not active', async () => {
  const code = await makeCode()
  metaMask.activeEventIds = []
  expect(await findProblem(code, VALIDATOR)).toBe('notActive')
})

test('a code is accepted exactly at the deadline and rejected after it', async () => {
  const code = await makeCode()
  metaMask.latestBlock += 120
  expect(await findProblem(code, VALIDATOR)).toBeUndefined()

  metaMask.latestBlock += 1
  expect(await findProblem(code, VALIDATOR)).toBe('expired')
})

test('a code made before a resale is rejected', async () => {
  const code = await makeCode()
  metaMask.resell(1n, OTHER_WALLET)
  expect(await findProblem(code, VALIDATOR)).toBe('oldNonce')
})

test('a signature from another wallet is rejected', async () => {
  metaMask.signer = stranger
  expect(await findProblem(await makeCode(), VALIDATOR)).toBe('notOwner')
})

test('a broken signature is rejected', async () => {
  const code = await makeCode()
  code.signature = `0x${'ff'.repeat(65)}`
  expect(await findProblem(code, VALIDATOR)).toBe('notOwner')
})

test('the recent check-ins of a validator show the newest first', async () => {
  metaMask.mint(2n, attendee.address, EVENT_ID)
  metaMask.checkIn(1n)
  metaMask.checkIn(2n)

  const checkIns = await getRecentCheckIns(VALIDATOR)
  expect(checkIns.map((checkIn) => checkIn.ticketId)).toEqual([2n, 1n])
  expect(await getRecentCheckIns(attendee.address)).toEqual([])
})
