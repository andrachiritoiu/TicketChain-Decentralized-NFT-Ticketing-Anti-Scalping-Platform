import type { ReactNode } from 'react'
import type { Ticket } from '../types'
import { formatEth, formatLongDate } from '../utils/format'
import { getTicketFact, getTicketState, STATE_LABELS } from '../utils/ticketStatus'
import { Doodle, TICKET_SHAPES } from './Doodle'
import { EventPhoto } from './EventPhoto'
import { EventTimeline } from './EventTimeline'
import { Pill } from './Pill'
import { StatusSticker } from './StatusSticker'
import { TICKET_BACKGROUNDS } from './ticketColors'

interface LargeTicketProps {
  ticket: Ticket
  now: Date
  // Buttons at the bottom of the right piece, the category and price then move to the left piece
  children?: ReactNode
}

export function LargeTicket({ ticket, now, children }: LargeTicketProps) {
  const background = TICKET_BACKGROUNDS[ticket.color]
  const state = getTicketState(ticket, now)
  const fact = getTicketFact(ticket, now)

  return (
    <article className="ticket relative mt-2 flex flex-col text-night lg:flex-row">
      <div className="absolute -top-4 left-[22px] z-10">
        <StatusSticker label={STATE_LABELS[state]} />
      </div>

      <div className={`ticket-piece flex min-h-[290px] min-w-0 flex-1 gap-5 rounded-[30px] p-4 ${background}`}>
        <div className="flex min-w-0 flex-1 flex-col gap-4 pt-[26px] pb-2 pl-3.5">
          <h3 className="text-[34px] leading-[1.1]">{ticket.eventName}</h3>
          <div className="flex">
            <Pill>{formatLongDate(ticket.startsAt)}</Pill>
          </div>
          <EventTimeline ticket={ticket} now={now} />
          <div className="mt-auto leading-[1.6] font-medium">
            <p>Location: {ticket.venue}</p>
            {children && <p>Category: {ticket.category}</p>}
            {children && <p>Original price: {formatEth(ticket.originalPrice)}</p>}
          </div>
        </div>
        <EventPhoto photo={ticket.photo} className="hidden w-[330px] shrink rounded-[20px] sm:block" />
      </div>

      <div
        className={`ticket-piece ticket-seam relative flex flex-col justify-between gap-4 rounded-[30px] px-[22px] py-6 lg:w-[300px] lg:shrink-0 ${background}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[15px] font-medium">Ticket</p>
            <p className="title-font text-[40px] leading-[1.1]">#{ticket.id.toString()}</p>
          </div>
          <Doodle shape={TICKET_SHAPES[ticket.color]} size={54} />
        </div>
        {!children && (
          <div className="leading-[1.3]">
            <p className="text-[15px] font-medium">Category</p>
            <p className="text-lg font-bold">{ticket.category}</p>
            <p className="mt-3 text-[15px] font-medium">Original price</p>
            <p className="text-lg font-bold wrap-anywhere">{formatEth(ticket.originalPrice)}</p>
          </div>
        )}
        <div className="border-t-2 border-dashed border-night/45 pt-4">
          <p className="text-[15px] font-medium">{fact.label}</p>
          <p className="title-font text-[30px] leading-[1.2] whitespace-nowrap">{fact.value}</p>
        </div>
        {children}
      </div>
    </article>
  )
}
