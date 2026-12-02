import { useState, useCallback } from 'react';
import { categoryApi, Category, CreateCategoryDto, UpdateCategoryDto, ApiError } from '@/services/api';

type State = {
  data: Category[];
  loading: boolean;
  error: ApiError | null;
};

export function useCategories() {
  const [state, setState] = useState<State>({ data: [], loading: false, error: null });

  const load = useCallback(async () => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await categoryApi.list();
      setState({ data: res.data, loading: false, error: null });
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
    }
  }, []);

  const create = useCallback(async (data: CreateCategoryDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await categoryApi.create(data);
      setState((prev: State) => ({ data: [...prev.data, res.data], loading: false, error: null }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  const update = useCallback(async (id: number, data: UpdateCategoryDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await categoryApi.update(id, data);
      setState((prev: State) => ({
        data: prev.data.map((c) => (c.id === id ? res.data : c)),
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
      await categoryApi.remove(id);
      setState((prev: State) => ({
        data: prev.data.filter((c) => c.id !== id),
        loading: false,
        error: null,
      }));
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  return { ...state, load, create, update, remove };
}
