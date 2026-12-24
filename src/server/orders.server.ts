import { randomInt } from 'node:crypto'
import { ChargeUnknownError, createCharge, culqiConfigured } from './culqi.server'
import { db, newId, now } from './db.server'
import { isMembershipActive, memberPrice } from '@/lib/plan'
import { deliveryFee, STORE } from '@/lib/store'
import { formatSoles } from '@/lib/utils'
import type { Order, OrderInput, PaymentMethod, Slab, SlabStatus, User } from '@/lib/types'

// Order life cycle:
//   pending ──card──> processing ──> paid ──> fulfilled
//      └──────admin confirms Yape/Plin──┘
//   pending/processing/paid can end in canceled, which puts the slab back.
// The slab is 'reserved' while the order is pending or processing, and 'sold' once it is paid.

/** The shop's WhatsApp number as digits with country code, or null when it isn't set or isn't valid. */
export function shopWhatsapp() {
  const digits = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '')
  if (/^9\d{8}$/.test(digits)) return `51${digits}` // Peruvian mobile without country code
  return /^\d{10,15}$/.test(digits) ? digits : null
}

export function getOrder(id: string) {
  return db.prepare('SELECT * FROM orders WHERE id = ?').get<Order>(id)
}

/** Whether this user pays the member price in the store. */
export function hasActiveMembership(userId: string) {
  return isMembershipActive(
    db.prepare('SELECT current_period_end FROM memberships WHERE user_id = ?').get<{ current_period_end: string | null }>(userId),
  )
}

function getOwnOrder(id: string, userId: string) {
  const order = getOrder(id)
  if (!order || order.user_id !== userId) throw new Error('Pedido no encontrado.')
  return order
}

function setSlabStatus(slabId: string, status: SlabStatus) {
  db.prepare('UPDATE slabs SET status = ?, updated_date = ? WHERE id = ?').run(status, now(), slabId)
}

function setOrderStatus(orderId: string, status: Order['status']) {
  db.prepare('UPDATE orders SET status = ?, updated_date = ? WHERE id = ?').run(status, now(), orderId)
}

function newCode() {
  // No 0/O or 1/I/L, so codes are easy to read out loud.
  const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
  return 'Q-' + Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
}

/** Cancels unpaid orders whose reservation ran out and puts their slabs back on sale. Called on every store read. */
export function releaseExpiredOrders() {
  db.transaction(() => {
    const expired = db
      .prepare(`SELECT id, slab_id FROM orders WHERE status = 'pending' AND expires_at <= ?`)
      .all<{ id: string; slab_id: string }>(now())
    for (const o of expired) {
      setOrderStatus(o.id, 'canceled')
      setSlabStatus(o.slab_id, 'available')
    }
  })()
}

function assertMethodEnabled(method: PaymentMethod) {
  if (method === 'culqi' && !culqiConfigured()) throw new Error('El pago con tarjeta aún no está disponible.')
  if (method === 'whatsapp' && !shopWhatsapp()) throw new Error('El pago con Yape o Plin aún no está disponible.')
}

const inMinutes = (from: string, minutes: number) => new Date(new Date(from).getTime() + minutes * 60_000).toISOString()

