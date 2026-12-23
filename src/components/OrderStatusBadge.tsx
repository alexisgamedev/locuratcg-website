import { ORDER_STATUS_LABELS } from '@/lib/store'
import type { OrderStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const STYLES: Record<OrderStatus, string> = {
  pending: 'bg-foreground/10 text-foreground ring-foreground/30',
  processing: 'bg-foreground/10 text-foreground ring-foreground/30',
  paid: 'bg-primary/15 text-primary ring-primary/30',
  fulfilled: 'bg-primary/15 text-primary ring-primary/30',
  canceled: 'bg-secondary text-muted-foreground ring-border',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ring-1',
        STYLES[status],
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  )
}
