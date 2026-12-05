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
  const role_ = user.role ?? 'user';
  if (role && role_ !== role) {
    const target =
      role_ === 'admin' ? '/admin' :
      role_ === 'legalaid' ? '/legalaid/dashboard' : '/dashboard';
    if (target === window.location.pathname) return children; // avoid self-redirect
    return <Navigate to={target} replace />;
  }

  return children;
}
