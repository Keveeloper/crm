import { useEffect, useRef, useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ArrowLeft, Search } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '@/components/PageHeader'
import { Input } from '@/components/ui/input'
import { api, errorMessage } from '@/lib/api'
import { useUserOptions } from '@/lib/crud'
import type { AppModuleKey, HistoryEntry, Paginated } from '@/types/api'
import { HistoryRows } from './HistoryRows'
import { historyConfig, historySearchParams } from './registry'

const PAGE_SIZE = 30

/** Historial completo de un registro, con búsqueda y scroll infinito. */
export function HistoryPage({ entityType }: { entityType: AppModuleKey }) {
  const { id = '' } = useParams()
  const config = historyConfig(entityType)
  const users = useUserOptions()
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const sentinel = useRef<HTMLDivElement>(null)

  // Espera a que la persona deje de escribir.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text), 300)
    return () => clearTimeout(timer)
  }, [text])

  const record = useQuery({
    queryKey: [entityType, id],
    queryFn: async () => (await api.get<Record<string, unknown>>(`/${entityType}/${id}`)).data,
  })
  const params = historySearchParams(entityType, search, users.data ?? [])
  const history = useInfiniteQuery({
    queryKey: ['history', entityType, id, 'all', params],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Paginated<HistoryEntry>>(`/history/${entityType}/${id}`, {
          params: { ...params, page: pageParam, limit: PAGE_SIZE },
        })
      ).data,
    getNextPageParam: (last) => (last.page * last.limit < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  })
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = history

  // Carga la siguiente página cuando el final de la lista se acerca a la pantalla.
  useEffect(() => {
    const element = sentinel.current
    if (!element || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && void fetchNextPage(), {
      rootMargin: '300px',
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  const entries = history.data?.pages.flatMap((p) => p.data) ?? []
  const total = history.data?.pages[0].total ?? 0
  const name = record.data?.[config?.nameKey ?? 'name'] as string | undefined

  return (
    <>
      <Link
        to={`/${entityType}/${id}`}
        className="inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-brand hover:underline"
      >
        <ArrowLeft className="size-4" /> {name ?? 'Volver al registro'}
      </Link>
      <PageHeader kicker={[config?.label, name].filter(Boolean).join(' · ')} title="Historial de cambios" />
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar en el historial"
              placeholder="Buscar por campo, valor o persona"
              className="pl-10"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <span className="ml-auto text-[13px] text-muted-foreground">
            {total} {total === 1 ? 'cambio' : 'cambios'}
          </span>
        </div>
        {history.isPending && <p className="px-5 pb-5 text-muted-foreground">Cargando…</p>}
        {history.isError && entries.length === 0 && <p className="px-5 pb-5 text-destructive">{errorMessage(history.error)}</p>}
        {history.isSuccess && entries.length === 0 && (
          <p className="px-5 py-8 text-center text-muted-foreground">
            {search.trim() ? 'Ningún cambio coincide con la búsqueda.' : 'Sin cambios registrados.'}
          </p>
        )}
        <HistoryRows entityType={entityType} entries={entries} />
        <div ref={sentinel} />
        {isFetchingNextPage && <p className="border-t border-[#F0F1F4] px-5 py-4 text-center text-muted-foreground">Cargando más…</p>}
        {isFetchNextPageError && (
          <p className="border-t border-[#F0F1F4] px-5 py-4 text-center">
            No se pudieron cargar más cambios.{' '}
            <button type="button" className="font-semibold text-brand hover:underline" onClick={() => void fetchNextPage()}>
              Reintentar
            </button>
          </p>
        )}
      </div>
    </>
  )
}
