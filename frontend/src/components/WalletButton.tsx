import { useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useWallet } from '../wallet/WalletContext'
import { useWalletStep } from '../wallet/useWalletStep'
import { shortAddress } from '../utils/format'
import { GlassButton } from './GlassButton'
import { GlassLink } from './GlassLink'
import { WalletMenu } from './WalletMenu'

export function WalletButton() {
  const { wallet } = useWallet()
  const step = useWalletStep()
  const [isOpen, setIsOpen] = useState(false)

  if (step) {
    const { label, to, onClick } = step.action
    if (to) return <GlassLink to={to}>{label}</GlassLink>
    return (
      <div className="flex items-center gap-3">
        {step.note && <span className="text-sm text-mist">{step.note}</span>}
        <GlassButton color="coral" title={step.text} onClick={onClick}>
          {label}
        </GlassButton>
      </div>
    )
  }

  if (!wallet) return null

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') setIsOpen(false)
  }

  // Closes the menu when the focus moves outside of it
  function closeOnLeave(event: FocusEvent) {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
  }

  return (
    <div className="relative" onKeyDown={closeOnEscape} onBlur={closeOnLeave}>
      <GlassButton aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span aria-hidden="true" className="size-2.5 rounded-full bg-online" />
        {shortAddress(wallet.address)}
        <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 1l5 5 5-5" />
        </svg>
      </GlassButton>
      {isOpen && <WalletMenu wallet={wallet} onDisconnect={() => setIsOpen(false)} />}
    </div>
  )
}
