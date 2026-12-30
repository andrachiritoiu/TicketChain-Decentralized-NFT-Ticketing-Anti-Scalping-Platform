import { Link } from 'react-router'
import { Doodle, type DoodleShape } from './Doodle'

interface PageTitleProps {
  title: string
  subtitle?: string
  shape: DoodleShape
  // Text color class of the doodle
  shapeColor: string
  backTo?: { path: string; label: string }
}

export function PageTitle({ title, subtitle, shape, shapeColor, backTo }: PageTitleProps) {
  return (
    <div className="flex flex-col">
      {/* React moves this to the browser tab */}
      <title>{`${title} | TicketChain`}</title>
      {backTo && (
        <Link to={backTo.path} className="flex min-h-11 items-center gap-2 self-start font-semibold text-mist">
          <svg aria-hidden="true" width="9" height="14" viewBox="0 0 9 14" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M7 1L2 7l5 6" />
          </svg>
          {backTo.label}
        </Link>
      )}
      <h1 className="flex items-center gap-3.5 text-[40px] leading-[1.1]">
        {title}
        <Doodle shape={shape} size={34} strokeWidth={3.4} className={shapeColor} />
      </h1>
      {subtitle && <p className="mt-2 text-[17px] text-mist">{subtitle}</p>}
    </div>
  )
}
