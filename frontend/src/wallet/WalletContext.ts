import { createContext, useContext } from 'react'
import type { Wallet } from '../types'

interface WalletContextValue {
  wallet: Wallet | null
  // True until we know if a wallet is connected
  isLoading: boolean
  connect: () => Promise<void>
  disconnect: () => void
}

export const WalletContext = createContext<WalletContextValue | null>(null)

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext)
  if (!value) {
    throw new Error('useWallet must be used inside WalletProvider')
  }
  return value
}
