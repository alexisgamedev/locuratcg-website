import { createFileRoute } from '@tanstack/react-router'
import { SlabForm } from '@/components/admin/SlabForm'

export const Route = createFileRoute('/admin/slabs/new')({
  component: () => (
    <div className="mx-auto max-w-3xl px-5 py-10 lg:px-8 lg:py-14">
      <p className="serial">Tienda</p>
      <h1 className="mt-3 font-display text-3xl text-foreground">Nueva carta PSA 10</h1>
      <SlabForm />
    </div>
  ),
})
