import type { Ticket } from '../types'
import { formatDuration, formatTime } from '../utils/format'
import { getEventProgress } from '../utils/ticketStatus'
import { TICKET_BACKGROUNDS } from './ticketColors'

// A line from the start to the end of the event, with a small ticket at the current time
export function EventTimeline({ ticket, now }: { ticket: Ticket; now: Date }) {
  const progress = getEventProgress(ticket, now)
  const isRunning = progress > 0 && progress < 100

  return (
    <div className="flex max-w-[440px] flex-col gap-1">
      <div className="flex items-baseline justify-between">
        <span className="title-font text-[19px]">{formatTime(ticket.startsAt)}</span>
        <span className="text-[15px] font-bold">{formatDuration(ticket.startsAt, ticket.endsAt)}</span>
        <span className="title-font text-[19px]">{formatTime(ticket.endsAt)}</span>
      </div>

      <div aria-hidden="true" className="relative mx-1.5 h-[18px]">
        <span className="absolute inset-x-0 top-2 border-t-2 border-dashed border-night" />
        <span className="absolute top-[7px] left-0 h-1 bg-night" style={{ width: `${progress}%` }} />
        <span className="absolute top-[3px] -left-1.5 size-3 rounded-full bg-night" />
        <span
          className={`absolute top-[3px] -right-1.5 size-3 rounded-full border-[2.5px] border-night ${TICKET_BACKGROUNDS[ticket.color]}`}
        />
        {isRunning && (
          <svg
            width="28"
            height="18"
            viewBox="0 0 28 18"
            className="absolute top-0 -ml-3.5"
            style={{ left: `${progress}%` }}
          >
            <path
              d="M4 1h20a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6V3a2 2 0 0 1 2-2z"
              className="fill-sun stroke-night"
              strokeWidth="2"
            />
          </svg>
        )}
      </div>

      <div className="flex justify-between text-sm font-medium">
        <span>Starts</span>
        <span>Ends</span>
      </div>
    </div>
  )
}
