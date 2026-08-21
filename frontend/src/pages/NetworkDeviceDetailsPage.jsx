// frontend/src/pages/NetworkDeviceDetailsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { networkService } from '../services/networkService';

/* ─── Helpers ──────────────────────────────────────────────────── */
const formatDateTime = (d) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return d; }
};

const STATUS_CONFIG = {
  ONLINE:      { bg: '#dcfce7', color: '#15803d', border: '#86efac', icon: 'bi-circle-fill',      label: 'Online'      },
  OFFLINE:     { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', icon: 'bi-circle-fill',      label: 'Offline'     },
  MAINTENANCE: { bg: '#fef9c3', color: '#854d0e', border: '#fde047', icon: 'bi-tools',            label: 'Maintenance' },
  DEGRADED:    { bg: '#ffedd5', color: '#9a3412', border: '#fdba74', icon: 'bi-exclamation-circle',label: 'Degraded'   },
};

const getStatusCfg = (s) => STATUS_CONFIG[s?.toUpperCase()] || { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', icon: 'bi-circle', label: s || '—' };

const StatusPill = ({ status, size = 'md' }) => {
  const cfg = getStatusCfg(status);
  const fs = size === 'lg' ? '0.875rem' : '0.72rem';
  const pd = size === 'lg' ? '0.4em 0.9em' : '0.25em 0.65em';
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: pd, fontSize: fs, fontWeight: 700,
      borderRadius: '0.5rem', backgroundColor: cfg.bg,
      color: cfg.color, border: `1px solid ${cfg.border}`,
      textTransform: 'uppercase', letterSpacing: '0.05em'
    }}>
      <i className={`bi ${cfg.icon}`} />
      {cfg.label}
    </span>
  );
};

const TYPE_ICONS = {
  ROUTER: 'bi-router', SWITCH: 'bi-diagram-3', FIREWALL: 'bi-shield-lock',
  ACCESS_POINT: 'bi-wifi', SERVER: 'bi-server', PC: 'bi-pc-display',
  NAS: 'bi-hdd-network', PRINTER: 'bi-printer'
};

const getTypeIcon = (t) => TYPE_ICONS[t?.toUpperCase()] || 'bi-router';

/* ─── Info field ───────────────────────────────────────────────── */
const InfoField = ({ label, value, mono = false, highlight = false }) => (
  <div>
    <div className="control-panel-label">{label}</div>
    <div className={`fw-semibold ${mono ? 'font-monospace' : ''} ${highlight ? 'text-primary' : 'text-dark'}`} style={{ fontSize: '0.875rem' }}>
      {value || '—'}
    </div>
  </div>
);

