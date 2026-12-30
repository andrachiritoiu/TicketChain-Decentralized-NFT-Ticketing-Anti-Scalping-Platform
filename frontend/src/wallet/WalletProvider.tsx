import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  forgetWallet,
  onWalletChange,
  readWallet,
  requestConnection,
  switchNetwork,
} from '../services/walletService'
import type { WalletState } from '../types'
import { getErrorMessage, isRejectedByUser } from '../utils/errors'
import { WalletContext } from './WalletContext'

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({ status: 'loading' })
  // Counts the actions, so the answer of an older action is ignored
  const lastAction = useRef(0)

  const refresh = useCallback(async () => {
    const action = ++lastAction.current
    let newState: WalletState
    try {
      newState = await readWallet()
    } catch (error) {
      newState = { status: 'notConnected', errorMessage: getErrorMessage(error) }
    }
    if (action === lastAction.current) setState(newState)
  }, [])

  useEffect(() => {
    refresh()
    return onWalletChange(refresh)
  }, [refresh])

  async function connect() {
    const action = ++lastAction.current
    setState({ status: 'connecting' })
    try {
      await requestConnection()
      if (action === lastAction.current) await refresh()
    } catch (error) {
      if (action !== lastAction.current) return
      if (isRejectedByUser(error)) setState({ status: 'rejected' })
      else setState({ status: 'notConnected', errorMessage: getErrorMessage(error) })
    }
  }

  function disconnect() {
    lastAction.current++
    forgetWallet()
    setState({ status: 'notConnected' })
  }

  async function switchToAppNetwork() {
    try {
      await switchNetwork()
      await refresh()
    } catch (error) {
      setState({ status: 'wrongNetwork', errorMessage: getErrorMessage(error) })
    }
  }

  return <WalletContext value={{ ...state, connect, disconnect, switchToAppNetwork }}>{children}</WalletContext>
}
