// frontend/src/components/Sidebar.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../context/LanguageContext';

const Sidebar = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const role = user?.role_name || 'EMPLOYEE';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <i className="bi bi-shield-check text-primary fs-3"></i>
        <div>
          <div className="lh-1">{t('brandTitle')}</div>
          <small className="text-muted font-monospace" style={{ fontSize: '0.75rem' }}>{t('systemSubtitle')}</small>
        </div>
      </div>

      <ul className="sidebar-menu">
        <li className="sidebar-nav-title">{t('overview')}</li>
        <li>
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-grid-1x2-fill"></i>
            <span>{t('dashboard')}</span>
          </NavLink>
        </li>

        <li className="sidebar-nav-title">{t('serviceDesk')}</li>
        <li>
          <NavLink to="/tickets" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-ticket-perforated-fill"></i>
            <span>{t('supportTickets')}</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/kb" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-book-fill"></i>
            <span>{t('knowledgeBase')}</span>
          </NavLink>
        </li>

        {/* Infrastructure & ITAM Modules - Technicians, Managers, Admin */}
        {['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(role) && (
          <>
            <li className="sidebar-nav-title">{t('infrastructure')}</li>
            <li>
              <NavLink to="/assets" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <i className="bi bi-laptop-fill"></i>
                <span>{t('itAssets')}</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/network" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <i className="bi bi-diagram-3-fill"></i>
                <span>{t('networkDevices')}</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/reports" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <i className="bi bi-bar-chart-line-fill"></i>
                <span>{t('reportsAnalytics')}</span>
              </NavLink>
            </li>
          </>
        )}

        <li className="sidebar-nav-title">{t('account')}</li>
        <li>
          <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-person-bounding-box"></i>
            <span>{t('myProfile')}</span>
          </NavLink>
        </li>
      </ul>

      {/* User Footer Profile Card */}
      <div className="sidebar-user">
        <div className="d-flex align-items-center gap-2">
          <div className="avatar bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: 34, height: 34 }}>
            {user?.first_name ? user.first_name[0] : (user?.username ? user.username[0].toUpperCase() : 'U')}
          </div>
          <div className="text-truncate" style={{ maxWidth: 140 }}>
            <div className="text-white fw-semibold small text-truncate">
              {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}
            </div>
            <span className={`badge badge-role badge-${role.toLowerCase()}`}>{role}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
