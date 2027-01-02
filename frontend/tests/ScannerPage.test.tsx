import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { routes } from '../src/routes'
import { estimateCheckInCost, findProblem, getRecentCheckIns, sendCheckIn } from '../src/services/checkInService'
import { encodeEntryCode } from '../src/utils/entryCode'
import { installFakeMetaMask, WALLET } from './fakeMetaMask'

// The checks and the transaction have their own tests, here we only test what the staff see
vi.mock('../src/services/checkInService')

const CODE = encodeEntryCode({
  request: { ticketId: 1n, eventId: 1n, nonce: 0n, deadline: 1_800_000_000n, validator: WALLET },
  signature: `0x${'ab'.repeat(65)}`,
})

beforeEach(() => {
  installFakeMetaMask().accounts = [WALLET]
  vi.resetAllMocks()
  vi.mocked(getRecentCheckIns).mockResolvedValue([])
  vi.mocked(findProblem).mockResolvedValue(undefined)
  vi.mocked(estimateCheckInCost).mockResolvedValue(80_000_000_000_000n)
})

async function openScanner() {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/scanner'] })} />)
  await screen.findByText('Ready to scan')
}

async function pasteCode(text: string) {
  const user = userEvent.setup()
  await user.click(screen.getByLabelText(/Paste the entry code/))
  await user.paste(text)
  await user.click(screen.getByRole('button', { name: 'Check code' }))
}

test('a valid code shows the gas cost before the check-in', async () => {
  await openScanner()
  await pasteCode(CODE)

  expect(await screen.findByText('Valid, not checked in yet')).toBeInTheDocument()
  expect(screen.getByText('Estimated gas cost: 0.00008 ETH')).toBeInTheDocument()
  expect(sendCheckIn).not.toHaveBeenCalled()
})

test('a text that is not an entry code is refused', async () => {
  await openScanner()
  await pasteCode('hello')

  expect(await screen.findByText('Not an entry code')).toBeInTheDocument()
  expect(findProblem).not.toHaveBeenCalled()
})

test.each([
  ['notValidator', 'Not a validator'],
  ['noTicket', 'Ticket not found'],
  ['wrongGate', 'Made for another gate'],
  ['wrongEvent', 'Wrong event'],
  ['used', 'Already used'],
  ['invalidated', 'Ticket cancelled'],
  ['notActive', 'Event not active'],
  ['expired', 'Code expired'],
  ['oldNonce', 'Old code'],
  ['notOwner', 'Not the current owner'],
] as const)('the problem %s is shown and the ticket cannot be checked in', async (problem, title) => {
  vi.mocked(findProblem).mockResolvedValue(problem)
  await openScanner()
  await pasteCode(CODE)

  expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Check in this ticket' })).not.toBeInTheDocument()
})

test('"let them in" appears only after the transaction is confirmed', async () => {
  const user = userEvent.setup()
  let send = () => {}
  let confirm = () => {}
  vi.mocked(sendCheckIn).mockImplementation((_code, _validator, onSent) => {
    send = onSent
    return new Promise((resolve) => (confirm = resolve))
  })
  await openScanner()
  await pasteCode(CODE)

  await user.dblClick(await screen.findByRole('button', { name: 'Check in this ticket' }))
  expect(screen.getByText('Confirm in MetaMask')).toBeInTheDocument()
  expect(sendCheckIn).toHaveBeenCalledOnce()

  act(() => send())
  expect(screen.getByText('Wait at the gate')).toBeInTheDocument()
  expect(screen.queryByText('Checked in, let them in')).not.toBeInTheDocument()

  // A second scan is not possible now
  await user.type(screen.getByLabelText(/Paste the entry code/), 'x')
  expect(screen.getByRole('button', { name: 'Check code' })).toBeDisabled()

  await act(async () => confirm())
  expect(screen.getByText('Checked in, let them in')).toBeInTheDocument()
})

test('after a rejected transaction the staff can try again', async () => {
  const user = userEvent.setup()
  vi.mocked(sendCheckIn).mockRejectedValueOnce({ code: 4001 })
  await openScanner()
  await pasteCode(CODE)
  await user.click(await screen.findByRole('button', { name: 'Check in this ticket' }))

  expect(await screen.findByText('Not checked in')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('Checked in, let them in')).toBeInTheDocument()
})

test('a transaction that fails on the network is not a check-in', async () => {
  const user = userEvent.setup()
  vi.mocked(sendCheckIn).mockRejectedValue(new Error('Reverted'))
  await openScanner()
  await pasteCode(CODE)
  await user.click(await screen.findByRole('button', { name: 'Check in this ticket' }))

  expect(await screen.findByText('Not confirmed')).toBeInTheDocument()
  expect(screen.queryByText('Checked in, let them in')).not.toBeInTheDocument()
})

test('the gate code replaces the camera and shows the full address', async () => {
  const user = userEvent.setup()
  await openScanner()

  await user.click(screen.getByRole('button', { name: 'Show gate code' }))
  expect(screen.getByRole('img', { name: 'Gate address QR code' })).toBeInTheDocument()
  expect(screen.getByText(WALLET)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Start camera' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Back to scanning' }))
  expect(screen.getByRole('button', { name: 'Start camera' })).toBeInTheDocument()
})

test('without a camera the staff are told what to do', async () => {
  const user = userEvent.setup()
  await openScanner()

  // The test browser has no camera, like a page without https
  await user.click(screen.getByRole('button', { name: 'Start camera' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The camera works only on https or localhost')
})
