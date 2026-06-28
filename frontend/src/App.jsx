import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import RegisterLegalAid from './pages/RegisterLegalAid';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import SubmitCase from './pages/SubmitCase';
import CaseDetail from './pages/CaseDetail';
import SharedCase from './pages/SharedCase';
import AdminDashboard from './pages/AdminDashboard';
import LegalAidDashboard from './pages/LegalAidDashboard';

// Smart redirect based on role after login
function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'legalaid') return <Navigate to="/legalaid/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register-legalaid" element={<RegisterLegalAid />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/share/:shareId" element={<SharedCase />} />

          {/* Smart redirect for logged-in users */}
          <Route path="/me" element={<RoleRedirect />} />

          {/* Regular user routes */}
          <Route path="/dashboard" element={<ProtectedRoute role="user"><Dashboard /></ProtectedRoute>} />
          <Route path="/submit" element={<ProtectedRoute role="user"><SubmitCase /></ProtectedRoute>} />
          <Route path="/case/:id" element={<ProtectedRoute role="user"><CaseDetail /></ProtectedRoute>} />

          {/* Admin routes */}
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />

          {/* Legal Aid routes */}
          <Route path="/legalaid/dashboard" element={<ProtectedRoute role="legalaid"><LegalAidDashboard /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#fff', color: '#343d5a', border: '1px solid #e4e8f2', borderRadius: '12px', fontSize: '14px' },
            success: { iconTheme: { primary: '#2f9368', secondary: '#fff' } },
            error: { iconTheme: { primary: '#c93030', secondary: '#fff' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}
