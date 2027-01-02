import { getAddress, isAddress } from 'ethers'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { ConnectPrompt } from '../components/ConnectPrompt'
import { EntryPass, EntryQr, PassMessage } from '../components/EntryPass'
import { GateStep } from '../components/GateStep'
import { GlassPanel } from '../components/GlassPanel'
import { useBackgroundPhoto } from '../components/Layout'
import { PageTitle } from '../components/PageTitle'
import { PillButton } from '../components/PillButton'
import { StepNumber } from '../components/StepNumber'
import { TicketLoader } from '../components/TicketLoader'
import { useNow } from '../hooks/useNow'
import { onTicketValidated, signEntryCode } from '../services/entryService'
import type { EntryCode, Ticket } from '../types'
import { getErrorMessage, isRejectedByUser } from '../utils/errors'
import { shortAddress } from '../utils/format'
import { useWallet } from '../wallet/WalletContext'

const ONE_SECOND = 1000

export function EntryQrPage() {
  const { ticketId = '' } = useParams()
  const { wallet } = useWallet()
  const backTo = { path: `/tickets/${ticketId}`, label: 'Ticket details' }

  if (!wallet) return <ConnectPrompt goal="make an entry QR" />
  return (
    <TicketLoader key={wallet.address} ticketId={ticketId} title="Entry QR" backTo={backTo}>
      {(ticket) => <EntryQrMaker ticket={ticket} walletAddress={wallet.address} backTo={backTo} />}
    </TicketLoader>
  )
}

// Explains why this ticket cannot have an entry QR now
function getRefusal(ticket: Ticket, walletAddress: string): string | undefined {
  if (ticket.owner !== walletAddress) return 'This ticket is in another wallet. Only its owner can make an entry QR.'
  if (ticket.used) return undefined
  if (ticket.invalidated) return "This ticket was refunded, so it can't be used for entry."
  if (!ticket.isEventActive) return 'Check-in is not open for this event now.'
  return undefined
}

interface EntryQrMakerProps {
  ticket: Ticket
  walletAddress: string
  backTo: { path: string; label: string }
}

type SigningState =
  | { step: 'idle' }
  | { step: 'signing' }
  | { step: 'rejected' }
  | { step: 'failed'; message: string }
  // The signature is kept only here, so it is lost when the page closes
  | { step: 'signed'; code: EntryCode }

function EntryQrMaker({ ticket, walletAddress, backTo }: EntryQrMakerProps) {
  const now = useNow(ONE_SECOND)
  const [gate, setGate] = useState('')
  const [signing, setSigning] = useState<SigningState>({ step: 'idle' })
  const [isUsed, setIsUsed] = useState(ticket.used)
  useBackgroundPhoto(ticket.photo)

  useEffect(() => onTicketValidated(ticket.id, () => setIsUsed(true)), [ticket.id])

  const refusal = getRefusal(ticket, walletAddress)
  if (refusal) {
    return (
      <div className="page-sections page-width flex flex-col gap-7 pt-8 pb-10">
        <PageTitle title="Entry QR" subtitle={refusal} shape="sun" shapeColor="text-ticket-green" backTo={backTo} />
      </div>
    )
  }

  function changeGate(newGate: string) {
    setGate(newGate)
    // The old code works only at the old gate
    setSigning({ step: 'idle' })
  }

  async function sign() {
    setSigning({ step: 'signing' })
    try {
      setSigning({ step: 'signed', code: await signEntryCode(ticket, getAddress(gate)) })
    } catch (error) {
      if (isRejectedByUser(error)) setSigning({ step: 'rejected' })
      else setSigning({ step: 'failed', message: getErrorMessage(error) })
    }
  }

  const isSigning = signing.step === 'signing'

  return (
    <div className="page-sections page-width flex flex-col gap-7 pt-8 pb-10">
      <PageTitle
        title="Entry QR"
        subtitle="Show it to the staff at the gate. It works once, for two minutes."
        shape="sun"
        shapeColor="text-ticket-green"
        backTo={backTo}
      />

      <div className="flex flex-col items-start gap-7 md:flex-row">
        <EntryPass ticket={ticket} gateName={isAddress(gate) ? shortAddress(gate) : 'Not chosen'}>
          {isUsed ? (
            <PassMessage title="You're checked in" text="This ticket has been used, so it can't make another code." />
          ) : (
            <SigningResult signing={signing} now={now} />
          )}
        </EntryPass>

        {!isUsed && (
          <div className="flex w-full min-w-0 flex-1 flex-col gap-5">
            <GateStep gate={gate} disabled={isSigning} onChange={changeGate} />
            <GlassPanel deep className="flex flex-col items-start gap-3.5 p-6">
              <div className="flex items-center gap-3">
                <StepNumber number={2} />
                <h2 className="text-lg leading-[1.3]">Sign with your wallet</h2>
              </div>
              <p className="text-mist">Signing is free and proves the ticket is yours.</p>
              <PillButton color="coral" disabled={!isAddress(gate) || isSigning} onClick={sign}>
                {signing.step === 'signed' ? 'Make a new code' : 'Sign and make QR'}
              </PillButton>
            </GlassPanel>
          </div>
        )}
      </div>
    </div>
  )
}

function SigningResult({ signing, now }: { signing: SigningState; now: Date }) {
  switch (signing.step) {
    case 'idle':
      return (
        <>
          <svg aria-hidden="true" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="#7b8794" strokeWidth="7">
            <path d="M8 38V8h30M82 8h30v30M112 82v30H82M38 112H8V82" />
            <path d="M38 38h16v16H38zM66 66h16v16H66zM66 38h16M38 66v16" strokeWidth="6" />
          </svg>
          <PassMessage title="Your code will appear here" />
        </>
      )
    case 'signing':
      return (
        <PassMessage
          title="Confirm in MetaMask"
          text="Check the ticket number and gate address, then sign the request."
        />
      )
    case 'rejected':
      return (
        <PassMessage
          isError
          title="You rejected the signature"
          text="No code was made. Without it you can't enter, so sign again when you are ready."
        />
      )
    case 'failed':
      return <PassMessage isError title="No code was made" text={signing.message} />
    case 'signed': {
      const secondsLeft = Math.ceil(Number(signing.code.request.deadline) - now.getTime() / 1000)
      if (secondsLeft <= 0) return <PassMessage isError title="Code expired" text="Sign again to make a new one." />
      return <EntryQr code={signing.code} secondsLeft={secondsLeft} />
    }
  }
}
