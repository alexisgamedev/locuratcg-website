import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CreditCard, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Countdown } from '@/components/Countdown'
import { OrderStatusBadge } from '@/components/OrderStatusBadge'
import { PrizeImage } from '@/components/PrizeImage'
import { openCulqiCheckout } from '@/lib/culqi'
import { DELIVERY_LABELS, whatsappUrl } from '@/lib/store'
import type { Order, PaymentMethod } from '@/lib/types'
import { formatSoles } from '@/lib/utils'
import {
  cancelMyOrder,
  getMyOrder,
  getStoreConfig,
  payOrder,
  setOrderPayment,
  startOrderPayment,
} from '@/server/store-functions'

export const Route = createFileRoute('/_authed/orders/$orderId')({
  loader: () => getStoreConfig(),
  head: () => ({ meta: [{ title: 'Mi pedido — Qolqa TCG' }] }),
  component: OrderPage,
})

const primary =
  'flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60'
const quiet = 'text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50'

function payMessage(o: Order) {
  return `Hola, quiero pagar mi pedido ${o.code} con Yape o Plin.\n${o.slab_title} · PSA 10 (cert. ${o.cert_number})\nEntrega: ${DELIVERY_LABELS[o.delivery]}\nTotal: ${formatSoles(o.total_pen)}`
}

function PendingPanel({ order, onChange }: { order: Order; onChange: () => void }) {
  const config = Route.useLoaderData()
  const [charging, setCharging] = useState(false)

  const pay = useMutation({
    mutationFn: async () => {
      const checkout = await startOrderPayment({ data: { id: order.id } })
      const tokenId = await openCulqiCheckout(checkout)
      // Only block the button while charging: Culqi doesn't tell us when its window is closed.
      setCharging(true)
      return payOrder({ data: { id: order.id, tokenId } })
    },
    onSuccess: () => toast.success('¡Pago aprobado! La carta es tuya.'),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => {
      setCharging(false)
      onChange()
    },
  })
  const change = useMutation({
    mutationFn: (method: PaymentMethod) => setOrderPayment({ data: { id: order.id, method } }),
    onError: (e: Error) => toast.error(e.message),
    onSettled: onChange,
  })
  const cancel = useMutation({
    mutationFn: () => cancelMyOrder({ data: { id: order.id } }),
    onSuccess: () => toast.success('Pedido cancelado.'),
    onError: (e: Error) => toast.error(e.message),
    onSettled: onChange,
  })
  const byCard = order.payment_method === 'culqi'

  return (
    <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="serial">Reservada por</p>
        <Countdown target={order.expires_at} endedLabel="RESERVA VENCIDA" />
      </div>
      {byCard ? (
        <>
          <button type="button" onClick={() => pay.mutate()} disabled={charging || !config.cardEnabled} className={`mt-5 ${primary}`}>
            <CreditCard className="h-4 w-4" />
            {charging ? 'Procesando pago…' : `Pagar ${formatSoles(order.total_pen)} con tarjeta`}
          </button>
          {config.whatsapp && !charging && (
            <p className="mt-4 text-center">
              <button type="button" onClick={() => change.mutate('whatsapp')} disabled={change.isPending} className={quiet}>
                Prefiero pagar con Yape o Plin
              </button>
            </p>
          )}
        </>
      ) : (
        <>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Escríbenos por WhatsApp y te pasamos los datos para yapear o plinear {formatSoles(order.total_pen)}. Cuando
            confirmemos tu pago, este pedido aparecerá como pagado.
          </p>
          {config.whatsapp && (
            <a href={whatsappUrl(config.whatsapp, payMessage(order))} target="_blank" rel="noopener noreferrer" className={`mt-5 ${primary}`}>
              <MessageCircle className="h-4 w-4" /> Continuar en WhatsApp
            </a>
          )}
          {config.cardEnabled && (
            <p className="mt-4 text-center">
              <button type="button" onClick={() => change.mutate('culqi')} disabled={change.isPending} className={quiet}>
                Prefiero pagar con tarjeta
              </button>
            </p>
          )}
        </>
      )}
      {!charging && (
        <p className="mt-3 text-center">
          <button type="button" onClick={() => cancel.mutate()} disabled={cancel.isPending} className={quiet}>
            Cancelar pedido
          </button>
        </p>
      )}
    </div>
  )
}

