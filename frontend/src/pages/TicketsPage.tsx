import { useCallback } from 'react'
import { Link } from 'react-router'
import { ConnectPrompt } from '../components/ConnectPrompt'
import { EmptyTickets } from '../components/EmptyTickets'
import { ErrorPanel } from '../components/ErrorPanel'
import { LargeTicket } from '../components/LargeTicket'
import { LoadingPanel } from '../components/LoadingPanel'
import { PageTitle } from '../components/PageTitle'
import { TicketCard } from '../components/TicketCard'
import { TornButton } from '../components/TornButton'
import { useLoadedData } from '../hooks/useLoadedData'
import { useNow } from '../hooks/useNow'
import { getTickets } from '../services/ticketService'
import type { Ticket } from '../types'
import { getTicketSection, getTicketState } from '../utils/ticketStatus'
import { useWallet } from '../wallet/WalletContext'

export function TicketsPage() {
  const { wallet } = useWallet()

  if (!wallet) return <ConnectPrompt />
  return <TicketList owner={wallet.address} />
}

function TicketList({ owner }: { owner: string }) {
  const now = useNow()
  const loadTickets = useCallback(() => getTickets(owner), [owner])
  const { data: tickets, errorMessage, retry } = useLoadedData(loadTickets)

  if (!tickets) {
    return (
      <div className="page-sections page-width flex flex-col gap-8 pt-8 pb-10">
        <PageTitle title="My tickets" shape="burst" shapeColor="text-ticket-blue" />
        {errorMessage ? (
          <ErrorPanel title="We could not load your tickets" message={errorMessage} onRetry={retry} />
        ) : (
          <LoadingPanel text="Loading your tickets…" />
        )}
      </div>
    )
  }

  // The next event is first, and the last event is first in Past
  const byStart = tickets.toSorted((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  const today = byStart.filter((ticket) => getTicketSection(ticket, now) === 'today')
  const upcoming = byStart.filter((ticket) => getTicketSection(ticket, now) === 'upcoming')
  const past = byStart.filter((ticket) => getTicketSection(ticket, now) === 'past').reverse()

  const isEmpty = tickets.length === 0

  return (
    <div className="page-sections page-width flex flex-col gap-8 pt-8 pb-10">
      <PageTitle
        title="My tickets"
        subtitle={isEmpty ? 'Tickets you buy will appear here.' : 'Your next event is first.'}
        shape="burst"
        shapeColor="text-ticket-blue"
      />

      {isEmpty && <EmptyTickets />}

      {today.length > 0 && (
        <section className="flex flex-col gap-5">
          <h2 className="text-xl leading-[1.3]">Today</h2>
          {today.map((ticket) => (
            <LargeTicket key={ticket.id} ticket={ticket} now={now}>
              {getTicketState(ticket, now) === 'live' && (
                <div className="self-center">
                  <TornButton to={`/tickets/${ticket.id}/entry`}>Show entry QR</TornButton>
                </div>
              )}
              <Link
                to={`/tickets/${ticket.id}`}
                className="flex min-h-11 items-center justify-center font-bold underline underline-offset-4"
              >
                Ticket details
              </Link>
            </LargeTicket>
          ))}
        </section>
      )}

      {upcoming.length > 0 && <TicketSection title="Upcoming" tickets={upcoming} now={now} />}
      {past.length > 0 && <TicketSection title="Past" tickets={past} now={now} />}
    </div>
  )
}

function TicketSection({ title, tickets, now }: { title: string; tickets: Ticket[]; now: Date }) {
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="text-xl leading-[1.3]">{title}</h2>
      {tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} now={now} />
      ))}
    </section>
  )
}
