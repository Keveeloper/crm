import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { DocumentsResponse } from '@/types/api'

export function useDocuments(parentType: 'leads' | 'accounts', parentId: string) {
  return useQuery({
    queryKey: ['documents', parentType, parentId],
    queryFn: async () => (await api.get<DocumentsResponse>('/documents', { params: { parentType, parentId } })).data,
  })
}
