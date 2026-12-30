import { useWallet } from '../wallet/WalletContext'
import { TornButton } from './TornButton'

// Shown instead of the tickets when no wallet is connected
export function ConnectPrompt() {
  const { connect } = useWallet()

  return (
    <div className="page-sections page-width py-[72px]">
      <title>Connect your wallet | TicketChain</title>
      <div className="flex max-w-[640px] flex-col items-start gap-[18px]">
        <h1 className="text-[46px] leading-[1.05]">Connect your wallet to see your tickets</h1>
        <p className="max-w-[42ch] text-[17px]">
          Your tickets are kept in your own wallet. Connecting only shows us your address.
        </p>
        <TornButton onClick={connect}>Connect MetaMask</TornButton>
      </div>
    </div>
  )
}
