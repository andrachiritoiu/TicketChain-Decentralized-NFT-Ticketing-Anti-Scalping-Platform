import { createContext, useContext } from 'react'
import type { WalletState } from '../types'

interface WalletContextValue extends WalletState {
  connect: () => Promise<void>
  // Also cancels a connection that waits for an answer
  disconnect: () => void
  switchToAppNetwork: () => Promise<void>
}

export const WalletContext = createContext<WalletContextValue | null>(null)

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext)
  if (!value) {
    throw new Error('useWallet must be used inside WalletProvider')
  }
  return value
}
