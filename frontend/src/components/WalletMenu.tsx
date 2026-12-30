import { useState } from 'react'
import { network } from '../config'
import type { Wallet } from '../types'
import { formatBalance } from '../utils/format'
import { useWallet } from '../wallet/WalletContext'
import { GlassButton } from './GlassButton'

interface WalletMenuProps {
  wallet: Wallet
  onDisconnect: () => void
}

export function WalletMenu({ wallet, onDisconnect }: WalletMenuProps) {
  const { disconnect } = useWallet()
  const [isCopied, setIsCopied] = useState(false)

  async function copyAddress() {
    await navigator.clipboard.writeText(wallet.address)
    setIsCopied(true)
  }

  function handleDisconnect() {
    onDisconnect()
    disconnect()
  }

  return (
    // tabIndex keeps the menu open when the user clicks on its text
    <div
      tabIndex={-1}
      className="wallet-menu absolute top-[52px] right-0 z-30 flex w-[270px] flex-col gap-2.5 rounded-[22px] p-4 outline-none"
    >
      <p className="flex justify-between">
        <span className="text-mist">Network</span>
        <strong>{network.name}</strong>
      </p>
      <p className="flex justify-between">
        <span className="text-mist">Balance</span>
        <strong>{formatBalance(wallet.balance)}</strong>
      </p>
      <GlassButton onClick={copyAddress}>{isCopied ? 'Copied' : 'Copy address'}</GlassButton>
      <button type="button" onClick={handleDisconnect} className="lift min-h-11 rounded-full font-semibold">
        Disconnect
      </button>
      <p className="border-t border-mist/20 pt-2.5 text-sm text-mist">
        Disconnect only makes this app forget your address. To remove the permission, open MetaMask.
      </p>
    </div>
  )
}
