import { useState } from 'react'
import { CheckInResult } from '../components/CheckInResult'
import { ConnectPrompt } from '../components/ConnectPrompt'
import { GateSign } from '../components/GateSign'
import { PageTitle } from '../components/PageTitle'
import { PasteCode } from '../components/PasteCode'
import { PillButton } from '../components/PillButton'
import { RecentCheckIns } from '../components/RecentCheckIns'
import { ScannerCamera } from '../components/ScannerCamera'
import { useCheckIn } from '../hooks/useCheckIn'
import { useWallet } from '../wallet/WalletContext'

export function ScannerPage() {
  const { wallet } = useWallet()

  if (!wallet) return <ConnectPrompt goal="scan tickets" />
  // The key starts the scanner again for another account
  return <Scanner key={wallet.address} validator={wallet.address} />
}

function Scanner({ validator }: { validator: string }) {
  const [isGateOpen, setIsGateOpen] = useState(false)
  const [isCameraOn, setIsCameraOn] = useState(false)
  const { state, readCode, checkIn, scanNext } = useCheckIn(validator)

  const isReady = state.step === 'ready'
  const isSending = state.step === 'confirming' || state.step === 'waiting'

  return (
    <div className="page-sections page-width flex flex-col gap-7 pt-8 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <PageTitle
          title="Scan tickets"
          subtitle="For the staff at the gate."
          shape="star"
          shapeColor="text-ticket-green"
        />
        <PillButton color="coral" disabled={isSending} onClick={() => setIsGateOpen(!isGateOpen)}>
          {isGateOpen ? 'Back to scanning' : 'Show gate code'}
        </PillButton>
      </div>

      {isGateOpen ? (
        <GateSign address={validator} />
      ) : (
        <>
          {/* The two cards of a grid row always have the same height */}
          <div className="grid gap-5 md:grid-cols-2">
            <ScannerCamera isOn={isCameraOn} isReady={isReady} onTurnOn={setIsCameraOn} onRead={readCode} />
            <CheckInResult state={state} onCheckIn={checkIn} onScanNext={scanNext} />
          </div>
          <PasteCode disabled={!isReady} onRead={readCode} />
          {/* The new key loads the list again after each check-in */}
          <RecentCheckIns key={state.step === 'done' ? 'after' : 'before'} validator={validator} />
        </>
      )}
    </div>
  )
}
