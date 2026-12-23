import { GAME_LABELS } from './games'
import type { Game } from './types'

// Reads the listings.json made by the qolqa-slab-listings skill.

export interface ImportRow {
  photoFront: string
  photoBack: string | null
  game: Game
  card_name: string
  set_name: string
  card_number: string
  year: number | null
  language: string
  cert_number: string
  /** Kept as text so it can be edited in the preview */
  price: string
  marketPen: number | null
  description: string
  notes: string[]
  grade: unknown
}

const text = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '')

export function parseListings(json: string): ImportRow[] {
  let data: { format?: unknown; version?: unknown; listings?: unknown }
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error('El archivo JSON tiene un error de formato. Revisa comas y comillas.')
  }
  if (data?.format !== 'qolqa-slab-listings' || data.version !== 1 || !Array.isArray(data.listings)) {
    throw new Error('Este JSON no es una lista de cartas de Qolqa.')
  }
  return data.listings.map((l: Record<string, unknown>) => {
    const market = (l.pricing as { market_pen?: unknown } | null)?.market_pen
    return {
      photoFront: text(l.photo_front),
      photoBack: text(l.photo_back) || null,
      game: text(l.game) as Game,
      card_name: text(l.card_name),
      set_name: text(l.set_name),
      card_number: text(l.card_number),
      year: typeof l.year === 'number' ? l.year : null,
      language: text(l.language),
      cert_number: text(l.cert_number),
      price: text(l.price_pen),
      marketPen: typeof market === 'number' ? market : null,
      description: text(l.description),
      notes: Array.isArray(l.notes) ? l.notes.map(text).filter(Boolean) : [],
      grade: l.grade,
    }
  })
}

/** What stops a row from being imported. The server checks the fields again when saving. */
export function rowProblems(row: ImportRow, rows: ImportRow[], photos: Map<string, unknown>, existingCerts: Set<string>) {
  const out: string[] = []
  if (row.grade !== 10) out.push('No es PSA 10.')
  if (!row.card_name) out.push('Falta el nombre.')
  if (!(row.game in GAME_LABELS)) out.push('El juego no es válido.')
  if (!/^\d{7,10}$/.test(row.cert_number)) out.push('El número de certificado no es válido.')
  else if (existingCerts.has(row.cert_number)) out.push('Ya está en la tienda.')
  else if (rows.some((r) => r !== row && r.cert_number === row.cert_number)) out.push('Certificado repetido en el archivo.')
  if (!/^[1-9]\d*$/.test(row.price)) out.push('Falta el precio, en soles enteros.')
  for (const name of [row.photoFront, row.photoBack]) {
    if (name && !photos.has(name)) out.push(`Falta la foto ${name}.`)
  }
  if (!row.photoFront) out.push('Falta la foto frontal.')
  return out
}
