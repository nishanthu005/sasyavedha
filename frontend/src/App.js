import React, { useState, useEffect } from 'react';
import { FiBriefcase, FiMapPin, FiMenu } from 'react-icons/fi';
import { GiPlantRoots } from 'react-icons/gi';
import Sidebar from './components/Sidebar';
import EnterpriseSidebar from './components/EnterpriseSidebar';
import LanguageSwitcher from './components/LanguageSwitcher';
import LocationChanger from './components/LocationChanger';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import DiseaseDetection from './pages/DiseaseDetection';
import YieldPrediction from './pages/YieldPrediction';
import Irrigation from './pages/Irrigation';
import Fertilizer from './pages/Fertilizer';
import EnterpriseOverview from './pages/EnterpriseOverview';
import FarmManagement from './pages/FarmManagement';
import AdvancedAnalytics from './pages/AdvancedAnalytics';
import ClimateSimulation from './pages/ClimateSimulation';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ApiManagement from './pages/ApiManagement';
import ReportGeneration from './pages/ReportGeneration';
import TeamManagement from './pages/TeamManagement';
import InventoryManagement from './pages/InventoryManagement';
import EnterpriseSettings from './pages/EnterpriseSettings';
import { LanguageProvider } from './context/LanguageContext';
import { LocationProvider, useLocation } from './context/LocationContext';
import { UserProvider } from './context/UserContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';

