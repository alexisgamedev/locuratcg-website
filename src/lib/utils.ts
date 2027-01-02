import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 1450 -> "S/ 1,450", 29.9 -> "S/ 29.90" */
export function formatSoles(value: number | null | undefined) {
  const n = Number(value || 0)
  const decimals = Number.isInteger(n) ? 0 : 2
  return 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}
