'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';

// ponytail: collapses the fetch/create/update/delete/refetch boilerplate that
// every flat list page (goals, checks, principles, schedule) hand-rolled identically.
// endpoint can be null while a caller is still resolving it (e.g. custom sections
// waiting on section metadata) - the hook just stays in a loading no-op state.
export function useResource<T>(endpoint: string | null) {
  const { authFetch } = useAuth();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!endpoint) return;
    try {
      const res = await authFetch(endpoint);
      const data = await res.json();
      if (res.ok) setItems(data);
      else console.error(`Failed to load ${endpoint}:`, data);
    } catch (err) {
      console.error(`Failed to load ${endpoint}:`, err);
    } finally {
      setLoading(false);
    }
  }, [authFetch, endpoint]);

  useEffect(() => { refetch(); }, [refetch]);

  const create = useCallback(async (data: Record<string, unknown>) => {
    if (!endpoint) return;
    await authFetch(endpoint, { method: 'POST', body: JSON.stringify(data) });
    await refetch();
  }, [authFetch, endpoint, refetch]);

  const update = useCallback(async (id: number, data: Record<string, unknown>) => {
    if (!endpoint) return;
    await authFetch(`${endpoint}/${id}`, { method: 'PUT', body: JSON.stringify(data) });
    await refetch();
  }, [authFetch, endpoint, refetch]);

  const remove = useCallback(async (id: number) => {
    if (!endpoint) return;
    await authFetch(`${endpoint}/${id}`, { method: 'DELETE' });
    await refetch();
  }, [authFetch, endpoint, refetch]);

  return { items, loading, create, update, remove, refetch };
}
