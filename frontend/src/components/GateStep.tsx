import { isAddress } from 'ethers'
import { useState } from 'react'
import { GlassPanel } from './GlassPanel'
import { PillButton } from './PillButton'
import { QrCamera } from './QrCamera'
import { ScanFrame } from './ScanFrame'
import { StepNumber } from './StepNumber'

const WRONG_ADDRESS = 'Enter a full address: 0x followed by 40 characters.'

interface GateStepProps {
  gate: string
  disabled: boolean
  onChange: (gate: string) => void
}

// Step 1, the signed request must contain the address of the staff
export function GateStep({ gate, disabled, onChange }: GateStepProps) {
  const [isCameraOn, setIsCameraOn] = useState(false)
  const [cameraMessage, setCameraMessage] = useState<string>()

  const isWrong = gate !== '' && !isAddress(gate)
  const hint = isAddress(gate)
    ? 'The code will work only at this gate.'
    : 'Scan the code shown by the staff, or paste their address.'

  function readGate(text: string) {
    if (!isAddress(text)) {
      setCameraMessage('This is not a gate code. Scan the QR on the gate sign.')
      return
    }
    setIsCameraOn(false)
    setCameraMessage(undefined)
    onChange(text)
  }

  function showCameraError(message: string) {
    setIsCameraOn(false)
    setCameraMessage(message)
  }

  function toggleCamera() {
    setCameraMessage(undefined)
    setIsCameraOn(!isCameraOn)
  }

  return (
    <GlassPanel deep className="flex flex-col items-start gap-3.5 p-6">
      <div className="flex items-center gap-3">
        <StepNumber number={1} />
        <h2 className="text-lg leading-[1.3]">Choose your gate</h2>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <label htmlFor="gate" className="text-mist">
          Gate address
        </label>
        <input
          id="gate"
          value={gate}
          onChange={(event) => onChange(event.target.value.trim())}
          disabled={disabled}
          placeholder="0x…"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={isWrong}
          aria-describedby="gate-hint"
          className="min-h-[50px] w-full rounded-full border border-[#7485b5] bg-white px-[18px] text-night"
        />
        <p id="gate-hint" className={`text-[15px] ${isWrong ? 'text-[#ffa08a]' : 'text-mist'}`}>
          {isWrong ? WRONG_ADDRESS : hint}
        </p>
      </div>
      {isCameraOn && (
        <div className="relative flex h-[320px] w-full items-center justify-center overflow-hidden rounded-[20px] bg-photo">
          <QrCamera onRead={readGate} onError={showCameraError} />
          <ScanFrame />
        </div>
      )}
      {cameraMessage && <p role="alert">{cameraMessage}</p>}
      <PillButton disabled={disabled} onClick={toggleCamera}>
        {isCameraOn ? 'Stop camera' : 'Scan gate code'}
      </PillButton>
    </GlassPanel>
  )
}
