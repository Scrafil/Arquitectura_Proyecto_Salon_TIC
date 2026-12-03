import { useState, useEffect } from 'react';
import { useCategories } from '@/hooks/useCategories';
import { Input } from '@/components/ui/input';
import { SkeletonText } from '@/components/ui/skeleton';
import { Plus, Search, X, Edit2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function CategoryList() {
  const { isAdmin } = useAuth();
  const {
    data: categories,
    loading,
    error,
    load,
    create,
    update,
    remove,
  } = useCategories();
  const [newCat, setNewCat] = useState<CreateCategoryForm>({ name: '', description: '' });
  const [openCreate, setOpenCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editCat, setEditCat] = useState<EditCategoryForm>({ name: '', description: '' });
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
        name: newCat.name,
        description: newCat.description || undefined,
      });
      setNewCat({ name: '', description: '' });
      setOpenCreate(false);
      load();
    } catch (err: any) {
      // Error ya está en el estado del hook
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId === null) return;
    try {
      await update(editingId, {
        name: editCat.name,
        description: editCat.description || undefined,
      });
      setEditingId(null);
      load();
    } catch (err: any) {
      // Error ya está en el estado del hook
    }
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditCat({
      name: cat.name,
      description: cat.description ?? '',
    });
  };

  const filtered = categories.filter((cat) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return cat.name.toLowerCase().includes(q) || (cat.description?.toLowerCase().includes(q) ?? false);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="w-full lg:w-1/2">
          <Input
            placeholder="Buscar categoría..."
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
              Registrar categoría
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
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Nombre</th>
                <th className="text-left pb-3 font-medium text-muted-foreground uppercase tracking-wider">Descripción</th>
                <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Registrado</th>
                {isAdmin && (
                  <th className="text-right pb-3 font-medium text-muted-foreground uppercase tracking-wider pr-4">Acciones</th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 4 : 3} className="h-48 p-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      <SkeletonText className="w-full" />
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 4 : 3} className="h-48 p-6 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                      {error ? (
                        <>
                          <h3 className="font-medium text-foreground">Error cargando categorías</h3>
                          <p className="text-sm">{error.message}</p>
                        </>
                      ) : searchQuery ? (
                        <>
                          <h3 className="font-medium text-foreground">No se encontraron resultados</h3>
                          <p className="text-sm">Prueba con otro término de búsqueda.</p>
                        </>
                      ) : (
                        <>
                          <h3 className="font-medium text-foreground">Sin categorías registradas</h3>
                          <p className="text-sm">Registra la primera categoría para clasificar el stock.</p>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((cat) => (
                  <tr key={cat.id} className="border-b border-border last:border-0">
                    <td className="p-4">{cat.name}</td>
                    <td className="p-4">{cat.description ?? '—'}</td>
                    <td className="text-right pr-4 font-mono text-sm tabular-nums text-muted-foreground">
                      {new Date(cat.created_at).toLocaleDateString('es-CO')}
                    </td>
                    {isAdmin && (
                      <td className="text-right pr-4">
                        <button
                          onClick={() => openEdit(cat)}
                          aria-label={`Editar ${cat.name}`}
                          className="inline-flex h-9 items-center justify-center rounded-md px-3 text-primary hover:bg-primary/10"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => remove(cat.id)}
                          aria-label={`Eliminar ${cat.name}`}
                          className="inline-flex h-9 items-center justify-center rounded-md px-3 text-destructive hover:bg-destructive/10"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    )}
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
              <h2 className="text-lg font-bold text-foreground">Registrar nueva categoría</h2>
            </div>
            <div className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Nombre de la categoría</label>
                  <Input
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    placeholder="Ej: Computo, Audio, Redes, Proyección"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Descripción</label>
                  <Input
                    value={newCat.description}
                    onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                    placeholder="Ej: Laptops, desktop y accesorios de cómputo"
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
                    Guardar categoría
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-sm">
          <div className="rounded-xl border border-input bg-card shadow-lg p-6 w-full max-w-md">
            <div className="pb-3">
              <h2 className="text-lg font-bold text-foreground">Editar categoría</h2>
            </div>
            <div className="space-y-4">
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Nombre de la categoría</label>
                  <Input
                    value={editCat.name}
                    onChange={(e) => setEditCat({ ...editCat, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Descripción</label>
                  <Input
                    value={editCat.description}
                    onChange={(e) => setEditCat({ ...editCat, description: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-secondary text-secondary-foreground hover:bg-secondary/80 h-10 px-4 py-2"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                  >
                    Guardar cambios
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

interface CreateCategoryForm {
  name: string;
  description: string;
}

interface EditCategoryForm {
  name: string;
  description: string;
}

interface Category {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}
