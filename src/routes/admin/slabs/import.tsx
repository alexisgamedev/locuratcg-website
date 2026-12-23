import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink, FileUp } from 'lucide-react'
import { toast } from 'sonner'
import { PrizeImage } from '@/components/PrizeImage'
import { inputClass } from '@/components/admin/form'
import { GAME_LABELS } from '@/lib/games'
import { parseListings, rowProblems, type ImportRow } from '@/lib/slab-import'
import { psaCertUrl, slabDetails } from '@/lib/store'
import { formatSoles } from '@/lib/utils'
import { uploadImage } from '@/server/admin-functions'
import { adminListSlabs, saveSlab } from '@/server/admin-store-functions'

export const Route = createFileRoute('/admin/slabs/import')({
  component: ImportSlabsPage,
})

type Photo = { file: File; url: string }

async function upload(photo: Photo) {
  const data = new FormData()
  data.append('file', photo.file)
  return (await uploadImage({ data })).url
}

function ImportSlabsPage() {
  const queryClient = useQueryClient()
  const { data: slabs } = useQuery({ queryKey: ['admin', 'slabs'], queryFn: () => adminListSlabs() })
  const [rows, setRows] = useState<ImportRow[]>([])
  const [photos, setPhotos] = useState<Map<string, Photo>>(new Map())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(0)

  // Free the preview images when they are replaced or the page closes.
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos])

  async function addFiles(files: File[]) {
    const json = files.filter((f) => f.name.toLowerCase().endsWith('.json'))
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (json.length > 1) return void toast.error('Elige un solo archivo JSON.')
    try {
      if (json[0]) {
        setRows(parseListings(await json[0].text()))
        setErrors({})
        setDone(0)
      }
      if (images.length) {
        setPhotos((old) => {
          const all = new Map([...old.values()].map((p) => [p.file.name, p.file]))
          images.forEach((f) => all.set(f.name, f))
          return new Map([...all].map(([name, file]) => [name, { file, url: URL.createObjectURL(file) }]))
        })
      }
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const existing = new Set(slabs?.map((s) => s.cert_number))
  const checked = rows.map((row) => ({ row, problems: rowProblems(row, rows, photos, existing) }))
  const ready = checked.filter((r) => r.problems.length === 0).map((r) => r.row)

  const save = useMutation({
    mutationFn: async (status: 'draft' | 'available') => {
      const saved = new Set<ImportRow>()
      const failed: Record<string, string> = {}
      // One at a time, so a failure only affects its own card.
      for (const row of ready) {
        try {
          const image_front = await upload(photos.get(row.photoFront)!)
          const image_back = row.photoBack ? await upload(photos.get(row.photoBack)!) : null
          await saveSlab({
            data: {
              game: row.game,
              card_name: row.card_name,
              set_name: row.set_name,
              card_number: row.card_number,
              year: row.year,
              language: row.language,
              cert_number: row.cert_number,
              price_pen: Number(row.price),
              description: row.description,
              image_front,
              image_back,
              status,
            },
          })
          saved.add(row)
        } catch (e) {
          failed[row.cert_number] = (e as Error).message
        }
      }
      return { saved, failed }
    },
    onSuccess: ({ saved, failed }) => {
      setRows((all) => all.filter((r) => !saved.has(r)))
      setErrors(failed)
      setDone((n) => n + saved.size)
      if (saved.size) toast.success(saved.size === 1 ? 'Se agregó 1 carta.' : `Se agregaron ${saved.size} cartas.`)
      if (Object.keys(failed).length) toast.error('Algunas cartas no se pudieron guardar.')
      queryClient.invalidateQueries({ queryKey: ['admin', 'slabs'] })
    },
  })
  const busy = save.isPending || !slabs

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:px-8 lg:py-14">
      <Link to="/admin/slabs" className="serial inline-flex items-center gap-2 transition-colors hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> Tienda
      </Link>
      <h1 className="mt-4 font-display text-3xl text-foreground">Importar cartas</h1>
      <p className="mt-3 max-w-xl text-sm text-muted-foreground">
        Elige juntos el archivo <code>listings.json</code> y las fotos que menciona. No se guarda nada hasta que lo confirmes
        abajo.
      </p>

      <label
        className={`mt-6 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-foreground focus-within:border-primary ${save.isPending ? 'opacity-50' : 'cursor-pointer hover:border-primary/50'}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (!save.isPending) addFiles([...e.dataTransfer.files])
        }}
      >
        <FileUp className="h-5 w-5 text-primary" />
        Elegir archivos o soltarlos aquí
        <input
          type="file"
          multiple
          accept=".json,application/json,image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={save.isPending}
          onChange={(e) => {
            addFiles([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
      </label>

      {rows.length === 0 && done > 0 && (
        <p className="mt-6 text-sm text-foreground">
          Listo.{' '}
          <Link to="/admin/slabs" className="text-primary hover:underline">
            Ver las cartas en la tienda
          </Link>
        </p>
      )}
      {rows.length === 0 && done === 0 && photos.size > 0 && (
        <p className="mt-6 text-sm text-muted-foreground">Fotos listas: {photos.size}. Falta el archivo listings.json.</p>
      )}

      <div className="mt-8 space-y-4">
        {checked.map(({ row, problems }, i) => (
          <article key={i} className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:flex-row">
            <PrizeImage
              key={photos.get(row.photoFront)?.url}
              src={photos.get(row.photoFront)?.url}
              alt={row.card_name}
              fit="contain"
              className="h-40 w-40 shrink-0 rounded-lg"
            />
            <div className="min-w-0 flex-1">
              <p className="serial">{GAME_LABELS[row.game] || row.game}</p>
              <h2 className="mt-1.5 font-heading font-semibold text-foreground">{row.card_name || 'Sin nombre'}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {[slabDetails(row), row.language].filter(Boolean).join(' · ')}
              </p>
              <a
                href={psaCertUrl(row.cert_number)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                Cert. {row.cert_number || '—'} <ExternalLink className="h-3 w-3" />
              </a>
              {row.description && <p className="mt-2 text-xs text-muted-foreground">{row.description}</p>}
              {row.notes.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-gold">
                  {row.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              )}
              {[...problems, ...(errors[row.cert_number] ? [errors[row.cert_number]] : [])].map((p) => (
                <p key={p} className="mt-2 text-xs text-destructive">
                  {p}
                </p>
              ))}
            </div>
            <div className="sm:w-36">
              <label className="text-xs text-muted-foreground">
                Precio (S/)
                <input
                  className={inputClass}
                  inputMode="numeric"
                  value={row.price}
                  disabled={save.isPending}
                  onChange={(e) =>
                    setRows((all) => all.map((r) => (r === row ? { ...r, price: e.target.value.trim() } : r)))
                  }
                />
              </label>
              {row.marketPen !== null && (
                <p className="mt-2 text-xs text-muted-foreground">Mercado: {formatSoles(row.marketPen)}</p>
              )}
              <button
                type="button"
                disabled={save.isPending}
                onClick={() => setRows((all) => all.filter((r) => r !== row))}
                className="mt-3 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Quitar de la lista
              </button>
            </div>
          </article>
        ))}
      </div>

      {rows.length > 0 && (
        <div className="mt-8 border-t border-border pt-6">
          <p className="text-sm text-muted-foreground">
            {ready.length} de {rows.length} {rows.length === 1 ? 'carta lista' : 'cartas listas'}.
            {ready.length < rows.length && ' Las que tienen errores no se guardarán.'}
          </p>
          <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => save.mutate('available')}
              disabled={busy || ready.length === 0}
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground disabled:opacity-50"
            >
              Poner en venta ({ready.length})
            </button>
            <button
              type="button"
              onClick={() => save.mutate('draft')}
              disabled={busy || ready.length === 0}
              className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {save.isPending ? 'Guardando…' : `Guardar como borradores (${ready.length})`}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
