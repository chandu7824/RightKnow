import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 size={28} className="animate-spin text-primary-500" />
    </div>
  );

  if (!user) return <Navigate to="/login" replace />;

  // Role guard — if a required role is specified, enforce it
  if (role && user.role !== role) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'legalaid') return <Navigate to="/legalaid/dashboard" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
