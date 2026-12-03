import { useState, useCallback, useEffect } from 'react';
import { loanApi, Loan, CreateLoanDto, UpdateLoanDto, ApiError } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

type State = {
  data: Loan[];
  loading: boolean;
  error: ApiError | null;
};

export function useLoans() {
  const { isAdmin, isAuthenticated } = useAuth();
  const [state, setState] = useState<State>({ data: [], loading: false, error: null });

  const load = useCallback(async () => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = isAdmin ? await loanApi.list() : await loanApi.mine();
      setState({ data: res.data, loading: false, error: null });
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
    }
  }, [isAdmin, isAuthenticated]);

  // Cargar datos automáticamente al montar y cuando cambie la autenticación
  useEffect(() => {
    if (isAuthenticated) {
      load();
    }
  }, [isAuthenticated, isAdmin, load]);

  const loadByPerson = useCallback(async (personId: number) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await loanApi.byPerson(personId);
      setState({ data: res.data, loading: false, error: null });
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
    }
  }, []);

  const create = useCallback(async (data: CreateLoanDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await loanApi.create(data);
      setState((prev: State) => ({ data: [...prev.data, res.data], loading: false, error: null }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  const returnItem = useCallback(async (id: number) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await loanApi.return(id);
      setState((prev: State) => ({
        data: prev.data.map((l) => (l.id === id ? res.data : l)),
        loading: false,
        error: null,
      }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  const approve = useCallback(async (id: number) => {
    setState((prev: State) => ({ ...prev, error: null }));
    try {
      const res = await loanApi.approve(id);
      setState((prev: State) => ({
        ...prev,
        data: prev.data.map((loan) => (loan.id === id ? res.data : loan)),
      }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err }));
      throw err;
    }
  }, []);

  const reject = useCallback(async (id: number) => {
    setState((prev: State) => ({ ...prev, error: null }));
    try {
      const res = await loanApi.reject(id);
      setState((prev: State) => ({
        ...prev,
        data: prev.data.map((loan) => (loan.id === id ? res.data : loan)),
      }));
      return res.data;
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err }));
      throw err;
    }
  }, []);

  const update = useCallback(async (id: number, data: UpdateLoanDto) => {
    setState((prev: State) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await loanApi.update(id, data);
      setState((prev: State) => ({
        data: prev.data.map((l) => (l.id === id ? res.data : l)),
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
      await loanApi.remove(id);
      setState((prev: State) => ({
        data: prev.data.filter((l) => l.id !== id),
        loading: false,
        error: null,
      }));
    } catch (err: any) {
      setState((prev: State) => ({ ...prev, error: err, loading: false }));
      throw err;
    }
  }, []);

  return { ...state, load, loadByPerson, create, returnItem, approve, reject, update, remove };
}
