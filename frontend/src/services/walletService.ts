import { sampleWallet } from '../data/sampleData'
import type { Wallet } from '../types'

// The wallet that is already connected when the app opens, or null
export async function getConnectedWallet(): Promise<Wallet | null> {
  return sampleWallet
}

export async function connectWallet(): Promise<Wallet> {
  return sampleWallet
}
