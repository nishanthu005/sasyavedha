import React from 'react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  FiBarChart2,
  FiBriefcase,
  FiChevronLeft,
  FiChevronRight,
  FiCloudRain,
  FiDroplet,
  FiHome,
  FiLogOut,
  FiX,
} from 'react-icons/fi';
import { GiPlantRoots, GiTestTubes } from 'react-icons/gi';

export default function Sidebar({ activeTab, setActiveTab, onToggleMode, mobileOpen, onCloseMobile, collapsed, onToggleCollapse, isAdmin }) {
  const { t } = useLang();
  const { user, logout } = useAuth();

  const navItems = [
    { id: 'dashboard', icon: FiHome, label: t.navDashboard },
    { id: 'disease', icon: GiPlantRoots, label: t.navDisease },
    { id: 'yield', icon: FiBarChart2, label: t.navYield },
    { id: 'irrigation', icon: FiDroplet, label: t.navIrrigation },
    { id: 'fertilizer', icon: GiTestTubes, label: t.navFertilizer },
    { id: 'climate', icon: FiCloudRain, label: t.climateSimulation || 'Climate Simulation' },
  ];

  const handleNav = (id) => {
    setActiveTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <aside className={`sidebar ${mobileOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div style={{
        padding: collapsed ? '18px 0' : '18px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        borderBottom: '1px solid var(--md-sys-color-outline-variant)',
        gap: '8px',
      }}>
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div className="icon-chip" style={{ width: '36px', height: '36px', borderRadius: '10px' }}>
              <GiPlantRoots size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--md-sys-color-on-surface)', letterSpacing: '-0.02em' }}>
                {t.appName}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--md-sys-color-on-surface-variant)', fontWeight: 600 }}>
                {t.appTagline}
              </div>
            </div>
          </div>
        )}

        {onToggleCollapse && !mobileOpen && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid var(--md-sys-color-outline-variant)',
              background: '#FFFFFF',
              color: 'var(--md-sys-color-on-surface)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            {collapsed ? <FiChevronRight size={16} /> : <FiChevronLeft size={16} />}
          </button>
        )}

        {mobileOpen && (
          <button type="button" className="m3-menu-btn" onClick={onCloseMobile} aria-label="Close menu">
            <FiX size={18} />
          </button>
        )}
      </div>

      <nav style={{ padding: collapsed ? '14px 10px' : '14px 12px', flex: 1, overflowY: 'auto' }}>
        {!collapsed && (
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--md-sys-color-outline)', letterSpacing: '0.08em', marginBottom: '8px', paddingLeft: '10px', textTransform: 'uppercase' }}>
            {t.modules}
          </div>
        )}
        {navItems.map(item => {
          const active = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`sidebar-nav-button ${active ? 'active' : ''}`}
            >
              <Icon size={18} />
              {!collapsed && <span className="sidebar-label" style={{ flex: 1 }}>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-mode-switch">
        {isAdmin ? (
          <button type="button" className="btn btn-secondary" onClick={onToggleMode} title={t.enterpriseEdition} aria-label={t.enterpriseEdition}>
            <FiBriefcase size={16} />
            {!collapsed && <span className="sidebar-label">{t.enterpriseEdition}</span>}
          </button>
        ) : (
          !collapsed && user?.organization && (
            <div style={{ fontSize: '11.5px', color: 'var(--md-sys-color-on-surface-variant)', padding: '6px 10px', background: '#FFFFFF', border: '1px solid #E3E7E3', borderRadius: '8px', textAlign: 'center', fontWeight: 600 }}>
              {user.organization}
            </div>
          )
        )}
        <button type="button" className="btn btn-outline" onClick={logout} title={`Logout (${user?.username || ''})`} aria-label="Logout">
          <FiLogOut size={16} />
          {!collapsed && <span className="sidebar-label">Logout {user?.username ? `(${user.username})` : ''}</span>}
        </button>
      </div>
    </aside>
  );
}
