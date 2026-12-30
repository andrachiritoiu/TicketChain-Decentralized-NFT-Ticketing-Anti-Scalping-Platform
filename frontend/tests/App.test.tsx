import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { routes } from '../src/routes'
import { installFakeMetaMask, OTHER_WALLET, WALLET, type FakeMetaMask } from './fakeMetaMask'

let metaMask: FakeMetaMask

beforeEach(() => {
  metaMask = installFakeMetaMask()
  // There is no metadata in these tests
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('No network')))
})

function renderApp(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

test('without MetaMask the header links to its install page', async () => {
  delete window.ethereum
  renderApp('/events')

  const link = await screen.findByRole('link', { name: 'Install MetaMask' })
  expect(link).toHaveAttribute('href', 'https://metamask.io/download/')
})

test('the header asks to connect when there is no wallet', async () => {
  renderApp('/events')

  expect(await screen.findByRole('button', { name: 'Connect MetaMask' })).toBeInTheDocument()
  expect(screen.queryByText('0x71C7…976F')).not.toBeInTheDocument()
})

test('the header shows the address after the user connects', async () => {
  const user = userEvent.setup()
  renderApp('/events')

  await user.click(await screen.findByRole('button', { name: 'Connect MetaMask' }))

  expect(await screen.findByRole('button', { name: '0x71C7…976F' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Connect MetaMask' })).not.toBeInTheDocument()
})

test('while MetaMask waits for an answer the user can cancel', async () => {
  const user = userEvent.setup()
  metaMask.answer = 'wait'
  renderApp('/events')

  await user.click(await screen.findByRole('button', { name: 'Connect MetaMask' }))
  expect(screen.getByText('Waiting for MetaMask…')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('button', { name: 'Connect MetaMask' })).toBeInTheDocument()
})

test('a rejected request can be tried again', async () => {
  const user = userEvent.setup()
  metaMask.answer = 'reject'
  renderApp('/tickets')

  await user.click((await screen.findAllByRole('button', { name: 'Connect MetaMask' }))[0])

  expect(await screen.findByRole('heading', { name: 'The connection was rejected' })).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(2)
})

test('on a wrong network the user can switch to the right one', async () => {
  const user = userEvent.setup()
  metaMask.accounts = [WALLET]
  metaMask.chainId = 1
  renderApp('/events')

  await user.click(await screen.findByRole('button', { name: 'Switch to Anvil' }))

  expect(await screen.findByRole('button', { name: '0x71C7…976F' })).toBeInTheDocument()
})

test('the app follows the account and the network chosen in MetaMask', async () => {
  metaMask.accounts = [WALLET]
  renderApp('/events')
  await screen.findByRole('button', { name: '0x71C7…976F' })

  act(() => metaMask.changeAccounts([OTHER_WALLET]))
  expect(await screen.findByRole('button', { name: '0xf39F…2266' })).toBeInTheDocument()

  act(() => metaMask.changeNetwork(1))
  expect(await screen.findByRole('button', { name: 'Switch to Anvil' })).toBeInTheDocument()
})

test('a disconnected wallet stays disconnected after a reload', async () => {
  const user = userEvent.setup()
  metaMask.accounts = [WALLET]
  renderApp('/events')

  await user.click(await screen.findByRole('button', { name: '0x71C7…976F' }))
  expect(screen.getByText(/only makes this app forget your address/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Disconnect' }))
  expect(screen.getByRole('button', { name: 'Connect MetaMask' })).toBeInTheDocument()

  // Starting the app again is like a page reload
  cleanup()
  renderApp('/events')
  expect(await screen.findByRole('button', { name: 'Connect MetaMask' })).toBeInTheDocument()
})

test('the empty state is shown when there are no tickets', async () => {
  metaMask.accounts = [WALLET]
  renderApp('/tickets')

  expect(await screen.findByRole('heading', { name: 'No tickets yet' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Today' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Upcoming' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Past' })).not.toBeInTheDocument()
})

test('a network problem shows an error and the user can try again', async () => {
  const user = userEvent.setup()
  metaMask.accounts = [WALLET]
  metaMask.mint(1n, WALLET)
  metaMask.isOffline = true
  renderApp('/tickets')

  expect(await screen.findByRole('alert')).toHaveTextContent('We could not read the blockchain')

  metaMask.isOffline = false
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { name: 'Harbour Lights' })).toBeInTheDocument()
})

test('the details page shows the ticket and its history', async () => {
  metaMask.accounts = [WALLET]
  metaMask.mint(1n, OTHER_WALLET)
  metaMask.resell(1n, WALLET)
  renderApp('/tickets/1')

  expect(await screen.findByText('Created for 0xf39F…2266, original price 0.12 ETH')).toBeInTheDocument()
  expect(screen.getByText('Resold by 0xf39F…2266 to you')).toBeInTheDocument()
  expect(screen.getByText('The metadata could not be loaded. The ticket is still valid.')).toBeInTheDocument()
})

test('a ticket ID that does not exist shows a clear message', async () => {
  metaMask.accounts = [WALLET]
  renderApp('/tickets/99')

  expect(await screen.findByRole('heading', { name: 'Ticket not found' })).toBeInTheDocument()
})
