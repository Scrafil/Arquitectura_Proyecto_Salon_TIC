import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Layout } from '@/components/layout/Layout';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { Dashboard } from '@/pages/Dashboard';
import { InventoryPage } from '@/pages/InventoryPage';
import { LoansPage } from '@/pages/LoansPage';
import { PersonsPage } from '@/pages/PersonsPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { UsersPage } from '@/pages/UsersPage';

function RequireAuth() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return null;
}

function RequireAdmin() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/inventory" replace />;
}

function GuestOnly() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return null;
}

function AuthenticatedLayout() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rutas públicas (solo si no hay sesión) */}
          <Route path="/login" element={<><GuestOnly /><LoginPage /></>} />
          <Route path="/register" element={<><GuestOnly /><RegisterPage /></>} />

          {/* Rutas protegidas (requieren sesión) */}
          <Route path="/" element={<AuthenticatedLayout />}>
            <Route index element={<RequireAuth />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="loans" element={<LoansPage />} />
            <Route path="persons" element={<PersonsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route element={<RequireAdmin />}>
              <Route path="admin/users" element={<UsersPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
