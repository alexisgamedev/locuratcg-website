import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { GAME_LABELS } from '@/lib/games'
import type { Game, Raffle, RaffleInput } from '@/lib/types'
import { saveRaffle } from '@/server/admin-functions'
import { ImagePicker, inputClass, Row } from './form'

/** ISO timestamp -> value for <input type="datetime-local"> in the admin's own time zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** A week from now at 7pm local time: a sensible default draw date. */
function defaultDrawDate() {
  const d = new Date(Date.now() + 7 * 864e5)
  d.setHours(19, 0, 0, 0)
  return toLocalInput(d.toISOString())
}

export function RaffleForm({ raffle, onSaved }: { raffle?: Raffle; onSaved?: () => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [uploading, setUploading] = useState(false)
  const [form, setForm] = useState({
    game: (raffle?.game ?? 'pokemon') as Game,
    prize_name: raffle?.prize_name ?? '',
    kicker: raffle?.kicker ?? '',
    prize_image: raffle?.prize_image ?? '',
    retail_value: String(raffle?.retail_value ?? ''),
    draws_at: raffle ? toLocalInput(raffle.draws_at) : defaultDrawDate(),
  })
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = useMutation({
    mutationFn: (status: 'draft' | 'live') => {
      const input: RaffleInput = {
        id: raffle?.id,
        game: form.game,
        prize_name: form.prize_name,
        kicker: form.kicker,
        prize_image: form.prize_image,
        retail_value: Number(form.retail_value || 0),
        draws_at: form.draws_at ? new Date(form.draws_at).toISOString() : null,
        status,
      }
      return saveRaffle({ data: input })
    },
    onSuccess: ({ id }, status) => {
      toast.success(status === 'live' ? 'El sorteo está activo.' : 'Guardado como borrador.')
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      if (raffle) onSaved?.()
      else navigate({ to: '/admin/raffles/$raffleId', params: { raffleId: id } })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate('live')
  }

  const isLive = raffle?.status === 'live'
  const busy = save.isPending || uploading

  return (
    <form onSubmit={submit} className="mt-8 space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
        <ImagePicker
          label="Imagen del premio"
          hint="JPG, PNG o WebP, hasta 5 MB. En formato cuadrado (1:1) se ve mejor."
          className="aspect-square"
          value={form.prize_image}
          onChange={(url) => setForm((f) => ({ ...f, prize_image: url }))}
          onBusyChange={setUploading}
        />

        <div className="space-y-5">
          <Row label="Nombre del premio">
            <input
              className={inputClass}
              value={form.prize_name}
              onChange={set('prize_name')}
              placeholder="Charizard ex — Special Illustration Rare · PSA 10"
              required
            />
          </Row>
          <div className="grid gap-5 sm:grid-cols-2">
            <Row label="Juego">
              <select className={inputClass} value={form.game} onChange={set('game')}>
                {Object.entries(GAME_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </Row>
            <Row label="Etiqueta" hint='Texto pequeño sobre el nombre, p. ej. "Grial del mes".'>
              <input className={inputClass} value={form.kicker} onChange={set('kicker')} placeholder="Producto sellado" />
            </Row>
          </div>
        </div>
      </div>

      <Row label="O pega el enlace de una imagen" hint="Si subes un archivo, reemplaza este enlace. Déjalo como está si ya subiste uno.">
        <input
          className={inputClass}
          value={form.prize_image}
          onChange={set('prize_image')}
          placeholder="https://…"
        />
      </Row>

      <Row label="Valor comercial (S/)">
        <input className={inputClass} type="number" min="0" step="1" value={form.retail_value} onChange={set('retail_value')} />
      </Row>

      <Row label="Fecha del sorteo" hint="A esta hora se sortea automáticamente entre todos los miembros con membresía vigente (tu hora local).">
        <input className={inputClass} type="datetime-local" value={form.draws_at} onChange={set('draws_at')} />
      </Row>

      <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
        {!isLive && (
          <button
            type="button"
            onClick={() => save.mutate('draft')}
            disabled={busy}
            className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground disabled:opacity-50"
          >
            Guardar como borrador
          </button>
        )}
        {isLive && (
          <button
            type="button"
            onClick={() => save.mutate('draft')}
            disabled={busy}
            className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-muted-foreground disabled:opacity-50"
          >
            Despublicar
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="glow-gold rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {save.isPending ? 'Guardando…' : isLive ? 'Guardar cambios' : 'Publicar'}
        </button>
      </div>
    </form>
  )
}
