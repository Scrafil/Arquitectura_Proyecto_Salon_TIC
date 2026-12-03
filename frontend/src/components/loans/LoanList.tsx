import { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLoans } from '@/hooks/useLoans';
import { useInventory } from '@/hooks/useInventory';
import { usePersons } from '@/hooks/usePersons';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SkeletonText } from '@/components/ui/skeleton';
import { Loan } from '@/types';

type LoanForm = {
  person_id: string;
  inventory_id: string;
  quantity: string;
  expected_return_at: string;
};

const statusLabels: Record<Loan['status'], string> = {
  pending: 'Pendiente de aprobación',
  active: 'Activo',
  returned: 'Devuelto',
  rejected: 'Rechazado',
  overdue: 'Retrasado',
};

const statusVariants: Record<
  Loan['status'],
  'default' | 'success' | 'warning' | 'destructive'
> = {
  pending: 'warning',
  active: 'default',
  returned: 'success',
  rejected: 'destructive',
  overdue: 'destructive',
};

export function LoanList() {
  const { isAdmin } = useAuth();
  const {
    data: loans,
    loading,
    error,
    load,
    create,
    returnItem,
    approve,
    reject,
    remove,
  } = useLoans();
  const { data: items, loadAvailable } = useInventory();
  const { data: persons, load: loadPersons } = usePersons();
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newLoan, setNewLoan] = useState<LoanForm>({
    person_id: '',
    inventory_id: '',
    quantity: '1',
    expected_return_at: '',
  });

  useEffect(() => {
    load();
    loadAvailable();
    if (isAdmin) {
      loadPersons();
    }
  }, [isAdmin, load, loadAvailable, loadPersons]);

  const availableItems = items.filter((item) => item.available_quantity > 0);
  const selectedItem = availableItems.find((item) => item.id === Number(newLoan.inventory_id));
  const personMap = useMemo(
    () => new Map(persons.map((person) => [person.id, person.full_name])),
    [persons],
  );
  const itemMap = useMemo(
    () => new Map(items.map((item) => [item.id, item.name])),
    [items],
  );
  const filteredLoans = loans.filter((loan) => {
    if (!searchQuery) {
      return true;
    }
    const query = searchQuery.toLowerCase();
    return (
      (personMap.get(loan.person_id) ?? '').toLowerCase().includes(query) ||
      (itemMap.get(loan.inventory_id) ?? '').toLowerCase().includes(query) ||
      loan.id.toString().includes(query)
    );
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await create({
      inventory_id: Number(newLoan.inventory_id),
      quantity: Number(newLoan.quantity),
      ...(isAdmin ? { person_id: Number(newLoan.person_id) } : {}),
      expected_return_at: newLoan.expected_return_at || undefined,
    });
    setNewLoan({ person_id: '', inventory_id: '', quantity: '1', expected_return_at: '' });
    setShowForm(false);
    await Promise.all([load(), loadAvailable()]);
  };

  const handleApprove = async (loanId: number) => {
    await approve(loanId);
    await loadAvailable();
  };

  const handleReturn = async (loanId: number) => {
    await returnItem(loanId);
    await loadAvailable();
  };

  const formatDate = (value: string | null, withTime = false) =>
    value ? format(new Date(value), withTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy') : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="w-full lg:w-1/2">
          <Input
            placeholder="Buscar préstamo, ítem o prestatario..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            leftIcon={<Search className="h-4 w-4 text-muted-foreground" />}
          />
        </div>
        <button
          onClick={() => setShowForm(true)}
          disabled={availableItems.length === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {isAdmin ? 'Registrar préstamo' : 'Solicitar préstamo'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/50 bg-destructive/20 p-4 text-sm text-destructive">
          {Array.isArray(error.message) ? error.message.join(', ') : error.message}
        </div>
      )}

      <div className="rounded-xl border border-input bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-3 text-left font-medium text-muted-foreground">Ítem</th>
                <th className="p-3 text-right font-medium text-muted-foreground">Cantidad</th>
                <th className="p-3 text-left font-medium text-muted-foreground">Prestatario</th>
                <th className="p-3 text-left font-medium text-muted-foreground">Solicitud / salida</th>
                <th className="p-3 text-left font-medium text-muted-foreground">Devolución prevista</th>
                <th className="p-3 text-left font-medium text-muted-foreground">Estado</th>
                {isAdmin && <th className="p-3 text-right font-medium text-muted-foreground">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="p-8">
                    <SkeletonText className="w-full" />
                  </td>
                </tr>
              ) : filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="p-8 text-center text-muted-foreground">
                    {error ? 'No fue posible cargar los préstamos.' : 'No hay préstamos para mostrar.'}
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan) => (
                  <tr key={loan.id} className="border-b border-border last:border-0">
                    <td className="p-3">{itemMap.get(loan.inventory_id) ?? `Ítem #${loan.inventory_id}`}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{loan.quantity}</td>
                    <td className="p-3">{personMap.get(loan.person_id) ?? 'Mi solicitud'}</td>
                    <td className="p-3">{formatDate(loan.checkout_at, true)}</td>
                    <td className="p-3">{formatDate(loan.expected_return_at)}</td>
                    <td className="p-3">
                      <Badge variant={statusVariants[loan.status]}>{statusLabels[loan.status]}</Badge>
                    </td>
                    {isAdmin && (
                      <td className="space-x-2 p-3 text-right">
                        {loan.status === 'pending' && (
                          <>
                            <button className="text-primary underline" onClick={() => handleApprove(loan.id)}>
                              Aprobar
                            </button>
                            <button className="text-destructive underline" onClick={() => reject(loan.id)}>
                              Rechazar
                            </button>
                          </>
                        )}
                        {loan.status === 'active' && (
                          <button className="text-primary underline" onClick={() => handleReturn(loan.id)}>
                            Registrar devolución
                          </button>
                        )}
                        {(loan.status === 'returned' || loan.status === 'rejected') && (
                          <button className="text-destructive underline" onClick={() => remove(loan.id)}>
                            Eliminar
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-input bg-card p-6 shadow-lg">
            <h2 className="mb-1 text-lg font-bold">
              {isAdmin ? 'Registrar préstamo' : 'Solicitar préstamo'}
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              {isAdmin
                ? 'El préstamo se registra activo y descuenta disponibilidad.'
                : 'La solicitud queda pendiente hasta que un administrador la apruebe.'}
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isAdmin && (
                <label className="block space-y-1 text-xs text-muted-foreground">
                  Prestatario
                  <select
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={newLoan.person_id}
                    onChange={(event) =>
                      setNewLoan({ ...newLoan, person_id: event.target.value })
                    }
                    required
                  >
                    <option value="">Seleccionar persona</option>
                    {persons.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name} — {person.document_number}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="block space-y-1 text-xs text-muted-foreground">
                Ítem disponible
                <select
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  value={newLoan.inventory_id}
                  onChange={(event) =>
                    setNewLoan({ ...newLoan, inventory_id: event.target.value, quantity: '1' })
                  }
                  required
                >
                  <option value="">Seleccionar ítem</option>
                  {availableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — disponibles: {item.available_quantity}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-xs text-muted-foreground">
                Cantidad a solicitar
                <Input
                  type="number"
                  min={1}
                  max={selectedItem?.available_quantity}
                  value={newLoan.quantity}
                  onChange={(event) =>
                    setNewLoan({ ...newLoan, quantity: event.target.value })
                  }
                  disabled={!selectedItem}
                  required
                />
                {selectedItem && (
                  <span className="block text-xs">
                    Disponibles: {selectedItem.available_quantity} unidades
                  </span>
                )}
              </label>
              <label className="block space-y-1 text-xs text-muted-foreground">
                Fecha prevista de devolución
                <Input
                  type="date"
                  value={newLoan.expected_return_at}
                  onChange={(event) =>
                    setNewLoan({ ...newLoan, expected_return_at: event.target.value })
                  }
                />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="rounded-md border px-4 py-2" onClick={() => setShowForm(false)}>
                  Cancelar
                </button>
                <button type="submit" className="rounded-md bg-primary px-4 py-2 text-primary-foreground">
                  {isAdmin ? 'Crear préstamo' : 'Enviar solicitud'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
