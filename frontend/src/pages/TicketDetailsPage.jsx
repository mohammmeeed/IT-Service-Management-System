// frontend/src/pages/TicketDetailsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ticketService } from '../services/ticketService';
import api from '../services/api';

/* ─── Helpers ──────────────────────────────────────────────────── */
const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch { return dateStr; }
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
  } catch { return dateStr; }
};

const getInitials = (first, last, username) => {
  if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
  if (first) return first.slice(0, 2).toUpperCase();
  if (username) return username.slice(0, 2).toUpperCase();
  return '??';
};

const AVATAR_COLORS = [
  '#3b82f6','#8b5cf6','#10b981','#f59e0b',
  '#06b6d4','#ef4444','#ec4899','#6366f1'
];

const getAvatarColor = (str = '') => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const isSLAOverdue = (dueDate) => dueDate && new Date(dueDate) < new Date();

/* ── History icon by action ── */
const HISTORY_ICONS = {
  TICKET_CREATE:          { icon: 'bi-plus-circle-fill', bg: '#3b82f6', title: 'Ticket Created' },
  TICKET_UPDATE:          { icon: 'bi-pencil-fill',       bg: '#8b5cf6', title: 'Ticket Updated' },
  TICKET_STATUS_CHANGE:   { icon: 'bi-arrow-repeat',      bg: '#f59e0b', title: 'Status Changed' },
  TICKET_ASSIGN_TECHNICIAN:{ icon: 'bi-person-check-fill', bg: '#10b981', title: 'Technician Assigned' },
  TICKET_COMMENT_ADD:     { icon: 'bi-chat-fill',          bg: '#06b6d4', title: 'Comment Added' },
  TICKET_DELETE:          { icon: 'bi-trash-fill',         bg: '#ef4444', title: 'Ticket Deleted' }
};

const getHistoryMeta = (action) =>
  HISTORY_ICONS[action] || { icon: 'bi-clock-history', bg: '#94a3b8', title: action };

/* ── Avatar component ── */
const Avatar = ({ firstName, lastName, username, size = 36 }) => {
  const initials = getInitials(firstName, lastName, username);
  const color = getAvatarColor((firstName || '') + (lastName || ''));
  return (
    <div
      className="user-avatar"
      style={{ width: size, height: size, fontSize: size * 0.35, backgroundColor: color, flexShrink: 0 }}
    >
      {initials}
    </div>
  );
};

/* ── Status badge ── */
const StatusBadge = ({ name, color }) => (
  <span className="badge" style={{ backgroundColor: color || '#0d6efd' }}>
    {name || 'Unknown'}
  </span>
);

/* ── Priority badge ── */
const PriorityBadge = ({ name, color }) => {
  const isCrit = name?.toUpperCase() === 'CRITICAL';
  return (
    <span
      className={`badge ${isCrit ? 'badge-critical-pulse' : ''}`}
      style={{ backgroundColor: color || '#fd7e14' }}
    >
      {isCrit && <i className="bi bi-exclamation-octagon me-1" />}
      {name || 'Unknown'}
    </span>
  );
};

/* ── Role badge ── */
const RoleBadge = ({ role }) => {
  if (!role) return null;
  const cls = `badge-role badge-${role.toLowerCase()}`;
  return <span className={cls}>{role}</span>;
};

/* ── Section label ── */
const SectionLabel = ({ children }) => (
  <div className="control-panel-label">{children}</div>
);

