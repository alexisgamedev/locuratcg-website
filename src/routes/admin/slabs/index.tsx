import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { FileUp, Plus } from 'lucide-react'
import { PrizeImage } from '@/components/PrizeImage'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { DELIVERY_METHODS } from '@/lib/store'
import { formatSoles } from '@/lib/utils'
import { adminListSlabs } from '@/server/admin-store-functions'
import { getStoreConfig } from '@/server/store-functions'

export const Route = createFileRoute('/admin/slabs/')({
  component: AdminSlabsPage,
})

function AdminSlabsPage() {
  const { data: slabs, isLoading } = useQuery({ queryKey: ['admin', 'slabs'], queryFn: () => adminListSlabs() })
  const { data: config } = useQuery({ queryKey: ['store-config'], queryFn: () => getStoreConfig() })
  const missing = config
    ? [
        !config.cardEnabled && 'Pago con tarjeta: faltan las llaves de Culqi (CULQI_PUBLIC_KEY y CULQI_SECRET_KEY).',
        !config.whatsapp && 'Yape y Plin: falta un número válido en WHATSAPP_NUMBER.',
        DELIVERY_METHODS.length < 3 && 'Envíos: falta definir las tarifas en src/lib/store.ts. Mientras tanto, solo se ofrece lo que ya tiene tarifa y el recojo.',
      ].filter(Boolean)
    : []

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="serial">Admin</p>
          <h1 className="mt-3 font-display text-3xl text-foreground">Tienda PSA 10</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/slabs/import"
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
          >
            <FileUp className="h-4 w-4" /> Importar
          </Link>
          <Link
            to="/admin/slabs/new"
            className="glow-gold inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Nueva carta
          </Link>
        </div>
      </div>

      {missing.length > 0 && (
        <div className="mt-8 rounded-xl border border-gold/30 bg-gold/10 p-4 text-sm text-foreground">
          <p className="font-semibold">Falta configurar:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {missing.map((m) => (
              <li key={String(m)}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {isLoading && <div className="mt-8 h-64 animate-pulse rounded-2xl border border-border bg-card" />}
      <div className="mt-8 space-y-3">
        {slabs?.map((s) => (
          <Link
            key={s.id}
            to="/admin/slabs/$slabId"
            params={{ slabId: s.id }}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40"
          >
            <PrizeImage src={s.image_front} alt={s.card_name} className="h-16 w-16 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{s.card_name}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                Cert. {s.cert_number} · {formatSoles(s.price_pen)}
              </p>
            </div>
            <StatusBadge status={s.status} />
          </Link>
        ))}
        {slabs?.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Aún no hay cartas. Agrega la primera.
          </p>
        )}
      </div>
    </div>
  )
}
