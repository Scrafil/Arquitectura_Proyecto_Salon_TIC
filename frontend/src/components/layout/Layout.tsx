import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Toast } from '@/components/ui/toast';

export function Layout() {
  const [darkMode, setDarkMode] = useState(true);

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      <Sidebar collapsed={false} />

      <div className="relative z-20 flex flex-1 flex-col overflow-hidden transition-all duration-300 md:ml-0">
        <Topbar onToggleTheme={() => setDarkMode((d) => !d)} darkMode={darkMode} />

        <main className="flex-1 overflow-y-auto bg-background/50 p-6 md:p-8">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
            <Outlet context={{} as any} />
          </div>
        </main>
      </div>

      <Toast />
    </div>
  );
}
