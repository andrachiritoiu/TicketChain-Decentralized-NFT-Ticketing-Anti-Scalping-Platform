import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { sampleTickets, sampleWallet } from '../src/data/sampleData'
import { routes } from '../src/routes'
import { getTickets } from '../src/services/ticketService'
import { getConnectedWallet } from '../src/services/walletService'

vi.mock('../src/services/ticketService')
vi.mock('../src/services/walletService')

beforeEach(() => {
  vi.mocked(getConnectedWallet).mockResolvedValue(sampleWallet)
  vi.mocked(getTickets).mockResolvedValue(sampleTickets)
})

function renderApp(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

test('the empty state is shown when there are no tickets', async () => {
  vi.mocked(getTickets).mockResolvedValue([])
  renderApp('/tickets')

  expect(await screen.findByRole('heading', { name: 'No tickets yet' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Today' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Upcoming' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Past' })).not.toBeInTheDocument()
})

test('the header asks to connect when there is no wallet', async () => {
  vi.mocked(getConnectedWallet).mockResolvedValue(null)
  renderApp('/events')

  expect(await screen.findByRole('button', { name: 'Connect MetaMask' })).toBeInTheDocument()
  expect(screen.queryByText('0x71C4…9A3e')).not.toBeInTheDocument()
})

test('the header shows the address when a wallet is connected', async () => {
  renderApp('/events')

  expect(await screen.findByRole('button', { name: '0x71C4…9A3e' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Connect MetaMask' })).not.toBeInTheDocument()
})

test('disconnecting shows the connect button again', async () => {
  const user = userEvent.setup()
  renderApp('/events')

  await user.click(await screen.findByRole('button', { name: '0x71C4…9A3e' }))
  await user.click(screen.getByRole('button', { name: 'Disconnect' }))

  expect(screen.getByRole('button', { name: 'Connect MetaMask' })).toBeInTheDocument()
})
