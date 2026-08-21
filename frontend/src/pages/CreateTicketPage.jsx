// frontend/src/pages/CreateTicketPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ticketService } from '../services/ticketService';
import { assetService } from '../services/assetService';

/* ─── Priority display config ──────────────────────────────────── */
const PRIORITY_COLORS = {
  1: { bg: '#dcfce7', border: '#86efac', text: '#15803d', icon: 'bi-arrow-down-circle' },
  2: { bg: '#fef9c3', border: '#fde047', text: '#854d0e', icon: 'bi-dash-circle' },
  3: { bg: '#fee2e2', border: '#fca5a5', text: '#991b1b', icon: 'bi-arrow-up-circle' },
  4: { bg: '#dc2626', border: '#b91c1c', text: '#fff',   icon: 'bi-exclamation-octagon-fill' }
};

/* ══════════════════════════════════════════════════════════════════ */
const CreateTicketPage = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priorityId, setPriorityId] = useState('2');
  const [assetId, setAssetId] = useState('');

  const [assets, setAssets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [priorities, setPriorities] = useState([]);

  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(true);
  const [error, setError] = useState('');

  const MAX_DESC = 2000;

  /* ── Fetch meta ── */
  useEffect(() => {
    const load = async () => {
      setMetaLoading(true);
      try {
        const meta = await ticketService.getMeta();
        if (meta.success) {
          const cats = meta.data?.categories || [];
          const pris = meta.data?.priorities || [];
          setCategories(cats);
          setPriorities(pris);
          if (cats.length > 0) setCategoryId(String(cats[0].id));
        }
      } catch { /* use inline defaults */ }

      try {
        const res = await assetService.getAssets({ limit: 100 });
        if (res.success) setAssets(res.data || []);
      } catch { /* no assets */ }

      setMetaLoading(false);
    };

    load();
  }, []);

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await ticketService.createTicket({
        title: title.trim(),
        description: description.trim(),
        category_id: parseInt(categoryId) || 1,
        priority_id: parseInt(priorityId),
        asset_id: assetId ? parseInt(assetId) : null
      });

      if (res.success && res.data) {
        navigate(`/tickets/${res.data.id}`, {
          state: { successMsg: `Ticket ${res.data.ticket_number} created successfully!` }
        });
      } else {
        setError(res.message || 'Failed to submit ticket.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectedPriority = priorities.find(p => String(p.id) === String(priorityId));

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header d-flex align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-plus-circle text-primary me-2" />
            New Support Ticket
          </h1>
          <p className="page-subtitle">
            Submit an incident report or IT service request to the Help Desk team.
          </p>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate('/tickets')}>
          <i className="bi bi-arrow-left me-1" />Back to Tickets
        </button>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible py-2 mb-4 fade-in" role="alert">
          <i className="bi bi-exclamation-circle me-2" />{error}
          <button className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div className="row justify-content-center">
        <div className="col-12 col-lg-9 col-xl-8">
          <form onSubmit={handleSubmit}>

            {/* ── Incident Title ── */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white border-bottom py-3">
                <h6 className="fw-bold mb-0 text-dark">
                  <i className="bi bi-card-heading text-primary me-2" />
                  Incident Summary
                </h6>
              </div>
              <div className="card-body p-4">
                <label className="form-label">
                  Incident Title <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control form-control-lg"
                  placeholder="e.g. Cannot connect to Corporate VPN from home office"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  maxLength={200}
                  required
                />
                <div className="d-flex justify-content-end mt-1">
                  <small className="text-muted">{title.length}/200</small>
                </div>
              </div>
            </div>

            {/* ── Classification ── */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white border-bottom py-3">
                <h6 className="fw-bold mb-0 text-dark">
                  <i className="bi bi-tags text-warning me-2" />
                  Classification
                </h6>
              </div>
              <div className="card-body p-4">
                <div className="row g-4">
                  {/* Category */}
                  <div className="col-md-6">
                    <label className="form-label">
                      Category <span className="text-danger">*</span>
                    </label>
                    {metaLoading ? (
                      <div className="skeleton" style={{ height: 42 }} />
                    ) : (
                      <select
                        className="form-select"
                        value={categoryId}
                        onChange={e => setCategoryId(e.target.value)}
                        required
                      >
                        {categories.length > 0 ? (
                          categories.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))
                        ) : (
                          <>
                            <option value="1">Hardware Issue</option>
                            <option value="2">Software &amp; Application</option>
                            <option value="3">Network &amp; Wi-Fi</option>
                            <option value="4">Account &amp; Access</option>
                            <option value="5">Email &amp; Communication</option>
                            <option value="6">Printers &amp; Scanners</option>
                          </>
                        )}
                      </select>
                    )}
                  </div>

                  {/* Linked Asset */}
                  <div className="col-md-6">
                    <label className="form-label">
                      Associated IT Asset
                      <span className="text-muted fw-normal ms-1">(optional)</span>
                    </label>
                    <select
                      className="form-select"
                      value={assetId}
                      onChange={e => setAssetId(e.target.value)}
                    >
                      <option value="">— None / General Issue —</option>
                      {assets.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.asset_tag} · {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Priority Selector */}
                <div className="mt-4">
                  <label className="form-label">
                    Priority Level <span className="text-danger">*</span>
                    <span className="text-muted fw-normal ms-2" style={{ fontSize: '0.8rem' }}>
                      — sets SLA resolution clock
                    </span>
                  </label>

                  {metaLoading ? (
                    <div className="row g-2">
                      {[1,2,3,4].map(i => <div key={i} className="col-6 col-md-3"><div className="skeleton" style={{ height: 90 }} /></div>)}
                    </div>
                  ) : (
                    <div className="row g-2">
                      {priorities.length > 0 ? priorities.map(p => {
                        const conf = PRIORITY_COLORS[p.id] || PRIORITY_COLORS[2];
                        const isSelected = String(priorityId) === String(p.id);
                        return (
                          <div key={p.id} className="col-6 col-md-3">
                            <div
                              className={`priority-card-selector ${isSelected ? 'selected' : ''}`}
                              style={isSelected ? {
                                borderColor: p.color_code || conf.border,
                                backgroundColor: conf.bg
                              } : {}}
                              onClick={() => setPriorityId(String(p.id))}
                            >
                              <i
                                className={`bi ${conf.icon} fs-4 mb-1 d-block`}
                                style={{ color: isSelected ? conf.text : '#94a3b8' }}
                              />
                              <div
                                className="fw-bold"
                                style={{ fontSize: '0.875rem', color: isSelected ? conf.text : '#475569' }}
                              >
                                {p.name}
                              </div>
                              {p.sla_resolve_hours && (
                                <small style={{ color: isSelected ? conf.text : '#94a3b8', opacity: isSelected ? 0.85 : 1 }}>
                                  {p.sla_resolve_hours}h SLA
                                </small>
                              )}
                            </div>
                          </div>
                        );
                      }) : (
                        // Fallback inline priority cards
                        [
                          { id: '1', name: 'Low',      sla: '120h', conf: PRIORITY_COLORS[1] },
                          { id: '2', name: 'Medium',   sla: '48h',  conf: PRIORITY_COLORS[2] },
                          { id: '3', name: 'High',     sla: '12h',  conf: PRIORITY_COLORS[3] },
                          { id: '4', name: 'Critical', sla: '4h',   conf: PRIORITY_COLORS[4] }
                        ].map(p => {
                          const isSelected = priorityId === p.id;
                          return (
                            <div key={p.id} className="col-6 col-md-3">
                              <div
                                className={`priority-card-selector ${isSelected ? 'selected' : ''}`}
                                style={isSelected ? {
                                  borderColor: p.conf.border,
                                  backgroundColor: p.conf.bg
                                } : {}}
                                onClick={() => setPriorityId(p.id)}
                              >
                                <i className={`bi ${p.conf.icon} fs-4 mb-1 d-block`} style={{ color: isSelected ? p.conf.text : '#94a3b8' }} />
                                <div className="fw-bold" style={{ fontSize: '0.875rem', color: isSelected ? p.conf.text : '#475569' }}>{p.name}</div>
                                <small style={{ color: isSelected ? p.conf.text : '#94a3b8' }}>{p.sla} SLA</small>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── Description ── */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-white border-bottom py-3">
                <h6 className="fw-bold mb-0 text-dark">
                  <i className="bi bi-file-text text-success me-2" />
                  Incident Description
                </h6>
              </div>
              <div className="card-body p-4">
                <label className="form-label">
                  Detailed Description <span className="text-danger">*</span>
                </label>
                <textarea
                  className="form-control"
                  rows="7"
                  placeholder="Describe the issue in detail:&#10;• Error messages or codes&#10;• Steps to reproduce&#10;• When did it start?&#10;• Affected users or systems&#10;• What you've already tried"
                  value={description}
                  onChange={e => setDescription(e.target.value.slice(0, MAX_DESC))}
                  required
                  style={{ resize: 'vertical', lineHeight: 1.7 }}
                />
                <div className="d-flex justify-content-between mt-1">
                  <small className="text-muted">Be as detailed as possible to speed up resolution.</small>
                  <small className={description.length > MAX_DESC * 0.9 ? 'text-warning fw-semibold' : 'text-muted'}>
                    {description.length}/{MAX_DESC}
                  </small>
                </div>
              </div>
            </div>

            {/* ── Actions ── */}
            <div className="d-flex justify-content-end gap-3">
              <button
                type="button"
                className="btn btn-outline-secondary px-4"
                onClick={() => navigate('/tickets')}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary fw-semibold px-5"
                disabled={loading || !title.trim() || !description.trim()}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <i className="bi bi-send me-2" />
                    Submit Ticket
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateTicketPage;
