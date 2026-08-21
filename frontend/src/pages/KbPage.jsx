// frontend/src/pages/KbPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

/* ─── Debounce ─────────────────────────────────────────────────── */
function useDebounce(value, delay = 400) {
  const [deb, setDeb] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDeb(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return deb;
}

/* ─── Category icon mapping ────────────────────────────────────── */
const CATEGORY_ICONS = {
  'Network & Connectivity': 'bi-wifi',
  'Operating Systems & Windows': 'bi-windows',
  'Hardware & Printers': 'bi-printer',
  'Software & Security': 'bi-shield-lock',
  'Email & Communication': 'bi-envelope',
  'Account & Access': 'bi-key',
  'VPN & Remote': 'bi-globe',
};
const CATEGORY_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#06b6d4', '#ec4899', '#ef4444', '#6366f1'];
const getCatIcon = (name) => CATEGORY_ICONS[name] || 'bi-journal-text';
const getCatColor = (idx) => CATEGORY_COLORS[idx % CATEGORY_COLORS.length];

const formatDate = (d) => {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return d; }
};

/* ══════════════════════════════════════════════════════════════════ */
const KbPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const canManage = ['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(user?.role_name);

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);

  /* Create Modal */
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newContent, setNewContent] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  const DEFAULT_CATEGORIES = [
    { id: 1, name: 'Network & Connectivity', article_count: 2 },
    { id: 2, name: 'Operating Systems & Windows', article_count: 1 },
    { id: 3, name: 'Hardware & Printers', article_count: 1 },
    { id: 4, name: 'Software & Security', article_count: 1 },
    { id: 5, name: 'Email & Communication', article_count: 1 },
    { id: 6, name: 'Account & Access', article_count: 1 }
  ];

  const DEFAULT_ARTICLES = [
    {
      id: 1,
      category_id: 1,
      category_name: 'Network & Connectivity',
      title: 'How to Connect to Corporate VPN via GlobalProtect',
      content: '## Problem\nRemote employees cannot access internal Intranet, shared network drives, or staging environments without VPN.\n\n## Solution\n1. Launch **GlobalProtect Agent** from system tray.\n2. Enter Portal Address: `vpn.company.com`\n3. Click **Connect** and authenticate with your corporate SSO email and password.\n4. Approve the Duo MFA push notification on your mobile device.\n\n## Notes\nIf Error 433 (Timeout) occurs, ensure your computer clock is synchronized with internet time.',
      views_count: 142,
      author_name: 'Sarah Connor',
      created_at: '2026-08-14'
    },
    {
      id: 2,
      category_id: 6,
      category_name: 'Account & Access',
      title: 'Corporate Password Policy & Self-Service Reset Guide',
      content: '## Policy Overview\n- Minimum 12 characters length\n- Must contain uppercase, lowercase, numeric, and special symbols (!@#$%)\n- History retention prevents reusing last 5 passwords.\n- Passwords expire every 90 days.\n\n## Self-Service Reset\n1. Visit the self-service portal at `https://reset.company.com`.\n2. Enter your username and verify with secondary MFA email or SMS.\n3. Enter your new password and confirm.',
      views_count: 289,
      author_name: 'Marcus Vance',
      created_at: '2026-08-10'
    },
    {
      id: 3,
      category_id: 1,
      category_name: 'Network & Connectivity',
      title: 'Wi-Fi Troubleshooting: Connecting to Corporate-Secure (WPA3-Enterprise)',
      content: '## Problem\nDevice fails to obtain IP address on `Corp-Secure` SSID or repeatedly prompts for credentials.\n\n## Resolution\n1. Forget the network `Corp-Secure` in Windows Settings > Network & Internet > Wi-Fi > Manage known networks.\n2. Reconnect to `Corp-Secure`.\n3. When prompted, select EAP Method: **PEAP** and Phase 2: **MSCHAPv2**.\n4. Enter username formatted as `DOMAIN\\username`.\n5. Trust the corporate root certificate if prompted.',
      views_count: 178,
      author_name: 'John Doe',
      created_at: '2026-08-12'
    },
    {
      id: 4,
      category_id: 3,
      category_name: 'Hardware & Printers',
      title: 'Network Printer Configuration & Paper Jam Clearing (HP LaserJet Enterprise)',
      content: '## Adding the Floor Printer\n1. Open **Printers & Scanners** in Windows Settings.\n2. Click **Add device** > **The printer that I want isn\'t listed**.\n3. Select **Add a printer using TCP/IP address**.\n4. Enter Printer IP: `192.168.1.150` (Floor 2 HP M507).\n5. Windows will automatically download the HP Universal Print Driver.\n\n## Paper Jam Procedure\n1. Open Front Cover A.\n2. Slowly pull paper in the direction of the paper path to avoid tearing.\n3. Check Tray 2 pickup rollers and close cover firmly.',
      views_count: 95,
      author_name: 'John Doe',
      created_at: '2026-08-13'
    },
    {
      id: 5,
      category_id: 2,
      category_name: 'Operating Systems & Windows',
      title: 'Windows 11 Troubleshooting: Resolving Blue Screen of Death (BSOD) & Startup Crashes',
      content: '## Problem\nWindows 11 crashes with Stop Code `CRITICAL_PROCESS_DIED` or `DPC_WATCHDOG_VIOLATION`.\n\n## Step-by-Step Resolution\n1. Boot into **Safe Mode with Networking** (Hold Shift while clicking Restart).\n2. Open Command Prompt as Administrator:\n   `sfc /scannow`\n   `DISM /Online /Cleanup-Image /RestoreHealth`\n3. Update graphics and chipset drivers via Dell Command | Update or Lenovo Vantage.\n4. Review Event Viewer logs under `System` for kernel driver errors.',
      views_count: 210,
      author_name: 'Sarah Connor',
      created_at: '2026-08-15'
    },
    {
      id: 6,
      category_id: 5,
      category_name: 'Email & Communication',
      title: 'Outlook 365 Email Configuration & Shared Mailbox Setup',
      content: '## Adding Microsoft 365 Exchange Account\n1. Open Outlook > File > Add Account.\n2. Enter corporate email address and click Connect.\n3. Authenticate via Azure AD MFA prompt.\n\n## Opening Shared Mailbox\n1. File > Account Settings > Account Settings.\n2. Select your account > Change > More Settings > Advanced tab.\n3. Click **Add** under *Open these additional mailboxes* and type `support@company.com`.',
      views_count: 164,
      author_name: 'Marcus Vance',
      created_at: '2026-08-08'
    }
  ];

  const fetchKb = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/kb', {
        params: {
          search: debouncedSearch || undefined,
          category_id: selectedCategory || undefined
        }
      });
      if (res.data.success && res.data.data) {
        setArticles(res.data.data.articles || []);
        setCategories(res.data.data.categories || []);
      }
    } catch (err) {
      console.warn('Backend API connection check fallback for KB. Loading offline seed data.');
      // Filter default articles by search and category
      let filtered = [...DEFAULT_ARTICLES];
      if (selectedCategory) {
        filtered = filtered.filter(a => String(a.category_id) === String(selectedCategory));
      }
      if (debouncedSearch) {
        const q = debouncedSearch.toLowerCase();
        filtered = filtered.filter(a => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
      }
      setArticles(filtered);
      setCategories(DEFAULT_CATEGORIES);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, selectedCategory]);

  useEffect(() => { fetchKb(); }, [fetchKb]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setCreateLoading(true);
    setError('');
    try {
      const res = await api.post('/api/kb', {
        title: newTitle.trim(),
        category_id: parseInt(newCategoryId) || 1,
        content: newContent.trim()
      });
      if (res.data.success) {
        setSuccessMsg('Article published successfully!');
        setShowCreateModal(false);
        setNewTitle(''); setNewContent(''); setNewCategoryId('');
        fetchKb();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish article.');
    } finally {
      setCreateLoading(false);
    }
  };

  const clearFilters = () => { setSearchInput(''); setSelectedCategory(''); };
  const hasFilters = searchInput || selectedCategory;

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header d-flex flex-wrap align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-book text-primary me-2" />
            IT Knowledge Base
          </h1>
          <p className="page-subtitle">
            Troubleshooting guides, FAQs, network setups, and configuration manuals.
          </p>
        </div>
        {canManage && (
          <button className="btn btn-primary fw-semibold px-4 mt-1" onClick={() => setShowCreateModal(true)}>
            <i className="bi bi-plus-circle me-2" />Publish Article
          </button>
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

      {/* ── Category Pills ── */}
      {!loading && categories.length > 0 && (
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button
            className={`btn btn-sm rounded-pill px-3 ${!selectedCategory ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setSelectedCategory('')}
          >
            <i className="bi bi-grid me-1" />All
          </button>
          {categories.map((c, idx) => (
            <button
              key={c.id}
              className={`btn btn-sm rounded-pill px-3 ${String(selectedCategory) === String(c.id) ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setSelectedCategory(String(selectedCategory) === String(c.id) ? '' : String(c.id))}
            >
              <i className={`bi ${getCatIcon(c.name)} me-1`} />
              {c.name}
              {c.article_count != null && (
                <span className="badge bg-white bg-opacity-25 text-dark ms-1" style={{ fontSize: '0.65rem' }}>
                  {c.article_count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── Search Bar ── */}
      <div className="filter-bar d-flex flex-wrap gap-3 align-items-end mb-4">
        <div className="flex-grow-1" style={{ minWidth: 250 }}>
          <div className="input-group input-group-lg">
            <span className="input-group-text bg-white border-end-0">
              <i className="bi bi-search text-muted" />
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="Search solutions: VPN, Wi-Fi, Printer, Password Reset…"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              style={{ fontSize: '0.95rem' }}
            />
            {searchInput && (
              <button className="btn btn-outline-secondary" onClick={() => setSearchInput('')}>
                <i className="bi bi-x" />
              </button>
            )}
          </div>
        </div>
        {hasFilters && (
          <button className="btn btn-outline-danger btn-sm" onClick={clearFilters}>
            <i className="bi bi-x-circle me-1" />Clear
          </button>
        )}
      </div>

      {/* ── Articles Grid ── */}
      {loading ? (
        <div className="row g-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="col-12 col-md-6 col-xl-4">
              <div className="card border-0 shadow-sm p-4 h-100">
                <div className="skeleton mb-3" style={{ height: 20, width: '40%' }} />
                <div className="skeleton mb-2" style={{ height: 24, width: '80%' }} />
                <div className="skeleton mb-2" style={{ height: 14 }} />
                <div className="skeleton" style={{ height: 14, width: '60%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="empty-state">
          <i className="bi bi-book empty-state-icon" />
          <div className="empty-state-title">No articles found</div>
          <div className="empty-state-subtitle mb-3">
            {hasFilters ? 'Try adjusting your search or filters.' : 'Publish the first IT knowledge article.'}
          </div>
          {hasFilters ? (
            <button className="btn btn-outline-secondary btn-sm" onClick={clearFilters}>
              <i className="bi bi-x-circle me-1" />Clear Filters
            </button>
          ) : canManage ? (
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
              <i className="bi bi-plus-circle me-1" />Publish Article
            </button>
          ) : null}
        </div>
      ) : (
        <div className="row g-3 mb-4">
          {articles.map((art, idx) => {
            const catName = art.category_name || art.category?.name || 'General';
            const catIdx = categories.findIndex(c => c.name === catName);
            const color = getCatColor(catIdx >= 0 ? catIdx : idx);

            return (
              <div key={art.id} className="col-12 col-md-6 col-xl-4">
                <div
                  className="card border-0 shadow-sm h-100 p-0 overflow-hidden"
                  style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
                  onClick={() => navigate(`/kb/${art.id}`)}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = ''; }}
                >
                  {/* Color accent bar */}
                  <div style={{ height: 4, background: color }} />

                  <div className="p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span
                        className="badge rounded-pill"
                        style={{ backgroundColor: `${color}15`, color, border: `1px solid ${color}30`, fontSize: '0.72rem', fontWeight: 600 }}
                      >
                        <i className={`bi ${getCatIcon(catName)} me-1`} />
                        {catName}
                      </span>
                      <small className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.72rem' }}>
                        <i className="bi bi-eye" />{art.views_count || 0}
                      </small>
                    </div>

                    <h5 className="fw-bold text-dark mb-2" style={{ fontSize: '1rem', lineHeight: 1.4 }}>
                      {art.title}
                    </h5>

                    <p
                      className="text-muted small mb-0"
                      style={{
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        lineHeight: 1.6
                      }}
                    >
                      {art.content}
                    </p>

                    <div className="mt-3 pt-3 border-top d-flex justify-content-between align-items-center">
                      <div className="d-flex align-items-center gap-2">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center"
                          style={{ width: 28, height: 28, backgroundColor: `${color}20`, color, fontSize: '0.7rem', fontWeight: 700 }}
                        >
                          {(art.author_name || 'IT')[0]}
                        </div>
                        <div style={{ fontSize: '0.78rem' }}>
                          <span className="fw-semibold text-dark">{art.author_name || 'IT Desk'}</span>
                          <span className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                            {formatDate(art.created_at)}
                          </span>
                        </div>
                      </div>
                      <span className="text-primary fw-semibold" style={{ fontSize: '0.8rem' }}>
                        Read <i className="bi bi-arrow-right ms-1" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══════ Create Article Modal ═══════ */}
      {showCreateModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-primary text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-journal-plus me-2" />Publish Knowledge Base Article
                </h5>
                <button className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)} />
              </div>
              <form onSubmit={handleCreate}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Article Title <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      placeholder="e.g. How to Configure Corporate VPN (GlobalProtect)"
                      value={newTitle}
                      onChange={e => setNewTitle(e.target.value)}
                      required
                      maxLength={200}
                    />
                    <div className="text-end"><small className="text-muted">{newTitle.length}/200</small></div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Category <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select"
                      value={newCategoryId}
                      onChange={e => setNewCategoryId(e.target.value)}
                      required
                    >
                      <option value="">— Select Category —</option>
                      {categories.length > 0 ? categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      )) : (
                        <>
                          <option value="1">Network &amp; Connectivity</option>
                          <option value="2">Operating Systems &amp; Windows</option>
                          <option value="3">Hardware &amp; Printers</option>
                          <option value="4">Software &amp; Security</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="mb-1">
                    <label className="form-label fw-semibold">
                      Article Content <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      rows="12"
                      placeholder={"## Problem\nDescribe the issue users face.\n\n## Solution\nStep-by-step resolution:\n1. Open Settings…\n2. Navigate to…\n3. Apply the fix…\n\n## Notes\nAdditional context or screenshots."}
                      value={newContent}
                      onChange={e => setNewContent(e.target.value)}
                      required
                      style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.7 }}
                    />
                    <div className="text-end"><small className="text-muted">{newContent.length} chars</small></div>
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary fw-semibold px-4" disabled={createLoading || !newTitle.trim() || !newContent.trim()}>
                    {createLoading ? (
                      <><span className="spinner-border spinner-border-sm me-2" />Publishing…</>
                    ) : (
                      <><i className="bi bi-send me-2" />Publish Article</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KbPage;
