// frontend/src/pages/AssetDetailsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { assetService } from '../services/assetService';
import api from '../services/api';

/* ─── Helpers ──────────────────────────────────────────────────── */
const formatDate = (d) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return d; }
};

const formatDateTime = (d) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return d; }
};

const STATUS_CONFIG = {
  AVAILABLE:   { bg: '#dcfce7', color: '#15803d', border: '#86efac', label: 'Available',    icon: 'bi-box-seam'        },
  ASSIGNED:    { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd', label: 'Assigned',     icon: 'bi-person-check'    },
  MAINTENANCE: { bg: '#fef9c3', color: '#854d0e', border: '#fde047', label: 'Maintenance',  icon: 'bi-tools'           },
  UNDER_REPAIR:{ bg: '#fef9c3', color: '#854d0e', border: '#fde047', label: 'Under Repair', icon: 'bi-tools'           },
  RETIRED:     { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: 'Retired',      icon: 'bi-archive'         },
  LOST:        { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', label: 'Lost',         icon: 'bi-question-circle' },
};

const getStatusCfg = (s) => STATUS_CONFIG[s?.toUpperCase()] || { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: s || '—', icon: 'bi-circle' };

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

const InfoRow = ({ label, value, mono = false }) => (
  <div>
    <div className="control-panel-label">{label}</div>
    <div className={`fw-semibold text-dark ${mono ? 'font-monospace' : ''}`} style={{ fontSize: '0.875rem' }}>
      {value || '—'}
    </div>
  </div>
);

/* ── Delete Confirm ── */
const DeleteConfirmDialog = ({ assetTag, onConfirm, onCancel, loading }) => (
  <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}>
    <div className="modal-dialog modal-dialog-centered">
      <div className="modal-content border-0 shadow">
        <div className="modal-header border-0 pb-0">
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle bg-danger bg-opacity-10 d-flex align-items-center justify-content-center" style={{ width: 40, height: 40 }}>
              <i className="bi bi-trash text-danger" />
            </div>
            <h5 className="modal-title fw-bold text-dark">Delete Asset</h5>
          </div>
        </div>
        <div className="modal-body pt-3">
          <p className="text-dark mb-1">
            Permanently delete asset <strong className="text-primary font-monospace">{assetTag}</strong>?
          </p>
          <p className="text-muted small mb-0">All assignment history will also be deleted. This cannot be undone.</p>
        </div>
        <div className="modal-footer border-0 pt-0">
          <button className="btn btn-light" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="btn btn-danger fw-semibold" onClick={onConfirm} disabled={loading}>
            {loading ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-trash me-2" />}
            Delete Permanently
          </button>
        </div>
      </div>
    </div>
  </div>
);

/* ══════════════════════════════════════════════════════════════════ */
const AssetDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [asset, setAsset] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.successMsg || '');

  /* Modal states */
  const [showAssignModal, setShowAssignModal]   = useState(false);
  const [showEditModal, setShowEditModal]       = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  /* Assign form */
  const [assignEmployeeId, setAssignEmployeeId] = useState('');
  const [assignCondition, setAssignCondition]   = useState('Good');
  const [assignNotes, setAssignNotes]           = useState('');
  const [assignLoading, setAssignLoading]       = useState(false);

  /* Return form */
  const [returnCondition, setReturnCondition] = useState('Good');
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnLoading, setReturnLoading]     = useState(false);

  /* Edit form */
  const [editForm, setEditForm] = useState({});
  const [editLoading, setEditLoading] = useState(false);

  const [deleteLoading, setDeleteLoading] = useState(false);

  const canManage = ['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(user?.role_name);
  const canDelete  = ['ADMIN', 'IT_MANAGER'].includes(user?.role_name);

  const showSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 5000); };

  /* ── Fetch asset ── */
  const fetchAsset = useCallback(async () => {
    setError('');
    try {
      const res = await assetService.getAssetById(id);
      if (res.success && res.data) {
        setAsset(res.data);
        setEditForm({
          name: res.data.name || '',
          brand: res.data.brand || res.data.manufacturer || '',
          model: res.data.model || res.data.model_number || '',
          serial_number: res.data.serial_number || '',
          location: res.data.location || '',
          status: res.data.status || 'AVAILABLE',
          notes: res.data.notes || '',
          category_id: res.data.category?.id || ''
        });
      } else {
        setError(res.message || 'Asset not found.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch asset.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAsset();
    api.get('/api/users').then(res => { if (res.data.success) setEmployees(res.data.data || []); }).catch(() => {});
    assetService.getCategories().then(res => { if (res.success && res.data?.categories) setCategories(res.data.categories); }).catch(() => {});
  }, [id]);

  /* ── Assign ── */
  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignEmployeeId) return;
    setAssignLoading(true);
    try {
      const res = await assetService.assignAsset(id, parseInt(assignEmployeeId), assignCondition, assignNotes);
      if (res.success) {
        showSuccess('Asset checked out to employee!');
        setShowAssignModal(false);
        setAssignEmployeeId(''); setAssignNotes(''); setAssignCondition('Good');
        fetchAsset();
      }
    } catch { setError('Failed to assign asset.'); }
    finally { setAssignLoading(false); }
  };

  /* ── Return ── */
  const handleReturn = async (e) => {
    e.preventDefault();
    setReturnLoading(true);
    try {
      const res = await assetService.returnAsset(id, returnCondition, '');
      if (res.success) {
        showSuccess('Asset checked in to available stock!');
        setShowReturnModal(false);
        fetchAsset();
      }
    } catch { setError('Failed to return asset.'); }
    finally { setReturnLoading(false); }
  };

  /* ── Edit ── */
  const handleEdit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const res = await assetService.updateAsset(id, editForm);
      if (res.success) {
        showSuccess('Asset record updated!');
        setShowEditModal(false);
        fetchAsset();
      }
    } catch { setError('Failed to update asset.'); }
    finally { setEditLoading(false); }
  };

  /* ── Delete ── */
  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      const res = await assetService.deleteAsset(id);
      if (res.success) navigate('/assets');
    } catch { setError('Failed to delete asset.'); }
    finally { setDeleteLoading(false); }
  };

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="fade-in">
        <div className="d-flex gap-3 mb-4">
          <div className="skeleton" style={{ height: 32, width: 140 }} />
          <div className="skeleton flex-grow-1" style={{ height: 32, maxWidth: 300 }} />
        </div>
        <div className="row g-4">
          <div className="col-lg-8">
            {[1,2].map(i => (
              <div key={i} className="card border-0 shadow-sm p-4 mb-4">
                {[...Array(6)].map((_, j) => <div key={j} className="skeleton mb-3" style={{ height: 16, width: `${60 + (j % 3) * 15}%` }} />)}
              </div>
            ))}
          </div>
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm p-4">
              {[...Array(5)].map((_, i) => <div key={i} className="skeleton mb-3" style={{ height: 40 }} />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="empty-state">
        <i className="bi bi-question-circle empty-state-icon" />
        <div className="empty-state-title">Asset not found</div>
        <div className="empty-state-subtitle mb-3">{error || 'Record does not exist or you lack permission.'}</div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/assets')}>
          <i className="bi bi-arrow-left me-1" />Back to Assets
        </button>
      </div>
    );
  }

  const statusCfg = getStatusCfg(asset.status);
  const warrantyExpired = asset.warranty_expiration && new Date(asset.warranty_expiration) < new Date();

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header d-flex flex-wrap align-items-start justify-content-between">
        <div>
          <button className="btn btn-outline-secondary btn-sm mb-2" onClick={() => navigate('/assets')}>
            <i className="bi bi-arrow-left me-1" />Asset Catalog
          </button>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="badge bg-primary bg-opacity-10 text-primary font-monospace fw-bold" style={{ fontSize: '0.9rem', padding: '0.4em 0.75em' }}>
              {asset.asset_tag}
            </span>
            <h1 className="page-title mb-0" style={{ fontSize: '1.3rem' }}>{asset.name}</h1>
            <StatusPill status={asset.status} size="lg" />
          </div>
          <div className="mt-2 d-flex gap-2 flex-wrap">
            {asset.category && <span className="badge bg-light text-dark border" style={{ fontSize: '0.72rem' }}>{asset.category.name}</span>}
            {asset.brand && <span className="badge bg-light text-dark border" style={{ fontSize: '0.72rem' }}><i className="bi bi-cpu me-1" />{asset.brand} {asset.model}</span>}
          </div>
        </div>

        {/* Action buttons */}
        {canManage && (
          <div className="d-flex gap-2 flex-wrap mt-2 mt-md-0">
            {asset.status === 'ASSIGNED' ? (
              <button className="btn btn-warning fw-semibold btn-sm text-dark" onClick={() => setShowReturnModal(true)}>
                <i className="bi bi-box-arrow-in-down me-1" />Return Asset
              </button>
            ) : asset.status === 'AVAILABLE' ? (
              <button className="btn btn-success fw-semibold btn-sm" onClick={() => setShowAssignModal(true)}>
                <i className="bi bi-box-arrow-up-right me-1" />Check Out
              </button>
            ) : null}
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
        {/* ═══════════════ LEFT COLUMN ═══════════════ */}
        <div className="col-12 col-lg-8">

          {/* Specifications */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-cpu text-primary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Hardware Specification</h5>
            </div>
            <div className="card-body p-4">
              <div className="row g-4">
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Asset ID" value={`#${asset.id}`} mono />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Category" value={asset.category?.name} />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Status" value={<StatusPill status={asset.status} />} />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Brand / Manufacturer" value={asset.brand || asset.manufacturer} />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Model Number" value={asset.model || asset.model_number} />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Serial Number" value={asset.serial_number} mono />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Physical Location" value={asset.location} />
                </div>
                <div className="col-sm-6 col-md-4">
                  <InfoRow label="Purchase Date" value={formatDate(asset.purchase_date)} />
                </div>
                <div className="col-sm-6 col-md-4">
                  <div>
                    <div className="control-panel-label">Purchase Cost</div>
                    <div className="fw-bold text-success" style={{ fontSize: '0.875rem' }}>
                      {asset.purchase_cost ? `$${parseFloat(asset.purchase_cost).toLocaleString()}` : '—'}
                    </div>
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <div>
                    <div className="control-panel-label">Warranty Expiration</div>
                    <div className={`fw-semibold ${warrantyExpired ? 'text-danger' : 'text-success'}`} style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <i className={`bi ${warrantyExpired ? 'bi-exclamation-triangle' : 'bi-shield-check'}`} />
                      {asset.warranty_expiration ? (
                        <>{formatDate(asset.warranty_expiration)} {warrantyExpired ? '(Expired)' : ''}</>
                      ) : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {asset.notes && (
                <div className="mt-4 pt-3 border-top">
                  <div className="control-panel-label mb-2">Notes &amp; Description</div>
                  <div className="p-3 rounded text-dark" style={{ background: '#f8fafc', fontSize: '0.875rem', lineHeight: 1.7 }}>
                    {asset.notes}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Assignment History */}
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-clock-history text-secondary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Check-Out &amp; Assignment History</h5>
              {asset.assignment_history && (
                <span className="badge bg-secondary bg-opacity-10 text-secondary fw-bold">{asset.assignment_history.length}</span>
              )}
            </div>
            <div className="card-body p-0">
              {!asset.assignment_history || asset.assignment_history.length === 0 ? (
                <div className="text-center text-muted py-5 fst-italic" style={{ fontSize: '0.875rem' }}>
                  <i className="bi bi-inbox d-block fs-2 mb-2 text-secondary opacity-50" />
                  No prior check-out history recorded.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0 small">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Checked Out</th>
                        <th>Returned</th>
                        <th>Condition</th>
                        <th>Assigned By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {asset.assignment_history.map(h => (
                        <tr key={h.id}>
                          <td>
                            {h.assigned_employee ? (
                              <span className="fw-semibold text-dark">
                                <i className="bi bi-person me-1 text-primary" />
                                {h.assigned_employee.first_name} {h.assigned_employee.last_name}
                              </span>
                            ) : <span className="text-muted">—</span>}
                          </td>
                          <td className="text-muted">{formatDate(h.assigned_date)}</td>
                          <td>
                            {h.returned_date ? (
                              <span className="badge bg-secondary bg-opacity-10 text-secondary">{formatDate(h.returned_date)}</span>
                            ) : (
                              <span className="badge bg-success bg-opacity-10 text-success">Currently Checked Out</span>
                            )}
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border">{h.condition_on_assign || '—'}</span>
                          </td>
                          <td className="text-muted">{h.assigned_by || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════ RIGHT COLUMN ═══════════════ */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: '1.5rem' }}>
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-person-badge text-primary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Current Assignment</h5>
            </div>
            <div className="card-body p-4 text-center">
              {asset.assigned_employee ? (
                <>
                  <div className="rounded-circle bg-success bg-opacity-10 d-inline-flex align-items-center justify-content-center mb-3" style={{ width: 72, height: 72 }}>
                    <i className="bi bi-person-check fs-2 text-success" />
                  </div>
                  <h5 className="fw-bold text-dark mb-1">
                    {asset.assigned_employee.first_name} {asset.assigned_employee.last_name}
                  </h5>
                  <p className="text-muted small mb-1">{asset.assigned_employee.job_title || 'Employee'}</p>
                  <p className="text-muted small mb-4" style={{ fontSize: '0.8rem' }}>{asset.assigned_employee.email}</p>
                  {canManage && (
                    <button className="btn btn-warning w-100 fw-semibold text-dark" onClick={() => setShowReturnModal(true)}>
                      <i className="bi bi-box-arrow-in-down me-1" />Check In / Return
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div className="rounded-circle bg-light d-inline-flex align-items-center justify-content-center mb-3" style={{ width: 72, height: 72 }}>
                    <i className="bi bi-box-seam fs-2 text-secondary" />
                  </div>
                  <h5 className="fw-bold text-dark mb-1">Available in Stock</h5>
                  <p className="text-muted small mb-4">Not assigned to any employee.</p>
                  {canManage && asset.status === 'AVAILABLE' && (
                    <button className="btn btn-primary w-100 fw-semibold" onClick={() => setShowAssignModal(true)}>
                      <i className="bi bi-box-arrow-up-right me-1" />Check Out to Employee
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Quick info */}
            <div className="card-body border-top pt-3 pb-4 px-4">
              <div className="d-flex flex-column gap-3">
                <div>
                  <div className="control-panel-label">Asset Tag</div>
                  <div className="fw-bold font-monospace text-primary" style={{ fontSize: '0.9rem' }}>{asset.asset_tag}</div>
                </div>
                <div>
                  <div className="control-panel-label">Serial Number</div>
                  <div className="fw-semibold font-monospace text-dark" style={{ fontSize: '0.85rem' }}>{asset.serial_number || '—'}</div>
                </div>
                <div>
                  <div className="control-panel-label">Warranty</div>
                  <div className={`fw-semibold ${warrantyExpired ? 'text-danger' : 'text-success'}`} style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <i className={`bi ${warrantyExpired ? 'bi-exclamation-triangle' : 'bi-shield-check'}`} />
                    {asset.warranty_expiration ? (warrantyExpired ? 'Expired' : formatDate(asset.warranty_expiration)) : 'Not Set'}
                  </div>
                </div>
                <div>
                  <div className="control-panel-label">Registered</div>
                  <div className="text-dark" style={{ fontSize: '0.85rem' }}>{formatDate(asset.created_at)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════ MODALS ════════════ */}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-primary text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-box-arrow-up-right me-2" />Check Out: {asset.asset_tag}
                </h5>
                <button className="btn-close btn-close-white" onClick={() => setShowAssignModal(false)} />
              </div>
              <form onSubmit={handleAssign}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Assign to Employee <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      value={assignEmployeeId}
                      onChange={e => setAssignEmployeeId(e.target.value)}
                      required
                    >
                      <option value="">— Select Employee —</option>
                      {employees.map(e => (
                        <option key={e.id} value={e.employee_id || e.id}>
                          {e.first_name ? `${e.first_name} ${e.last_name}` : e.username} ({e.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Condition on Check-Out</label>
                    <select className="form-select" value={assignCondition} onChange={e => setAssignCondition(e.target.value)}>
                      <option>Excellent</option>
                      <option>Good</option>
                      <option>Fair</option>
                      <option>Poor</option>
                    </select>
                  </div>
                  <div className="mb-1">
                    <label className="form-label fw-semibold">Notes</label>
                    <textarea
                      className="form-control"
                      rows="2"
                      placeholder="Accessories provided, special instructions…"
                      value={assignNotes}
                      onChange={e => setAssignNotes(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-success fw-semibold" disabled={assignLoading || !assignEmployeeId}>
                    {assignLoading ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check-circle me-2" />}
                    Complete Check-Out
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {showReturnModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-warning text-dark border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-box-arrow-in-down me-2" />Return Asset: {asset.asset_tag}
                </h5>
                <button className="btn-close" onClick={() => setShowReturnModal(false)} />
              </div>
              <form onSubmit={handleReturn}>
                <div className="modal-body p-4">
                  <div className="alert alert-info py-2 mb-3" style={{ fontSize: '0.875rem' }}>
                    <i className="bi bi-info-circle me-2" />
                    Returning asset from <strong>{asset.assigned_employee?.first_name} {asset.assigned_employee?.last_name}</strong>.
                  </div>
                  <div className="mb-1">
                    <label className="form-label fw-semibold">Condition on Return</label>
                    <select className="form-select" value={returnCondition} onChange={e => setReturnCondition(e.target.value)}>
                      <option>Excellent</option>
                      <option>Good</option>
                      <option>Fair</option>
                      <option>Poor</option>
                      <option>Damaged</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowReturnModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-warning fw-semibold text-dark" disabled={returnLoading}>
                    {returnLoading ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check-circle me-2" />}
                    Confirm Return
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold text-dark">
                  <i className="bi bi-pencil text-primary me-2" />Edit Asset: {asset.asset_tag}
                </h5>
                <button className="btn-close" onClick={() => setShowEditModal(false)} />
              </div>
              <form onSubmit={handleEdit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label fw-semibold">Asset Name <span className="text-danger">*</span></label>
                      <input type="text" className="form-control" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Category</label>
                      <select className="form-select" value={editForm.category_id} onChange={e => setEditForm({...editForm, category_id: e.target.value})}>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Status</label>
                      <select className="form-select" value={editForm.status} onChange={e => setEditForm({...editForm, status: e.target.value})}>
                        <option value="AVAILABLE">Available</option>
                        <option value="ASSIGNED">Assigned</option>
                        <option value="MAINTENANCE">Maintenance</option>
                        <option value="RETIRED">Retired</option>
                        <option value="LOST">Lost</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Brand</label>
                      <input type="text" className="form-control" value={editForm.brand} onChange={e => setEditForm({...editForm, brand: e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Model</label>
                      <input type="text" className="form-control" value={editForm.model} onChange={e => setEditForm({...editForm, model: e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Serial Number</label>
                      <input type="text" className="form-control font-monospace" value={editForm.serial_number} onChange={e => setEditForm({...editForm, serial_number: e.target.value})} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Location</label>
                      <input type="text" className="form-control" value={editForm.location} onChange={e => setEditForm({...editForm, location: e.target.value})} />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold">Notes</label>
                      <textarea className="form-control" rows="3" value={editForm.notes} onChange={e => setEditForm({...editForm, notes: e.target.value})} />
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

      {/* Delete Confirm */}
      {showDeleteDialog && (
        <DeleteConfirmDialog
          assetTag={asset.asset_tag}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteDialog(false)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
};

export default AssetDetailsPage;
