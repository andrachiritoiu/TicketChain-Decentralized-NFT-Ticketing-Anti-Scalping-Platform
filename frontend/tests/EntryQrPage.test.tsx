import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { id, Wallet } from 'ethers'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { routes } from '../src/routes'
import { installFakeMetaMask, OTHER_WALLET, type FakeMetaMask } from './fakeMetaMask'

// The key is made from a text, so it is only for these tests
const attendee = new Wallet(id('test attendee'))
let metaMask: FakeMetaMask

beforeEach(() => {
  metaMask = installFakeMetaMask()
  metaMask.startTime = Math.floor(Date.now() / 1000)
  metaMask.accounts = [attendee.address]
  metaMask.signer = attendee
  metaMask.activeEventIds = [1n]
  metaMask.mint(1n, attendee.address, 1n)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('No network')))
})

function renderPage() {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/tickets/1/entry'] })} />)
}

async function signForGate(gate: string) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Gate address'), gate)
  await user.click(screen.getByRole('button', { name: 'Sign and make QR' }))
}

test('the owner chooses a gate, signs and gets a QR with a countdown', async () => {
  renderPage()
  await signForGate(OTHER_WALLET)

  expect(await screen.findByRole('img', { name: 'Entry QR code' })).toBeInTheDocument()
  expect(screen.getByText('Expires in')).toBeInTheDocument()
})

test('a wrong gate address cannot be signed', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.type(await screen.findByLabelText('Gate address'), '0x123')

  expect(screen.getByText(/Enter a full address/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Sign and make QR' })).toBeDisabled()
})

test('after a rejected signature the owner can sign again', async () => {
  const user = userEvent.setup()
  metaMask.answer = 'reject'
  renderPage()
  await signForGate(OTHER_WALLET)

  expect(await screen.findByText('You rejected the signature')).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: 'Entry QR code' })).not.toBeInTheDocument()

  metaMask.answer = 'approve'
  await user.click(screen.getByRole('button', { name: 'Sign and make QR' }))
  expect(await screen.findByRole('img', { name: 'Entry QR code' })).toBeInTheDocument()
})

test('an expired code is hidden', async () => {
  // The latest block is old, so only a few seconds are left
  metaMask.startTime -= 119
  renderPage()
  await signForGate(OTHER_WALLET)

  expect(await screen.findByText('Code expired', undefined, { timeout: 6000 })).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: 'Entry QR code' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Make a new code' })).toBeEnabled()
}, 10_000)

test('the page shows when the ticket is checked in', async () => {
  renderPage()
  await signForGate(OTHER_WALLET)
  await screen.findByRole('img', { name: 'Entry QR code' })

  metaMask.checkIn(1n)

  expect(await screen.findByText("You're checked in", undefined, { timeout: 6000 })).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: 'Entry QR code' })).not.toBeInTheDocument()
}, 10_000)

test('the page is closed for a ticket of another wallet', async () => {
  metaMask.accounts = [OTHER_WALLET]
  renderPage()

  expect(await screen.findByText(/This ticket is in another wallet/)).toBeInTheDocument()
  expect(screen.queryByLabelText('Gate address')).not.toBeInTheDocument()
})

test('the page is closed when the event is not active', async () => {
  metaMask.activeEventIds = []
  renderPage()

  expect(await screen.findByText('Check-in is not open for this event now.')).toBeInTheDocument()
  expect(screen.queryByLabelText('Gate address')).not.toBeInTheDocument()
})
