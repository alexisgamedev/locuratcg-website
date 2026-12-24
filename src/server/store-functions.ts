// Server functions for the PSA 10 store: browsing is public, orders need a signed-in user.
import { createServerFn } from '@tanstack/react-start'
import { currentUser, requireUser } from './auth.server'
import { culqiConfigured } from './culqi.server'
import { db } from './db.server'
import {
  cancelOwnOrder,
  changePaymentMethod,
  createOrder,
  getOrder,
  hasActiveMembership,
  payOrderWithCard,
  releaseExpiredOrders,
  shopWhatsapp,
} from './orders.server'
import { DELIVERY_LABELS } from '@/lib/store'
import type { Order, OrderInput, PaymentMethod, Slab, StoreConfig } from '@/lib/types'

const byId = (d: { id: string }) => ({ id: String(d.id) })

function paymentMethod(v: unknown): PaymentMethod {
  if (v !== 'culqi' && v !== 'whatsapp') throw new Error('Elige una forma de pago.')
  return v
}

export const getStoreConfig = createServerFn({ method: 'GET' }).handler(
  async (): Promise<StoreConfig> => {
    const user = currentUser()
    return {
      isMember: Boolean(user && hasActiveMembership(user.id)),
      cardEnabled: culqiConfigured(),
      whatsapp: shopWhatsapp(),
    }
  },
)

export const listSlabs = createServerFn({ method: 'GET' }).handler(async (): Promise<Slab[]> => {
  releaseExpiredOrders()
  return db
    .prepare(
      `SELECT * FROM slabs WHERE status IN ('available', 'reserved')
       ORDER BY CASE status WHEN 'available' THEN 0 ELSE 1 END, created_date DESC`,
    )
    .all<Slab>()
})

export const getSlab = createServerFn({ method: 'GET' })
  .validator(byId)
  .handler(async ({ data }): Promise<Slab | null> => {
    releaseExpiredOrders()
    return db.prepare(`SELECT * FROM slabs WHERE id = ? AND status != 'draft'`).get<Slab>(data.id) ?? null
  })

export const placeOrder = createServerFn({ method: 'POST' })
  .validator((d: OrderInput): OrderInput => {
    if (!(d.delivery in DELIVERY_LABELS)) throw new Error('Elige cómo quieres recibir tu carta.')
    const recipientName = String(d.recipientName ?? '').trim().slice(0, 100)
    if (recipientName.length < 3) throw new Error('Ingresa el nombre de quien recibe.')
    const phone = String(d.phone ?? '').replace(/[^\d+]/g, '').slice(0, 16)
    if (phone.replace(/\D/g, '').length < 9) throw new Error('Ingresa un celular válido.')
    const address = String(d.address ?? '').trim().slice(0, 300)
    if (d.delivery !== 'pickup' && address.length < 10) throw new Error('Ingresa la dirección completa de entrega.')
    return {
      slabId: String(d.slabId),
      expectedTotal: Number(d.expectedTotal),
      delivery: d.delivery,
      recipientName,
      phone,
      address,
      paymentMethod: paymentMethod(d.paymentMethod),
    }
  })
  .handler(async ({ data }) => createOrder(requireUser(), data))

export const listMyOrders = createServerFn({ method: 'POST' }).handler(async (): Promise<Order[]> => {
  const user = requireUser()
  releaseExpiredOrders()
  return db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_date DESC').all<Order>(user.id)
})

export const getMyOrder = createServerFn({ method: 'POST' })
  .validator(byId)
  .handler(async ({ data }): Promise<Order | null> => {
    const user = requireUser()
    releaseExpiredOrders()
    const order = getOrder(data.id)
    return order?.user_id === user.id ? order : null
  })

export const setOrderPayment = createServerFn({ method: 'POST' })
  .validator((d: { id: string; method: PaymentMethod }) => ({ id: String(d.id), method: paymentMethod(d.method) }))
  .handler(async ({ data }) => {
    changePaymentMethod(requireUser(), data.id, data.method)
    return { ok: true }
  })

export const cancelMyOrder = createServerFn({ method: 'POST' })
  .validator(byId)
  .handler(async ({ data }) => {
    cancelOwnOrder(requireUser(), data.id)
    return { ok: true }
  })

/** Step 1 of a card payment: what the browser needs to open Culqi Checkout for this order. */
export const startOrderPayment = createServerFn({ method: 'POST' })
  .validator(byId)
  .handler(async ({ data }) => {
    const user = requireUser()
    if (!culqiConfigured()) throw new Error('El pago con tarjeta aún no está disponible.')
    releaseExpiredOrders()
    const order = getOrder(data.id)
    if (!order || order.user_id !== user.id) throw new Error('Pedido no encontrado.')
    if (order.status !== 'pending') throw new Error('Este pedido ya no está pendiente de pago.')
    return {
      publicKey: process.env.CULQI_PUBLIC_KEY as string,
      amountCents: order.total_pen * 100,
      title: 'Qolqa TCG',
      description: `Pedido ${order.code}`,
    }
  })

/** Step 2: charge the card token from Culqi. */
export const payOrder = createServerFn({ method: 'POST' })
  .validator((d: { id: string; tokenId: string }) => {
    if (!d.tokenId) throw new Error('Falta el token de pago.')
    return { id: String(d.id), tokenId: String(d.tokenId) }
  })
  .handler(async ({ data }) => {
    await payOrderWithCard(requireUser(), data.id, data.tokenId)
    return { ok: true }
  })
