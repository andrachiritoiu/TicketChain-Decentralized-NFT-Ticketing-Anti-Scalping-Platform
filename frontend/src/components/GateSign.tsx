import { useState } from 'react'
import { GlassButton } from './GlassButton'
import { GlassPanel } from './GlassPanel'
import { QrCode } from './QrCode'
import { StepNumber } from './StepNumber'

const STEPS = [
  { title: 'Open your ticket', text: 'Tap Show entry QR.' },
  { title: 'Scan this gate code', text: 'It tells the app which gate you are at.' },
  { title: 'Show your own QR', text: 'The staff scan it and let you in.' },
]

// The attendee scans this sign first, because the signed request contains the address of the staff
export function GateSign({ address }: { address: string }) {
  const [isCopied, setIsCopied] = useState(false)

  async function copyAddress() {
    await navigator.clipboard.writeText(address)
    setIsCopied(true)
  }

  return (
    <section aria-label="Gate sign">
      <GlassPanel className="p-4">
        <div className="flex items-center gap-5 rounded-[20px] bg-linear-150 from-[#e2fbd3] to-ticket-green to-55% px-[26px] py-5 text-night">
          <svg
            aria-hidden="true"
            width="48"
            height="48"
            viewBox="0 0 58 58"
            fill="none"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M28 6h22v46H28M6 29h30M25 17l12 12-12 12" />
          </svg>
          <h2 className="text-[38px] leading-[1.1]">Gate</h2>
        </div>

        <div className="flex flex-col items-center gap-10 pt-7 pr-3 pb-3 pl-[26px] md:flex-row">
          <div className="flex min-w-0 flex-1 flex-col gap-[26px]">
            <ol className="flex flex-col gap-5">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <StepNumber number={index + 1} />
                  <div>
                    <p className="text-[19px] leading-[1.35] font-bold">{step.title}</p>
                    <p className="text-mist">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-mist/20 pt-5">
              <div className="min-w-0 text-[15px]">
                <p className="text-mist">Gate address</p>
                <p className="font-semibold wrap-anywhere">{address}</p>
              </div>
              <GlassButton onClick={copyAddress}>{isCopied ? 'Copied' : 'Copy address'}</GlassButton>
            </div>
          </div>
          <div className="w-[340px] max-w-full shrink-0 rounded-[22px] bg-white p-9">
            <QrCode text={address} label="Gate address QR code" />
          </div>
        </div>
      </GlassPanel>
    </section>
  )
}
