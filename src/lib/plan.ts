/** Percent off every slab in the store for active members. */
const STORE_DISCOUNT_PERCENT = 5

/** The club's single subscription. Edit prices here. */
export const PLAN = {
  id: 'member',
  name: 'Membresía Qolqa TCG',
  /** Regular monthly price in Peruvian soles. */
  regularPricePen: 50,
  /** What is charged today, through Culqi. Set it equal to regularPricePen to end the discount. */
  pricePen: 29.90,
  /** Days of membership each payment covers. */
  periodDays: 30,
  storeDiscountPercent: STORE_DISCOUNT_PERCENT,
  tagline: 'Un solo plan: todos los sorteos y descuento en la tienda.',
  perks: [
    'Participas automáticamente en todos los sorteos activos',
    'Un sorteo nuevo cada semana',
    `${STORE_DISCOUNT_PERCENT}% de descuento en todos los slabs de la tienda`,
    'Las mismas probabilidades para todos los miembros',
    'Cancela cuando quieras desde tu cuenta',
  ],
}

export const PLAN_DISCOUNTED = PLAN.pricePen < PLAN.regularPricePen

/** A slab's price for active members, in whole soles. Rounded down, so the discount is never less than promised. */
export function memberPrice(pricePen: number) {
  return Math.max(1, Math.floor((pricePen * (100 - PLAN.storeDiscountPercent)) / 100))
}

/** A membership enters giveaways and gets the store discount while its paid period is running, even if it was canceled. */
export function isMembershipActive(
  membership: { current_period_end: string | null } | null | undefined,
  at: number = Date.now(),
) {
  return Boolean(membership?.current_period_end && new Date(membership.current_period_end).getTime() > at)
}
