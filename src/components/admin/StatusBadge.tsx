import { cn } from '@/lib/utils'

const STYLES: Record<string, string> = {
  draft: 'bg-secondary text-muted-foreground ring-border',
  live: 'bg-primary/15 text-primary ring-primary/30',
  drawn: 'bg-gold/15 text-gold ring-gold/40',
  available: 'bg-primary/15 text-primary ring-primary/30',
  reserved: 'bg-foreground/10 text-foreground ring-foreground/30',
  sold: 'bg-secondary text-muted-foreground ring-border',
}

const LABELS: Record<string, string> = {
  draft: 'Borrador',
  live: 'Activo',
  drawn: 'Sorteado',
  available: 'En venta',
  reserved: 'Reservada',
  sold: 'Vendida',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ring-1',
        STYLES[status] ?? STYLES.draft,
      )}
    >
      {LABELS[status] ?? status}
    </span>
  )
}
