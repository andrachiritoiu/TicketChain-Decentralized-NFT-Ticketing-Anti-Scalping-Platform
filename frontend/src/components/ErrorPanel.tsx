import { GlassPanel } from './GlassPanel'
import { TornButton } from './TornButton'

interface ErrorPanelProps {
  title: string
  message: string
  onRetry: () => void
}

export function ErrorPanel({ title, message, onRetry }: ErrorPanelProps) {
  return (
    <GlassPanel className="flex flex-col items-center gap-[18px] px-10 py-12 text-center">
      <div role="alert" className="flex flex-col gap-2.5">
        <h2 className="text-[24px] leading-[1.2]">{title}</h2>
        <p className="max-w-[46ch] text-[17px] text-mist">{message}</p>
      </div>
      <TornButton onClick={onRetry}>Try again</TornButton>
    </GlassPanel>
  )
}
