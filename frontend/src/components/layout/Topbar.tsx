import { Sun, Moon, Bell, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface TopbarProps {
  onToggleTheme: () => void;
  darkMode: boolean;
}

export function Topbar({ onToggleTheme, darkMode }: TopbarProps) {
  const { user } = useAuth();
  return (
    <header className="h-12 border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-40 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <button
          className="md:hidden rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Abrir menú"
        >
          <Sun className="h-5 w-5" />
        </button>
        <h1 className="font-semibold text-lg tracking-tight text-foreground">Gestor de Inventario</h1>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onToggleTheme}
          className="rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Cambiar tema"
        >
          {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <button className="relative rounded-md p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" aria-label="Notificaciones">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive" />
        </button>
        <div className="relative">
          <button className="flex items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-accent-foreground text-xs font-medium hover:bg-accent/80 transition-colors">
            <UserIcon className="h-4 w-4" />
            <span className="hidden sm:block">{user?.email ?? 'Usuario'}</span>
            <div className="h-2 w-2 rounded-full bg-primary" />
          </button>
        </div>
      </div>
    </header>
  );
}
