import { useCallback, useEffect, useState } from 'react'
import { Section } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '@/lib/api'
import type { QuoteDesign } from '@/types/api'
import { useTemplatePreview } from './api'

const WIDE = '(min-width: 80rem)'

/** El PDF real con datos de ejemplo. Los celulares no muestran PDF dentro de la página: ahí se descarga. */
export function TemplatePreview({ design }: { design: QuoteDesign }) {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  const preview = useTemplatePreview(design, wide && !!design.title.trim())

  useEffect(() => {
    const media = window.matchMedia(WIDE)
    const update = () => setWide(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  if (!wide) return null
  return (
    <Section
      title="Vista previa"
      className="sticky top-20"
      aside={<span className="text-[13px] text-muted-foreground">{preview.isFetching ? 'Actualizando…' : 'Con datos de ejemplo'}</span>}
    >
      {preview.isError && <p className="px-5 pb-5 text-destructive">{errorMessage(preview.error)}</p>}
      {preview.isLoading && <Skeleton className="mx-5 mb-5 h-[calc(100vh-190px)] min-h-[460px]" />}
      {preview.data && <PdfFrame key={preview.dataUpdatedAt} blob={preview.data} />}
    </Section>
  )
}

function PdfFrame({ blob }: { blob: Blob }) {
  const load = useCallback(
    (frame: HTMLIFrameElement) => {
      const url = URL.createObjectURL(blob)
      frame.src = `${url}#toolbar=0&navpanes=0&view=FitH`
      return () => URL.revokeObjectURL(url)
    },
    [blob],
  )
  return <iframe ref={load} title="Vista previa del PDF" className="h-[calc(100vh-170px)] min-h-[480px] w-full border-t border-border" />
}
