import { BrowserProvider, getAddress, toQuantity } from 'ethers'
import { network } from '../config'
import type { Wallet, WalletState } from '../types'
import { getErrorCode } from '../utils/errors'

// Remembers that the user pressed Disconnect, so a page reload does not connect again
const DISCONNECTED_KEY = 'ticketchain-disconnected'

// MetaMask uses this code for a network that it does not know
const UNKNOWN_NETWORK = 4902

function getMetaMask(): EthereumProvider | undefined {
  return window.ethereum?.isMetaMask ? window.ethereum : undefined
}

async function askMetaMask(method: string, params?: unknown[]): Promise<unknown> {
  const metaMask = getMetaMask()
  if (!metaMask) throw new Error('MetaMask is not installed')
  return metaMask.request({ method, params })
}

async function getBalance(address: string): Promise<bigint | undefined> {
  try {
    return await new BrowserProvider(getMetaMask()!).getBalance(address)
  } catch {
    return undefined
  }
}

// Asks MetaMask what is connected now, without opening it
export async function readWallet(): Promise<WalletState> {
  if (!getMetaMask()) return { status: 'notInstalled' }

  const accounts = (await askMetaMask('eth_accounts')) as string[]
  const isDisconnected = localStorage.getItem(DISCONNECTED_KEY) !== null
  if (accounts.length === 0 || isDisconnected) return { status: 'notConnected' }

  const chainId = Number(await askMetaMask('eth_chainId'))
  if (chainId !== network.chainId) return { status: 'wrongNetwork' }

  // getAddress writes the address in the same form as the contract answers
  const address = getAddress(accounts[0])
  const wallet: Wallet = { address, balance: await getBalance(address) }
  return { status: 'connected', wallet }
}

// Opens MetaMask, where the user approves or rejects the request
export async function requestConnection(): Promise<void> {
  localStorage.removeItem(DISCONNECTED_KEY)
  await askMetaMask('eth_requestAccounts')
}

// Our app forgets the wallet, but MetaMask still remembers the permission
export function forgetWallet(): void {
  localStorage.setItem(DISCONNECTED_KEY, 'true')
}

export async function switchNetwork(): Promise<void> {
  const chainId = toQuantity(network.chainId)
  try {
    await askMetaMask('wallet_switchEthereumChain', [{ chainId }])
  } catch (error) {
    if (getErrorCode(error) !== UNKNOWN_NETWORK) throw error

    // MetaMask adds the network and then offers to switch to it
    await askMetaMask('wallet_addEthereumChain', [
      {
        chainId,
        chainName: network.name,
        rpcUrls: [network.rpcUrl],
        nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      },
    ])
  }
}

// Calls the function when the user changes the account or the network in MetaMask
// Returns a function that stops listening
export function onWalletChange(listener: () => void): () => void {
  const metaMask = getMetaMask()
  metaMask?.on('accountsChanged', listener)
  metaMask?.on('chainChanged', listener)

  return () => {
    metaMask?.removeListener('accountsChanged', listener)
    metaMask?.removeListener('chainChanged', listener)
  }
}
