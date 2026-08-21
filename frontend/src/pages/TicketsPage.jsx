// frontend/src/pages/TicketsPage.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ticketService } from '../services/ticketService';

/* ─── Helpers ──────────────────────────────────────────────────── */
const PRIORITY_STYLES = {
  Critical: { bg: '#dc2626', color: '#fff' },
  High:     { bg: '#ea580c', color: '#fff' },
  Medium:   { bg: '#d97706', color: '#fff' },
  Low:      { bg: '#16a34a', color: '#fff' }
};

const getPriorityStyle = (name) =>
  PRIORITY_STYLES[name] || { bg: '#6c757d', color: '#fff' };

const SORT_FIELDS = [
  { value: 'created_at', label: 'Created Date' },
  { value: 'priority',   label: 'Priority' },
  { value: 'status',     label: 'Status' },
  { value: 'title',      label: 'Title' }
];

const isSLAOverdue = (dueDate) => {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date();
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  } catch { return dateStr; }
};

/* ─── Debounce hook ────────────────────────────────────────────── */
function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/* ─── Pagination component ─────────────────────────────────────── */
const Pagination = ({ pagination, onPage }) => {
  const { page, total_pages, total, has_prev_page, has_next_page } = pagination;
  if (total_pages <= 1) return null;

  const pages = [];
  let start = Math.max(1, page - 2);
  let end = Math.min(total_pages, page + 2);
  if (end - start < 4) {
    start = Math.max(1, end - 4);
    end = Math.min(total_pages, start + 4);
  }

  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="d-flex justify-content-between align-items-center px-3 py-3 border-top bg-white">
      <small className="text-muted">
        Showing page <strong>{page}</strong> of <strong>{total_pages}</strong>
        &nbsp;·&nbsp;<strong>{total}</strong> total tickets
      </small>
      <nav aria-label="Ticket pagination">
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${!has_prev_page ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => onPage(page - 1)} disabled={!has_prev_page}>
              <i className="bi bi-chevron-left" />
            </button>
          </li>
          {start > 1 && (
            <>
              <li className="page-item"><button className="page-link" onClick={() => onPage(1)}>1</button></li>
              {start > 2 && <li className="page-item disabled"><span className="page-link">…</span></li>}
            </>
          )}
          {pages.map(p => (
            <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
              <button className="page-link" onClick={() => onPage(p)}>{p}</button>
            </li>
          ))}
          {end < total_pages && (
            <>
              {end < total_pages - 1 && <li className="page-item disabled"><span className="page-link">…</span></li>}
              <li className="page-item"><button className="page-link" onClick={() => onPage(total_pages)}>{total_pages}</button></li>
            </>
          )}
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

/* ══════════════════════════════════════════════════════════════════ */
const TicketsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const canManage = ['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(user?.role_name);

  /* ── State ── */
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, total_pages: 1, has_prev_page: false, has_next_page: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(searchInput, 400);

  const [statusFilter, setStatusFilter]   = useState(searchParams.get('status') || '');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || '');
  const [sortBy, setSortBy]               = useState('created_at');
  const [sortOrder, setSortOrder]         = useState('DESC');

  const currentPage = parseInt(searchParams.get('page') || '1');

  /* ── Fetch ── */
  const fetchTickets = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await ticketService.getTickets({
        page,
        limit: 15,
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder
      });

      if (res.success) {
        setTickets(res.data || []);
        if (res.pagination) setPagination(res.pagination);
      } else {
        setError(res.message || 'Failed to load tickets.');
      }
    } catch (err) {
      setError('Could not connect to the backend API.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, sortBy, sortOrder]);

  useEffect(() => {
    const params = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (statusFilter) params.status = statusFilter;
    if (priorityFilter) params.priority = priorityFilter;
    setSearchParams(params, { replace: true });
    fetchTickets(1);
  }, [debouncedSearch, statusFilter, priorityFilter, sortBy, sortOrder]);

  const handlePage = (p) => fetchTickets(p);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(o => o === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('DESC');
    }
  };

  const clearFilters = () => {
    setSearchInput('');
    setStatusFilter('');
    setPriorityFilter('');
    setSortBy('created_at');
    setSortOrder('DESC');
  };

  const SortIcon = ({ field }) => {
    if (sortBy !== field) return <i className="bi bi-arrow-down-up ms-1 text-muted opacity-50" />;
    return sortOrder === 'ASC'
      ? <i className="bi bi-sort-up ms-1 text-primary" />
      : <i className="bi bi-sort-down ms-1 text-primary" />;
  };

  const hasFilters = searchInput || statusFilter || priorityFilter;

  return (
    <div className="fade-in">
      {/* ── Page Header ── */}
      <div className="page-header d-flex flex-wrap align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-ticket-perforated text-primary me-2" />
            Support Tickets
          </h1>
          <p className="page-subtitle">
            Incident tracking, SLA resolution timers, and diagnostic logs.
          </p>
        </div>
        <button className="btn btn-primary fw-semibold px-4 mt-1" onClick={() => navigate('/tickets/new')}>
          <i className="bi bi-plus-circle me-2" />
          New Ticket
        </button>
      </div>

      {/* ── Alerts ── */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible py-2 mb-3 fade-in" role="alert">
          <i className="bi bi-check-circle me-2" />{successMsg}
          <button className="btn-close" onClick={() => setSuccessMsg('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible py-2 mb-3" role="alert">
          <i className="bi bi-exclamation-circle me-2" />{error}
          <button className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      {/* ── Filter Toolbar ── */}
      <div className="filter-bar d-flex flex-wrap gap-3 align-items-end mb-4">
        {/* Search */}
        <div className="flex-grow-1" style={{ minWidth: 200 }}>
          <label className="form-label mb-1">Search</label>
          <div className="input-group">
            <span className="input-group-text bg-white">
              <i className="bi bi-search text-muted" />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Ticket code, title, description…"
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
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WAITING_USER">On Hold</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {/* Priority */}
        <div style={{ minWidth: 150 }}>
          <label className="form-label mb-1">Priority</label>
          <select className="form-select" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        {/* Sort */}
        <div style={{ minWidth: 160 }}>
          <label className="form-label mb-1">Sort By</label>
          <select className="form-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            {SORT_FIELDS.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>

        {/* Sort Order Toggle */}
        <div>
          <label className="form-label mb-1 d-block">&nbsp;</label>
          <button
            className="btn btn-outline-secondary"
            onClick={() => setSortOrder(o => o === 'ASC' ? 'DESC' : 'ASC')}
            title={`Currently: ${sortOrder}`}
          >
            <i className={`bi bi-sort-${sortOrder === 'ASC' ? 'up' : 'down'}-alt`} />
          </button>
        </div>

        {/* Stats & Clear */}
        <div className="d-flex align-items-end gap-2">
          <span className="badge bg-light text-dark border px-3 py-2" style={{ fontSize: '0.8rem' }}>
            {pagination.total} tickets
          </span>
          {hasFilters && (
            <button className="btn btn-outline-danger btn-sm" onClick={clearFilters} title="Clear filters">
              <i className="bi bi-x-circle me-1" />Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Ticket Table ── */}
      <div className="card border-0 shadow-sm mb-0">
        {loading ? (
          <div className="card-body p-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="d-flex gap-3 mb-3 align-items-center">
                <div className="skeleton" style={{ height: 16, width: 90 }} />
                <div className="skeleton flex-grow-1" style={{ height: 16 }} />
                <div className="skeleton" style={{ height: 22, width: 80, borderRadius: '1rem' }} />
                <div className="skeleton" style={{ height: 22, width: 90, borderRadius: '1rem' }} />
                <div className="skeleton" style={{ height: 16, width: 110 }} />
                <div className="skeleton" style={{ height: 16, width: 100 }} />
                <div className="skeleton" style={{ height: 30, width: 70, borderRadius: 6 }} />
              </div>
            ))}
          </div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <i className="bi bi-inbox empty-state-icon" />
            <div className="empty-state-title">No tickets found</div>
            <div className="empty-state-subtitle mb-3">
              {hasFilters ? 'Try adjusting your filters.' : 'Submit the first incident report!'}
            </div>
            {hasFilters ? (
              <button className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>
                <i className="bi bi-x-circle me-1" />Clear Filters
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/tickets/new')}>
                <i className="bi bi-plus-circle me-1" />Create First Ticket
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 110 }}>
                      <button className="btn btn-link p-0 text-decoration-none text-uppercase fw-bold text-secondary" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }} onClick={() => toggleSort('created_at')}>
                        Ticket <SortIcon field="created_at" />
                      </button>
                    </th>
                    <th>
                      <button className="btn btn-link p-0 text-decoration-none text-uppercase fw-bold text-secondary" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }} onClick={() => toggleSort('title')}>
                        Summary <SortIcon field="title" />
                      </button>
                    </th>
                    <th style={{ width: 120 }}>Category</th>
                    <th style={{ width: 100 }}>
                      <button className="btn btn-link p-0 text-decoration-none text-uppercase fw-bold text-secondary" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }} onClick={() => toggleSort('priority')}>
                        Priority <SortIcon field="priority" />
                      </button>
                    </th>
                    <th style={{ width: 110 }}>
                      <button className="btn btn-link p-0 text-decoration-none text-uppercase fw-bold text-secondary" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }} onClick={() => toggleSort('status')}>
                        Status <SortIcon field="status" />
                      </button>
                    </th>
                    <th style={{ width: 140 }}>Requester</th>
                    <th style={{ width: 140 }}>Assignee</th>
                    <th style={{ width: 110 }}>SLA Due</th>
                    <th style={{ width: 80 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map(t => {
                    const isCritical = t.priority?.name === 'Critical';
                    const overdue = isSLAOverdue(t.due_date);
                    const pStyle = getPriorityStyle(t.priority?.name);

                    return (
                      <tr
                        key={t.id}
                        className={isCritical ? 'ticket-row-critical' : ''}
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/tickets/${t.id}`)}
                      >
                        {/* Ticket Number */}
                        <td>
                          <span className="badge bg-primary bg-opacity-10 text-primary fw-bold font-monospace" style={{ fontSize: '0.72rem', letterSpacing: '0.03em' }}>
                            {t.ticket_number}
                          </span>
                        </td>

                        {/* Summary + asset tag */}
                        <td>
                          <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem', maxWidth: 280 }}>
                            <span className="d-block text-truncate">{t.title}</span>
                          </div>
                          {t.asset && (
                            <small className="text-muted">
                              <i className="bi bi-laptop me-1" />
                              {t.asset.asset_tag} · {t.asset.name}
                            </small>
                          )}
                        </td>

                        {/* Category */}
                        <td>
                          <span className="badge bg-light text-dark border" style={{ fontSize: '0.72rem' }}>
                            {t.category?.name || 'General'}
                          </span>
                        </td>

                        {/* Priority */}
                        <td>
                          <span
                            className={`badge ${isCritical ? 'badge-critical-pulse' : ''}`}
                            style={{ backgroundColor: pStyle.bg, color: pStyle.color, fontSize: '0.72rem' }}
                          >
                            {isCritical && <i className="bi bi-exclamation-octagon me-1" />}
                            {t.priority?.name || '—'}
                          </span>
                        </td>

                        {/* Status */}
                        <td>
                          <span
                            className="badge"
                            style={{ backgroundColor: t.status?.color_code || '#0d6efd', fontSize: '0.72rem' }}
                          >
                            {t.status?.name || '—'}
                          </span>
                        </td>

                        {/* Requester */}
                        <td style={{ fontSize: '0.825rem', color: '#475569' }}>
                          {t.requester?.first_name
                            ? `${t.requester.first_name} ${t.requester.last_name}`
                            : t.requester?.username || '—'}
                        </td>

                        {/* Assignee */}
                        <td style={{ fontSize: '0.825rem' }}>
                          {t.assigned_technician ? (
                            <span className="text-success fw-semibold">
                              <i className="bi bi-person-check me-1" />
                              {t.assigned_technician.first_name} {t.assigned_technician.last_name}
                            </span>
                          ) : (
                            <span className="text-muted fst-italic">Unassigned</span>
                          )}
                        </td>

                        {/* SLA Due */}
                        <td>
                          {t.due_date ? (
                            overdue ? (
                              <span className="badge-sla-overdue">
                                <i className="bi bi-alarm me-1" />Overdue
                              </span>
                            ) : (
                              <span className="badge-sla-ok" style={{ display: 'inline-block' }}>
                                {formatDate(t.due_date)}
                              </span>
                            )
                          ) : (
                            <span className="text-muted" style={{ fontSize: '0.8rem' }}>—</span>
                          )}
                        </td>

                        {/* Action */}
                        <td onClick={e => e.stopPropagation()}>
                          <button
                            className="btn btn-sm btn-outline-primary"
                            style={{ fontSize: '0.78rem', padding: '0.25rem 0.6rem' }}
                            onClick={() => navigate(`/tickets/${t.id}`)}
                          >
                            View <i className="bi bi-arrow-right ms-1" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination pagination={pagination} onPage={handlePage} />
          </>
        )}
      </div>
    </div>
  );
};

export default TicketsPage;
