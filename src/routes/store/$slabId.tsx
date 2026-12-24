import { useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, ExternalLink, MapPin, ShieldCheck, Truck } from 'lucide-react'
import { PrizeImage } from '@/components/PrizeImage'
import { SiteLayout } from '@/components/SiteLayout'
import { GAME_LABELS } from '@/lib/games'
import { memberPrice, PLAN } from '@/lib/plan'
import { DELIVERY_METHODS, deliveryFee, psaCertUrl, slabDetails } from '@/lib/store'
import { cn, formatSoles } from '@/lib/utils'
import { getSlab, getStoreConfig } from '@/server/store-functions'

export const Route = createFileRoute('/store/$slabId')({
  loader: async ({ params }) => {
    const [slab, config] = await Promise.all([getSlab({ data: { id: params.slabId } }), getStoreConfig()])
    return { slab, config }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.slab ? `${loaderData.slab.card_name} PSA 10 — Qolqa TCG` : 'Tienda — Qolqa TCG' }],
  }),
  component: SlabPage,
})

function SlabPage() {
  const { slab, config } = Route.useLoaderData()
  const [side, setSide] = useState<'front' | 'back'>('front')

  if (!slab) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-5 py-24 text-center lg:px-8">
          <h1 className="font-display text-3xl text-foreground">Esta carta ya no está aquí.</h1>
          <p className="mt-3 text-muted-foreground">Puede que la hayamos retirado de la tienda.</p>
          <Link
            to="/store"
            className="mt-8 inline-flex rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground"
          >
            Ver la tienda
          </Link>
        </div>
      </SiteLayout>
    )
  }

  const facts = [
    ['Set', slab.set_name],
    ['Número', slab.card_number && `#${slab.card_number}`],
    ['Año', slab.year],
    ['Idioma', slab.language],
  ].filter(([, v]) => v)
  const shippingFees = DELIVERY_METHODS.filter((m) => m !== 'pickup').map((m) => deliveryFee(m) as number)
  const canPay = config.cardEnabled || config.whatsapp

  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-16">
        <Link to="/store" className="serial inline-flex items-center gap-2 transition-colors hover:text-primary">
          <ArrowLeft className="h-3.5 w-3.5" /> Toda la tienda
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div>
            <div className="rounded-2xl border border-border bg-card p-3">
              <PrizeImage
                key={side}
                src={side === 'back' ? slab.image_back : slab.image_front}
                alt={`${slab.card_name}, PSA 10, ${side === 'back' ? 'reverso' : 'frente'}`}
                fit="natural"
                className="w-full rounded-xl"
              />
            </div>
            {slab.image_back && (
              <div className="mt-3 flex gap-2">
                {(['front', 'back'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSide(s)}
                    aria-pressed={side === s}
                    className={cn(
                      'rounded-full border px-4 py-2 text-sm transition-colors',
                      side === s
                        ? 'border-primary/50 bg-primary/15 text-primary'
                        : 'border-border text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s === 'front' ? 'Frente' : 'Reverso'}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="serial">{GAME_LABELS[slab.game] || slab.game} · PSA 10 Gem Mint</p>
            <h1 className="mt-3 font-display text-3xl leading-tight text-foreground sm:text-4xl">{slab.card_name}</h1>
            <p className="mt-2 text-muted-foreground">{slabDetails(slab)}</p>
            {config.isMember ? (
              <>
                <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
                  <span className="font-display text-4xl text-foreground">{formatSoles(memberPrice(slab.price_pen))}</span>
                  <span className="text-lg text-muted-foreground line-through decoration-stone/70">
                    <span className="sr-only">Precio regular: </span>
                    {formatSoles(slab.price_pen)}
                  </span>
                </p>
                <p className="mt-2 text-sm text-primary">
                  Precio de miembro: {PLAN.storeDiscountPercent}% de descuento
                </p>
              </>
            ) : (
              <>
                <p className="mt-6 font-display text-4xl text-foreground">{formatSoles(slab.price_pen)}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {formatSoles(memberPrice(slab.price_pen))} para miembros.{' '}
                  <Link to="/membership" className="text-primary underline-offset-4 hover:underline">
                    Ver la membresía
                  </Link>
                </p>
              </>
            )}

            {slab.status === 'available' && canPay ? (
              <Link
                to="/checkout/$slabId"
                params={{ slabId: slab.id }}
                className="glow-gold mt-6 flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                Comprar <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <p className="mt-6 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
                {slab.status === 'sold'
                  ? 'Esta carta ya se vendió.'
                  : slab.status === 'reserved'
                    ? 'Otra persona la tiene reservada. Si no completa el pago, volverá a estar disponible.'
                    : 'Las compras estarán disponibles muy pronto.'}
              </p>
            )}

            <ul className="mt-6 space-y-3 text-sm text-foreground/85">
              <li className="flex gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Certificado PSA <span className="font-mono">{slab.cert_number}</span>.{' '}
                  <a
                    href={psaCertUrl(slab.cert_number)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                  >
                    Verificar en PSA <ExternalLink className="h-3 w-3" />
                  </a>
                </span>
              </li>
              {shippingFees.length > 0 && (
                <li className="flex gap-3">
                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {Math.min(...shippingFees) === 0 ? 'Envío disponible' : `Envío desde ${formatSoles(Math.min(...shippingFees))}`}
                </li>
              )}
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                Recojo coordinado en Lima, sin costo
              </li>
            </ul>

            {facts.length > 0 && (
              <dl className="mt-8 grid grid-cols-2 gap-4">
                {facts.map(([label, v]) => (
                  <div key={label} className="rounded-xl border border-border bg-card/60 p-4">
                    <dt className="serial">{label}</dt>
                    <dd className="mt-2 text-sm font-semibold text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {slab.description && (
              <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{slab.description}</p>
            )}
          </div>
        </div>
      </div>
    </SiteLayout>
  )
}
