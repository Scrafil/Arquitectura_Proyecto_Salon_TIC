import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  RefreshCcw,
  User,
  Layers,
  LogOut,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = [
    ...(isAdmin ? [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }] : []),
    { to: '/inventory', label: 'Inventario', icon: Package },
    { to: '/loans', label: 'Préstamos', icon: RefreshCcw },
    ...(isAdmin
      ? [
          { to: '/persons', label: 'Prestatarios', icon: User },
          { to: '/categories', label: 'Categorías', icon: Layers },
          { to: '/admin/users', label: 'Usuarios', icon: Users },
        ]
      : []),
  ];

  return (
    <aside className={`fixed h-screen left-0 top-0 border-r border-border bg-secondary transition-all duration-300 z-50 ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className="flex items-center justify-between h-12 px-4 border-b border-border bg-secondary/50">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">TIC</span>
          </div>
          {!collapsed && (
            <span className="font-bold text-xl tracking-tight text-foreground">Salón TIC</span>
          )}
        </div>
        <button className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" aria-label="Colapsar menú">
          <Layers className={cn('h-5 w-5', collapsed ? 'rotate-180' : '')} />
        </button>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <button
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span className={cn(collapsed ? 'sr-only' : '')}>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
