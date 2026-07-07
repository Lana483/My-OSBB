import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Users from './pages/Users';
import Dashboard from './pages/Dashboard';
import Apartments from './pages/Apartments';
import Finance from './pages/Finance';
import MyFinance from './pages/MyFinance';
import Requests from './pages/Requests';
import Meetings from './pages/Meetings';
import Documents from './pages/Documents';
import Announcements from './pages/Announcements';

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="users" element={<AdminRoute><Users /></AdminRoute>} />
        <Route path="apartments" element={<AdminRoute><Apartments /></AdminRoute>} />
        <Route path="finance" element={<AdminRoute><Finance /></AdminRoute>} />
        <Route path="my-finance" element={<MyFinance />} />
        <Route path="requests" element={<Requests />} />
        <Route path="meetings" element={<Meetings />} />
        <Route path="documents" element={<Documents />} />
        <Route path="announcements" element={<Announcements />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
