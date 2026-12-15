import { useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ListSkeleton } from '@/components/skeletons'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { useConnections, useDisconnect } from './api'

/** Conectar asistentes de IA al CRM y ver o quitar las conexiones propias. */
export function ConnectionsPage() {
  const query = useConnections()
  const disconnect = useDisconnect()
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null)

  const copy = (url: string) =>
    (navigator.clipboard?.writeText(url) ?? Promise.reject()).then(
      () => toast.success('Dirección copiada'),
      () => toast.error('No se pudo copiar: selecciónala y cópiala a mano'),
    )

  return (
    <>
      <PageHeader kicker="Mi cuenta" title="Conectar asistentes de IA" />
      <p className="max-w-3xl text-muted-foreground">
        Usa el CRM desde Claude, ChatGPT, Gemini u otro asistente: pídele que busque, cree o actualice registros. Verá solo lo que tu usuario puede ver. Tú eliges si también puede crear y editar; nunca puede eliminar.
      </p>
      {query.isError && <p className="text-destructive">{errorMessage(query.error)}</p>}
      {query.isPending && (
        <Section title="Mis conexiones" className="max-w-4xl">
          <ListSkeleton />
        </Section>
      )}
      {query.data && (
        <>
          <Section title="Cómo conectarlo" className="max-w-4xl">
            <div className="flex flex-col gap-3 px-5 pb-5 text-sm">
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>En la configuración de tu asistente, agrega un conector o servidor MCP.</li>
                <li>Pega esta dirección y continúa.</li>
                <li>Inicia sesión aquí, elige qué puede hacer y pulsa Autorizar. Para cambiarlo después, desconecta y vuelve a conectar.</li>
              </ol>
              <p className="text-muted-foreground">
                ¿Es una automatización sin pantalla para iniciar sesión? Usa la misma dirección con una API Key en el encabezado{' '}
                <code className="text-[13px] break-all">Authorization: Bearer crm_…</code>. Un administrador la crea en API Keys y define sus permisos.
              </p>
              <div className="flex items-center gap-2 rounded-[10px] border border-input bg-subtle p-3">
                <code className="min-w-0 flex-1 text-[13px] break-all select-all">{query.data.url}</code>
                <Button variant="outline" size="sm" onClick={() => copy(query.data.url)}>
                  <Copy /> Copiar
                </Button>
              </div>
            </div>
          </Section>
          <Section title="Mis conexiones" className="max-w-4xl">
            {query.data.connections.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Todavía no has conectado ninguna aplicación.</p>}
            <ul>
              {query.data.connections.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="font-semibold break-words">{c.name}</div>
                    <div className="text-[13px] text-muted-foreground">
                      {c.canWrite ? 'Consulta, crea y edita' : 'Solo consulta'} · conectada el {fmtDateTime(c.createdAt)} · {c.lastUsedAt ? `último uso ${fmtDateTime(c.lastUsedAt)}` : 'sin usar'}
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => setRemoving(c)}>
                    Desconectar
                  </Button>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}
      {removing && (
        <ConfirmDialog
          open
          onOpenChange={() => setRemoving(null)}
          title="Desconectar aplicación"
          confirmLabel="Desconectar"
          description={`"${removing.name}" dejará de ver tu CRM de inmediato. Para volver a usarla tendrás que autorizarla otra vez.`}
          pending={disconnect.isPending}
          onConfirm={() =>
            disconnect.mutate(removing.id, {
              onSuccess: () => {
                toast.success('Aplicación desconectada')
                setRemoving(null)
              },
              onError: (e) => toast.error(errorMessage(e)),
            })
          }
        />
      )}
    </>
  )
}
