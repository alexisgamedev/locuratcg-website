import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { OrderStatusBadge } from '@/components/OrderStatusBadge'
import { inputClass } from '@/components/admin/form'
import { DELIVERY_LABELS, whatsappUrl } from '@/lib/store'
import type { Order } from '@/lib/types'
import { formatSoles } from '@/lib/utils'
import { adminListOrders, updateOrder } from '@/server/admin-store-functions'

export const Route = createFileRoute('/admin/orders')({
  component: AdminOrdersPage,
})

type Action = 'confirm' | 'fulfill' | 'cancel'

function customerPhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return digits.length === 9 ? `51${digits}` : digits
}

function OrderCard({ order }: { order: Order & { email: string } }) {
  const queryClient = useQueryClient()
  const [confirm, setConfirm] = useState<Action | null>(null)
  const [note, setNote] = useState('')
  const update = useMutation({
    mutationFn: (action: Action) => updateOrder({ data: { id: order.id, action, note } }),
    onSuccess: () => toast.success(`Pedido ${order.code} actualizado.`),
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => {
      setConfirm(null)
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })

  const { status } = order
  const actions: { id: Action; label: string; warning: string }[] = [
    ...(status === 'pending' || status === 'processing' || status === 'canceled'
      ? [
          {
            id: 'confirm' as const,
            label: 'Confirmar pago',
            warning:
              status === 'processing'
                ? `Busca el cobro de "Pedido ${order.code}" en tu panel de Culqi. ¿Aparece aprobado?`
                : `¿Ya recibiste ${formatSoles(order.total_pen)}? La carta quedará vendida.`,
          },
        ]
      : []),
    ...(status === 'paid'
      ? [
          {
            id: 'fulfill' as const,
            label: order.delivery === 'pickup' ? 'Marcar como entregado' : 'Marcar como enviado',
            warning: 'El cliente verá esta nota en su pedido (opcional).',
          },
        ]
      : []),
    ...(status === 'pending' || status === 'processing' || status === 'paid'
      ? [
          {
            id: 'cancel' as const,
            label: 'Cancelar pedido',
            warning:
              status === 'pending'
                ? 'La carta volverá a estar en venta.'
                : 'Esto no devuelve el dinero: haz el reembolso tú mismo (en Culqi, Yape o Plin). La carta quedará como borrador.',
          },
        ]
      : []),
  ]
  const chosen = actions.find((a) => a.id === confirm)

  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">
            {order.code} ·{' '}
            {new Date(order.created_date).toLocaleString('es-PE', {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit',
              timeZone: 'America/Lima',
            })}
          </p>
          <p className="mt-1.5 font-heading font-semibold text-foreground">{order.slab_title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Cert. {order.cert_number}</p>
        </div>
        <OrderStatusBadge status={status} />
      </div>
      <div className="mt-4 grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-foreground">{order.recipient_name}</p>
          <p className="mt-1">
            <a
              href={whatsappUrl(customerPhone(order.phone), `Hola, te escribimos de Qolqa TCG por tu pedido ${order.code}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              WhatsApp {order.phone}
            </a>
          </p>
          <p className="mt-1 break-all text-muted-foreground">{order.email}</p>
        </div>
        <div className="text-muted-foreground">
          <p className="text-foreground">
            {formatSoles(order.total_pen)} · {order.payment_method === 'culqi' ? 'Tarjeta (Culqi)' : 'Yape / Plin'}
          </p>
          <p className="mt-1">
            {DELIVERY_LABELS[order.delivery]}
            {order.shipping_pen > 0 && ` (${formatSoles(order.shipping_pen)})`}
          </p>
          {order.address && <p className="mt-1 whitespace-pre-line">{order.address}</p>}
          {order.delivery_note && <p className="mt-1 whitespace-pre-line">Nota: {order.delivery_note}</p>}
        </div>
      </div>
      {chosen ? (
        <div className="mt-4 rounded-xl border border-border bg-background/60 p-4">
          <p className="text-sm text-foreground">{chosen.warning}</p>
          {chosen.id === 'fulfill' && (
            <input
              className={inputClass}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label="Nota de entrega"
              placeholder="Olva Courier, guía 123456"
            />
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => update.mutate(chosen.id)}
              disabled={update.isPending}
              className={`rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 ${chosen.id === 'cancel' ? 'bg-destructive text-destructive-foreground' : 'bg-primary text-primary-foreground'}`}
            >
              {update.isPending ? 'Guardando…' : `Sí, ${chosen.label.toLowerCase()}`}
            </button>
            <button type="button" onClick={() => setConfirm(null)} className="rounded-full border border-border px-4 py-2 text-xs text-foreground">
              Volver
            </button>
          </div>
        </div>
      ) : (
        actions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {actions.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setConfirm(a.id)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold ${a.id === 'cancel' ? 'border-border text-muted-foreground' : 'border-primary/50 text-primary'}`}
              >
                {a.label}
              </button>
            ))}
          </div>
        )
      )}
    </article>
  )
}

function AdminOrdersPage() {
  const { data: orders, isLoading } = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: () => adminListOrders(),
    refetchInterval: 60_000,
  })
  const open = orders?.filter((o) => o.status !== 'fulfilled' && o.status !== 'canceled') ?? []
  const closed = orders?.filter((o) => o.status === 'fulfilled' || o.status === 'canceled') ?? []

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:px-8 lg:py-14">
      <p className="serial">Admin</p>
      <h1 className="mt-3 font-display text-3xl text-foreground">Pedidos</h1>
      {isLoading ? (
        <div className="mt-8 h-64 animate-pulse rounded-2xl border border-border bg-card" />
      ) : (
        <>
          <p className="serial mt-8">Por atender ({open.length})</p>
          <div className="mt-4 space-y-4">
            {open.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
            {open.length === 0 && <p className="text-sm text-muted-foreground">No hay pedidos por atender.</p>}
          </div>
          {closed.length > 0 && (
            <>
              <p className="serial mt-12">Entregados y cancelados</p>
              <div className="mt-4 space-y-4">
                {closed.map((o) => (
                  <OrderCard key={o.id} order={o} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