function AppInner() {
  const { user } = useAuth();
  const { state, district, season } = useLocation();
  const userRole = user?.role || 'user';
  const userName = user?.name || user?.username || 'Farmer';
  const isAdmin = userRole === 'admin';
  const isEnterpriseUser = ['owner', 'manager', 'supervisor'].includes(userRole);

  const [activeTab, setActiveTab] = useState(isEnterpriseUser ? 'overview' : 'dashboard');
  const [isEnterpriseMode, setIsEnterpriseMode] = useState(isEnterpriseUser);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showLocation, setShowLocation] = useState(false);

  const enterpriseTabs = new Set(['overview', 'farms', 'analytics', 'api_enterprise', 'reports_enterprise', 'team', 'inventory', 'settings']);
  const effectiveEnterpriseMode = isAdmin ? isEnterpriseMode : isEnterpriseUser;
  const safeTab = (!effectiveEnterpriseMode && enterpriseTabs.has(activeTab)) ? 'dashboard' : activeTab;

  const pages = {
    dashboard: Dashboard,
    disease: DiseaseDetection,
    yield: YieldPrediction,
    irrigation: Irrigation,
    fertilizer: Fertilizer,
    climate: ClimateSimulation,
    overview: EnterpriseOverview,
    farms: FarmManagement,
    analytics: AdvancedAnalytics,
    api_enterprise: ApiManagement,
    reports_enterprise: ReportGeneration,
    team: TeamManagement,
    inventory: InventoryManagement,
    settings: EnterpriseSettings,
  };

  const PageComponent = pages[safeTab] || Dashboard;

  const switchWorkspace = (toEnterprise) => {
    if (!isAdmin) return;
    setIsEnterpriseMode(toEnterprise);
    setActiveTab(toEnterprise ? 'overview' : 'dashboard');
  };

  return (
    <div className={`app ${effectiveEnterpriseMode ? 'enterprise-mode' : 'standard-mode'} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      {effectiveEnterpriseMode ? (
        <EnterpriseSidebar
          currentPage={safeTab}
          setCurrentPage={setActiveTab}
          userRole={userRole}
          userName={userName}
          isAdmin={isAdmin}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(c => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleMode={() => switchWorkspace(false)}
        />
      ) : (
        <Sidebar
          activeTab={safeTab}
          setActiveTab={setActiveTab}
          isAdmin={isAdmin}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(c => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleMode={() => switchWorkspace(true)}
        />
      )}

      <main className="main-content">
        <header className="m3-topbar">
          <div className="m3-topbar-left">
            <button
              type="button"
              className="m3-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <FiMenu size={18} />
            </button>
            <button
              type="button"
              onClick={() => setShowLocation(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'var(--md-sys-color-surface-container-lowest)',
                border: '1px solid var(--md-sys-color-outline-variant)',
                borderRadius: 'var(--radius-pill)',
                padding: '7px 14px',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--md-sys-color-on-surface)',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <FiMapPin size={14} color="var(--md-sys-color-primary)" />
              <span>{district}, {state}</span>
              <span className="tag tag-green" style={{ padding: '2px 8px', fontSize: '11px' }}>{season}</span>
            </button>
          </div>

          <div className="m3-topbar-actions">
            {isAdmin && (
              <div className="workspace-pill-switch" role="group" aria-label="Admin workspace switcher">
                <button
                  type="button"
                  className={`workspace-pill-btn ${!effectiveEnterpriseMode ? 'active' : ''}`}
                  onClick={() => switchWorkspace(false)}
                >
                  <GiPlantRoots size={13} /> Farmer
                </button>
                <button
                  type="button"
                  className={`workspace-pill-btn ${effectiveEnterpriseMode ? 'active' : ''}`}
                  onClick={() => switchWorkspace(true)}
                >
                  <FiBriefcase size={13} /> Enterprise
                </button>
              </div>
            )}
            <LanguageSwitcher />
          </div>
        </header>

        <div className="m3-page-body">
          <PageComponent setCurrentPage={setActiveTab} />
        </div>
      </main>

      {showLocation && <LocationChanger onClose={() => setShowLocation(false)} />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <LocationProvider>
          <UserProvider>
            <AppWithAuth />
          </UserProvider>
        </LocationProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

function resolvePublicView(pathname) {
  if (pathname === '/login') return 'login';
  if (pathname === '/signup') return 'signup';
  return 'landing';
}

function AppWithAuth() {
  const { isAuthenticated, loading } = useAuth();
  const [publicView, setPublicView] = useState(() => resolvePublicView(window.location.pathname));

  const navigatePublic = (view, path) => {
    setPublicView(view);
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
  };

  useEffect(() => {
    const onPopState = () => {
      if (isAuthenticated) {
        if (['/', '/login', '/signup'].includes(window.location.pathname)) {
          window.history.replaceState(null, '', '/dashboard');
        }
      } else {
        setPublicView(resolvePublicView(window.location.pathname));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated && ['/', '/login', '/signup'].includes(window.location.pathname)) {
      window.history.replaceState(null, '', '/dashboard');
    } else if (!isAuthenticated && window.location.pathname === '/dashboard') {
      window.history.replaceState(null, '', '/');
      setPublicView('landing');
    }
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'var(--md-sys-color-background)',
      }}>
        <div style={{ textAlign: 'center', color: 'var(--md-sys-color-on-surface)' }}>
          <div className="spinner" style={{ width: '36px', height: '36px', margin: '0 auto 14px' }} />
          <div style={{ fontSize: '22px', fontWeight: 800 }}>SasyaVedha</div>
          <div style={{ fontSize: '14px', color: 'var(--md-sys-color-on-surface-variant)' }}>Loading workspace...</div>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <AppInner />;
  }

  if (publicView === 'login') {
    return (
      <Login
        onSwitchToSignup={() => navigatePublic('signup', '/signup')}
        onBackToLanding={() => navigatePublic('landing', '/')}
      />
    );
  }

  if (publicView === 'signup') {
    return (
      <Signup
        onSwitchToLogin={() => navigatePublic('login', '/login')}
        onBackToLanding={() => navigatePublic('landing', '/')}
      />
    );
  }

  return (
    <Landing
      onGoLogin={() => navigatePublic('login', '/login')}
      onGoSignup={() => navigatePublic('signup', '/signup')}
    />
  );
}

export default App;
