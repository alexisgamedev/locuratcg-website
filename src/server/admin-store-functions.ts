// Server functions for managing the store. Every one of them checks requireAdmin() first.
import { createServerFn } from '@tanstack/react-start'
import { requireAdmin } from './auth.server'
import { db, newId, now } from './db.server'
import { adminCancelOrder, adminConfirmPayment, adminFulfillOrder, releaseExpiredOrders } from './orders.server'
import { GAME_LABELS } from '@/lib/games'
import type { Order, Slab, SlabInput } from '@/lib/types'

const byId = (d: { id: string }) => ({ id: String(d.id) })

export const adminListSlabs = createServerFn({ method: 'GET' }).handler(async () => {
  requireAdmin()
  releaseExpiredOrders()
  return db
    .prepare(
      `SELECT * FROM slabs
       ORDER BY CASE status WHEN 'reserved' THEN 0 WHEN 'available' THEN 1 WHEN 'draft' THEN 2 ELSE 3 END, created_date DESC`,
    )
    .all<Slab>()
})

export const adminGetSlab = createServerFn({ method: 'GET' })
  .validator(byId)
  .handler(async ({ data }) => {
    requireAdmin()
    releaseExpiredOrders()
    return db.prepare('SELECT * FROM slabs WHERE id = ?').get<Slab>(data.id) ?? null
  })

function validateSlab(d: SlabInput): SlabInput {
  const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max) || null
  const image = (v: unknown) => {
    const url = text(v, 1000)
    if (url && !/^(https:\/\/|\/uploads\/)/.test(url)) {
      throw new Error('La imagen debe ser un archivo subido o un enlace https://.')
    }
    return url
  }
  if (!(d.game in GAME_LABELS)) throw new Error('Elige un juego.')
  if (d.status !== 'draft' && d.status !== 'available') throw new Error('El estado no es válido.')
  const card_name = text(d.card_name, 160)
  if (!card_name) throw new Error('Ponle un nombre a la carta.')
  const cert_number = String(d.cert_number ?? '').replace(/\s/g, '')
  if (!/^\d{7,10}$/.test(cert_number)) throw new Error('El número de certificado de PSA debe tener entre 7 y 10 dígitos.')
  const price_pen = Number(d.price_pen)
  if (!Number.isInteger(price_pen) || price_pen < 1) throw new Error('El precio debe ser un número entero de soles, mayor a cero.')
  const year = d.year ? Number(d.year) : null
  if (year !== null && (!Number.isInteger(year) || year < 1990 || year > 2100)) throw new Error('El año no es válido.')
  const image_front = image(d.image_front)
  if (d.status === 'available' && !image_front) throw new Error('Sube la foto frontal antes de publicar.')
  return {
    id: d.id ? String(d.id) : undefined,
    game: d.game,
    card_name,
    set_name: text(d.set_name, 120),
    card_number: text(d.card_number, 30)?.replace(/^#/, '') || null,
    year,
    language: text(d.language, 40),
    cert_number,
    price_pen,
    image_front,
    image_back: image(d.image_back),
    description: text(d.description, 2000),
    status: d.status,
  }
}

export const saveSlab = createServerFn({ method: 'POST' })
  .validator((d: SlabInput) => validateSlab(d))
  .handler(async ({ data }) => {
    requireAdmin()
    releaseExpiredOrders()
    const { id: existingId, ...fields } = data
    return db.transaction(() => {
      const twin = db.prepare('SELECT id FROM slabs WHERE cert_number = ?').get<{ id: string }>(data.cert_number)
      if (twin && twin.id !== existingId) throw new Error('Ya hay una carta con ese número de certificado.')
      const ts = now()
      if (existingId) {
        const existing = db.prepare('SELECT status FROM slabs WHERE id = ?').get<{ status: string }>(existingId)
        if (!existing) throw new Error('Carta no encontrada.')
        if (existing.status === 'reserved' || existing.status === 'sold') {
          throw new Error('Esta carta está reservada o vendida y no se puede editar.')
        }
        db.prepare(
          `UPDATE slabs SET game = @game, card_name = @card_name, set_name = @set_name, card_number = @card_number,
             year = @year, language = @language, cert_number = @cert_number, price_pen = @price_pen,
             image_front = @image_front, image_back = @image_back, description = @description, status = @status,
             updated_date = @ts
           WHERE id = @id`,
        ).run({ ...fields, ts, id: existingId })
        return { id: existingId }
      }
      const id = newId()
      db.prepare(
        `INSERT INTO slabs (id, game, card_name, set_name, card_number, year, language, cert_number, price_pen,
           image_front, image_back, description, status, created_date, updated_date)
         VALUES (@id, @game, @card_name, @set_name, @card_number, @year, @language, @cert_number, @price_pen,
           @image_front, @image_back, @description, @status, @ts, @ts)`,
      ).run({ ...fields, id, ts })
      return { id }
    })()
  })

export const deleteSlab = createServerFn({ method: 'POST' })
  .validator(byId)
  .handler(async ({ data }) => {
    requireAdmin()
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM orders WHERE slab_id = ?').get<{ n: number }>(data.id)!
    if (n > 0) throw new Error('Esta carta tiene pedidos, así que no se puede eliminar. Guárdala como borrador para ocultarla.')
    db.prepare('DELETE FROM slabs WHERE id = ?').run(data.id)
    return { ok: true }
  })

export const adminListOrders = createServerFn({ method: 'GET' }).handler(async () => {
  requireAdmin()
  releaseExpiredOrders()
  return db
    .prepare(
      `SELECT o.*, u.email FROM orders o JOIN users u ON u.id = o.user_id
       ORDER BY CASE o.status WHEN 'processing' THEN 0 WHEN 'paid' THEN 1 WHEN 'pending' THEN 2 ELSE 3 END,
                o.created_date DESC`,
    )
    .all<Order & { email: string }>()
})

export const updateOrder = createServerFn({ method: 'POST' })
  .validator((d: { id: string; action: 'confirm' | 'fulfill' | 'cancel'; note?: string }) => ({
    id: String(d.id),
    action: d.action,
    note: String(d.note ?? '').trim().slice(0, 300),
  }))
  .handler(async ({ data }) => {
    requireAdmin()
    if (data.action === 'confirm') adminConfirmPayment(data.id)
    else if (data.action === 'fulfill') adminFulfillOrder(data.id, data.note)
    else if (data.action === 'cancel') adminCancelOrder(data.id)
    else throw new Error('Acción desconocida.')
    return { ok: true }
  })
