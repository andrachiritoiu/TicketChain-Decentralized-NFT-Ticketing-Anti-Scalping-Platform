import { network } from '../config'
import { useWallet } from './WalletContext'

const INSTALL_PAGE = 'https://metamask.io/download/'

interface WalletStep {
  title: string
  text: string
  // A few words for the header
  note?: string
  // The one action the user can take, a link or a function
  action: { label: string; to?: string; onClick?: () => void }
}

// Tells the user what to do next until the wallet is ready
// goal = what the user wants to do on this page
export function useWalletStep(goal = 'see your tickets'): WalletStep | null {
  const { status, errorMessage, connect, disconnect, switchToAppNetwork } = useWallet()

  switch (status) {
    case 'notInstalled':
      return {
        title: `Install MetaMask to ${goal}`,
        text: 'MetaMask is a free browser extension that keeps your tickets. Install it, then reload this page.',
        action: { label: 'Install MetaMask', to: INSTALL_PAGE },
      }
    case 'notConnected':
      return {
        title: `Connect your wallet to ${goal}`,
        text: errorMessage ?? 'Your tickets are kept in your own wallet. Connecting only shows us your address.',
        note: errorMessage && 'Connection failed',
        action: { label: 'Connect MetaMask', onClick: connect },
      }
    case 'connecting':
      return {
        title: 'Waiting for MetaMask',
        text: 'Approve the connection in the MetaMask window.',
        note: 'Waiting for MetaMask…',
        action: { label: 'Cancel', onClick: disconnect },
      }
    case 'rejected':
      return {
        title: 'The connection was rejected',
        text: 'You rejected the request in MetaMask. We need your address to continue.',
        note: 'Request rejected',
        action: { label: 'Try again', onClick: connect },
      }
    case 'wrongNetwork':
      return {
        title: 'Your wallet is on another network',
        text: errorMessage ?? `TicketChain uses ${network.name}. Switch the network to ${goal}.`,
        note: 'Wrong network',
        action: { label: `Switch to ${network.name}`, onClick: switchToAppNetwork },
      }
    default:
      return null
  }
}
