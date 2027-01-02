import type { ReactNode } from 'react'
import type { EntryCode, Ticket } from '../types'
import { CODE_LIFETIME } from '../services/entryService'
import { encodeEntryCode } from '../utils/entryCode'
import { formatCountdown, formatShortDate, formatTime } from '../utils/format'
import { QrCode } from './QrCode'
import { TICKET_BACKGROUNDS } from './ticketColors'

interface EntryPassProps {
  ticket: Ticket
  // The short gate address
  gateName: string
  children: ReactNode
}

// The white card where the entry QR appears
export function EntryPass({ ticket, gateName, children }: EntryPassProps) {
  const background = TICKET_BACKGROUNDS[ticket.color]

  return (
    <section aria-label="Entry pass" className="w-full max-w-[400px] rounded-[28px] bg-white text-night">
      <div className={`ticket-piece rounded-t-[28px] p-6 ${background}`}>
        <h2 className="text-2xl leading-[1.15]">{ticket.eventName}</h2>
        <p className="mt-1">
          {ticket.category}, #{ticket.id.toString()}
        </p>
      </div>
      <dl className="flex justify-between gap-3 px-6 pt-[18px] pb-4">
        <PassFact label="Date" value={formatShortDate(ticket.startsAt)} />
        <PassFact label="Starts" value={formatTime(ticket.startsAt)} />
        <PassFact label="Gate" value={gateName} />
      </dl>
      <div
        role="status"
        className="mx-6 flex min-h-[400px] flex-col items-center justify-center gap-[18px] border-t-2 border-dashed border-[#b6c1de] py-6 text-center"
      >
        {children}
      </div>
    </section>
  )
}

function PassFact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-[#525d80]">{label}</dt>
      <dd className="text-[17px] font-bold">{value}</dd>
    </div>
  )
}

export function PassMessage({ title, text, isError }: { title: string; text?: string; isError?: boolean }) {
  return (
    <>
      <p className={`text-[21px] font-bold ${isError ? 'text-[#8f2f12]' : ''}`}>{title}</p>
      {text && <p className="max-w-[30ch]">{text}</p>}
    </>
  )
}

export function EntryQr({ code, secondsLeft }: { code: EntryCode; secondsLeft: number }) {
  return (
    <>
      <div className="w-full max-w-[320px] bg-white p-3">
        <QrCode text={encodeEntryCode(code)} label="Entry QR code" />
      </div>
      {/* The screen reader does not read the countdown every second */}
      <div aria-live="off" className="flex w-full max-w-[320px] flex-col gap-2">
        <p className="flex justify-between font-semibold tabular-nums">
          <span>Expires in</span>
          <span>{formatCountdown(secondsLeft)}</span>
        </p>
        <div className="h-2 overflow-hidden rounded-full bg-[#cdd5dd]">
          <div className="h-full bg-coral" style={{ width: `${Math.min(100, (secondsLeft / CODE_LIFETIME) * 100)}%` }} />
        </div>
      </div>
    </>
  )
}
