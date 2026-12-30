import { useEffect, useState, type ReactNode } from 'react'
import { connectWallet, getConnectedWallet } from '../services/walletService'
import type { Wallet } from '../types'
import { WalletContext } from './WalletContext'

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getConnectedWallet().then((connectedWallet) => {
      setWallet(connectedWallet)
      setIsLoading(false)
    })
  }, [])

  async function connect() {
    setWallet(await connectWallet())
  }

  function disconnect() {
    setWallet(null)
  }

  return <WalletContext value={{ wallet, isLoading, connect, disconnect }}>{children}</WalletContext>
}
