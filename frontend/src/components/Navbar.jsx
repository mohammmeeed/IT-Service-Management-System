// frontend/src/components/Navbar.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../context/LanguageContext';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { lang, changeLanguage, t } = useTranslation();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);

  // Dark Mode Toggle State
  const [theme, setTheme] = useState(() => localStorage.getItem('itsm_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    document.body.classList.toggle('dark-theme', theme === 'dark');
    localStorage.setItem('itsm_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/api/notifications');
      if (res.data.success && res.data.data) {
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unread_count || 0);
      }
    } catch (err) {
      // Ignore background fetch error
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 15000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      fetchNotifications();
    } catch (e) {}
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all');
      fetchNotifications();
    } catch (e) {}
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const langNames = {
    en: { name: 'English', flag: '🇬🇧' },
    fr: { name: 'Français', flag: '🇫🇷' },
    ar: { name: 'العربية', flag: '🇸🇦' }
  };

  return (
    <nav className="navbar navbar-expand navbar-light bg-white border-bottom px-4 py-2 sticky-top shadow-sm main-navbar">
      <div className="container-fluid p-0">
        <span className="navbar-brand text-secondary fw-semibold fs-6">
          <i className="bi bi-shield-check text-primary me-2"></i>
          {t('systemName')}
        </span>

        <div className="d-flex align-items-center gap-2 gap-md-3 ms-auto">
          {/* Language Switcher Dropdown */}
          <div className="position-relative">
            <button
              className="btn btn-light btn-sm rounded-pill px-3 d-flex align-items-center gap-2 border theme-toggle-btn shadow-sm"
              onClick={() => setShowLangMenu(!showLangMenu)}
              title="Change Language"
            >
              <span className="fs-6">{langNames[lang]?.flag}</span>
              <span className="fw-semibold small d-none d-sm-inline">{langNames[lang]?.name}</span>
              <i className="bi bi-chevron-down small text-muted"></i>
            </button>

            {showLangMenu && (
              <div className="card shadow-lg position-absolute end-0 mt-2 border-0 overflow-hidden lang-dropdown" style={{ minWidth: 160, zIndex: 1060 }}>
                <div className="list-group list-group-flush p-1">
                  <button
                    className={`list-group-item list-group-item-action rounded py-2 d-flex align-items-center gap-2 border-0 ${lang === 'fr' ? 'active text-white' : ''}`}
                    onClick={() => { changeLanguage('fr'); setShowLangMenu(false); }}
                  >
                    <span>🇫🇷</span> Français
                  </button>
                  <button
                    className={`list-group-item list-group-item-action rounded py-2 d-flex align-items-center gap-2 border-0 ${lang === 'en' ? 'active text-white' : ''}`}
                    onClick={() => { changeLanguage('en'); setShowLangMenu(false); }}
                  >
                    <span>🇬🇧</span> English
                  </button>
                  <button
                    className={`list-group-item list-group-item-action rounded py-2 d-flex align-items-center gap-2 border-0 ${lang === 'ar' ? 'active text-white' : ''}`}
                    onClick={() => { changeLanguage('ar'); setShowLangMenu(false); }}
                  >
                    <span>🇸🇦</span> العربية
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle Button */}
          <button
            className="btn btn-light rounded-circle p-2 theme-toggle-btn shadow-sm"
            onClick={toggleTheme}
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            <i className={`bi ${theme === 'light' ? 'bi-moon-stars text-secondary' : 'bi-sun text-warning'} fs-5`}></i>
          </button>

          {/* Notifications Bell Dropdown */}
          <div className="position-relative">
            <button
              className="btn btn-light position-relative rounded-circle p-2 shadow-sm"
              onClick={() => setShowDropdown(!showDropdown)}
              title={t('notifications')}
            >
              <i className="bi bi-bell fs-5 text-secondary"></i>
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {unreadCount}
                </span>
              )}
            </button>

            {showDropdown && (
              <div className="card shadow-lg position-absolute end-0 mt-2 border-0 notification-dropdown" style={{ width: 340, zIndex: 1050 }}>
                <div className="card-header bg-white py-2 px-3 d-flex justify-content-between align-items-center border-bottom">
                  <strong className="small text-dark">{t('notifications')}</strong>
                  {unreadCount > 0 && (
                    <button className="btn btn-link btn-sm p-0 text-decoration-none small text-primary" onClick={handleMarkAllRead}>
                      {t('markAllRead')}
                    </button>
                  )}
                </div>

                <div className="list-group list-group-flush overflow-auto" style={{ maxHeight: 300 }}>
                  {notifications.length === 0 ? (
                    <div className="text-center py-4 text-muted small">{t('noArticlesFound')}</div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        className={`list-group-item list-group-item-action py-2 px-3 ${!n.is_read ? 'bg-light' : ''}`}
                        onClick={() => handleMarkRead(n.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex justify-content-between align-items-start">
                          <strong className="small text-dark">{n.title}</strong>
                          <small className="text-muted" style={{ fontSize: '0.7rem' }}>{n.created_at?.split(' ')[1] || ''}</small>
                        </div>
                        <p className="mb-0 small text-secondary">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
                <div className="card-footer bg-white text-center border-top py-2">
                  <Link to="/notifications" className="text-decoration-none small fw-semibold text-primary" onClick={() => setShowDropdown(false)}>
                    {t('viewAllNotifications')}
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Info */}
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-person-circle fs-4 text-primary"></i>
            <div className="d-none d-md-block text-end lh-1">
              <div className="fw-semibold small text-dark">{user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}</div>
              <small className="text-muted" style={{ fontSize: '0.75rem' }}>{user?.email}</small>
            </div>
          </div>

          <button className="btn btn-outline-danger btn-sm fw-semibold ms-1 ms-md-2" onClick={handleLogout} title={t('logout')}>
            <i className="bi bi-box-arrow-right me-1"></i> <span className="d-none d-sm-inline">{t('logout')}</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
