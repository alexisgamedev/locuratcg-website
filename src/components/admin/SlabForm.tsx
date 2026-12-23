import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { GAME_LABELS } from '@/lib/games'
import type { Game, Slab } from '@/lib/types'
import { saveSlab } from '@/server/admin-store-functions'
import { ImagePicker, inputClass, Row } from './form'

export function SlabForm({ slab }: { slab?: Slab }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [uploads, setUploads] = useState(0)
  const [form, setForm] = useState({
    game: (slab?.game ?? 'pokemon') as Game,
    card_name: slab?.card_name ?? '',
    set_name: slab?.set_name ?? '',
    card_number: slab?.card_number ?? '',
    year: String(slab?.year ?? ''),
    language: slab?.language ?? '',
    cert_number: slab?.cert_number ?? '',
    price_pen: String(slab?.price_pen ?? ''),
    image_front: slab?.image_front ?? '',
    image_back: slab?.image_back ?? '',
    description: slab?.description ?? '',
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))
  const onBusyChange = (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1))

  const save = useMutation({
    mutationFn: (status: 'draft' | 'available') =>
      saveSlab({
        data: { ...form, id: slab?.id, year: form.year ? Number(form.year) : null, price_pen: Number(form.price_pen), status },
      }),
    onSuccess: (_, status) => {
      toast.success(status === 'available' ? 'La carta está en venta.' : 'Guardada como borrador.')
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      navigate({ to: '/admin/slabs' })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate('available')
  }

  const live = slab?.status === 'available'
  const busy = save.isPending || uploads > 0

  return (
    <form onSubmit={submit} className="mt-8 space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="grid grid-cols-2 gap-5 sm:max-w-md">
        <ImagePicker
          label="Foto frontal"
          className="aspect-square"
          value={form.image_front}
          onChange={(url) => setForm((f) => ({ ...f, image_front: url }))}
          onBusyChange={onBusyChange}
        />
        <ImagePicker
          label="Foto del reverso"
          className="aspect-square"
          value={form.image_back}
          onChange={(url) => setForm((f) => ({ ...f, image_back: url }))}
          onBusyChange={onBusyChange}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Fotos cuadradas (1:1) de la carta real, con la etiqueta de PSA visible. JPG, PNG o WebP, hasta 5 MB.
      </p>

      <Row label="Nombre de la carta" hint="Sin el grado: la tienda ya muestra PSA 10.">
        <input className={inputClass} value={form.card_name} onChange={set('card_name')} placeholder="Charizard ex — Special Illustration Rare" required />
      </Row>
      <div className="grid gap-5 sm:grid-cols-2">
        <Row label="Número de certificado PSA" hint="Está en la etiqueta. Se usa para el enlace de verificación.">
          <input className={inputClass} inputMode="numeric" value={form.cert_number} onChange={set('cert_number')} required />
        </Row>
        <Row label="Precio (S/)">
          <input className={inputClass} type="number" min="1" step="1" value={form.price_pen} onChange={set('price_pen')} required />
        </Row>
        <Row label="Juego">
          <select className={inputClass} value={form.game} onChange={set('game')}>
            {Object.entries(GAME_LABELS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Set">
          <input className={inputClass} value={form.set_name} onChange={set('set_name')} placeholder="Scarlet & Violet 151" />
        </Row>
        <Row label="Número de carta">
          <input className={inputClass} value={form.card_number} onChange={set('card_number')} placeholder="199/165" />
        </Row>
        <Row label="Año">
          <input className={inputClass} type="number" min="1990" max="2100" value={form.year} onChange={set('year')} />
        </Row>
        <Row label="Idioma">
          <input className={inputClass} value={form.language} onChange={set('language')} placeholder="Inglés" />
        </Row>
      </div>
      <Row label="Descripción (opcional)">
        <textarea className={`${inputClass} h-28 py-2`} value={form.description} onChange={set('description')} />
      </Row>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => save.mutate('draft')}
          disabled={busy}
          className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground disabled:opacity-50"
        >
          {live ? 'Retirar de la tienda' : 'Guardar como borrador'}
        </button>
        <button
          type="submit"
          disabled={busy}
          className="glow-gold rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {save.isPending ? 'Guardando…' : live ? 'Guardar cambios' : 'Poner en venta'}
        </button>
      </div>
    </form>
  )
}
