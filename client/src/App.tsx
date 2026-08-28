import { Navigate, Route, Routes } from 'react-router-dom';
import { Nav } from './components/Nav';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Boats } from './pages/Boats';
import { CompetitionDetail } from './pages/CompetitionDetail';
import { Competitions } from './pages/Competitions';
import { Login } from './pages/Login';
import { RaceEntry } from './pages/RaceEntry';
import { Register } from './pages/Register';

function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center text-white/40">
      <span className="animate-pulse">Loading…</span>
    </div>
  );
}

function Shell({ children }: { children: JSX.Element }) {
  return (
    <div className="min-h-screen bg-navy-950 text-white">
      <Nav />
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/boats"
        element={
          <ProtectedRoute>
            <Shell>
              <Boats />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/competitions"
        element={
          <ProtectedRoute>
            <Shell>
              <Competitions />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/competitions/:id"
        element={
          <ProtectedRoute>
            <Shell>
              <CompetitionDetail />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/races/:id"
        element={
          <ProtectedRoute>
            <Shell>
              <RaceEntry />
            </Shell>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/competitions" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
