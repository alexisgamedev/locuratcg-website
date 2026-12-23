import { Link } from '@tanstack/react-router'
import { GAME_LABELS } from '@/lib/games'
import { slabDetails } from '@/lib/store'
import type { Slab } from '@/lib/types'
import { formatSoles } from '@/lib/utils'
import { PrizeImage } from './PrizeImage'

export function SlabCard({ slab }: { slab: Slab }) {
  const reserved = slab.status === 'reserved'
  return (
    <Link
      to="/store/$slabId"
      params={{ slabId: slab.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-500 hover:-translate-y-1 hover:border-primary/40"
    >
      <div className="relative">
        <PrizeImage
          src={slab.image_front}
          alt={`${slab.card_name}, PSA 10`}
          className={`aspect-square w-full ${reserved ? 'opacity-50' : ''}`}
        />
        <span className="absolute left-2 top-2 sm:left-3 sm:top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.14em] text-gold ring-1 ring-gold/40">
          PSA 10
        </span>
        {reserved && (
          <span className="absolute bottom-2 left-2 sm:bottom-auto sm:left-auto sm:right-3 sm:top-3 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white ring-1 ring-white/20">
            Reservada
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-5">
        <p className="serial">{GAME_LABELS[slab.game] || slab.game}</p>
        <h3 className="mt-2 font-heading text-sm font-semibold sm:text-base leading-snug text-foreground">{slab.card_name}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{slabDetails(slab)}</p>
        <p className="mt-auto pt-3 font-heading text-lg sm:pt-4 sm:text-xl font-bold text-foreground">{formatSoles(slab.price_pen)}</p>
      </div>
    </Link>
  )
}
