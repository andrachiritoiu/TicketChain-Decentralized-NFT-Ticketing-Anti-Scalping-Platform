import { useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useWallet } from '../wallet/WalletContext'
import { shortAddress } from '../utils/format'
import { GlassButton } from './GlassButton'
import { WalletMenu } from './WalletMenu'

export function WalletButton() {
  const { wallet, isLoading, connect } = useWallet()
  const [isOpen, setIsOpen] = useState(false)

  if (isLoading) return null

  if (!wallet) {
    return (
      <GlassButton color="coral" onClick={connect}>
        Connect MetaMask
      </GlassButton>
    )
  }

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
