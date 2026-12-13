import type { ReactNode } from 'react'
import { ImageUp } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { resizeImage } from '@/lib/image'

/** Subir, cambiar o quitar una imagen (logo o firma). El valor es una data URL. */
export function ImageField({
  value,
  onChange,
  noun,
  fallback,
  hint,
}: {
  value: string | null
  onChange: (value: string | null) => void
  /** Qué es la imagen: "logo", "firma". */
  noun: string
  /** Qué mostrar mientras no hay imagen. */
  fallback: ReactNode
  hint: ReactNode
}) {
  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      onChange(await resizeImage(file))
    } catch {
      toast.error('No se pudo leer la imagen. Usa un archivo PNG o JPG.')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid h-24 w-64 max-w-full place-items-center rounded-xl border border-dashed border-border bg-[#FAFBFC] p-3 text-center text-[13px] text-muted-foreground">
        {value ? <img src={value} alt={`Imagen: ${noun}`} className="max-h-[70px] max-w-full object-contain" /> : fallback}
      </div>
      <div className="flex flex-col items-start gap-2">
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold focus-within:ring-3 focus-within:ring-ring/20 hover:bg-muted">
          <ImageUp className="size-4" /> {value ? 'Cambiar' : 'Subir'} {noun}
          <input
            type="file"
            accept="image/png,image/jpeg"
            className="sr-only"
            onChange={(e) => {
              void pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        {value && (
          <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => onChange(null)}>
            Quitar {noun}
          </Button>
        )}
        <span className="text-xs text-muted-foreground">{hint}</span>
      </div>
    </div>
  )
}
