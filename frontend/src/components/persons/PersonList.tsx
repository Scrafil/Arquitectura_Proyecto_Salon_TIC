import { useState, useEffect } from 'react';
import { usePersons } from '@/hooks/usePersons';
import { Input } from '@/components/ui/input';
import { SkeletonText } from '@/components/ui/skeleton';
import { Plus, Search, X } from 'lucide-react';

export function PersonList({ isAdmin }: { isAdmin: boolean }) {
  const { data: persons, loading, error, load, create, remove } = usePersons();
  const [newPerson, setNewPerson] = useState<CreatePersonForm>({
    full_name: '',
    document_number: '',
    phone: '',
    email: '',
  });
  const [openCreate, setOpenCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    load();
  }, [load]);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create({
        full_name: newPerson.full_name,
        document_number: newPerson.document_number,
        phone: newPerson.phone || undefined,
        email: newPerson.email || undefined,
      });
      setNewPerson({ full_name: '', document_number: '', phone: '', email: '' });
      setOpenCreate(false);
      load();
    } catch (err: any) {
      // Error ya está en el estado del hook
    }
  };

  const filtered = persons.filter((person) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      person.full_name.toLowerCase().includes(q) ||
      person.document_number.toLowerCase().includes(q) ||
      (person.email?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="w-full lg:w-1/2">
          <Input
            placeholder="Buscar por nombre o número de documento..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-muted-foreground" />}
          />
        </div>
        <div className="flex gap-2 w-full lg:w-1/2">
          {isAdmin && (
            <button
              onClick={() => setOpenCreate(true)}
              className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              <Plus className="h-4 w-4" />
              Registrar prestatario
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/20 p-4 text-destructive text-sm">
          {error.message}
        </div>
      )}

      <div className="rounded-xl border border-input bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Nombre completo</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Número de documento</th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Teléfono</th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Correo</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Registrado</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="h-48 p-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <SkeletonText className="w-full" />
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="h-48 p-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      {error ? (
                        <>
                          <h3 className="font-medium text-foreground">Error cargando prestatarios</h3>
                          <p className="text-sm">{error.message}</p>
                        </>
                      ) : searchQuery ? (
                        <>
                          <h3 className="font-medium text-foreground">No se encontraron resultados</h3>
                          <p className="text-sm">Prueba con otro término de búsqueda.</p>
                        </>
                      ) : (
                        <>
                          <h3 className="font-medium text-foreground">Sin prestatarios registrados</h3>
                          <p className="text-sm">Registra la primera persona a quien se le prestará un ítem.</p>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((person) => (
                  <tr key={person.id} className="border-b border-border last:border-0">
                    <td className="p-4">{person.full_name}</td>
                    <td className="text-right pr-4 font-mono text-sm tabular-nums">{person.document_number}</td>
                    <td className="p-4">{person.phone ?? '—'}</td>
                    <td className="p-4">{person.email ?? '—'}</td>
                    <td className="text-right pr-4 font-mono text-sm tabular-nums text-muted-foreground">
                      {new Date(person.created_at).toLocaleDateString('es-CO')}
                    </td>
                    <td className="text-right pr-4">
                      <button
                        onClick={() => remove(person.id)}
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-transparent text-destructive hover:bg-destructive/10 h-9 rounded-md px-3"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {openCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm">
          <div className="rounded-xl border border-input bg-card shadow-lg p-6 w-full max-w-md">
            <div className="pb-3">
              <h2 className="text-lg font-bold text-foreground">Registrar nueva prestataria</h2>
            </div>
            <div className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Nombre completo</label>
                  <Input
                    value={newPerson.full_name}
                    onChange={(e) => setNewPerson({ ...newPerson, full_name: e.target.value })}
                    placeholder="Ej: Juan Pérez García"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Número de documento</label>
                  <Input
                    value={newPerson.document_number}
                    onChange={(e) => setNewPerson({ ...newPerson, document_number: e.target.value })}
                    placeholder="Ej: 12345678"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Teléfono</label>
                  <Input
                    value={newPerson.phone}
                    onChange={(e) => setNewPerson({ ...newPerson, phone: e.target.value })}
                    placeholder="Ej: 3001112233"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Correo electrónico</label>
                  <Input
                    type="email"
                    value={newPerson.email}
                    onChange={(e) => setNewPerson({ ...newPerson, email: e.target.value })}
                    placeholder="Ej: juan@estudiante.edu"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setOpenCreate(false)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 px-4 py-2"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                  >
                    Guardar prestataria
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface CreatePersonForm {
  full_name: string;
  document_number: string;
  phone: string;
  email: string;
}
