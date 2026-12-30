import type { Ticket } from '../types'
import { formatDate, formatEth, formatShortDate, formatTime, formatTimeLeft } from './format'

export type TicketState = 'live' | 'upcoming' | 'forSale' | 'used' | 'invalidated' | 'past'
export type TicketSection = 'today' | 'upcoming' | 'past'

export function getTicketState(ticket: Ticket, now: Date): TicketState {
  if (ticket.used) return 'used'
  if (ticket.invalidated) return 'invalidated'
  if (ticket.isEventActive) return 'live'
  if (now >= ticket.startsAt) return 'past'
  if (ticket.listingPrice) return 'forSale'
  return 'upcoming'
}

export function getTicketSection(ticket: Ticket, now: Date): TicketSection {
  const state = getTicketState(ticket, now)
  if (state === 'live') return 'today'
  if (state === 'invalidated' || state === 'past' || now >= ticket.endsAt) return 'past'

  const hasStarted = now >= ticket.startsAt
  const startsToday = ticket.startsAt.toDateString() === now.toDateString()
  return hasStarted || startsToday ? 'today' : 'upcoming'
}

export const STATE_LABELS: Record<TicketState, string> = {
  live: 'Check-in open',
  upcoming: 'Upcoming',
  forSale: 'For sale',
  used: 'Used',
  // EventManager invalidates a ticket when it returns the money
  invalidated: 'Refunded',
  past: 'Past',
}

// The one useful fact on the right side of the ticket
export function getTicketFact(ticket: Ticket, now: Date): { label: string; value: string } {
  switch (getTicketState(ticket, now)) {
    case 'live':
      // EventManager can keep the check-in open after the planned end
      if (now >= ticket.endsAt) return { label: 'Check-in', value: 'Open' }
      return { label: 'Ends in', value: formatTimeLeft(now, ticket.endsAt) }
    case 'upcoming':
      return { label: 'Starts in', value: formatTimeLeft(now, ticket.startsAt) }
    case 'forSale':
      return { label: 'Your price', value: formatEth(ticket.listingPrice ?? 0n) }
    case 'used':
      return { label: 'Checked in', value: ticket.checkedInAt ? formatShortDate(ticket.checkedInAt) : 'Yes' }
    case 'invalidated':
      return { label: 'Money back', value: formatEth(ticket.originalPrice) }
    case 'past':
      return { label: 'Event date', value: formatShortDate(ticket.startsAt) }
  }
}

// What the owner can do with the ticket now
export function getTicketAdvice(ticket: Ticket, now: Date): { title: string; text: string } {
  switch (getTicketState(ticket, now)) {
    case 'live':
      return {
        title: 'You can go in now',
        text: 'Make your entry QR when you reach the gate.',
      }
    case 'upcoming':
      return {
        title: `Entry QR opens on ${formatShortDate(ticket.startsAt)} at ${formatTime(ticket.startsAt)}`,
        text: "Can't make it? You can sell it until the event starts. The marketplace limits the resale price. Tickets can't be sent directly to another wallet.",
      }
    case 'forSale':
      return {
        title: 'This ticket is for sale',
        text: `You listed it for ${formatEth(ticket.listingPrice ?? 0n)}. It stays in your wallet until someone buys it. You can cancel the listing in Marketplace.`,
      }
    case 'used':
      return {
        title: 'You used this ticket',
        text: `It was checked in${ticket.checkedInAt ? ` on ${formatDate(ticket.checkedInAt)}` : ''}. It stays in your wallet as a keepsake. A used ticket can't be sold or refunded.`,
      }
    case 'invalidated':
      return {
        title: 'This event was cancelled',
        text: `You received the full original price, ${formatEth(ticket.originalPrice)}. A refunded ticket can't be sold or used for entry.`,
      }
    case 'past':
      return {
        title: 'Check-in is closed',
        text: "This ticket was not used. It stays in your wallet, but it can't be used for entry now.",
      }
  }
}

// How much of the event has passed, from 0 to 100
export function getEventProgress(ticket: Ticket, now: Date): number {
  const total = ticket.endsAt.getTime() - ticket.startsAt.getTime()
  const passed = now.getTime() - ticket.startsAt.getTime()
  return Math.min(100, Math.max(0, (passed / total) * 100))
}
