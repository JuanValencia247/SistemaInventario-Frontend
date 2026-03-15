import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ROLES } from './context/roles';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Layout from './components/layout/Layout';
import Login from './pages/Login';

// Gerente
import DashboardGerente from './pages/gerente/Dashboard';
import MateriasPage    from './pages/gerente/MateriasPage';
import ProveedoresPage from './pages/gerente/ProveedoresPage';
import PagosPage       from './pages/gerente/PagosPage';
import UsuariosPage    from './pages/gerente/UsuariosPage';
import ReportesPage    from './pages/gerente/ReportesPage';
import LogPage         from './pages/gerente/LogPage';
import AboutPage       from './pages/gerente/AboutPage';

// Jefe Abastecimiento — reutiliza las mismas páginas con permisos reducidos
import ClasificacionPage from './pages/jefe-produccion/ClasificacionPage';

import './assets/styles/global.css';

// Dashboard genérico para Abastecimiento y Producción
function SimpleDashboard({ role }) {
  const labels = {
    [ROLES.JEFE_ABASTECIMIENTO]: 'Jefe de Abastecimiento',
    [ROLES.JEFE_PRODUCCION]: 'Jefe de Producción',
  };
  return (
    <div style={{ padding: 8 }}>
      <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: 8 }}>
        Bienvenido, {labels[role]}
      </h2>
      <p style={{ color: 'var(--color-text-secondary)' }}>
        Selecciona una opción del menú para comenzar.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* ── Gerente ────────────────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.GERENTE]} />}>
            <Route path="/gerente" element={<Layout />}>
              <Route index element={<DashboardGerente />} />
              <Route path="materias"    element={<MateriasPage />} />
              <Route path="proveedores" element={<ProveedoresPage />} />
              <Route path="pagos"       element={<PagosPage />} />
              <Route path="usuarios"    element={<UsuariosPage />} />
              <Route path="reportes"    element={<ReportesPage />} />
              <Route path="log"         element={<LogPage />} />
              <Route path="about"       element={<AboutPage />} />
            </Route>
          </Route>

          {/* ── Jefe de Abastecimiento ──────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.JEFE_ABASTECIMIENTO]} />}>
            <Route path="/abastecimiento" element={<Layout />}>
              <Route index element={<SimpleDashboard role={ROLES.JEFE_ABASTECIMIENTO} />} />
              <Route path="materias"    element={<MateriasPage />} />
              <Route path="proveedores" element={<ProveedoresPage />} />
              <Route path="reportes"    element={<ReportesPage />} />
              <Route path="log"         element={<LogPage />} />
              <Route path="about"       element={<AboutPage />} />
            </Route>
          </Route>

          {/* ── Jefe de Producción ──────────────────────── */}
          <Route element={<ProtectedRoute allowedRoles={[ROLES.JEFE_PRODUCCION]} />}>
            <Route path="/produccion" element={<Layout />}>
              <Route index element={<SimpleDashboard role={ROLES.JEFE_PRODUCCION} />} />
              <Route path="materias"       element={<MateriasPage />} />
              <Route path="clasificacion"  element={<ClasificacionPage />} />
              <Route path="reportes"       element={<ReportesPage />} />
              <Route path="log"            element={<LogPage />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
