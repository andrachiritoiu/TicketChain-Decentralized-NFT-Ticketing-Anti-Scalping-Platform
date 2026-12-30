// The settings from the .env file, all of them are public

interface Network {
  chainId: number
  name: string
  // Used only when MetaMask does not know the network yet
  rpcUrl: string
}

const ANVIL: Network = { chainId: 31337, name: 'Anvil', rpcUrl: 'http://127.0.0.1:8545' }
const SEPOLIA: Network = {
  chainId: 11155111,
  name: 'Sepolia',
  rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
}

// Any other value means Anvil
export const network = import.meta.env.VITE_CHAIN_ID === '11155111' ? SEPOLIA : ANVIL

export const ticketNftAddress: string = import.meta.env.VITE_TICKET_NFT_ADDRESS ?? ''
export const eventManagerAddress: string = import.meta.env.VITE_EVENT_MANAGER_ADDRESS ?? ''
export const deploymentBlock = Number(import.meta.env.VITE_DEPLOYMENT_BLOCK ?? 0)
export const ipfsGateway: string = import.meta.env.VITE_IPFS_GATEWAY || 'https://ipfs.io/ipfs/'
