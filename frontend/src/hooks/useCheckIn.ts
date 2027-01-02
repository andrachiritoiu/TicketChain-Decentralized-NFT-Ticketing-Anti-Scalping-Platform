import { useRef, useState } from 'react'
import {
  estimateCheckInCost,
  findProblem,
  sendCheckIn,
  type CheckInProblem,
} from '../services/checkInService'
import type { EntryCode } from '../types'
import { decodeEntryCode } from '../utils/entryCode'
import { getErrorMessage, isRejectedByUser } from '../utils/errors'

export type CheckInState =
  | { step: 'ready' }
  | { step: 'checking' }
  | { step: 'badCode' }
  | { step: 'problem'; problem: CheckInProblem }
  | { step: 'valid'; code: EntryCode; cost: bigint }
  | { step: 'confirming'; code: EntryCode }
  | { step: 'waiting'; code: EntryCode }
  | { step: 'done'; code: EntryCode }
  | { step: 'rejected'; code: EntryCode }
  | { step: 'failed'; title: string; message: string }

// Leads one ticket from the scan to the confirmed check-in
export function useCheckIn(validator: string) {
  const [state, setState] = useState<CheckInState>({ step: 'ready' })
  // A ref changes at once, so a double click or a second scan cannot start two actions
  const isBusy = useRef(false)

  // errorTitle = shown when the action fails
  async function runOnce(errorTitle: string, action: () => Promise<void>) {
    if (isBusy.current) return
    isBusy.current = true
    try {
      await action()
    } catch (error) {
      setState({ step: 'failed', title: errorTitle, message: getErrorMessage(error) })
    } finally {
      isBusy.current = false
    }
  }

  function readCode(text: string) {
    // One result at a time, the staff press a button before the next scan
    if (state.step !== 'ready') return

    return runOnce('Not checked', async () => {
      const code = decodeEntryCode(text)
      if (!code) return setState({ step: 'badCode' })

      setState({ step: 'checking' })
      const problem = await findProblem(code, validator)
      if (problem) return setState({ step: 'problem', problem })

      setState({ step: 'valid', code, cost: await estimateCheckInCost(code, validator) })
    })
  }

  function checkIn(code: EntryCode) {
    return runOnce('Not confirmed', async () => {
      setState({ step: 'confirming', code })
      try {
        await sendCheckIn(code, validator, () => setState({ step: 'waiting', code }))
        setState({ step: 'done', code })
      } catch (error) {
        if (!isRejectedByUser(error)) throw error
        setState({ step: 'rejected', code })
      }
    })
  }

  function scanNext() {
    if (!isBusy.current) setState({ step: 'ready' })
  }

  return { state, readCode, checkIn, scanNext }
}