/** Reserves the slab for the customer and creates an unpaid order. */
export function createOrder(user: User, input: OrderInput) {
  assertMethodEnabled(input.paymentMethod)
  const shipping = deliveryFee(input.delivery)
  if (shipping === null) throw new Error('Esa forma de entrega no está disponible.')
  releaseExpiredOrders()

  return db.transaction(() => {
    const slab = db.prepare('SELECT * FROM slabs WHERE id = ?').get<Slab>(input.slabId)
    if (!slab || slab.status !== 'available') throw new Error('Esta carta ya no está disponible.')
    const price = hasActiveMembership(user.id) ? memberPrice(slab.price_pen) : slab.price_pen
    const total = price + shipping
    if (total !== input.expectedTotal) {
      throw new Error(`El precio cambió: el total ahora es ${formatSoles(total)}. Actualiza la página para continuar.`)
    }
    const pending = db
      .prepare(`SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'pending'`)
      .get<{ n: number }>(user.id)!
    if (pending.n >= STORE.maxPendingOrders) {
      throw new Error('Ya tienes pedidos pendientes de pago. Págalos o cancélalos antes de reservar otra carta.')
    }

    const ts = now()
    const id = newId()
    const hold = input.paymentMethod === 'culqi' ? STORE.cardHoldMinutes : STORE.whatsappHoldHours * 60
    db.prepare(
      `INSERT INTO orders (id, code, user_id, slab_id, slab_title, cert_number, slab_image, price_pen, shipping_pen,
         total_pen, delivery, recipient_name, phone, address, payment_method, status, expires_at, created_date, updated_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
    ).run(
      id, newCode(), user.id, slab.id, slab.card_name, slab.cert_number, slab.image_front, price, shipping,
      total, input.delivery, input.recipientName, input.phone, input.delivery === 'pickup' ? null : input.address,
      input.paymentMethod, inMinutes(ts, hold), ts, ts,
    )
    setSlabStatus(slab.id, 'reserved')
    return { id }
  })()
}

/** Switches an unpaid order between card and Yape/Plin. */
export function changePaymentMethod(user: User, orderId: string, method: PaymentMethod) {
  assertMethodEnabled(method)
  releaseExpiredOrders()
  const order = getOwnOrder(orderId, user.id)
  if (order.status !== 'pending') throw new Error('Este pedido ya no está pendiente de pago.')
  // The WhatsApp deadline counts from the order date, so switching back and forth can't extend it forever.
  const expires =
    method === 'whatsapp' ? inMinutes(order.created_date, STORE.whatsappHoldHours * 60) : order.expires_at
  db.prepare('UPDATE orders SET payment_method = ?, expires_at = ?, updated_date = ? WHERE id = ?').run(
    method, expires, now(), order.id,
  )
}

export function cancelOwnOrder(user: User, orderId: string) {
  db.transaction(() => {
    const order = getOwnOrder(orderId, user.id)
    if (order.status !== 'pending') throw new Error('Este pedido ya no se puede cancelar desde aquí. Escríbenos.')
    setOrderStatus(order.id, 'canceled')
    setSlabStatus(order.slab_id, 'available')
  })()
}

/** Charges the card. The order is 'processing' meanwhile, so it can't expire or be charged a second time. */
export async function payOrderWithCard(user: User, orderId: string, tokenId: string) {
  assertMethodEnabled('culqi')
  releaseExpiredOrders()
  const order = db.transaction(() => {
    const o = getOwnOrder(orderId, user.id)
    if (o.status === 'processing') throw new Error('Tu pago ya se está procesando.')
    if (o.status !== 'pending') throw new Error('La reserva de este pedido venció o ya fue pagada. No se hizo ningún cobro.')
    setOrderStatus(o.id, 'processing')
    return o
  })()

  let chargeId: string
  try {
    const charge = await createCharge({
      tokenId,
      amountCents: order.total_pen * 100,
      email: user.email,
      description: `Pedido ${order.code} · Cert. PSA ${order.cert_number}`,
    })
    chargeId = charge.id
  } catch (err) {
    if (err instanceof ChargeUnknownError) {
      // Leave it in 'processing': the slab stays reserved until an admin checks the payment in Culqi.
      console.error(`[store] payment result unknown for order ${order.code}; check it in Culqi`)
    } else {
      // Declined: let them try again, with at least 10 minutes left.
      const min = inMinutes(now(), 10)
      const expires = order.expires_at && order.expires_at > min ? order.expires_at : min
      db.prepare(`UPDATE orders SET status = 'pending', expires_at = ?, updated_date = ? WHERE id = ?`).run(
        expires, now(), order.id,
      )
    }
    throw err
  }

  try {
    markPaid(order.id, 'culqi', chargeId)
  } catch (err) {
    console.error(`[store] order ${order.code} was charged (${chargeId}) but could not be saved as paid`, err)
    throw err
  }
}

function markPaid(orderId: string, method: PaymentMethod, chargeId: string | null) {
  db.transaction(() => {
    const order = getOrder(orderId)
    if (!order) throw new Error('Pedido no encontrado.')
    db.prepare(
      `UPDATE orders SET status = 'paid', payment_method = ?, provider_charge_id = ?, expires_at = NULL, updated_date = ?
       WHERE id = ?`,
    ).run(method, chargeId, now(), orderId)
    setSlabStatus(order.slab_id, 'sold')
  })()
}

/**
 * Admin: the money arrived (Yape, Plin, or a card charge found in Culqi). Also accepts an order that expired
 * while the customer was paying, as long as nobody else has taken the slab.
 */
export function adminConfirmPayment(orderId: string) {
  releaseExpiredOrders()
  db.transaction(() => {
    const order = getOrder(orderId)
    if (!order) throw new Error('Pedido no encontrado.')
    if (order.status === 'canceled') {
      const slab = db.prepare('SELECT status FROM slabs WHERE id = ?').get<{ status: SlabStatus }>(order.slab_id)
      if (slab?.status !== 'available') throw new Error('Esta carta ya fue reservada o vendida en otro pedido.')
    } else if (order.status !== 'pending' && order.status !== 'processing') {
      throw new Error('Este pedido ya está pagado.')
    }
    markPaid(order.id, order.status === 'processing' ? 'culqi' : 'whatsapp', null)
  })()
}

export function adminFulfillOrder(orderId: string, note: string) {
  const order = getOrder(orderId)
  if (order?.status !== 'paid' && order?.status !== 'fulfilled') throw new Error('Primero confirma el pago del pedido.')
  db.prepare(`UPDATE orders SET status = 'fulfilled', delivery_note = ?, updated_date = ? WHERE id = ?`).run(
    note || null, now(), order.id,
  )
}

/** Admin: cancels an order. Refunds are made by hand; after a paid order the slab goes back as a draft to review. */
export function adminCancelOrder(orderId: string) {
  db.transaction(() => {
    const order = getOrder(orderId)
    if (!order) throw new Error('Pedido no encontrado.')
    if (order.status === 'canceled') throw new Error('Este pedido ya está cancelado.')
    if (order.status === 'fulfilled') throw new Error('Este pedido ya fue entregado.')
    setOrderStatus(order.id, 'canceled')
    setSlabStatus(order.slab_id, order.status === 'pending' ? 'available' : 'draft')
  })()
}
