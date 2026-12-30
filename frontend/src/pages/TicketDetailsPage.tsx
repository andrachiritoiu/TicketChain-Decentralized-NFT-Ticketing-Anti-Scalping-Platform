import { useCallback } from 'react'
import { useParams } from 'react-router'
import { ConnectPrompt } from '../components/ConnectPrompt'
import { EntryQrButton } from '../components/EntryQrButton'
import { ErrorPanel } from '../components/ErrorPanel'
import { GlassPanel } from '../components/GlassPanel'
import { InfoRow } from '../components/InfoRow'
import { LargeTicket } from '../components/LargeTicket'
import { useBackgroundPhoto } from '../components/Layout'
import { LoadingPanel } from '../components/LoadingPanel'
import { PageTitle } from '../components/PageTitle'
import { TICKET_BACKGROUNDS } from '../components/ticketColors'
import { TicketHistory } from '../components/TicketHistory'
import { TicketMetadataPanel } from '../components/TicketMetadataPanel'
import { TornButton } from '../components/TornButton'
import { network } from '../config'
import { useLoadedData } from '../hooks/useLoadedData'
import { useNow } from '../hooks/useNow'
import { getTicket } from '../services/ticketService'
import type { Ticket } from '../types'
import { shortAddress } from '../utils/format'
import { getTicketAdvice, getTicketState } from '../utils/ticketStatus'
import { useWallet } from '../wallet/WalletContext'

const BACK_TO_TICKETS = { path: '/tickets', label: 'My tickets' }

export function TicketDetailsPage() {
  const { ticketId = '' } = useParams()
  const { wallet } = useWallet()

  if (!wallet) return <ConnectPrompt />
  return <TicketLoader ticketId={ticketId} walletAddress={wallet.address} />
}

function TicketLoader({ ticketId, walletAddress }: { ticketId: string; walletAddress: string }) {
  const loadTicket = useCallback(async () => {
    // The address bar can contain anything, a ticket ID has only digits
    const isTicketId = /^\d{1,20}$/.test(ticketId)
    return isTicketId ? getTicket(BigInt(ticketId)) : undefined
  }, [ticketId])
  const { isLoading, data: ticket, errorMessage, retry } = useLoadedData(loadTicket)

  if (isLoading || errorMessage) {
    return (
      <div className="page-sections page-width flex flex-col gap-8 pt-8 pb-10">
        <PageTitle title="Ticket details" shape="sparkle" shapeColor="text-ticket-yellow" backTo={BACK_TO_TICKETS} />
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
          backTo={BACK_TO_TICKETS}
        />
      </div>
    )
  }

  return <TicketDetails ticket={ticket} walletAddress={walletAddress} />
}

function TicketDetails({ ticket, walletAddress }: { ticket: Ticket; walletAddress: string }) {
  const now = useNow()
  useBackgroundPhoto(ticket.photo)

  const state = getTicketState(ticket, now)
  const isMine = ticket.owner === walletAddress
  const advice = isMine
    ? getTicketAdvice(ticket, now)
    : { title: 'This ticket is in another wallet', text: 'Only its owner can use it or sell it.' }

  return (
    <div className="page-sections page-width flex flex-col gap-8 pt-8 pb-10">
      <PageTitle
        title="Ticket details"
        subtitle={ticket.eventName}
        shape="sparkle"
        shapeColor="text-ticket-yellow"
        backTo={BACK_TO_TICKETS}
      />

      <LargeTicket ticket={ticket} now={now} />

      <div className="grid items-start gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <section
            className={`ticket-piece flex flex-col items-start gap-2.5 rounded-[28px] p-6 text-night ${TICKET_BACKGROUNDS[ticket.color]}`}
          >
            <h2 className="text-xl leading-[1.3]">{advice.title}</h2>
            <p className="font-medium">{advice.text}</p>
            {isMine && state === 'live' && <EntryQrButton />}
            {isMine && state === 'upcoming' && <TornButton to="/marketplace">Sell on the marketplace</TornButton>}
          </section>

          <TicketHistory ticket={ticket} walletAddress={walletAddress} />
        </div>

        <div className="flex flex-col gap-5">
          <GlassPanel deep className="p-6">
            <h2 className="mb-3 text-xl leading-[1.3]">On the blockchain</h2>
            <dl>
              <InfoRow label="Owner" value={`${shortAddress(ticket.owner)}${isMine ? ' (you)' : ''}`} />
              <InfoRow label="Ticket ID" value={String(ticket.id)} />
              <InfoRow label="Event ID" value={String(ticket.eventId)} />
              <InfoRow label="Nonce" value={String(ticket.nonce)} />
              <InfoRow label="Contract" value={`TicketNFT, ${network.name}`} />
            </dl>
          </GlassPanel>
          <TicketMetadataPanel metadata={ticket.metadata} />
        </div>
      </div>
    </div>
  )
}
