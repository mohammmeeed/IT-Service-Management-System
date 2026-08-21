// frontend/src/pages/NetworkPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { networkService } from '../services/networkService';

/* ─── Debounce ─────────────────────────────────────────────────── */
function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return deb;
}

/* ─── Status config ────────────────────────────────────────────── */
const STATUS_CONFIG = {
  ONLINE:      { bg: '#dcfce7', color: '#15803d', border: '#86efac', icon: 'bi-circle-fill', pulse: true  },
  OFFLINE:     { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', icon: 'bi-circle-fill', pulse: false },
  MAINTENANCE: { bg: '#fef9c3', color: '#854d0e', border: '#fde047', icon: 'bi-tools',       pulse: false },
  DEGRADED:    { bg: '#ffedd5', color: '#9a3412', border: '#fdba74', icon: 'bi-exclamation-circle', pulse: false },
};

const StatusBadge = ({ status }) => {
  const key = status?.toUpperCase() || 'OFFLINE';
  const cfg = STATUS_CONFIG[key] || { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', icon: 'bi-circle', pulse: false };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '0.25em 0.65em', fontSize: '0.72rem', fontWeight: 700,
      borderRadius: '0.375rem', backgroundColor: cfg.bg,
      color: cfg.color, border: `1px solid ${cfg.border}`,
      textTransform: 'uppercase', letterSpacing: '0.05em'
    }}>
      <i className={`bi ${cfg.icon}`} style={cfg.pulse ? { animation: 'pulse-green 2s infinite' } : {}} />
      {key}
    </span>
  );
};

/* ─── Device type icon map ─────────────────────────────────────── */
const TYPE_ICONS = {
  ROUTER:       'bi-router',
  SWITCH:       'bi-diagram-3',
  FIREWALL:     'bi-shield-lock',
  ACCESS_POINT: 'bi-wifi',
  SERVER:       'bi-server',
  PC:           'bi-pc-display',
  NAS:          'bi-hdd-network',
  PRINTER:      'bi-printer',
};

const getTypeIcon = (type) => TYPE_ICONS[type?.toUpperCase()] || 'bi-router';

