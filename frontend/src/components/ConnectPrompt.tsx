import { useWalletStep } from '../wallet/useWalletStep'
import { TornButton } from './TornButton'

// Shown instead of the page until the wallet is ready
export function ConnectPrompt({ goal }: { goal?: string }) {
  const step = useWalletStep(goal)
  if (!step) return null

  return (
    <div className="page-sections page-width py-[72px]">
      <title>Connect your wallet | TicketChain</title>
      <div className="flex max-w-[640px] flex-col items-start gap-[18px]">
        <div role="status" className="flex flex-col gap-[18px]">
          <h1 className="text-[46px] leading-[1.05]">{step.title}</h1>
          <p className="max-w-[42ch] text-[17px]">{step.text}</p>
        </div>
        <TornButton to={step.action.to} onClick={step.action.onClick}>
          {step.action.label}
        </TornButton>
      </div>
    </div>
  )
}