/* ══════════════════════════════════════════════════════════════════ */
const TicketDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.successMsg || '');

  /* Comment form */
  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  /* Technicians list */
  const [technicians, setTechnicians] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [priorityLoading, setPriorityLoading] = useState(false);

  const canManage = ['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(user?.role_name);
  const isManagerOrAdmin = ['ADMIN', 'IT_MANAGER'].includes(user?.role_name);

  /* ── Fetch ticket ── */
  const fetchTicket = useCallback(async () => {
    setError('');
    try {
      const res = await ticketService.getTicketById(id);
      if (res.success && res.data) {
        setTicket(res.data);
      } else {
        setError(res.message || 'Ticket not found.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch ticket details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
    if (isManagerOrAdmin) {
      api.get('/api/users/technicians')
        .then(res => { if (res.data.success) setTechnicians(res.data.data || []); })
        .catch(() => {});
    }
  }, [id]);

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  /* ── Add Comment ── */
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await ticketService.addComment(id, commentText, isInternal);
      if (res.success) {
        setCommentText('');
        setIsInternal(false);
        showSuccess('Comment posted successfully!');
        fetchTicket();
      }
    } catch {
      setError('Failed to post comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  /* ── Update Status ── */
  const handleUpdateStatus = async (newStatus) => {
    setStatusLoading(true);
    try {
      const res = await ticketService.updateStatus(id, newStatus);
      if (res.success) {
        showSuccess(`Status updated to "${newStatus}".`);
        fetchTicket();
      }
    } catch {
      setError('Failed to update status.');
    } finally {
      setStatusLoading(false);
    }
  };

  /* ── Assign Technician ── */
  const handleAssignTechnician = async (techId) => {
    setAssignLoading(true);
    try {
      const res = await ticketService.assignTechnician(id, techId ? parseInt(techId) : null);
      if (res.success) {
        showSuccess(techId ? 'Technician assigned!' : 'Technician unassigned.');
        fetchTicket();
      }
    } catch {
      setError('Failed to assign technician.');
    } finally {
      setAssignLoading(false);
    }
  };

  /* ── Change Priority ── */
  const handleChangePriority = async (newPriority) => {
    setPriorityLoading(true);
    try {
      const res = await ticketService.updateTicket(id, { priority: newPriority });
      if (res.success) {
        showSuccess('Priority updated!');
        fetchTicket();
      }
    } catch {
      setError('Failed to change priority.');
    } finally {
      setPriorityLoading(false);
    }
  };

  /* ── Delete ── */
  const handleDelete = async () => {
    if (!window.confirm('Permanently delete this support ticket? This cannot be undone.')) return;
    try {
      const res = await ticketService.deleteTicket(id);
      if (res.success) navigate('/tickets');
    } catch {
      setError('Failed to delete ticket.');
    }
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="fade-in">
        <div className="d-flex align-items-center gap-3 mb-4">
          <div className="skeleton" style={{ height: 32, width: 120 }} />
          <div className="skeleton flex-grow-1" style={{ height: 32, maxWidth: 400 }} />
        </div>
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm p-4 mb-4">
              <div className="skeleton mb-3" style={{ height: 20, width: '40%' }} />
              <div className="skeleton mb-2" style={{ height: 16 }} />
              <div className="skeleton mb-2" style={{ height: 16 }} />
              <div className="skeleton" style={{ height: 16, width: '70%' }} />
            </div>
          </div>
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm p-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="mb-3">
                  <div className="skeleton mb-1" style={{ height: 12, width: '50%' }} />
                  <div className="skeleton" style={{ height: 36 }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="empty-state">
        <i className="bi bi-question-circle empty-state-icon" />
        <div className="empty-state-title">Ticket not found</div>
        <div className="empty-state-subtitle mb-3">
          {error || 'This ticket does not exist or you do not have permission to view it.'}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/tickets')}>
          <i className="bi bi-arrow-left me-1" />Back to Tickets
        </button>
      </div>
    );
  }

  const overdue = isSLAOverdue(ticket.due_date);

  return (
    <div className="fade-in">
      {/* ── Breadcrumb header ── */}
      <div className="page-header">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div>
            <button className="btn btn-outline-secondary btn-sm mb-2" onClick={() => navigate('/tickets')}>
              <i className="bi bi-arrow-left me-1" />Ticket Queue
            </button>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="badge bg-primary font-monospace fw-bold" style={{ fontSize: '0.85rem', padding: '0.4em 0.75em' }}>
                {ticket.ticket_number}
              </span>
              <h1 className="page-title mb-0" style={{ fontSize: '1.25rem' }}>{ticket.title}</h1>
            </div>
            <div className="d-flex gap-2 mt-2 align-items-center flex-wrap">
              <StatusBadge name={ticket.status?.name} color={ticket.status?.color_code} />
              <PriorityBadge name={ticket.priority?.name} color={ticket.priority?.color_code} />
              {ticket.category && (
                <span className="badge bg-light text-dark border" style={{ fontSize: '0.72rem' }}>
                  {ticket.category.name}
                </span>
              )}
              {overdue && (
                <span className="badge-sla-overdue ms-1">
                  <i className="bi bi-alarm me-1" />SLA Overdue
                </span>
              )}
            </div>
          </div>

          {/* Quick action buttons for techs */}
          {canManage && (
            <div className="d-flex gap-2 flex-wrap">
              {ticket.status?.name !== 'In Progress' && ticket.status?.name !== 'Resolved' && ticket.status?.name !== 'Closed' && (
                <button
                  className="btn btn-outline-warning btn-sm fw-semibold"
                  onClick={() => handleUpdateStatus('IN_PROGRESS')}
                  disabled={statusLoading}
                >
                  <i className="bi bi-play-circle me-1" />Start Working
                </button>
              )}
              {ticket.status?.name !== 'Resolved' && ticket.status?.name !== 'Closed' && (
                <button
                  className="btn btn-success btn-sm fw-semibold"
                  onClick={() => handleUpdateStatus('RESOLVED')}
                  disabled={statusLoading}
                >
                  <i className="bi bi-check-circle me-1" />Resolve
                </button>
              )}
              {ticket.status?.name !== 'Closed' && (
                <button
                  className="btn btn-dark btn-sm fw-semibold"
                  onClick={() => handleUpdateStatus('CLOSED')}
                  disabled={statusLoading}
                >
                  <i className="bi bi-lock me-1" />Close
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Alerts ── */}
      {successMsg && (
        <div className="alert alert-success alert-dismissible py-2 mb-4 fade-in" role="alert">
          <i className="bi bi-check-circle me-2" />{successMsg}
          <button className="btn-close" onClick={() => setSuccessMsg('')} />
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible py-2 mb-4" role="alert">
          <i className="bi bi-exclamation-circle me-2" />{error}
          <button className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div className="row g-4">
        {/* ═══════════════════════ LEFT COLUMN ═══════════════════════ */}
        <div className="col-12 col-lg-8">

          {/* ── Description Card ── */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-file-text text-primary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Incident Description</h5>
            </div>
            <div className="card-body p-4">
              <div
                className="p-3 rounded text-dark mb-4"
                style={{ background: '#f8fafc', whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: '0.9rem', borderLeft: '3px solid #e2e8f0' }}
              >
                {ticket.description}
              </div>

              {/* Meta row */}
              <div className="row g-3 text-sm pt-3 border-top">
                <div className="col-6 col-sm-3">
                  <div className="control-panel-label">Category</div>
                  <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>{ticket.category?.name || '—'}</div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="control-panel-label">Department</div>
                  <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>{ticket.department?.name || 'General'}</div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="control-panel-label">SLA Due Date</div>
                  <div className="fw-semibold" style={{ fontSize: '0.875rem', color: overdue ? '#dc2626' : '#15803d' }}>
                    {overdue && <i className="bi bi-exclamation-triangle me-1" />}
                    {formatDate(ticket.due_date)}
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="control-panel-label">Created</div>
                  <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>{formatDateTime(ticket.created_at)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Comments Section ── */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-chat-left-text text-primary" />
                <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>
                  Comments &amp; Updates
                </h5>
                <span className="badge bg-primary bg-opacity-10 text-primary fw-bold">
                  {ticket.comments?.length || 0}
                </span>
              </div>
            </div>

            <div className="card-body p-4">
              {/* Comment thread */}
              {!ticket.comments || ticket.comments.length === 0 ? (
                <div className="text-center text-muted py-4 fst-italic" style={{ fontSize: '0.875rem' }}>
                  <i className="bi bi-chat-square d-block fs-2 mb-2 text-secondary opacity-50" />
                  No comments yet. Add the first update below.
                </div>
              ) : (
                <div className="mb-4">
                  {ticket.comments.map((c, idx) => {
                    const isFirst = idx === 0;
                    const avatarColor = getAvatarColor((c.author?.first_name || '') + (c.author?.last_name || ''));
                    return (
                      <div
                        key={c.id}
                        className={`comment-card p-3 mb-3 ${c.is_internal ? 'internal' : ''}`}
                      >
                        <div className="d-flex gap-3">
                          {/* Avatar */}
                          <div
                            className="comment-avatar"
                            style={{ backgroundColor: avatarColor, minWidth: 36 }}
                          >
                            {getInitials(c.author?.first_name, c.author?.last_name, c.author?.username)}
                          </div>

                          <div className="flex-grow-1 min-w-0">
                            <div className="d-flex align-items-center justify-content-between mb-1 flex-wrap gap-2">
                              <div className="d-flex align-items-center gap-2">
                                <strong className="text-dark" style={{ fontSize: '0.875rem' }}>
                                  {c.author?.first_name} {c.author?.last_name}
                                </strong>
                                <RoleBadge role={c.author?.role} />
                                {c.is_internal && (
                                  <span className="badge bg-warning text-dark" style={{ fontSize: '0.68rem' }}>
                                    <i className="bi bi-eye-slash me-1" />Internal Note
                                  </span>
                                )}
                              </div>
                              <small className="text-muted">{formatDateTime(c.created_at)}</small>
                            </div>
                            <p className="mb-0 text-dark" style={{ fontSize: '0.875rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                              {c.comment}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Reply form */}
              <form onSubmit={handleAddComment} className="border-top pt-4">
                <h6 className="fw-semibold mb-3" style={{ fontSize: '0.875rem' }}>
                  <i className="bi bi-reply me-2 text-primary" />
                  Add Comment or Work Log
                </h6>
                <textarea
                  className="form-control mb-3"
                  rows="4"
                  placeholder="Type your response, diagnostic notes, or work log…"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  required
                  style={{ resize: 'vertical' }}
                />
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  {canManage ? (
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="internalCheck"
                        checked={isInternal}
                        onChange={e => setIsInternal(e.target.checked)}
                      />
                      <label className="form-check-label fw-semibold text-warning" htmlFor="internalCheck" style={{ fontSize: '0.825rem' }}>
                        <i className="bi bi-lock me-1" />Internal IT Note (hidden from requester)
                      </label>
                    </div>
                  ) : <div />}

                  <button
                    type="submit"
                    className="btn btn-primary fw-semibold px-4 btn-sm"
                    disabled={submittingComment || !commentText.trim()}
                  >
                    {submittingComment ? (
                      <><span className="spinner-border spinner-border-sm me-2" />Posting…</>
                    ) : (
                      <><i className="bi bi-send me-2" />Post Comment</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* ── Audit History ── */}
          {ticket.history && ticket.history.length > 0 && (
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
                <i className="bi bi-clock-history text-secondary" />
                <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Audit History Trail</h5>
                <span className="badge bg-secondary bg-opacity-10 text-secondary fw-bold">
                  {ticket.history.length}
                </span>
              </div>
              <div className="card-body p-4">
                <div className="audit-timeline">
                  {ticket.history.map(h => {
                    const meta = getHistoryMeta(h.action);
                    return (
                      <div key={h.id} className="audit-timeline-item">
                        <div
                          className="audit-timeline-icon"
                          style={{ backgroundColor: meta.bg }}
                        >
                          <i className={`bi ${meta.icon} text-white`} style={{ fontSize: '0.65rem' }} />
                        </div>
                        <div className="ps-2">
                          <div className="fw-semibold text-dark" style={{ fontSize: '0.85rem' }}>{meta.title}</div>
                          <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                            by <strong>{h.user?.first_name} {h.user?.last_name}</strong>
                            {h.details && typeof h.details === 'object' && (
                              <> &middot; {Object.entries(h.details).map(([k, v]) => `${k}: ${v}`).join(', ')}</>
                            )}
                          </div>
                          <small className="text-muted font-monospace">{formatDateTime(h.created_at)}</small>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═══════════════════════ RIGHT COLUMN ═══════════════════════ */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: '1.5rem' }}>
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center gap-2">
              <i className="bi bi-sliders text-primary" />
              <h5 className="fw-bold mb-0" style={{ fontSize: '0.975rem' }}>Management &amp; Control</h5>
            </div>
            <div className="card-body p-0">

              {/* ── Status ── */}
              <div className="control-panel-section px-4 pt-4 pb-3">
                <SectionLabel>Current Status</SectionLabel>
                {canManage ? (
                  <div className="position-relative">
                    <select
                      className="form-select fw-semibold"
                      style={{ backgroundColor: ticket.status?.color_code || '#0d6efd', color: '#fff', paddingRight: '2.25rem' }}
                      value={ticket.status?.name || 'OPEN'}
                      onChange={e => handleUpdateStatus(e.target.value)}
                      disabled={statusLoading}
                    >
                      <option value="OPEN" style={{ backgroundColor: '#1d4ed8', color: '#fff' }}>Open</option>
                      <option value="IN_PROGRESS" style={{ backgroundColor: '#d97706', color: '#fff' }}>In Progress</option>
                      <option value="WAITING_USER" style={{ backgroundColor: '#0891b2', color: '#fff' }}>On Hold / Waiting User</option>
                      <option value="RESOLVED" style={{ backgroundColor: '#059669', color: '#fff' }}>Resolved</option>
                      <option value="CLOSED" style={{ backgroundColor: '#374151', color: '#fff' }}>Closed</option>
                      <option value="CANCELLED" style={{ backgroundColor: '#dc2626', color: '#fff' }}>Cancelled</option>
                    </select>
                    {statusLoading && (
                      <div className="position-absolute top-50 end-0 translate-middle-y me-4">
                        <span className="spinner-border spinner-border-sm text-white" />
                      </div>
                    )}
                  </div>
                ) : (
                  <StatusBadge name={ticket.status?.name} color={ticket.status?.color_code} />
                )}
              </div>

              {/* ── Priority ── */}
              <div className="control-panel-section px-4 py-3">
                <SectionLabel>Priority Level</SectionLabel>
                {canManage ? (
                  <div className="position-relative">
                    <select
                      className="form-select"
                      value={ticket.priority?.name?.toUpperCase() || 'MEDIUM'}
                      onChange={e => handleChangePriority(e.target.value)}
                      disabled={priorityLoading}
                    >
                      <option value="LOW">🟢 Low Priority</option>
                      <option value="MEDIUM">🟡 Medium Priority</option>
                      <option value="HIGH">🔴 High Priority</option>
                      <option value="CRITICAL">🚨 Critical — Urgent SLA</option>
                    </select>
                    {priorityLoading && (
                      <div className="position-absolute top-50 end-0 translate-middle-y me-4">
                        <span className="spinner-border spinner-border-sm text-muted" />
                      </div>
                    )}
                  </div>
                ) : (
                  <PriorityBadge name={ticket.priority?.name} color={ticket.priority?.color_code} />
                )}
              </div>

              {/* ── Assign Technician ── */}
              <div className="control-panel-section px-4 py-3">
                <SectionLabel>Assigned Technician</SectionLabel>
                {isManagerOrAdmin ? (
                  <div className="position-relative">
                    <select
                      className="form-select"
                      value={ticket.assigned_technician?.id || ''}
                      onChange={e => handleAssignTechnician(e.target.value)}
                      disabled={assignLoading}
                    >
                      <option value="">— Unassigned —</option>
                      {technicians.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.first_name} {t.last_name} ({t.role_name})
                        </option>
                      ))}
                    </select>
                    {assignLoading && (
                      <div className="position-absolute top-50 end-0 translate-middle-y me-4">
                        <span className="spinner-border spinner-border-sm text-muted" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="d-flex align-items-center gap-2 p-2 rounded bg-light">
                    {ticket.assigned_technician ? (
                      <>
                        <Avatar
                          firstName={ticket.assigned_technician.first_name}
                          lastName={ticket.assigned_technician.last_name}
                          size={32}
                        />
                        <div>
                          <div className="fw-semibold text-success" style={{ fontSize: '0.875rem' }}>
                            {ticket.assigned_technician.first_name} {ticket.assigned_technician.last_name}
                          </div>
                          <small className="text-muted">{ticket.assigned_technician.role_name}</small>
                        </div>
                      </>
                    ) : (
                      <span className="text-muted fst-italic" style={{ fontSize: '0.875rem' }}>Unassigned</span>
                    )}
                  </div>
                )}
              </div>

              {/* ── Requester Info ── */}
              <div className="control-panel-section px-4 py-3">
                <SectionLabel>Requester</SectionLabel>
                <div className="d-flex align-items-center gap-3 p-2 rounded bg-light">
                  <Avatar
                    firstName={ticket.requester?.first_name}
                    lastName={ticket.requester?.last_name}
                    username={ticket.requester?.username}
                    size={40}
                  />
                  <div>
                    <div className="fw-semibold text-dark" style={{ fontSize: '0.875rem' }}>
                      {ticket.requester?.first_name} {ticket.requester?.last_name}
                    </div>
                    <small className="text-muted d-block">{ticket.requester?.email}</small>
                    <RoleBadge role={ticket.requester?.role_name} />
                  </div>
                </div>
              </div>

              {/* ── Linked Asset ── */}
              {ticket.asset && (
                <div className="control-panel-section px-4 py-3">
                  <SectionLabel>Linked Asset</SectionLabel>
                  <div className="p-2 rounded bg-light">
                    <div className="fw-bold text-primary" style={{ fontSize: '0.875rem' }}>
                      <i className="bi bi-laptop me-1" />{ticket.asset.asset_tag}
                    </div>
                    <small className="text-muted">{ticket.asset.name}</small>
                  </div>
                </div>
              )}

              {/* ── SLA Due Date ── */}
              <div className="control-panel-section px-4 py-3">
                <SectionLabel>SLA Resolution Due</SectionLabel>
                <div className={overdue ? 'text-danger fw-semibold' : 'text-dark'} style={{ fontSize: '0.875rem' }}>
                  {overdue && <i className="bi bi-exclamation-triangle me-1" />}
                  {formatDateTime(ticket.due_date)}
                  {overdue && <div><small className="badge-sla-overdue mt-1 d-inline-block">Overdue</small></div>}
                </div>
              </div>

              {/* ── Ticket Timestamps ── */}
              <div className="control-panel-section px-4 py-3">
                <SectionLabel>Timeline</SectionLabel>
                <div style={{ fontSize: '0.8rem' }}>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted">Created</span>
                    <span className="text-dark fw-semibold">{formatDate(ticket.created_at)}</span>
                  </div>
                  {ticket.resolved_at && (
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">Resolved</span>
                      <span className="text-success fw-semibold">{formatDate(ticket.resolved_at)}</span>
                    </div>
                  )}
                  {ticket.closed_at && (
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Closed</span>
                      <span className="text-dark fw-semibold">{formatDate(ticket.closed_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Admin Delete ── */}
              {isManagerOrAdmin && (
                <div className="px-4 py-3">
                  <button
                    className="btn btn-outline-danger btn-sm w-100"
                    onClick={handleDelete}
                  >
                    <i className="bi bi-trash me-1" />Delete Ticket Record
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetailsPage;
