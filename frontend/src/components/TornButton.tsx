import type { ReactNode } from 'react'
import { Link } from 'react-router'

interface TornButtonProps {
  children: ReactNode
  // With "to" it is a link, without it is a button
  to?: string
  onClick?: () => void
  disabled?: boolean
}

export function TornButton({ children, to, onClick, disabled }: TornButtonProps) {
  const className = 'lift inline-block rounded-xl disabled:cursor-not-allowed disabled:opacity-60'
  const label = (
    <span className="torn-shape title-font block -rotate-2 bg-coral px-7 py-[15px] text-center text-[17px] leading-[1.2] text-night">
      {children}
    </span>
  )

  if (to) {
    return (
      <Link to={to} className={className}>
        {label}
      </Link>
    )
  }

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>
      {label}
    </button>
  )
}
