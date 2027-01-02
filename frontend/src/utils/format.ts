import { formatEther } from 'ethers'

const MINUTE = 60_000

function plural(count: number, unit: string): string {
  return count === 1 ? `1 ${unit}` : `${count} ${unit}s`
}

// Example: 30 Dec 2026
export function formatDate(date: Date): string {
  const month = date.toLocaleDateString('en-US', { month: 'short' })
  return `${date.getDate()} ${month} ${date.getFullYear()}`
}

// Example: 30 Dec
export function formatShortDate(date: Date): string {
  const month = date.toLocaleDateString('en-US', { month: 'short' })
  return `${date.getDate()} ${month}`
}

// Example: Wed 30 Dec 2026
export function formatLongDate(date: Date): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' })
  return `${weekday} ${formatDate(date)}`
}

// Example: 18:00
export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

// Example: 5 hours
export function formatTimeLeft(from: Date, to: Date): string {
  const minutes = Math.ceil((to.getTime() - from.getTime()) / MINUTE)
  if (minutes < 60) return plural(minutes, 'minute')

  const hours = Math.round(minutes / 60)
  if (hours < 24) return plural(hours, 'hour')

  return plural(Math.round(hours / 24), 'day')
}

// Example: 2h 30m
export function formatDuration(from: Date, to: Date): string {
  const minutes = Math.round((to.getTime() - from.getTime()) / MINUTE)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

// Example: 0.05 ETH
export function formatEth(wei: bigint): string {
  return `${formatEther(wei).replace(/\.0$/, '')} ETH`
}

// Example: 1.2432 ETH, a balance has too many decimals to show them all
export function formatBalance(wei: bigint | undefined): string {
  if (wei === undefined) return 'Not available'
  const [whole, decimals] = formatEther(wei).split('.')
  return `${whole}.${decimals.slice(0, 4)}`.replace(/\.0$/, '') + ' ETH'
}

// Example: 0x71C4…9A3e
export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

// Example: 0.000079 ETH, a gas cost is very small so only its first two digits matter
export function formatGasCost(wei: bigint): string {
  return `${Number(formatEther(wei)).toLocaleString('en-US', { maximumSignificantDigits: 2 })} ETH`
}

// Example: 1:44
export function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
