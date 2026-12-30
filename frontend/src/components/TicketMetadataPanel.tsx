import type { TicketMetadata } from '../types'
import { EventPhoto } from './EventPhoto'
import { GlassPanel } from './GlassPanel'

// React shows the name and the description only as text, never as HTML
export function TicketMetadataPanel({ metadata }: { metadata?: TicketMetadata }) {
  return (
    <GlassPanel deep className="p-6">
      <h2 className="mb-3 text-xl leading-[1.3]">Metadata</h2>
      {metadata ? (
        <div className="flex gap-4">
          {metadata.image && <EventPhoto photo={metadata.image} className="size-24 shrink-0 rounded-2xl" />}
          <div className="min-w-0 wrap-anywhere">
            <p className="font-bold">{metadata.name}</p>
            {metadata.description && <p className="mt-1 text-mist">{metadata.description}</p>}
          </div>
        </div>
      ) : (
        <p className="text-mist">The metadata could not be loaded. The ticket is still valid.</p>
      )}
    </GlassPanel>
  )
}
