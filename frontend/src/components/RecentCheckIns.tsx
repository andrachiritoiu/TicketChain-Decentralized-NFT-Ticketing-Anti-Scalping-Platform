import { useCallback } from 'react'
import { useLoadedData } from '../hooks/useLoadedData'
import { getRecentCheckIns } from '../services/checkInService'
import { formatShortDate, formatTime } from '../utils/format'
import { GlassButton } from './GlassButton'
import { GlassPanel } from './GlassPanel'

export function RecentCheckIns({ validator }: { validator: string }) {
  const loadCheckIns = useCallback(() => getRecentCheckIns(validator), [validator])
  const { isLoading, data: checkIns, errorMessage, retry } = useLoadedData(loadCheckIns)

  return (
    <GlassPanel className="p-6">
      <h2 className="mb-3 text-lg leading-[1.3]">Recent check-ins</h2>
      {isLoading && <p role="status">Loading the check-ins…</p>}
      {errorMessage && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{errorMessage}</p>
          <GlassButton onClick={retry}>Try again</GlassButton>
        </div>
      )}
      {checkIns?.length === 0 && <p className="text-mist">Tickets you check in will appear here.</p>}
      <ul>
        {checkIns?.map((checkIn) => (
          <li key={checkIn.id} className="flex gap-4 border-t border-mist/15 py-[11px]">
            <strong className="w-[110px] shrink-0">Ticket #{checkIn.ticketId.toString()}</strong>
            <span className="min-w-0 flex-1">{checkIn.eventName}</span>
            <span className="text-mist">
              {formatShortDate(checkIn.date)}, {formatTime(checkIn.date)}
            </span>
          </li>
        ))}
      </ul>
    </GlassPanel>
  )
}
