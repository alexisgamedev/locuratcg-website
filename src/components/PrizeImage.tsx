import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Image with a neutral placeholder if the URL is missing or fails. */
export function PrizeImage({
  src,
  alt,
  className,
  fit = 'cover',
}: {
  src?: string | null
  alt: string
  className?: string
  /** cover fills the frame set by className; natural takes the picture's own shape, without cropping */
  fit?: 'cover' | 'natural'
}) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={cn('relative block overflow-hidden bg-secondary', className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          // natural: hold a square until the picture loads and its real ratio is known
          className={fit === 'natural' ? 'block aspect-[auto_1/1] h-auto w-full' : 'absolute inset-0 h-full w-full object-cover'}
        />
      ) : (
        <span
          className={cn(
            'grid place-items-center [container-type:inline-size] bg-gradient-to-br from-primary/10 via-secondary to-stone/10',
            fit === 'natural' ? 'aspect-square' : 'absolute inset-0',
          )}
        >
          {/* The text doesn't fit in thumbnails, so those show an icon */}
          <ImageOff aria-hidden className="h-5 w-5 text-muted-foreground [@container(min-width:120px)]:hidden" />
          <span className="serial sr-only [@container(min-width:120px)]:not-sr-only">Sin imagen</span>
        </span>
      )}
    </span>
  )
}