/* ─── Pagination ───────────────────────────────────────────────── */
const Pagination = ({ pagination, onPage }) => {
  const { page, total_pages, total, has_prev_page, has_next_page } = pagination;
  if (total_pages <= 1) return null;
  const pages = [];
  let start = Math.max(1, page - 2);
  let end = Math.min(total_pages, page + 2);
  for (let i = start; i <= end; i++) pages.push(i);
  return (
    <div className="d-flex justify-content-between align-items-center px-3 py-3 border-top">
      <small className="text-muted">
        Page <strong>{page}</strong> of <strong>{total_pages}</strong>
        &nbsp;·&nbsp;<strong>{total}</strong> devices
      </small>
      <nav>
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${!has_prev_page ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onPage(page - 1)} disabled={!has_prev_page}>
              <i className="bi bi-chevron-left" />
            </button>
          </li>
          {pages.map(p => (
            <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
              <button className="page-link" onClick={() => onPage(p)}>{p}</button>
            </li>
          ))}
          <li className={`page-item ${!has_next_page ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onPage(page + 1)} disabled={!has_next_page}>
              <i className="bi bi-chevron-right" />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
};

/* ─── Delete Confirm Dialog ────────────────────────────────────── */
const DeleteConfirmDialog = ({ device, onConfirm, onCancel, loading }) => (
  <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}>
    <div className="modal-dialog modal-dialog-centered">
      <div className="modal-content border-0 shadow">
        <div className="modal-header border-0 pb-0">
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle bg-danger bg-opacity-10 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}>
              <i className="bi bi-trash text-danger" />
            </div>
            <h5 className="modal-title fw-bold text-dark">Delete Network Device</h5>
          </div>
        </div>
        <div className="modal-body pt-3">
          <p className="text-dark mb-1">
            Permanently delete <strong className="text-primary">{device?.hostname || device?.device_name}</strong>?
          </p>
          <p className="text-muted small mb-0">
            IP: <code>{device?.ip_address}</code> · Type: <strong>{device?.device_type}</strong>.
            This action cannot be undone.
          </p>
        </div>
        <div className="modal-footer border-0 pt-0">
          <button className="btn btn-light" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="btn btn-danger fw-semibold" onClick={onConfirm} disabled={loading}>
            {loading ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-trash me-2" />}
            Delete Device
          </button>
        </div>
      </div>
    </div>
  </div>
);

/* ── Status count indicator ── */
const StatusCount = ({ label, count, color }) => (
  <div className="text-center px-3">
    <div className="fw-bold" style={{ fontSize: '1.25rem', color }}>{count}</div>
    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{label}</div>
  </div>
);

/* ══════════════════════════════════════════════════════════════════ */
const NetworkPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canDelete = ['ADMIN', 'IT_MANAGER'].includes(user?.role_name);

  const [devices, setDevices] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1, has_prev_page: false, has_next_page: false });
  const [loading, setLoading] = useState(true);
  const [pingLoading, setPingLoading] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const debouncedSearch = useDebounce(searchInput, 400);

  /* ── Fetch ── */
  const fetchDevices = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await networkService.getDevices({
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        device_type: typeFilter || undefined,
        status: statusFilter || undefined
      });
      if (res.success) {
        setDevices(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } else {
        setError(res.message || 'Failed to load devices.');
      }
    } catch {
      setError('Could not connect to the backend API.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter, statusFilter]);

  useEffect(() => { fetchDevices(1); }, [fetchDevices]);

  /* ── Ping ── */
  const handlePing = async (deviceId, hostname) => {
    setPingLoading(deviceId);
    try {
      const res = await networkService.pingDevice(deviceId);
      if (res.success) {
        const ms = res.data?.ping_time_ms || '—';
        setSuccessMsg(`✅ Ping OK — ${hostname}: ${ms}ms latency`);
        fetchDevices(pagination.page);
        setTimeout(() => setSuccessMsg(''), 5000);
      }
    } catch {
      setError('Ping check failed.');
    } finally {
      setPingLoading(null);
    }
  };

  /* ── Delete ── */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await networkService.deleteDevice(deleteTarget.id);
      if (res.success) {
        setSuccessMsg(`Device ${deleteTarget.hostname || deleteTarget.device_name} deleted.`);
        setDeleteTarget(null);
        fetchDevices(pagination.page);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch {
      setError('Failed to delete device. Check permissions.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const clearFilters = () => { setSearchInput(''); setTypeFilter(''); setStatusFilter(''); };
  const hasFilters = searchInput || typeFilter || statusFilter;

  /* ── Status summary counts ── */
  const online      = devices.filter(d => d.status?.toUpperCase() === 'ONLINE').length;
  const offline     = devices.filter(d => d.status?.toUpperCase() === 'OFFLINE').length;
  const maintenance = devices.filter(d => d.status?.toUpperCase() === 'MAINTENANCE').length;

  return (
    <div className="fade-in">
      {/* ── Page Header ── */}
      <div className="page-header d-flex flex-wrap align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-diagram-3 text-primary me-2" />
            Network Infrastructure
          </h1>
          <p className="page-subtitle">
            Routers, switches, firewalls, access points — IP &amp; MAC topology.
          </p>
        </div>
        <button className="btn btn-primary fw-semibold px-4 mt-1" onClick={() => navigate('/network/new')}>
          <i className="bi bi-plus-circle me-2" />Register Device
        </button>
      </div>

      {/* ── Alerts ── */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible py-2 mb-4 fade-in">
          <i className="bi bi-check-circle me-2" />{successMsg}
          <button className="btn-close" onClick={() => setSuccessMsg('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible py-2 mb-4">
          <i className="bi bi-exclamation-circle me-2" />{error}
          <button className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      {/* ── Status summary bar ── */}
      {!loading && devices.length > 0 && (
        <div className="card border-0 shadow-sm mb-4 py-3">
          <div className="d-flex align-items-center justify-content-center gap-0 flex-wrap">
            <StatusCount label="Online"      count={online}      color="#15803d" />
            <div className="vr mx-2" />
            <StatusCount label="Offline"     count={offline}     color="#dc2626" />
            <div className="vr mx-2" />
            <StatusCount label="Maintenance" count={maintenance} color="#854d0e" />
            <div className="vr mx-2" />
            <StatusCount label="Total"       count={devices.length} color="#1d4ed8" />
          </div>
        </div>
      )}

      {/* ── Filter Bar ── */}
      <div className="filter-bar d-flex flex-wrap gap-3 align-items-end mb-4">
        {/* Search */}
        <div className="flex-grow-1" style={{ minWidth: 220 }}>
          <label className="form-label mb-1">Search</label>
          <div className="input-group">
            <span className="input-group-text bg-white"><i className="bi bi-search text-muted" /></span>
            <input
              type="text"
              className="form-control"
              placeholder="Hostname, IP address, MAC, location…"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
            {searchInput && <button className="btn btn-outline-secondary" onClick={() => setSearchInput('')}><i className="bi bi-x" /></button>}
          </div>
        </div>

        {/* Type */}
        <div style={{ minWidth: 160 }}>
          <label className="form-label mb-1">Device Type</label>
          <select className="form-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            <option value="ROUTER">Router</option>
            <option value="SWITCH">Switch</option>
            <option value="FIREWALL">Firewall</option>
            <option value="ACCESS_POINT">Access Point</option>
            <option value="SERVER">Server</option>
            <option value="PC">Workstation</option>
            <option value="NAS">NAS Storage</option>
          </select>
        </div>

        {/* Status */}
        <div style={{ minWidth: 150 }}>
          <label className="form-label mb-1">Status</label>
          <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="ONLINE">🟢 Online</option>
            <option value="OFFLINE">🔴 Offline</option>
            <option value="MAINTENANCE">🟡 Maintenance</option>
          </select>
        </div>

        <div className="d-flex align-items-end gap-2">
          <span className="badge bg-light text-dark border px-3 py-2" style={{ fontSize: '0.8rem' }}>
            {pagination.total} devices
          </span>
          {hasFilters && (
            <button className="btn btn-outline-danger btn-sm" onClick={clearFilters}>
              <i className="bi bi-x-circle me-1" />Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Devices Table ── */}
      <div className="card border-0 shadow-sm">
        {loading ? (
          <div className="card-body p-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="d-flex gap-3 mb-3 align-items-center">
                <div className="skeleton" style={{ height: 16, width: 140 }} />
                <div className="skeleton" style={{ height: 16, width: 110 }} />
                <div className="skeleton" style={{ height: 16, width: 130 }} />
                <div className="skeleton" style={{ height: 22, width: 90, borderRadius: '1rem' }} />
                <div className="skeleton flex-grow-1" style={{ height: 16 }} />
                <div className="skeleton" style={{ height: 22, width: 80, borderRadius: '1rem' }} />
                <div className="skeleton" style={{ height: 30, width: 110, borderRadius: 6 }} />
              </div>
            ))}
          </div>
        ) : devices.length === 0 ? (
          <div className="empty-state">
            <i className="bi bi-diagram-3 empty-state-icon" />
            <div className="empty-state-title">No devices found</div>
            <div className="empty-state-subtitle mb-3">
              {hasFilters ? 'Try adjusting your filters.' : 'Register the first network node.'}
            </div>
            {hasFilters ? (
              <button className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>
                <i className="bi bi-x-circle me-1" />Clear Filters
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/network/new')}>
                <i className="bi bi-plus-circle me-1" />Register Device
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Hostname</th>
                    <th style={{ width: 130 }}>IP Address</th>
                    <th style={{ width: 145 }}>MAC Address</th>
                    <th style={{ width: 120 }}>Type</th>
                    <th style={{ width: 160 }}>OS / Firmware</th>
                    <th style={{ width: 140 }}>Location</th>
                    <th style={{ width: 110 }}>Status</th>
                    <th style={{ width: 130 }}>Last Ping</th>
                    <th style={{ width: 120 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map(d => {
                    const hostname = d.hostname || d.device_name;
                    const isOffline = d.status?.toUpperCase() === 'OFFLINE';
                    return (
                      <tr
                        key={d.id}
                        style={{ cursor: 'pointer' }}
                        className={isOffline ? 'table-danger' : ''}
                        onClick={() => navigate(`/network/${d.id}`)}
                      >
                        {/* Hostname */}
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="rounded d-flex align-items-center justify-content-center"
                              style={{ width: 32, height: 32, backgroundColor: '#eff6ff', flexShrink: 0 }}>
                              <i className={`bi ${getTypeIcon(d.device_type)} text-primary`} style={{ fontSize: '0.9rem' }} />
                            </div>
                            <span className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>{hostname}</span>
                          </div>
                        </td>

                        {/* IP */}
                        <td>
                          <code className="text-primary fw-bold" style={{ fontSize: '0.825rem' }}>
                            {d.ip_address}
                          </code>
                        </td>

                        {/* MAC */}
                        <td>
                          <code className="text-muted" style={{ fontSize: '0.78rem' }}>
                            {d.mac_address || '—'}
                          </code>
                        </td>

                        {/* Type */}
                        <td>
                          <span className="badge bg-light text-dark border text-uppercase" style={{ fontSize: '0.68rem', letterSpacing: '0.04em' }}>
                            {d.device_type}
                          </span>
                        </td>

                        {/* OS */}
                        <td style={{ fontSize: '0.825rem', color: '#475569' }}>
                          {d.operating_system || d.firmware_version || '—'}
                        </td>

                        {/* Location */}
                        <td style={{ fontSize: '0.825rem', color: '#64748b' }}>
                          {d.location || '—'}
                        </td>

                        {/* Status */}
                        <td><StatusBadge status={d.status} /></td>

                        {/* Last Ping */}
                        <td style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                          {d.last_ping_at ? new Date(d.last_ping_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'}
                        </td>

                        {/* Actions */}
                        <td onClick={e => e.stopPropagation()}>
                          <div className="d-flex gap-1">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                              title="View Details"
                              onClick={() => navigate(`/network/${d.id}`)}
                            >
                              <i className="bi bi-eye" />
                            </button>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                              title="Run Ping"
                              onClick={() => handlePing(d.id, hostname)}
                              disabled={pingLoading === d.id}
                            >
                              {pingLoading === d.id
                                ? <span className="spinner-border" style={{ width: '0.7rem', height: '0.7rem', borderWidth: '0.1em' }} />
                                : <i className="bi bi-broadcast" />
                              }
                            </button>
                            {canDelete && (
                              <button
                                className="btn btn-sm btn-outline-danger"
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                                title="Delete Device"
                                onClick={() => setDeleteTarget(d)}
                              >
                                <i className="bi bi-trash" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPage={fetchDevices} />
          </>
        )}
      </div>

      {/* ── Delete Dialog ── */}
      {deleteTarget && (
        <DeleteConfirmDialog
          device={deleteTarget}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
};

export default NetworkPage;
