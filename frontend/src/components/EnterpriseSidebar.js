import React, { useState } from 'react';
import { useLang } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  FiBarChart2,
  FiBox,
  FiBriefcase,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiDroplet,
  FiHome,
  FiKey,
  FiLogOut,
  FiPieChart,
  FiSettings,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { GiPlantRoots, GiTestTubes } from 'react-icons/gi';

export default function EnterpriseSidebar({ currentPage, setCurrentPage, userRole, userName, isAdmin, onToggleMode, mobileOpen, onCloseMobile, collapsed, onToggleCollapse }) {
  const { t } = useLang();
  const { logout } = useAuth();
  const [enterpriseMenuOpen, setEnterpriseMenuOpen] = useState(true);

  const canManageEnterprise = ['owner', 'admin'].includes(userRole);
  const menuItems = [
    { id: 'overview', icon: FiPieChart, label: t.enterpriseOverview },
    { id: 'farms', icon: FiHome, label: t.farmManagement },
    { id: 'analytics', icon: FiBarChart2, label: t.advancedAnalytics },
    { id: 'api_enterprise', icon: FiKey, label: t.apiManagement },
    { id: 'reports_enterprise', icon: FiBriefcase, label: t.reports },
    ...(canManageEnterprise ? [{ id: 'team', icon: FiUsers, label: t.teamManagement }] : []),
    { id: 'inventory', icon: FiBox, label: t.inventoryResources },
    ...(canManageEnterprise ? [{ id: 'settings', icon: FiSettings, label: t.enterpriseSettings }] : []),
  ];

  const coreModules = [
    { id: 'disease', icon: GiPlantRoots, label: t.navDisease },
    { id: 'yield', icon: FiBarChart2, label: t.navYield },
    { id: 'irrigation', icon: FiDroplet, label: t.navIrrigation },
    { id: 'fertilizer', icon: GiTestTubes, label: t.navFertilizer },
  ];

  const handleNav = (id) => {
    setCurrentPage(id);
    if (onCloseMobile) onCloseMobile();
  };

  const renderNavButton = ({ id, icon: Icon, label }) => (
    <button
      key={id}
      type="button"
      onClick={() => handleNav(id)}
      title={label}
      aria-label={label}
      className={`sidebar-nav-button ${currentPage === id ? 'active' : ''}`}
    >
      <Icon size={18} />
      {!collapsed && <span className="sidebar-label" style={{ flex: 1, minWidth: 0 }}>{label}</span>}
    </button>
  );

  return (
    <aside className={`sidebar enterprise-sidebar ${mobileOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <div style={{
        padding: collapsed ? '18px 0' : '18px 16px',
        borderBottom: '1px solid var(--md-sys-color-outline-variant)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: '8px',
      }}>
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div className="icon-chip" style={{ width: '36px', height: '36px', borderRadius: '10px' }}>
              <FiBriefcase size={17} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--md-sys-color-on-surface)' }}>SasyaVedha Pro</div>
              <div style={{ fontSize: '11.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>{userName} · {userRole}</div>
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

      <div style={{ padding: collapsed ? '14px 10px' : '14px 12px', flex: 1, overflowY: 'auto' }}>
        {isAdmin && renderNavButton({ id: 'dashboard', icon: GiPlantRoots, label: t.navDashboard })}

        {!collapsed && (
          <button
            type="button"
            onClick={() => setEnterpriseMenuOpen(!enterpriseMenuOpen)}
            style={{
              background: 'transparent',
              color: 'var(--md-sys-color-outline)',
              padding: '10px 12px',
              width: '100%',
              textAlign: 'left',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              border: 'none',
              cursor: 'pointer',
              marginTop: '8px',
              fontFamily: 'inherit',
            }}
          >
            <span>{t.enterpriseFeatures}</span>
            {enterpriseMenuOpen ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />}
          </button>
        )}

        {(collapsed || enterpriseMenuOpen) && <div>{menuItems.map(renderNavButton)}</div>}

        {!collapsed && (
          <div style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid var(--md-sys-color-outline-variant)',
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--md-sys-color-outline)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '6px',
            paddingLeft: '12px',
          }}>
            {t.coreModules}
          </div>
        )}

        {coreModules.map(renderNavButton)}
      </div>

      <div className="sidebar-mode-switch">
        {isAdmin && (
          <button type="button" className="btn btn-secondary" onClick={onToggleMode} title={t.standardEdition} aria-label={t.standardEdition}>
            <GiPlantRoots size={16} />
            {!collapsed && <span>{t.standardEdition}</span>}
          </button>
        )}
        <button type="button" className="btn btn-outline" onClick={logout} title="Logout" aria-label="Logout">
          <FiLogOut size={16} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
