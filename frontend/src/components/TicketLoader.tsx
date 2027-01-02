import { useCallback, type ReactNode } from 'react'
import { useLoadedData } from '../hooks/useLoadedData'
import { getTicket } from '../services/ticketService'
import type { Ticket } from '../types'
import { ErrorPanel } from './ErrorPanel'
import { LoadingPanel } from './LoadingPanel'
import { PageTitle } from './PageTitle'

interface TicketLoaderProps {
  // The text from the address of the page
  ticketId: string
  // The page title while the ticket is loading
  title: string
  backTo: { path: string; label: string }
  children: (ticket: Ticket) => ReactNode
}

// Loads one ticket for a page, with the loading, error and "not found" states
export function TicketLoader({ ticketId, title, backTo, children }: TicketLoaderProps) {
  const loadTicket = useCallback(async () => {
    // The address bar can contain anything, a ticket ID has only digits
    const isTicketId = /^\d{1,20}$/.test(ticketId)
    return isTicketId ? getTicket(BigInt(ticketId)) : undefined
  }, [ticketId])
  const { isLoading, data: ticket, errorMessage, retry } = useLoadedData(loadTicket)

  if (isLoading || errorMessage) {
    return (
      <div className="page-sections page-width flex flex-col gap-8 pt-8 pb-10">
        <PageTitle title={title} shape="sparkle" shapeColor="text-ticket-yellow" backTo={backTo} />
        {errorMessage ? (
          <ErrorPanel title="We could not load this ticket" message={errorMessage} onRetry={retry} />
        ) : (
          <LoadingPanel text="Loading the ticket…" />
        )}
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="page-sections page-width py-8">
        <PageTitle
          title="Ticket not found"
          subtitle="Check the address, or go back to your tickets."
          shape="sparkle"
          shapeColor="text-ticket-yellow"
          backTo={{ path: '/tickets', label: 'My tickets' }}
        />
      </div>
    )
  }

  return children(ticket)
}
