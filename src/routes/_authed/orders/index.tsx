import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { OrderStatusBadge } from '@/components/OrderStatusBadge'
import { PrizeImage } from '@/components/PrizeImage'
import { formatSoles } from '@/lib/utils'
import { listMyOrders } from '@/server/store-functions'

export const Route = createFileRoute('/_authed/orders/')({
  head: () => ({ meta: [{ title: 'Mis pedidos — Qolqa TCG' }] }),
  component: OrdersPage,
})

function OrdersPage() {
  const { data: orders, isLoading, error } = useQuery({ queryKey: ['orders'], queryFn: () => listMyOrders() })

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 lg:px-8 lg:py-16">
      <p className="serial">Mi cuenta</p>
      <h1 className="mt-3 font-display text-3xl text-foreground sm:text-4xl">Mis pedidos</h1>
      {isLoading && <div className="mt-8 h-40 animate-pulse rounded-2xl border border-border bg-card" />}
      {error && <p className="mt-8 text-sm text-destructive">{error.message}</p>}
      {orders?.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted-foreground">Aún no has comprado en la tienda.</p>
          <Link
            to="/store"
            className="mt-5 inline-flex rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
          >
            Ver la tienda
          </Link>
        </div>
      )}
      <div className="mt-8 space-y-3">
        {orders?.map((o) => (
          <Link
            key={o.id}
            to="/orders/$orderId"
            params={{ orderId: o.id }}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40"
          >
            <PrizeImage src={o.slab_image} alt={o.slab_title} className="h-16 w-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{o.slab_title}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {o.code} · {formatSoles(o.total_pen)}
              </p>
            </div>
            <OrderStatusBadge status={o.status} />
          </Link>
        ))}
      </div>
    </div>
  )
}
