import { useState, type FormEvent } from 'react'
import { GlassPanel } from './GlassPanel'
import { PillButton } from './PillButton'

interface PasteCodeProps {
  disabled: boolean
  onRead: (text: string) => void
}

// For a gate without a camera
export function PasteCode({ disabled, onRead }: PasteCodeProps) {
  const [text, setText] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    onRead(text.trim())
    setText('')
  }

  return (
    <GlassPanel className="p-6">
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="entry-code" className="text-mist">
          No camera? Paste the entry code
        </label>
        <div className="flex flex-wrap gap-3">
          <input
            id="entry-code"
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="min-h-[50px] min-w-0 flex-1 rounded-full border border-[#7485b5] bg-white px-[18px] text-night"
          />
          <PillButton type="submit" disabled={disabled || text.trim() === ''}>
            Check code
          </PillButton>
        </div>
      </form>
    </GlassPanel>
  )
}
