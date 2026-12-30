import { render, screen } from '@testing-library/react'
import { parseEther } from 'ethers'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { TicketCard } from '../src/components/TicketCard'
import type { Ticket } from '../src/types'
import { createTicket, NOW } from './testTicket'

function renderCard(changes: Partial<Ticket>) {
  render(
    <MemoryRouter>
      <TicketCard ticket={createTicket(changes)} now={NOW} />
    </MemoryRouter>,
  )
}

test('an upcoming ticket shows when the event starts', () => {
  renderCard({})

  expect(screen.getByText('Upcoming')).toBeInTheDocument()
  expect(screen.getByText('Starts in')).toBeInTheDocument()
  expect(screen.getByText('45 days')).toBeInTheDocument()
})

test('a ticket with open check-in shows when the event ends', () => {
  renderCard({
    startsAt: new Date(2026, 11, 30, 18, 0),
    endsAt: new Date(2026, 11, 31, 2, 0),
    isEventActive: true,
  })

  expect(screen.getByText('Check-in open')).toBeInTheDocument()
  expect(screen.getByText('Ends in')).toBeInTheDocument()
  expect(screen.getByText('5 hours')).toBeInTheDocument()
})

test('a ticket for sale shows the price asked by the owner', () => {
  renderCard({ listingPrice: parseEther('0.13') })

  expect(screen.getByText('For sale')).toBeInTheDocument()
  expect(screen.getByText('Your price')).toBeInTheDocument()
  expect(screen.getByText('0.13 ETH')).toBeInTheDocument()
})

test('a used ticket shows the check-in date', () => {
  renderCard({
    startsAt: new Date(2026, 11, 5, 19, 0),
    endsAt: new Date(2026, 11, 5, 21, 30),
    used: true,
    checkedInAt: new Date(2026, 11, 5, 19, 10),
  })

  expect(screen.getByText('Used')).toBeInTheDocument()
  expect(screen.getByText('Checked in')).toBeInTheDocument()
  expect(screen.getByText('5 Dec')).toBeInTheDocument()
})

test('a refunded ticket shows the returned money', () => {
  renderCard({ invalidated: true })

  expect(screen.getByText('Refunded')).toBeInTheDocument()
  expect(screen.getByText('Money back')).toBeInTheDocument()
  expect(screen.getByText('0.12 ETH')).toBeInTheDocument()
})

test('an unused ticket for a finished event is in the past', () => {
  renderCard({ startsAt: new Date(2026, 11, 20, 19, 0), endsAt: new Date(2026, 11, 20, 22, 0) })

  expect(screen.getByText('Past')).toBeInTheDocument()
  expect(screen.getByText('Event date')).toBeInTheDocument()
  expect(screen.getByText('20 Dec')).toBeInTheDocument()
})

test('the contract decides the state, not the planned dates', () => {
  // The event should be over, but EventManager says that the check-in is still open
  renderCard({
    startsAt: new Date(2026, 11, 20, 19, 0),
    endsAt: new Date(2026, 11, 20, 22, 0),
    isEventActive: true,
  })

  expect(screen.getByText('Check-in open')).toBeInTheDocument()
  expect(screen.getByText('Open')).toBeInTheDocument()
})
