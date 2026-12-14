import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

interface Connections {
  /** Dirección del servidor MCP, para pegarla en Claude. */
  url: string
  connections: { id: string; name: string; canWrite: boolean; createdAt: string; lastUsedAt: string | null }[]
}

/** Lo que manda la aplicación en la dirección de /connect (nombres de OAuth). */
export type ConnectRequest = Record<string, string>

export function useConnections() {
  return useQuery({
    queryKey: ['connections'],
    queryFn: async () => (await api.get<Connections>('/connections')).data,
  })
}

/** Qué aplicación pide acceso. */
export function useConnectRequest(request: ConnectRequest) {
  return useQuery({
    queryKey: ['connect-request', request],
    queryFn: async () => (await api.get<{ name: string; host: string }>('/connections/request', { params: request })).data,
    retry: false,
  })
}

/** Autoriza y devuelve a dónde volver. */
export function useApproveConnection() {
  return useMutation({
    mutationFn: async ({ request, canWrite }: { request: ConnectRequest; canWrite: boolean }) =>
      (await api.post<{ redirectTo: string }>('/connections', { ...request, canWrite })).data,
  })
}

export function useDisconnect() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/connections/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['connections'] }),
  })
}
