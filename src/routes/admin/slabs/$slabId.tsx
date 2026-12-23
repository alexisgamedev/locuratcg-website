import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { SlabForm } from '@/components/admin/SlabForm'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { adminGetSlab, deleteSlab } from '@/server/admin-store-functions'

export const Route = createFileRoute('/admin/slabs/$slabId')({
  component: EditSlabPage,
})

function EditSlabPage() {
  const { slabId } = Route.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const { data: slab, isLoading } = useQuery({
    queryKey: ['admin', 'slab', slabId],
    queryFn: () => adminGetSlab({ data: { id: slabId } }),
  })
  const remove = useMutation({
    mutationFn: () => deleteSlab({ data: { id: slabId } }),
    onSuccess: () => {
      toast.success('Carta eliminada.')
      queryClient.invalidateQueries({ queryKey: ['admin', 'slabs'] })
      navigate({ to: '/admin/slabs' })
    },
    onError: (e: Error) => {
      toast.error(e.message)
      setConfirming(false)
    },
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14">
        <div className="h-96 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    )
  }
  if (!slab) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="font-display text-2xl text-foreground">Carta no encontrada.</h1>
        <Link to="/admin/slabs" className="mt-6 inline-flex text-sm text-primary hover:underline">
          Volver a la tienda
        </Link>
      </div>
    )
  }

  const locked = slab.status === 'reserved' || slab.status === 'sold'

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="serial">Editar carta</p>
          <h1 className="mt-3 font-display text-3xl leading-tight text-foreground">{slab.card_name}</h1>
        </div>
        <StatusBadge status={slab.status} />
      </div>
      {locked ? (
        <p className="mt-8 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          Esta carta está {slab.status === 'sold' ? 'vendida' : 'reservada'} y no se puede editar.{' '}
          <Link to="/admin/orders" className="text-primary hover:underline">
            Ver pedidos
          </Link>
        </p>
      ) : (
        <>
          <SlabForm key={slab.updated_date} slab={slab} />
          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => (confirming ? remove.mutate() : setConfirming(true))}
              disabled={remove.isPending}
              className="inline-flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold text-destructive disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" /> {confirming ? 'Sí, eliminar carta' : 'Eliminar carta'}
            </button>
            {confirming && (
              <button type="button" onClick={() => setConfirming(false)} className="text-xs text-muted-foreground hover:text-foreground">
                Cancelar
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
