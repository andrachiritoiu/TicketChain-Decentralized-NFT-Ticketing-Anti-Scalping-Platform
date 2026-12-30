import { Doodle } from './Doodle'
import { GlassPanel } from './GlassPanel'

export function LoadingPanel({ text }: { text: string }) {
  return (
    <GlassPanel className="flex items-center justify-center gap-4 px-10 py-14">
      <Doodle shape="burst" size={34} strokeWidth={3.4} className="doodle-loading text-sun" />
      <p role="status" className="text-[17px] font-medium">
        {text}
      </p>
    </GlassPanel>
  )
}
