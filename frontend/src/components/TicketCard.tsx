import { Link } from 'react-router'
import type { Ticket } from '../types'
import { formatLongDate, formatTime } from '../utils/format'
import { getTicketFact, getTicketSection, getTicketState, STATE_LABELS } from '../utils/ticketStatus'
import { Doodle, TICKET_SHAPES } from './Doodle'
import { EventPhoto } from './EventPhoto'
import { Pill } from './Pill'
import { TICKET_BACKGROUNDS } from './ticketColors'

// A small ticket in a list, the whole card is a link to its details
export function TicketCard({ ticket, now }: { ticket: Ticket; now: Date }) {
  const background = TICKET_BACKGROUNDS[ticket.color]
  const isPast = getTicketSection(ticket, now) === 'past'
  const fact = getTicketFact(ticket, now)

  return (
    <Link to={`/tickets/${ticket.id}`} className="ticket lift flex flex-col rounded-[26px] text-night lg:flex-row">
      <div className={`ticket-piece flex min-w-0 flex-1 items-center gap-5 rounded-[26px] p-3 ${background}`}>
        <EventPhoto photo={ticket.photo} faded={isPast} className="h-[116px] w-[170px] shrink-0 rounded-2xl" />
        <div className="flex min-w-0 flex-col gap-2.5">
          <h3 className="text-[22px] leading-[1.15]">{ticket.eventName}</h3>
          <div className="flex flex-wrap gap-1.5">
            <Pill>{formatLongDate(ticket.startsAt)}</Pill>
            <Pill>{formatTime(ticket.startsAt)}</Pill>
          </div>
          <p className="text-[15px] font-medium">{ticket.venue}</p>
        </div>
        <Doodle shape={TICKET_SHAPES[ticket.color]} size={46} className="mr-3.5 ml-auto hidden sm:block" />
      </div>

      <div
        className={`ticket-piece ticket-seam relative flex flex-col justify-center gap-3 rounded-[26px] px-[22px] py-4 lg:w-[300px] lg:shrink-0 ${background}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="title-font text-xl">#{ticket.id.toString()}</span>
          <Pill filled>{STATE_LABELS[getTicketState(ticket, now)]}</Pill>
        </div>
        <div className="flex items-baseline justify-between gap-2 border-t-2 border-dashed border-night/45 pt-3.5">
          <span className="text-[15px] font-semibold">{fact.label}</span>
          <span className="title-font text-xl leading-[1.2] whitespace-nowrap">{fact.value}</span>
        </div>
      </div>
    </Link>
  )
}
