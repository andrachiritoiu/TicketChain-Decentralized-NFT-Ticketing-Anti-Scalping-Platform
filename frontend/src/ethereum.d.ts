// The object that MetaMask adds to the page
interface EthereumProvider {
  isMetaMask?: boolean
  request(request: { method: string; params?: unknown[] }): Promise<unknown>
  on(eventName: string, listener: () => void): void
  removeListener(eventName: string, listener: () => void): void
}

interface Window {
  ethereum?: EthereumProvider
}
