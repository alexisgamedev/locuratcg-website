export type Game = 'pokemon' | 'one_piece'
export type RaffleStatus = 'draft' | 'live' | 'drawn'

/** What anyone can see about a raffle. It must not reveal how many members there are. */
export interface Raffle {
  id: string
  game: Game
  prize_name: string
  kicker: string | null
  prize_image: string | null
  retail_value: number
  status: RaffleStatus
  draws_at: string | null
  winner_name: string | null
  winner_initials: string | null
  created_date: string
  updated_date: string
}

/** A raffle with the member counts, for the admin area only. */
export interface AdminRaffle extends Raffle {
  /** Members taking part: everyone with an active membership while live, the snapshot taken at the draw afterwards. */
  entries_count: number
  /** Which participant won and out of how many. */
  draw_note: string | null
}

export interface User {
  id: string
  email: string
  full_name: string
  /** True when the email is listed in the ADMIN_EMAILS environment variable */
  is_admin?: boolean
}

export interface Membership {
  id: string
  user_id: string
  tier: string
  status: 'active' | 'canceled'
  current_period_end: string | null
  created_date: string
  updated_date: string
}

/** A member's place in a raffle that has been drawn. */
export interface Entry {
  id: string
  user_id: string
  raffle_id: string
  raffle_title: string
  game: Game
  created_date: string
}

export interface ClubData {
  membership: Membership | null
  /** True while the paid period is running, so the member is in every live raffle. */
  isActive: boolean
  /** Past raffles this member took part in. */
  entries: Entry[]
}

export interface RaffleEntrant {
  user_id: string
  email: string
  full_name: string
}

export interface RaffleInput {
  id?: string
  game: Game
  prize_name: string
  kicker: string
  prize_image: string
  retail_value: number
  draws_at: string | null
  status: 'draft' | 'live'
}

export type SlabStatus = 'draft' | 'available' | 'reserved' | 'sold'

/** A PSA 10 graded card for sale. Every slab is a single physical item, identified by its PSA cert number. */
export interface Slab {
  id: string
  game: Game
  card_name: string
  set_name: string | null
  card_number: string | null
  year: number | null
  language: string | null
  cert_number: string
  /** Whole soles */
  price_pen: number
  image_front: string | null
  image_back: string | null
  description: string | null
  status: SlabStatus
  created_date: string
  updated_date: string
}

export type SlabInput = Omit<Slab, 'id' | 'status' | 'created_date' | 'updated_date'> & {
  id?: string
  status: 'draft' | 'available'
}

export type DeliveryMethod = 'shipping_lima' | 'shipping_provinces' | 'pickup'
export type PaymentMethod = 'culqi' | 'whatsapp'
/** processing: a card charge was sent and its result isn't known yet. */
export type OrderStatus = 'pending' | 'processing' | 'paid' | 'fulfilled' | 'canceled'

export interface Order {
  id: string
  /** Short code the customer and the shop use to talk about the order */
  code: string
  user_id: string
  slab_id: string
  slab_title: string
  cert_number: string
  slab_image: string | null
  /** Amounts in whole soles. price_pen is what this customer pays, with the member discount if they had it */
  price_pen: number
  shipping_pen: number
  total_pen: number
  delivery: DeliveryMethod
  recipient_name: string
  phone: string
  address: string | null
  payment_method: PaymentMethod
  status: OrderStatus
  provider_charge_id: string | null
  /** Tracking number or delivery details, written by the admin */
  delivery_note: string | null
  /** When an unpaid order releases its slab */
  expires_at: string | null
  created_date: string
  updated_date: string
}

export interface OrderInput {
  slabId: string
  /** The total the customer saw, so a price change can't surprise them */
  expectedTotal: number
  delivery: DeliveryMethod
  recipientName: string
  phone: string
  address: string
  paymentMethod: PaymentMethod
}

export interface StoreConfig {
  /** The visitor is an active member, so they pay the member price */
  isMember: boolean
  cardEnabled: boolean
  /** WhatsApp number in international format, or null when it isn't set */
  whatsapp: string | null
}
