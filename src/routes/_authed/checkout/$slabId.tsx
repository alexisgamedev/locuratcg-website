import { useState, type FormEvent, type ReactNode } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { CreditCard, MessageCircle } from 'lucide-react'
import { Field, FormError } from '@/components/AuthCard'
import { PrizeImage } from '@/components/PrizeImage'
import { memberPrice, PLAN } from '@/lib/plan'
import { DELIVERY_LABELS, DELIVERY_METHODS, deliveryFee, STORE } from '@/lib/store'
import type { DeliveryMethod, PaymentMethod } from '@/lib/types'
import { cn, formatSoles } from '@/lib/utils'
import { getSlab, getStoreConfig, placeOrder } from '@/server/store-functions'

export const Route = createFileRoute('/_authed/checkout/$slabId')({
  loader: async ({ params }) => {
    const [slab, config] = await Promise.all([getSlab({ data: { id: params.slabId } }), getStoreConfig()])
    return { slab, config }
  },
  head: () => ({ meta: [{ title: 'Comprar — Qolqa TCG' }] }),
  component: CheckoutPage,
})

function Option({
  name,
  checked,
  onSelect,
  children,
}: {
  name: string
  checked: boolean
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition-colors',
        checked ? 'border-primary/60 bg-primary/10' : 'border-border hover:border-primary/30',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="accent-[hsl(var(--primary))]" />
      {children}
    </label>
  )
}

function CheckoutPage() {
  const { slab, config } = Route.useLoaderData()
  const { user } = Route.useRouteContext()
  const navigate = useNavigate()
  const [delivery, setDelivery] = useState<DeliveryMethod>(DELIVERY_METHODS[0])
  const [payment, setPayment] = useState<PaymentMethod>(config.cardEnabled ? 'culqi' : 'whatsapp')
  const [name, setName] = useState(user.full_name || '')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')

  const fee = deliveryFee(delivery) ?? 0
  const discount = slab && config.isMember ? slab.price_pen - memberPrice(slab.price_pen) : 0
  const total = (slab?.price_pen ?? 0) - discount + fee

  const order = useMutation({
    mutationFn: () =>
      placeOrder({
        data: {
          slabId: slab!.id,
          expectedTotal: total,
          delivery,
          recipientName: name,
          phone,
          address,
          paymentMethod: payment,
        },
      }),
    onSuccess: ({ id }) => navigate({ to: '/orders/$orderId', params: { orderId: id } }),
  })

  if (!slab || slab.status !== 'available' || !(config.cardEnabled || config.whatsapp)) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center lg:px-8">
        <h1 className="font-display text-3xl text-foreground">Esta carta no está disponible.</h1>
        <p className="mt-3 text-muted-foreground">Puede que otra persona la haya reservado o comprado.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/store" className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
            Ver la tienda
          </Link>
          <Link to="/orders" className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground">
            Mis pedidos
          </Link>
        </div>
      </div>
    )
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    order.mutate()
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8 lg:py-16">
      <p className="serial">Tienda</p>
      <h1 className="mt-3 font-display text-3xl text-foreground sm:text-4xl">Completa tu pedido</h1>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-8">
          <fieldset>
            <legend className="font-heading text-lg font-semibold text-foreground">Entrega</legend>
            <div className="mt-4 space-y-3">
              {DELIVERY_METHODS.map((m) => (
                <Option key={m} name="delivery" checked={delivery === m} onSelect={() => setDelivery(m)}>
                  <span className="flex-1 text-foreground">{DELIVERY_LABELS[m]}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {deliveryFee(m) ? formatSoles(deliveryFee(m)) : 'Gratis'}
                  </span>
                </Option>
              ))}
            </div>
            {delivery === 'pickup' && (
              <p className="mt-3 text-xs text-muted-foreground">
                Después del pago coordinamos contigo el lugar y la hora, dentro de Lima.
              </p>
            )}
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-heading text-lg font-semibold text-foreground">Tus datos</legend>
            <Field
              id="recipient"
              label={delivery === 'pickup' ? 'Nombre de quien recoge' : 'Nombre de quien recibe'}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Field
              id="phone"
              label="Celular"
              type="tel"
              autoComplete="tel"
              placeholder="987 654 321"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            {delivery !== 'pickup' && (
              <div className="space-y-2">
                <label htmlFor="address" className="text-sm font-medium leading-none">
                  Dirección de entrega
                </label>
                <textarea
                  id="address"
                  autoComplete="street-address"
                  rows={3}
                  maxLength={300}
                  placeholder="Calle y número, distrito, provincia, referencia"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            )}
          </fieldset>

          <fieldset>
            <legend className="font-heading text-lg font-semibold text-foreground">Forma de pago</legend>
            <div className="mt-4 space-y-3">
              {config.cardEnabled && (
                <Option name="payment" checked={payment === 'culqi'} onSelect={() => setPayment('culqi')}>
                  <CreditCard className="h-4 w-4 text-primary" />
                  <span className="text-foreground">Tarjeta de crédito o débito</span>
                </Option>
              )}
              {config.whatsapp && (
                <Option name="payment" checked={payment === 'whatsapp'} onSelect={() => setPayment('whatsapp')}>
                  <MessageCircle className="h-4 w-4 text-primary" />
                  <span className="text-foreground">Yape o Plin, por WhatsApp</span>
                </Option>
              )}
            </div>
          </fieldset>
        </div>

        <aside className="h-fit rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-24">
          <div className="flex gap-4">
            <PrizeImage src={slab.image_front} alt={slab.card_name} className="h-24 w-24 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-heading text-sm font-semibold leading-snug text-foreground">{slab.card_name}</p>
              <p className="mt-1 text-xs text-muted-foreground">PSA 10 · Cert. {slab.cert_number}</p>
            </div>
          </div>
          <dl className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Carta</dt>
              <dd className="text-foreground">{formatSoles(slab.price_pen)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-primary">
                <dt>Descuento de miembro ({PLAN.storeDiscountPercent}%)</dt>
                <dd>−{formatSoles(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Entrega</dt>
              <dd className="text-foreground">{fee ? formatSoles(fee) : 'Gratis'}</dd>
            </div>
            <div className="flex items-baseline justify-between pt-2">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-display text-2xl text-foreground">{formatSoles(total)}</dd>
            </div>
          </dl>
          <div className="mt-6">
            <FormError>{order.error?.message}</FormError>
            <button
              type="submit"
              disabled={order.isPending || order.isSuccess}
              className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {order.isPending ? 'Reservando…' : 'Reservar y pagar'}
            </button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Te guardamos la carta por{' '}
              {payment === 'culqi' ? `${STORE.cardHoldMinutes} minutos` : `${STORE.whatsappHoldHours} horas`} mientras pagas.
            </p>
          </div>
        </aside>
      </form>
    </div>
  )
}
