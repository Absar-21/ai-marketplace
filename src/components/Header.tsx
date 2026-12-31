import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const [compareCount, setCompareCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { user, savedCount, signOut, loading: authLoading } = useAuth();

  // Track compare count from localStorage (compare stays local for all users)
  const updateCompareCount = () => {
    try {
      const comp = localStorage.getItem('ai_marketplace_compare_tools');
      setCompareCount(comp ? JSON.parse(comp).length : 0);
    } catch {
      // LocalStorage fallback
    }
  };

  useEffect(() => {
    updateCompareCount();

    const handleStorage = () => updateCompareCount();
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  // Display name: first part of email before @
  const userDisplayName = user?.email ? user.email.split('@')[0] : null;

  return (
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          <Link to="/" className="logo-link">
            <span className="logo-icon">🤖</span>
            <span className="logo-text">AI-Hub</span>
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>

        {/* Navigation links */}
        <nav className={`header-nav ${mobileMenuOpen ? 'open' : ''}`}>
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Explore
          </Link>
          <Link
            to="/categories"
            className={`nav-link ${location.pathname === '/categories' ? 'active' : ''}`}
          >
            Categories
          </Link>
          <Link
            to="/compare"
            className={`nav-link ${location.pathname === '/compare' ? 'active' : ''}`}
          >
            Compare
            {compareCount > 0 && <span className="nav-badge">{compareCount}</span>}
          </Link>
          <Link
            to="/my-tools"
            className={`nav-link ${location.pathname === '/my-tools' ? 'active' : ''}`}
          >
            My Tools
            {savedCount > 0 && <span className="nav-badge">{savedCount}</span>}
          </Link>
          <Link
            to="/list-your-tool"
            className="nav-link nav-link-btn"
          >
            List Your AI
          </Link>

          {/* Admin link - only visible to admin users */}
          {(user?.user_metadata?.role === 'admin' || user?.app_metadata?.role === 'admin' || user?.user_metadata?.is_admin === true || user?.app_metadata?.is_admin === true) && (
            <Link
              to="/admin/ai-discovery"
              className={`nav-link ${location.pathname.startsWith('/admin') ? 'active' : ''}`}
            >
              Admin
            </Link>
          )}

          {/* Auth section */}
          {!authLoading && (
            user ? (
              <div className="nav-auth-user">
                <span className="nav-user-email" title={user.email}>
                  👤 {userDisplayName}
                </span>
                <button
                  type="button"
                  className="nav-signout-btn"
                  onClick={handleSignOut}
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to={`/login${location.pathname !== '/' ? `?redirect=${encodeURIComponent(location.pathname)}` : ''}`}
                className="nav-link nav-signin-btn"
              >
                Sign In
              </Link>
            )
          )}
        </nav>
      </div>
    </header>
  );
}
