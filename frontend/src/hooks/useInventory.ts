import { useState, useCallback } from 'react';
import { inventoryApi, InventoryItem, CreateInventoryDto, UpdateInventoryDto, ApiError } from '@/services/api';

type State = {
  data: InventoryItem[];
  loading: boolean;
  error: ApiError | null;
};

export function useInventory() {
  const [state, setState] = useState<State>({ data: [], loading: false, error: null });

  const load = useCallback(async () => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await inventoryApi.list();
      setState({ data: res.data, loading: false, error: null });
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
    }
  }, []);

  const loadAvailable = useCallback(async () => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await inventoryApi.available();
      setState({ data: res.data, loading: false, error: null });
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
    }
  }, []);

  const create = useCallback(async (data: CreateInventoryDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await inventoryApi.create(data);
      setState((prev: State) => ({ data: [...prev.data, res.data], loading: false, error: null }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  const update = useCallback(async (id: number, data: UpdateInventoryDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await inventoryApi.update(id, data);
      setState((prev: State) => ({
        data: prev.data.map((i) => (i.id === id ? res.data : i)),
        loading: false,
        error: null,
      }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  const remove = useCallback(async (id: number) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      await inventoryApi.remove(id);
      setState((prev: State) => ({
        data: prev.data.filter((i) => i.id !== id),
        loading: false,
        error: null,
      }));
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  return { ...state, load, loadAvailable, create, update, remove };
}
