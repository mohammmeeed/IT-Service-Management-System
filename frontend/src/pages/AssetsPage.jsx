// frontend/src/pages/AssetsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { assetService } from '../services/assetService';

/* ─── Helpers ──────────────────────────────────────────────────── */
function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return deb;
}

const STATUS_CONFIG = {
  AVAILABLE:   { bg: '#dcfce7', color: '#15803d', border: '#86efac', label: 'Available'   },
  ASSIGNED:    { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd', label: 'Assigned'    },
  MAINTENANCE: { bg: '#fef9c3', color: '#854d0e', border: '#fde047', label: 'Maintenance' },
  UNDER_REPAIR:{ bg: '#fef9c3', color: '#854d0e', border: '#fde047', label: 'Maintenance' },
  RETIRED:     { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: 'Retired'     },
  LOST:        { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', label: 'Lost'        },
  DISPOSED:    { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5', label: 'Disposed'    },
};

const StatusBadge = ({ status }) => {
  const key = status?.toUpperCase() || 'AVAILABLE';
  const cfg = STATUS_CONFIG[key] || { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', label: key };
  return (
    <span style={{
      display: 'inline-block',
      padding: '0.2em 0.6em',
      fontSize: '0.72rem',
      fontWeight: 700,
      borderRadius: '0.375rem',
      backgroundColor: cfg.bg,
      color: cfg.color,
      border: `1px solid ${cfg.border}`,
      textTransform: 'uppercase',
      letterSpacing: '0.04em'
    }}>
      {cfg.label}
    </span>
  );
};

const WarrantyBadge = ({ date }) => {
  if (!date) return <span className="text-muted" style={{ fontSize: '0.8rem' }}>—</span>;
  const expired = new Date(date) < new Date();
  return (
    <span style={{
      fontSize: '0.75rem',
      fontWeight: 600,
      color: expired ? '#dc2626' : '#15803d',
      display: 'flex',
      alignItems: 'center',
      gap: 4
    }}>
      <i className={`bi ${expired ? 'bi-exclamation-triangle' : 'bi-shield-check'}`} />
      {expired ? 'Expired' : date}
    </span>
  );
};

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
        &nbsp;·&nbsp;<strong>{total}</strong> assets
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
const DeleteConfirmDialog = ({ asset, onConfirm, onCancel, loading }) => (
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
            Are you sure you want to permanently delete asset{' '}
            <strong className="text-primary font-monospace">{asset?.asset_tag}</strong>?
          </p>
          <p className="text-muted small mb-0">
            <strong>{asset?.name}</strong> — this action cannot be undone.
          </p>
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
const AssetsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canDelete = ['ADMIN', 'IT_MANAGER'].includes(user?.role_name);

  const [assets, setAssets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1, has_prev_page: false, has_next_page: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [searchInput, setSearchInput]   = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories]     = useState([]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const debouncedSearch = useDebounce(searchInput, 400);

  /* ── Fetch assets ── */
  const fetchAssets = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await assetService.getAssets({
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        category_id: categoryFilter || undefined
      });
      if (res.success) {
        setAssets(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } else {
        setError(res.message || 'Failed to load assets.');
      }
    } catch {
      setError('Could not connect to the backend API.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, categoryFilter]);

  useEffect(() => { fetchAssets(1); }, [fetchAssets]);

  /* ── Fetch categories ── */
  useEffect(() => {
    assetService.getCategories().then(res => {
      if (res.success && res.data?.categories) setCategories(res.data.categories);
    }).catch(() => {});
  }, []);

  /* ── Delete ── */
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await assetService.deleteAsset(deleteTarget.id);
      if (res.success) {
        setSuccessMsg(`Asset ${deleteTarget.asset_tag} deleted successfully.`);
        setDeleteTarget(null);
        fetchAssets(pagination.page);
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch {
      setError('Failed to delete asset. Check permissions.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setCategoryFilter('');
  };

  const hasFilters = searchInput || statusFilter || categoryFilter;

  return (
    <div className="fade-in">
      {/* ── Page Header ── */}
      <div className="page-header d-flex flex-wrap align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-laptop text-primary me-2" />
            IT Asset Management
          </h1>
          <p className="page-subtitle">
            Hardware lifecycle registry, assignments, warranty tracking, and serial inventory.
          </p>
        </div>
        <button className="btn btn-primary fw-semibold px-4 mt-1" onClick={() => navigate('/assets/new')}>
          <i className="bi bi-plus-circle me-2" />Register New Asset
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
              placeholder="Asset tag, name, brand, serial number…"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button className="btn btn-outline-secondary" onClick={() => setSearchInput('')}>
                <i className="bi bi-x" />
              </button>
            )}
          </div>
        </div>

        {/* Status */}
        <div style={{ minWidth: 160 }}>
          <label className="form-label mb-1">Status</label>
          <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="RETIRED">Retired</option>
            <option value="LOST">Lost</option>
          </select>
        </div>

        {/* Category */}
        <div style={{ minWidth: 160 }}>
          <label className="form-label mb-1">Category</label>
          <select className="form-select" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="d-flex align-items-end gap-2">
          <span className="badge bg-light text-dark border px-3 py-2" style={{ fontSize: '0.8rem' }}>
            {pagination.total} assets
          </span>
          {hasFilters && (
            <button className="btn btn-outline-danger btn-sm" onClick={clearFilters}>
              <i className="bi bi-x-circle me-1" />Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Asset Table ── */}
      <div className="card border-0 shadow-sm">
        {loading ? (
          <div className="card-body p-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="d-flex gap-3 mb-3 align-items-center">
                <div className="skeleton" style={{ height: 16, width: 90 }} />
                <div className="skeleton flex-grow-1" style={{ height: 16 }} />
                <div className="skeleton" style={{ height: 22, width: 80, borderRadius: '1rem' }} />
                <div className="skeleton" style={{ height: 22, width: 90, borderRadius: '1rem' }} />
                <div className="skeleton" style={{ height: 16, width: 120 }} />
                <div className="skeleton" style={{ height: 30, width: 80, borderRadius: 6 }} />
              </div>
            ))}
          </div>
        ) : assets.length === 0 ? (
          <div className="empty-state">
            <i className="bi bi-laptop empty-state-icon" />
            <div className="empty-state-title">No assets found</div>
            <div className="empty-state-subtitle mb-3">
              {hasFilters ? 'Try adjusting your filters.' : 'Register the first hardware asset.'}
            </div>
            {hasFilters ? (
              <button className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>
                <i className="bi bi-x-circle me-1" />Clear Filters
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/assets/new')}>
                <i className="bi bi-plus-circle me-1" />Register Asset
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 110 }}>Asset Tag</th>
                    <th>Name / Specification</th>
                    <th style={{ width: 130 }}>Category</th>
                    <th style={{ width: 160 }}>Brand &amp; Model</th>
                    <th style={{ width: 140 }}>Serial No.</th>
                    <th style={{ width: 110 }}>Status</th>
                    <th style={{ width: 160 }}>Assigned To</th>
                    <th style={{ width: 130 }}>Location</th>
                    <th style={{ width: 110 }}>Warranty</th>
                    <th style={{ width: 90 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map(a => (
                    <tr
                      key={a.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/assets/${a.id}`)}
                    >
                      {/* Asset Tag */}
                      <td>
                        <span className="badge bg-primary bg-opacity-10 text-primary fw-bold font-monospace" style={{ fontSize: '0.75rem' }}>
                          {a.asset_tag}
                        </span>
                      </td>

                      {/* Name */}
                      <td>
                        <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>
                          {a.name}
                        </div>
                        {a.purchase_cost && (
                          <small className="text-muted">${parseFloat(a.purchase_cost).toLocaleString()}</small>
                        )}
                      </td>

                      {/* Category */}
                      <td>
                        <span className="badge bg-light text-dark border" style={{ fontSize: '0.72rem' }}>
                          {a.category?.name || 'Hardware'}
                        </span>
                      </td>

                      {/* Brand & Model */}
                      <td style={{ fontSize: '0.825rem', color: '#475569' }}>
                        {a.brand || a.manufacturer || '—'}
                        {(a.model || a.model_number) && (
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {a.model || a.model_number}
                          </div>
                        )}
                      </td>

                      {/* Serial */}
                      <td>
                        <code style={{ fontSize: '0.78rem', color: '#475569' }}>
                          {a.serial_number || '—'}
                        </code>
                      </td>

                      {/* Status */}
                      <td><StatusBadge status={a.status} /></td>

                      {/* Assigned */}
                      <td style={{ fontSize: '0.825rem' }}>
                        {a.assigned_employee ? (
                          <span className="fw-semibold text-success">
                            <i className="bi bi-person-fill me-1" />
                            {a.assigned_employee.first_name} {a.assigned_employee.last_name}
                          </span>
                        ) : (
                          <span className="text-muted fst-italic">Unassigned</span>
                        )}
                      </td>

                      {/* Location */}
                      <td style={{ fontSize: '0.825rem', color: '#64748b' }}>
                        {a.location || '—'}
                      </td>

                      {/* Warranty */}
                      <td><WarrantyBadge date={a.warranty_expiration} /></td>

                      {/* Actions */}
                      <td onClick={e => e.stopPropagation()}>
                        <div className="d-flex gap-1">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            style={{ padding: '0.25rem 0.55rem' }}
                            title="View Details"
                            onClick={() => navigate(`/assets/${a.id}`)}
                          >
                            <i className="bi bi-eye" />
                          </button>
                          {canDelete && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              style={{ padding: '0.25rem 0.55rem' }}
                              title="Delete Asset"
                              onClick={() => setDeleteTarget(a)}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPage={fetchAssets} />
          </>
        )}
      </div>

      {/* ── Delete Dialog ── */}
      {deleteTarget && (
        <DeleteConfirmDialog
          asset={deleteTarget}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
};

export default AssetsPage;
