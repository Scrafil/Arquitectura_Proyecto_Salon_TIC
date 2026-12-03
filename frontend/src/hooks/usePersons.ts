import { useState, useCallback, useEffect } from 'react';
import { personApi, Person, CreatePersonDto, UpdatePersonDto, ApiError } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

type State = {
  data: Person[];
  loading: boolean;
  error: ApiError | null;
};

export function usePersons() {
  const { isAuthenticated } = useAuth();
  const [state, setState] = useState<State>({ data: [], loading: false, error: null });

  const load = useCallback(async () => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await personApi.list();
      setState({ data: res.data, loading: false, error: null });
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
    }
  }, [isAuthenticated]);

  // Cargar datos automáticamente al montar y cuando cambie la autenticación
  useEffect(() => {
    if (isAuthenticated) {
      load();
    }
  }, [isAuthenticated, load]);

  const create = useCallback(async (data: CreatePersonDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await personApi.create(data);
      setState((prev: State) => ({ data: [...prev.data, res.data], loading: false, error: null }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  const update = useCallback(async (id: number, data: UpdatePersonDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await personApi.update(id, data);
      setState((prev: State) => ({
        data: prev.data.map((p) => (p.id === id ? res.data : p)),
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
      await personApi.remove(id);
      setState((prev: State) => ({
        data: prev.data.filter((p) => p.id !== id),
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