function StatusPanel({ order }: { order: Order }) {
  const { whatsapp } = Route.useLoaderData()
  const pickup = order.delivery === 'pickup'
  const text = {
    pending: '',
    processing:
      'Estamos verificando tu pago con tarjeta. Tu carta sigue reservada. No vuelvas a pagar: si esto no cambia en unos minutos, escríbenos.',
    paid: pickup
      ? 'Recibimos tu pago. Escríbenos para coordinar el lugar y la hora del recojo en Lima.'
      : 'Recibimos tu pago. Estamos preparando tu envío.',
    fulfilled: pickup ? 'Tu carta fue entregada. ¡Disfrútala!' : 'Tu carta ya fue enviada.',
    canceled:
      'Este pedido se canceló o venció la reserva. Si ya nos pagaste, escríbenos para resolverlo.',
  }[order.status]

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <p className="text-sm leading-relaxed text-foreground">{text}</p>
      {order.delivery_note && (
        <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{order.delivery_note}</p>
      )}
      {whatsapp && (
        <a
          href={whatsappUrl(whatsapp, `Hola, les escribo por mi pedido ${order.code} (${order.slab_title}).`)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground"
        >
          <MessageCircle className="h-4 w-4 text-primary" /> Escribir por WhatsApp
        </a>
      )}
    </div>
  )
}

function OrderPage() {
  const { orderId } = Route.useParams()
  const queryClient = useQueryClient()
  const { data: order, isLoading, error } = useQuery({
    queryKey: ['orders', orderId],
    queryFn: () => getMyOrder({ data: { id: orderId } }),
    // Pick up expiry and payment confirmations while the page is open.
    refetchInterval: (q) => (q.state.data?.status === 'pending' || q.state.data?.status === 'processing' ? 20_000 : false),
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 lg:px-8">
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    )
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center lg:px-8">
        <h1 className="font-display text-3xl text-foreground">
          {error ? 'No pudimos cargar tu pedido.' : 'No encontramos este pedido.'}
        </h1>
        <Link to="/orders" className="mt-8 inline-flex rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground">
          Ver mis pedidos
        </Link>
      </div>
    )
  }

  const rows: [string, string][] = [
    ['Carta', formatSoles(order.price_pen)],
    [DELIVERY_LABELS[order.delivery], order.shipping_pen ? formatSoles(order.shipping_pen) : 'Gratis'],
    ['Total', formatSoles(order.total_pen)],
  ]

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8 lg:py-16">
      <Link to="/orders" className="serial inline-flex items-center gap-2 transition-colors hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> Mis pedidos
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-3xl text-foreground">Pedido {order.code}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex gap-5">
            <PrizeImage src={order.slab_image} alt={order.slab_title} fit="contain" className="h-40 w-28 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-heading text-lg font-semibold leading-snug text-foreground">{order.slab_title}</p>
              <p className="mt-1 text-sm text-muted-foreground">PSA 10 · Cert. {order.cert_number}</p>
            </div>
          </div>
          <dl className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 last:pt-1 last:font-semibold">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 border-t border-border pt-5 text-sm text-muted-foreground">
            <p className="text-foreground">{order.recipient_name}</p>
            <p className="mt-1">{order.phone}</p>
            {order.address && <p className="mt-1 whitespace-pre-line">{order.address}</p>}
          </div>
        </div>
        <div>
          {order.status === 'pending' ? (
            <PendingPanel order={order} onChange={() => queryClient.invalidateQueries({ queryKey: ['orders'] })} />
          ) : (
            <StatusPanel order={order} />
          )}
        </div>
      </div>
    </div>
  )
}
