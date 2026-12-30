import { TornButton } from './TornButton'

// The entry QR page does not exist yet, so the button is disabled
export function EntryQrButton() {
  return (
    <div className="flex flex-col items-center gap-1">
      <TornButton disabled>Show entry QR</TornButton>
      <p className="text-sm font-medium">Not available yet</p>
    </div>
  )
}
