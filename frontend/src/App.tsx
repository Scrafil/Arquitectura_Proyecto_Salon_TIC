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
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={isAdmin ? '/dashboard' : '/inventory'} replace />;
}

function AuthenticatedLayout() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Layout /> : <Navigate to="/login" replace />;
}

function RequireAdmin() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/inventory" replace />;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />}
      />
      <Route path="/" element={<AuthenticatedLayout />}>
        <Route index element={<RequireAuth />} />
        <Route element={<RequireAdmin />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="persons" element={<PersonsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="admin/users" element={<UsersPage />} />
        </Route>
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="loans" element={<LoansPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
