import { Link } from 'react-router'
import { GlassPanel } from './GlassPanel'
import { TornButton } from './TornButton'

export function EmptyTickets() {
  return (
    <GlassPanel className="flex flex-col items-center gap-[18px] px-10 pt-14 pb-12 text-center">
      <svg aria-hidden="true" width="330" height="150" viewBox="0 0 330 150" className="max-w-full">
        <g transform="rotate(-5 165 75)" className="stroke-mist" strokeWidth="2.5" strokeDasharray="8 7">
          <rect x="22" y="18" width="196" height="112" rx="22" fill="rgba(163,181,247,.16)" />
          <rect x="222" y="18" width="86" height="112" rx="22" fill="rgba(205,179,245,.16)" />
        </g>
        <g
          transform="translate(84 46) rotate(-5) scale(1.25)"
          className="fill-none stroke-sun"
          strokeWidth="2.6"
          strokeLinejoin="round"
        >
          <path d="M27 3l4 14 11-9-5 13 14 1-13 6 10 10-14-3 0 15-7-12-8 11 1-14-15 4 10-10-12-6 14-2-6-13 12 8z" />
        </g>
      </svg>
      <h2 className="text-[28px] leading-[1.2]">No tickets yet</h2>
      <p className="max-w-[40ch] text-[17px] text-mist">
        Pick an event and buy your first ticket, or look for a resold one in Marketplace.
      </p>
      <TornButton to="/events">See events</TornButton>
      <Link to="/marketplace" className="flex min-h-11 items-center font-semibold underline underline-offset-4">
        Go to Marketplace
      </Link>
    </GlassPanel>
  )
}
