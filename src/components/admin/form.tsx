import { useRef, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ImageUp, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PrizeImage } from '@/components/PrizeImage'
import { cn } from '@/lib/utils'
import { uploadImage } from '@/server/admin-functions'

export const inputClass =
  'mt-2 flex h-11 w-full rounded-md border border-input bg-background/60 px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

/** Image preview that uploads a new file when clicked. */
export function ImagePicker({
  label,
  hint,
  value,
  onChange,
  onBusyChange,
  className,
}: {
  label: string
  hint?: string
  value: string
  onChange: (url: string) => void
  onBusyChange?: (busy: boolean) => void
  className: string
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const upload = useMutation({
    mutationFn: (file: File) => {
      const data = new FormData()
      data.append('file', file)
      return uploadImage({ data })
    },
    onMutate: () => onBusyChange?.(true),
    onSettled: () => onBusyChange?.(false),
    onSuccess: ({ url }) => onChange(url),
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <div>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        disabled={upload.isPending}
        aria-label={`Subir ${label.toLowerCase()}`}
        className="group relative mt-2 block w-full overflow-hidden rounded-xl border border-dashed border-border hover:border-primary/50"
      >
        <PrizeImage src={value} alt={label} className={cn('w-full', className)} />
        <span
          className={cn(
            'absolute inset-0 grid place-items-center bg-black/50 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100',
            upload.isPending && 'opacity-100',
          )}
        >
          {upload.isPending ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <span className="flex items-center gap-1.5">
              <ImageUp className="h-4 w-4" /> Subir
            </span>
          )}
        </span>
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) upload.mutate(file)
          e.target.value = ''
        }}
      />
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