/* ─── Delete Confirm ────────────────────────────────────────────── */
const DeleteConfirmDialog = ({ hostname, onConfirm, onCancel, loading }) => (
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
          <p className="text-dark mb-1">Permanently delete device <strong className="text-primary">{hostname}</strong>?</p>
          <p className="text-muted small mb-0">This action cannot be undone.</p>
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

/* ══════════════════════════════════════════════════════════════════ */
const NetworkDeviceDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [device, setDevice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pingLoading, setPingLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.successMsg || '');

  const [showEditModal, setShowEditModal]     = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editForm, setEditForm]               = useState({});

  const canManage = ['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(user?.role_name);
  const canDelete  = ['ADMIN', 'IT_MANAGER'].includes(user?.role_name);

  const showSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 5000); };

  /* ── Fetch device ── */
  const fetchDevice = useCallback(async () => {
    setError('');
    try {
      const res = await networkService.getDeviceById(id);
      if (res.success && res.data) {
        setDevice(res.data);
        setEditForm({
          hostname: res.data.hostname || res.data.device_name || '',
          ip_address: res.data.ip_address || '',
          mac_address: res.data.mac_address || '',
          device_type: res.data.device_type || 'ROUTER',
          operating_system: res.data.operating_system || res.data.firmware_version || '',
          location: res.data.location || '',
          status: res.data.status || 'ONLINE',
          subnet_mask: res.data.subnet_mask || '',
          gateway: res.data.gateway || '',
          description: res.data.description || res.data.notes || ''
        });
      } else {
        setError(res.message || 'Device not found.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch device.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchDevice(); }, [id]);

  /* ── Ping ── */
  const handlePing = async () => {
    setPingLoading(true);
    try {
      const res = await networkService.pingDevice(id);
      if (res.success) {
        const ms = res.data?.ping_time_ms || '—';
        showSuccess(`✅ Ping successful — Latency: ${ms}ms`);
        fetchDevice();
      }
    } catch { setError('Ping check failed.'); }
    finally { setPingLoading(false); }
  };

  /* ── Edit ── */
  const handleEdit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const res = await networkService.updateDevice(id, editForm);
      if (res.success) {
        showSuccess('Device record updated!');
        setShowEditModal(false);
        fetchDevice();
      }
    } catch { setError('Failed to update device.'); }
    finally { setEditLoading(false); }
  };

  /* ── Delete ── */
  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      const res = await networkService.deleteDevice(id);
      if (res.success) navigate('/network');
    } catch { setError('Failed to delete device.'); }
    finally { setDeleteLoading(false); }
  };

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="fade-in">
        <div className="d-flex gap-3 mb-4">
          <div className="skeleton" style={{ height: 36, width: 36, borderRadius: '50%' }} />
          <div className="skeleton flex-grow-1" style={{ height: 32, maxWidth: 300 }} />
        </div>
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm p-4 mb-4">
              {[...Array(8)].map((_, i) => <div key={i} className="skeleton mb-3" style={{ height: 14, width: `${55 + (i % 4) * 12}%` }} />)}
            </div>
          </div>
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm p-4">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton mb-4" style={{ height: 48 }} />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="empty-state">
        <i className="bi bi-question-circle empty-state-icon" />
        <div className="empty-state-title">Device not found</div>
        <div className="empty-state-subtitle mb-3">{error || 'Record does not exist or you lack permission.'}</div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/network')}>
          <i className="bi bi-arrow-left me-1" />Back to Network
        </button>
      </div>
    );
  }

  const hostname = device.hostname || device.device_name;
  const statusCfg = getStatusCfg(device.status);

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header d-flex flex-wrap align-items-start justify-content-between">
        <div>
          <button className="btn btn-outline-secondary btn-sm mb-2" onClick={() => navigate('/network')}>
            <i className="bi bi-arrow-left me-1" />Network Topology
          </button>
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <div className="rounded d-flex align-items-center justify-content-center"
              style={{ width: 48, height: 48, backgroundColor: statusCfg.bg, flexShrink: 0 }}>
              <i className={`bi ${getTypeIcon(device.device_type)} fs-4`} style={{ color: statusCfg.color }} />
            </div>
            <div>
              <h1 className="page-title mb-1" style={{ fontSize: '1.3rem' }}>{hostname}</h1>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <StatusPill status={device.status} size="lg" />
                <span className="badge bg-light text-dark border text-uppercase" style={{ fontSize: '0.72rem' }}>
                  {device.device_type}
                </span>
                <code className="text-primary fw-bold" style={{ fontSize: '0.875rem' }}>
                  {device.ip_address}
                </code>
              </div>
            </div>
          </div>
        </div>

        {canManage && (
          <div className="d-flex gap-2 flex-wrap mt-2 mt-md-0">
            <button
              className="btn btn-primary fw-semibold btn-sm"
              onClick={handlePing}
              disabled={pingLoading}
            >
              {pingLoading
                ? <><span className="spinner-border spinner-border-sm me-2" />Pinging…</>
                : <><i className="bi bi-broadcast me-1" />Run Ping</>
              }
            </button>
            <button className="btn btn-outline-primary btn-sm" onClick={() => setShowEditModal(true)}>
              <i className="bi bi-pencil me-1" />Edit
            </button>
            {canDelete && (
              <button className="btn btn-outline-danger btn-sm" onClick={() => setShowDeleteDialog(true)}>
                <i className="bi bi-trash me-1" />Delete
              </button>
            )}
          </div>
        )}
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

      <div className="row g-4">
        {/* ═════════════ LEFT COLUMN ═════════════ */}
        <div className="col-12 col-lg-8">

          {/* Network Node Details */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-diagram-3 text-primary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Network Node Details</h5>
            </div>
            <div className="card-body p-4">
              <div className="row g-4">
                <div className="col-sm-6">
                  <InfoField label="Hostname" value={hostname} mono />
                </div>
                <div className="col-sm-6">
                  <InfoField label="Device Type" value={device.device_type} />
                </div>
                <div className="col-sm-6">
                  <InfoField label="IP Address" value={device.ip_address} mono highlight />
                </div>
                <div className="col-sm-6">
                  <InfoField label="MAC Address" value={device.mac_address} mono />
                </div>
                <div className="col-sm-6">
                  <InfoField label="Subnet Mask" value={device.subnet_mask} mono />
                </div>
                <div className="col-sm-6">
                  <InfoField label="Default Gateway" value={device.gateway} mono />
                </div>
                <div className="col-sm-6">
                  <InfoField label="OS / Firmware" value={device.operating_system || device.firmware_version} />
                </div>
                <div className="col-sm-6">
                  <InfoField label="Physical Location" value={device.location} />
                </div>
              </div>

              {(device.description || device.notes) && (
                <div className="mt-4 pt-3 border-top">
                  <div className="control-panel-label mb-2">Description &amp; Notes</div>
                  <div className="p-3 rounded text-dark" style={{ background: '#f8fafc', fontSize: '0.875rem', lineHeight: 1.7 }}>
                    {device.description || device.notes}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Linked Asset */}
          {device.linked_asset && (
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
                <i className="bi bi-link-45deg text-secondary" />
                <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Linked Hardware Asset</h5>
              </div>
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-3 p-3 rounded" style={{ background: '#f8fafc' }}>
                  <div className="rounded d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, backgroundColor: '#eff6ff' }}>
                    <i className="bi bi-laptop text-primary fs-5" />
                  </div>
                  <div>
                    <div className="fw-bold text-primary font-monospace">{device.linked_asset.asset_tag}</div>
                    <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>{device.linked_asset.name}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═════════════ RIGHT COLUMN ═════════════ */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: '1.5rem' }}>
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-sliders text-primary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Status Control</h5>
            </div>
            <div className="card-body p-4">

              {/* Status indicator */}
              <div className="text-center mb-4">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: 80, height: 80, backgroundColor: statusCfg.bg }}
                >
                  <i className={`bi ${getTypeIcon(device.device_type)} fs-1`} style={{ color: statusCfg.color }} />
                </div>
                <div><StatusPill status={device.status} size="lg" /></div>
              </div>

              {/* Status control */}
              {canManage && (
                <div className="mb-4">
                  <label className="form-label fw-semibold">Change Status</label>
                  <div className="d-flex flex-column gap-2">
                    {['ONLINE', 'OFFLINE', 'MAINTENANCE'].map(s => {
                      const cfg = getStatusCfg(s);
                      const active = device.status?.toUpperCase() === s;
                      return (
                        <button
                          key={s}
                          className="btn btn-sm fw-semibold text-start d-flex align-items-center gap-2"
                          style={{
                            backgroundColor: active ? cfg.bg : 'transparent',
                            color: active ? cfg.color : '#475569',
                            border: `1px solid ${active ? cfg.border : '#e2e8f0'}`,
                            borderRadius: '0.5rem',
                            padding: '0.5rem 0.75rem'
                          }}
                          onClick={() => {
                            networkService.updateDevice(id, { status: s })
                              .then(() => { showSuccess(`Status → ${s}`); fetchDevice(); })
                              .catch(() => setError('Failed to update status.'));
                          }}
                        >
                          <i className={`bi ${cfg.icon}`} />
                          {cfg.label}
                          {active && <i className="bi bi-check-lg ms-auto" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Ping result */}
              <div className="pt-3 border-top">
                <div className="control-panel-label mb-2">Last Connectivity Check</div>
                <div style={{ fontSize: '0.85rem' }}>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted">Last pinged</span>
                    <span className="text-dark fw-semibold">
                      {device.last_ping_at
                        ? new Date(device.last_ping_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
                        : 'Never'}
                    </span>
                  </div>
                  {device.created_at && (
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Registered</span>
                      <span className="text-dark fw-semibold">
                        {new Date(device.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  )}
                </div>

                {canManage && (
                  <button
                    className="btn btn-outline-primary w-100 mt-3 fw-semibold btn-sm"
                    onClick={handlePing}
                    disabled={pingLoading}
                  >
                    {pingLoading
                      ? <><span className="spinner-border spinner-border-sm me-2" />Running Ping…</>
                      : <><i className="bi bi-broadcast me-2" />Run Ping Diagnostic</>
                    }
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════ Edit Modal ═══════════ */}
      {showEditModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-dark">
                  <i className="bi bi-pencil text-primary me-2" />Edit: {hostname}
                </h5>
                <button className="btn-close" onClick={() => setShowEditModal(false)} />
              </div>
              <form onSubmit={handleEdit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Hostname <span className="text-danger">*</span></label>
                      <input type="text" className="form-control font-monospace" value={editForm.hostname} onChange={e => setEditForm({...editForm, hostname: e.target.value})} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">IP Address <span className="text-danger">*</span></label>
                      <input type="text" className="form-control font-monospace" value={editForm.ip_address} onChange={e => setEditForm({...editForm, ip_address: e.target.value})} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">MAC Address</label>
                      <input type="text" className="form-control font-monospace" value={editForm.mac_address} onChange={e => setEditForm({...editForm, mac_address: e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Device Type</label>
                      <select className="form-select" value={editForm.device_type} onChange={e => setEditForm({...editForm, device_type: e.target.value})}>
                        <option value="ROUTER">Router</option>
                        <option value="SWITCH">Switch</option>
                        <option value="FIREWALL">Firewall</option>
                        <option value="ACCESS_POINT">Access Point</option>
                        <option value="SERVER">Server</option>
                        <option value="PC">Workstation/PC</option>
                        <option value="NAS">NAS Storage</option>
                        <option value="PRINTER">Network Printer</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Status</label>
                      <select className="form-select" value={editForm.status} onChange={e => setEditForm({...editForm, status: e.target.value})}>
                        <option value="ONLINE">Online</option>
                        <option value="OFFLINE">Offline</option>
                        <option value="MAINTENANCE">Maintenance</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">OS / Firmware</label>
                      <input type="text" className="form-control" value={editForm.operating_system} onChange={e => setEditForm({...editForm, operating_system: e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Subnet Mask</label>
                      <input type="text" className="form-control font-monospace" value={editForm.subnet_mask} onChange={e => setEditForm({...editForm, subnet_mask: e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Gateway</label>
                      <input type="text" className="form-control font-monospace" value={editForm.gateway} onChange={e => setEditForm({...editForm, gateway: e.target.value})} />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold">Location</label>
                      <input type="text" className="form-control" value={editForm.location} onChange={e => setEditForm({...editForm, location: e.target.value})} />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold">Description</label>
                      <textarea className="form-control" rows="3" value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})} />
                    </div>
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary fw-semibold" disabled={editLoading}>
                    {editLoading ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check-circle me-2" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete dialog */}
      {showDeleteDialog && (
        <DeleteConfirmDialog
          hostname={hostname}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteDialog(false)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
};

export default NetworkDeviceDetailsPage;
