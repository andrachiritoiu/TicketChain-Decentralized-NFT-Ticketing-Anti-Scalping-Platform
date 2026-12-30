import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { ConnectPrompt } from '../components/ConnectPrompt'
import { EntryQrButton } from '../components/EntryQrButton'
import { GlassPanel } from '../components/GlassPanel'
import { InfoRow } from '../components/InfoRow'
import { LargeTicket } from '../components/LargeTicket'
import { useBackgroundPhoto } from '../components/Layout'
import { PageTitle } from '../components/PageTitle'
import { TICKET_BACKGROUNDS } from '../components/ticketColors'
import { TornButton } from '../components/TornButton'
import { useNow } from '../hooks/useNow'
import { getTicket } from '../services/ticketService'
import type { Ticket } from '../types'
import { formatDate, shortAddress } from '../utils/format'
import { getTicketAdvice, getTicketState } from '../utils/ticketStatus'
import { useWallet } from '../wallet/WalletContext'

const BACK_TO_TICKETS = { path: '/tickets', label: 'My tickets' }

export function TicketDetailsPage() {
  const { ticketId } = useParams()
  const { wallet, isLoading } = useWallet()
  const [ticket, setTicket] = useState<Ticket>()
  const [isTicketLoading, setIsTicketLoading] = useState(true)

  useEffect(() => {
    getTicket(Number(ticketId)).then((foundTicket) => {
      setTicket(foundTicket)
      setIsTicketLoading(false)
    })
  }, [ticketId])

  if (isLoading || isTicketLoading) return null
  if (!wallet) return <ConnectPrompt />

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

  return <TicketDetails ticket={ticket} walletAddress={wallet.address} />
}

function TicketDetails({ ticket, walletAddress }: { ticket: Ticket; walletAddress: string }) {
  const now = useNow()
  useBackgroundPhoto(ticket.photo)

  const state = getTicketState(ticket, now)
  const advice = getTicketAdvice(ticket, now)
  const isMine = ticket.owner === walletAddress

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
            {state === 'live' && <EntryQrButton />}
            {state === 'upcoming' && <TornButton to="/marketplace">Sell on the marketplace</TornButton>}
          </section>

          <GlassPanel deep className="p-6">
            <h2 className="mb-3 text-xl leading-[1.3]">History</h2>
            <dl>
              {ticket.history.map((entry) => (
                <InfoRow key={entry.text} label={formatDate(entry.date)} value={entry.text} />
              ))}
            </dl>
          </GlassPanel>
        </div>

        <GlassPanel deep className="p-6">
          <h2 className="mb-3 text-xl leading-[1.3]">On the blockchain</h2>
          <dl>
            <InfoRow label="Owner" value={`${shortAddress(ticket.owner)}${isMine ? ' (you)' : ''}`} />
            <InfoRow label="Ticket ID" value={String(ticket.id)} />
            <InfoRow label="Event ID" value={String(ticket.eventId)} />
            <InfoRow label="Nonce" value={String(ticket.nonce)} />
            <InfoRow label="Contract" value="TicketNFT, Sepolia" />
            <InfoRow label="Metadata" value="Stored on IPFS" />
          </dl>
        </GlassPanel>
      </div>
    </div>
  )
}
