import { useCallback, useEffect, useState } from 'react';
import { User } from '@/types';
import { usersApi } from '@/services/api';
import { Input } from '@/components/ui/input';

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await usersApi.list();
      setUsers(response.data);
    } catch (requestError) {
      const message =
        typeof requestError === 'object' &&
        requestError !== null &&
        'message' in requestError
          ? (requestError as { message: string | string[] }).message
          : 'No fue posible consultar los usuarios.';
      setError(Array.isArray(message) ? message.join(', ') : message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateRole = async (id: number, role: User['role']) => {
    setError(null);
    try {
      const response = await usersApi.updateRole(id, role);
      setUsers((current) =>
        current.map((user) => (user.id === id ? response.data : user)),
      );
    } catch (requestError) {
      const message =
        typeof requestError === 'object' &&
        requestError !== null &&
        'message' in requestError
          ? (requestError as { message: string | string[] }).message
          : 'No fue posible actualizar el rol.';
      setError(Array.isArray(message) ? message.join(', ') : message);
    }
  };

  const filteredUsers = users.filter((user) =>
    `${user.email} ${user.document_type ?? ''} ${user.document_number ?? ''}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-foreground">Usuarios</h1>
        <p className="text-muted-foreground">
          Revisa las cuentas y asigna los roles de acceso.
        </p>
      </header>
      <Input
        aria-label="Buscar usuarios"
        placeholder="Buscar por correo o documento..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {error && (
        <p role="alert" className="rounded-md bg-destructive/20 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-input bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="p-3">Correo</th>
              <th className="p-3">Documento</th>
              <th className="p-3">Rol</th>
              <th className="p-3">Registro</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="p-4" colSpan={4}>Cargando usuarios...</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td className="p-4 text-muted-foreground" colSpan={4}>No hay usuarios para mostrar.</td></tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="border-b border-border last:border-0">
                  <td className="p-3">{user.email}</td>
                  <td className="p-3">
                    {user.document_type ?? '—'} {user.document_number ?? ''}
                  </td>
                  <td className="p-3">
                    <select
                      aria-label={`Rol de ${user.email}`}
                      className="rounded-md border border-input bg-background px-2 py-1"
                      value={user.role}
                      onChange={(event) =>
                        void updateRole(user.id, event.target.value as User['role'])
                      }
                    >
                      <option value="user">Usuario</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                  <td className="p-3">
                    {user.created_at
                      ? new Date(user.created_at).toLocaleDateString()
                      : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
