import { useCallback } from 'react'
import { useLoadedData } from '../hooks/useLoadedData'
import { getTicketHistory } from '../services/ticketService'
import type { Ticket } from '../types'
import { formatDate } from '../utils/format'
import { GlassButton } from './GlassButton'
import { GlassPanel } from './GlassPanel'
import { InfoRow } from './InfoRow'

export function TicketHistory({ ticket, walletAddress }: { ticket: Ticket; walletAddress: string }) {
  const loadHistory = useCallback(() => getTicketHistory(ticket, walletAddress), [ticket, walletAddress])
  const { isLoading, data: history, errorMessage, retry } = useLoadedData(loadHistory)

  return (
    <GlassPanel deep className="p-6">
      <h2 className="mb-3 text-xl leading-[1.3]">History</h2>
      {isLoading && <p role="status">Loading the history…</p>}
      {errorMessage && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{errorMessage}</p>
          <GlassButton onClick={retry}>Try again</GlassButton>
        </div>
      )}
      <dl>
        {history?.map((entry) => (
          <InfoRow key={entry.id} label={formatDate(entry.date)} value={entry.text} />
        ))}
      </dl>
    </GlassPanel>
  )
}
