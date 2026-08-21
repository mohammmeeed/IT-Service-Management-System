// frontend/src/pages/NotificationsPage.jsx
import React, { useState, useEffect } from 'react';
import api from '../services/api';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/api/notifications');
      if (res.data.success && res.data.data) {
        setNotifications(res.data.data.notifications || []);
      }
    } catch (err) {
      console.warn("Failed to fetch notifications", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch (e) {
      console.warn("Failed to mark read", e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/api/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, is_read: 1 })));
    } catch (e) {
      console.warn("Failed to mark all read", e);
    }
  };

  const hasUnread = notifications.some(n => !n.is_read);

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div>
          <h3 className="fw-bold mb-1"><i className="bi bi-bell text-primary me-2"></i>Notifications & System Alerts</h3>
          <p className="text-muted small mb-0">System notifications and ticket progress updates.</p>
        </div>
        {hasUnread && (
          <button className="btn btn-outline-primary btn-sm mt-2 mt-md-0" onClick={handleMarkAllRead}>
            Mark all as read
          </button>
        )}
      </div>

      <div className="card border-0 shadow-sm">
        <div className="list-group list-group-flush">
          {loading ? (
            <div className="text-center py-5 text-muted">
              <div className="spinner-border text-primary mb-2" role="status"></div>
              <div>Loading notifications...</div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-5 text-muted">
              You have no notifications.
            </div>
          ) : (
            notifications.map(n => (
              <div key={n.id} className={`list-group-item p-3 d-flex justify-content-between align-items-center ${!n.is_read ? 'bg-light' : ''}`}>
                <div className="d-flex align-items-start gap-3">
                  <i className={`bi ${n.type === 'ASSET_ASSIGNMENT' ? 'bi-laptop text-success' : 'bi-ticket-perforated text-primary'} fs-4 mt-1`}></i>
                  <div>
                    <h6 className="fw-bold mb-1">{n.title} {!n.is_read && <span className="badge bg-danger ms-2">New</span>}</h6>
                    <p className="mb-0 text-muted small">{n.message}</p>
                    <small className="text-secondary">{n.created_at}</small>
                  </div>
                </div>

                {!n.is_read && (
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => handleMarkRead(n.id)}>
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
