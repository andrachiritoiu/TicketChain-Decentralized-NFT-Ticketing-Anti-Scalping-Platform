import { useEffect, useState, type ReactNode } from 'react'
import type { CheckInState } from '../hooks/useCheckIn'
import type { CheckInProblem } from '../services/checkInService'
import { getEventDetails } from '../services/eventService'
import type { EntryCode } from '../types'
import { formatGasCost } from '../utils/format'
import { PillButton } from './PillButton'

const ICONS = {
  ready: 'M18 30h24',
  attention: 'M30 18v14M30 41v.5',
  wait: 'M30 16v15l9 6',
  success: 'M18 31l8 8 16-17',
  error: 'M21 21l18 18M39 21L21 39',
}

const PROBLEMS: Record<CheckInProblem, { title: string; text: string }> = {
  notValidator: {
    title: 'Not a validator',
    text: 'Your wallet is not allowed to check in tickets for this event. Ask the organizer to add it.',
  },
  noTicket: { title: 'Ticket not found', text: 'This ticket does not exist. Do not let the attendee in.' },
  wrongGate: {
    title: 'Made for another gate',
    text: 'Ask the attendee to scan your gate code and sign again.',
  },
  wrongEvent: { title: 'Wrong event', text: 'This ticket is for another event.' },
  used: {
    title: 'Already used',
    text: 'This ticket was checked in earlier. Do not let a second person in.',
  },
  invalidated: { title: 'Ticket cancelled', text: 'The money was returned, so this ticket is no longer valid.' },
  notActive: { title: 'Event not active', text: 'The check-in for this event is not open now.' },
  expired: { title: 'Code expired', text: 'Ask the attendee to sign again and show a new QR.' },
  oldNonce: {
    title: 'Old code',
    text: 'The ticket changed after this code was made. Ask the attendee to sign again.',
  },
  notOwner: {
    title: 'Not the current owner',
    text: 'The code was not signed by the owner of this ticket. Only the owner can make a valid QR.',
  },
}

const CHECKS = ['Signed by the current owner', 'Right event and right gate', 'Not used, code not expired']

interface CheckInResultProps {
  state: CheckInState
  onCheckIn: (code: EntryCode) => void
  onScanNext: () => void
}

export function CheckInResult({ state, onCheckIn, onScanNext }: CheckInResultProps) {
  const nextButton = (
    <PillButton color="night" onClick={onScanNext}>
      Scan next ticket
    </PillButton>
  )

  switch (state.step) {
    case 'ready':
      return <ResultCard color="bg-ticket-lilac" icon="ready" title="Ready to scan" text="The result will show here." />
    case 'checking':
      return <ResultCard color="bg-ticket-lilac" icon="wait" title="Checking the code" text="This takes a moment." />
    case 'badCode':
      return (
        <ResultCard
          color="bg-rejected"
          icon="error"
          title="Not an entry code"
          text="This is not a TicketChain entry code. Ask the attendee to open Show entry QR."
          button={nextButton}
        />
      )
    case 'problem':
      return <ResultCard color="bg-rejected" icon="error" {...PROBLEMS[state.problem]} button={nextButton} />
    case 'valid':
      return (
        <ResultCard
          color="bg-cream"
          icon="attention"
          title="Valid, not checked in yet"
          text={<TicketName code={state.code} />}
          button={
            <PillButton color="coral" onClick={() => onCheckIn(state.code)}>
              Check in this ticket
            </PillButton>
          }
        >
          <ul>
            {CHECKS.map((check) => (
              <li key={check} className="flex items-center gap-2.5">
                <svg aria-hidden="true" width="18" height="14" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M2 7l5 5L16 2" />
                </svg>
                {check}
              </li>
            ))}
          </ul>
          <p className="font-semibold">Estimated gas cost: {formatGasCost(state.cost)}</p>
        </ResultCard>
      )
    case 'confirming':
      return (
        <ResultCard
          color="bg-sun"
          icon="attention"
          title="Confirm in MetaMask"
          text="The check-in is a transaction, so your wallet pays a small gas fee."
        />
      )
    case 'waiting':
      return (
        <ResultCard
          color="bg-sun"
          icon="wait"
          title="Wait at the gate"
          text="The transaction was sent. Let the attendee in only after it is confirmed."
        />
      )
    case 'done':
      return (
        <ResultCard
          color="bg-ticket-green"
          icon="success"
          title="Checked in, let them in"
          text={<TicketName code={state.code} />}
          button={nextButton}
        />
      )
    case 'rejected':
      return (
        <ResultCard
          color="bg-rejected"
          icon="error"
          title="Not checked in"
          text="You rejected the transaction, so the ticket is still unused. Keep the attendee at the gate."
          button={
            <PillButton color="night" onClick={() => onCheckIn(state.code)}>
              Try again
            </PillButton>
          }
        />
      )
    case 'failed':
      return (
        <ResultCard color="bg-rejected" icon="error" title={state.title} text={state.message} button={nextButton} />
      )
  }
}

interface ResultCardProps {
  color: string
  icon: keyof typeof ICONS
  title: string
  text: ReactNode
  children?: ReactNode
  button?: ReactNode
}

function ResultCard({ color, icon, title, text, children, button }: ResultCardProps) {
  return (
    <div
      role="status"
      className={`flex min-h-[430px] flex-col gap-3.5 rounded-[28px] p-6 text-night transition-colors ${color}`}
    >
      <svg
        aria-hidden="true"
        width="60"
        height="60"
        viewBox="0 0 60 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="30" cy="30" r="26" />
        <path d={ICONS[icon]} />
      </svg>
      <h2 className="text-[28px] leading-[1.05]">{title}</h2>
      <p className="text-[17px]">{text}</p>
      {children}
      <div className="mt-auto flex flex-col">{button}</div>
    </div>
  )
}

// Example: Aurora Test Festival, ticket #1
function TicketName({ code }: { code: EntryCode }) {
  const { ticketId, eventId } = code.request
  const [eventName, setEventName] = useState('')

  useEffect(() => {
    getEventDetails(eventId).then((event) => setEventName(event.name))
  }, [eventId])

  return `${eventName}, ticket #${ticketId}`
}
