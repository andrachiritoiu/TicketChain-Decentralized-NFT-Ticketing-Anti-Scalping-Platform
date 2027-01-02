import { useParams } from 'react-router'
import { ConnectPrompt } from '../components/ConnectPrompt'
import { GlassPanel } from '../components/GlassPanel'
import { InfoRow } from '../components/InfoRow'
import { LargeTicket } from '../components/LargeTicket'
import { useBackgroundPhoto } from '../components/Layout'
import { PageTitle } from '../components/PageTitle'
import { TICKET_BACKGROUNDS } from '../components/ticketColors'
import { TicketHistory } from '../components/TicketHistory'
import { TicketLoader } from '../components/TicketLoader'
import { TicketMetadataPanel } from '../components/TicketMetadataPanel'
import { TornButton } from '../components/TornButton'
import { network } from '../config'
import { useNow } from '../hooks/useNow'
import type { Ticket } from '../types'
import { shortAddress } from '../utils/format'
import { getTicketAdvice, getTicketState } from '../utils/ticketStatus'
import { useWallet } from '../wallet/WalletContext'

const BACK_TO_TICKETS = { path: '/tickets', label: 'My tickets' }

export function TicketDetailsPage() {
  const { ticketId = '' } = useParams()
  const { wallet } = useWallet()

  if (!wallet) return <ConnectPrompt />
  return (
    <TicketLoader ticketId={ticketId} title="Ticket details" backTo={BACK_TO_TICKETS}>
      {(ticket) => <TicketDetails ticket={ticket} walletAddress={wallet.address} />}
    </TicketLoader>
  )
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
            {isMine && state === 'live' && (
              <TornButton to={`/tickets/${ticket.id}/entry`}>Show entry QR</TornButton>
            )}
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
