import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Scale, LogOut, LayoutDashboard, Plus, User, ShieldCheck, Building2 } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/'); };
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const roleLabel = user?.role === 'admin' ? 'Admin' : user?.role === 'legalaid' ? 'Legal Aid' : null;
  const roleBg = user?.role === 'admin' ? 'bg-accent-100 text-accent-700' : 'bg-primary-100 text-primary-700';

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center group-hover:bg-primary-600 transition-colors">
            <Scale size={16} className="text-white" />
          </div>
          <span className="font-display font-700 text-lg text-neutral-900">
            Right<span className="text-primary-500">Know</span>
          </span>
        </Link>

        {/* Nav */}
        <nav className="flex items-center gap-1">
          {user ? (
            <>
              {/* Admin nav */}
              {user.role === 'admin' && (
                <>
                  <Link to="/admin" className={`btn-ghost text-sm ${isActive('/admin') ? 'text-primary-600 bg-primary-50' : ''}`}>
                    <ShieldCheck size={16} />
                    Admin Panel
                  </Link>
                </>
              )}

              {/* Legal Aid nav */}
              {user.role === 'legalaid' && (
                <Link to="/legalaid/dashboard" className={`btn-ghost text-sm ${isActive('/legalaid/dashboard') ? 'text-primary-600 bg-primary-50' : ''}`}>
                  <Building2 size={16} />
                  My Profile
                </Link>
              )}

              {/* Regular user nav */}
              {user.role === 'user' && (
                <>
                  <Link to="/dashboard" className={`btn-ghost text-sm ${isActive('/dashboard') ? 'text-primary-600 bg-primary-50' : ''}`}>
                    <LayoutDashboard size={16} />
                    Dashboard
                  </Link>
                  <Link to="/submit" className={`btn-ghost text-sm ${isActive('/submit') ? 'text-primary-600 bg-primary-50' : ''}`}>
                    <Plus size={16} />
                    New Case
                  </Link>
                </>
              )}

              <div className="w-px h-5 bg-neutral-200 mx-1" />

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-50 border border-neutral-200">
                <div className="w-6 h-6 bg-primary-100 rounded-full flex items-center justify-center">
                  <User size={12} className="text-primary-600" />
                </div>
                <span className="text-sm font-medium text-neutral-700 hidden sm:block">
                  {user.name?.split(' ')[0]}
                </span>
                {roleLabel && (
                  <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-md hidden sm:block ${roleBg}`}>
                    {roleLabel}
                  </span>
                )}
              </div>

              <button onClick={handleLogout} className="btn-ghost text-sm text-neutral-500 hover:text-accent-600">
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost text-sm">Sign in</Link>
              <Link to="/register" className="btn-primary text-sm py-2 px-4">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
