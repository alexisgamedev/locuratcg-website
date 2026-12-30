import type { DeliveryMethod, OrderStatus } from './types'

/** Settings for the PSA 10 store. */
export const STORE = {
  /**
   * Flat shipping fees in soles. While a fee is null, that shipping option is not offered at checkout,
   * so nobody is charged an amount that hasn't been decided. Use 0 for free shipping.
   */
  shippingPen: {
    lima: null as number | null,
    provinces: null as number | null,
  },
  /** How long a slab stays reserved while the customer pays by card. */
  cardHoldMinutes: 20,
  /** How long it stays reserved while they arrange Yape or Plin over WhatsApp, counted from the order. */
  whatsappHoldHours: 24,
  /** Unpaid orders one customer can have at the same time. */
  maxPendingOrders: 2,
}

export const DELIVERY_LABELS: Record<DeliveryMethod, string> = {
  shipping_lima: 'Envío en Lima',
  shipping_provinces: 'Envío a provincias',
  pickup: 'Recojo en Lima (coordinado)',
}

/** The fee for a delivery method, or null when that method isn't available. */
export function deliveryFee(method: DeliveryMethod): number | null {
  if (method === 'pickup') return 0
  return method === 'shipping_lima' ? STORE.shippingPen.lima : STORE.shippingPen.provinces
}

export const DELIVERY_METHODS = (['shipping_lima', 'shipping_provinces', 'pickup'] as const).filter(
  (m) => deliveryFee(m) !== null,
)

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pago pendiente',
  processing: 'Verificando pago',
  paid: 'Pagado',
  fulfilled: 'Entregado',
  canceled: 'Cancelado',
}

export function psaCertUrl(cert: string) {
  return `https://www.psacard.com/cert/${cert}`
}

/** WhatsApp Business short link for general questions. Order chats use WHATSAPP_NUMBER instead. */
export const CONTACT_WHATSAPP_URL = 'https://wa.me/message/AWVXL5WPIS2UM1'

/** WhatsApp chat link with the message already written. */
export function whatsappUrl(phone: string, text: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
}

/** "2023 · Pokémon 151 · #199" from whichever details the slab has. */
export function slabDetails(slab: { year: number | null; set_name: string | null; card_number: string | null }) {
  return [slab.year, slab.set_name, slab.card_number && `#${slab.card_number}`].filter(Boolean).join(' · ')
}
