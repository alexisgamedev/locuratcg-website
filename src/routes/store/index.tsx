import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { GameFilter, type GameFilterId } from '@/components/GameFilter'
import { PageHero } from '@/components/PageHero'
import { SiteLayout } from '@/components/SiteLayout'
import { SlabCard } from '@/components/SlabCard'
import { PLAN } from '@/lib/plan'
import { listSlabs } from '@/server/store-functions'

export const Route = createFileRoute('/store/')({
  head: () => ({
    meta: [
      { title: 'Tienda PSA 10 — Qolqa TCG' },
      {
        name: 'description',
        content: 'Cartas de Pokémon y One Piece graduadas PSA 10, con número de certificado verificable. Compra en soles desde Perú.',
      },
    ],
  }),
  loader: () => listSlabs(),
  component: StorePage,
})

function StorePage() {
  const slabs = Route.useLoaderData()
  const [game, setGame] = useState<GameFilterId>('all')
  const shown = slabs.filter((s) => game === 'all' || s.game === game)

  return (
    <SiteLayout>
      <PageHero eyebrow="Tienda" title="Solo cartas" highlight="PSA 10.">
        <p className="mt-5 max-w-xl text-muted-foreground">
          Cada carta es una pieza única, graduada PSA 10 y con un número de certificado que puedes verificar en la web de
          PSA antes de comprar. No necesitas ser miembro, pero los miembros tienen{' '}
          {PLAN.storeDiscountPercent}% de descuento en todas las cartas.
        </p>
      </PageHero>

      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="serial">{shown.length === 1 ? '1 carta' : `${shown.length} cartas`}</p>
          <GameFilter value={game} onChange={setGame} allLabel="Todas las cartas" />
        </div>
        {shown.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border p-14 text-center">
            <p className="font-heading text-lg text-foreground">
              {game === 'all' ? 'Estamos preparando las primeras cartas.' : 'No hay cartas de este juego por ahora.'}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Vuelve pronto para ver las novedades.</p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {shown.map((s) => (
              <SlabCard key={s.id} slab={s} />
            ))}
          </div>
        )}
        <p className="mt-12 text-xs text-muted-foreground">
          Qolqa TCG es una tienda independiente, sin afiliación con PSA, Pokémon ni One Piece.
        </p>
      </section>
    </SiteLayout>
  )
}
