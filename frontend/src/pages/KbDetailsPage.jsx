// frontend/src/pages/KbDetailsPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

const KbDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [categories, setCategories] = useState([]);

  const canManage = ['ADMIN', 'IT_MANAGER', 'TECHNICIAN'].includes(user?.role_name);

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

  const fetchArticle = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/api/kb/${id}`);
      if (res.data.success && res.data.data) {
        setArticle(res.data.data);
        setEditTitle(res.data.data.title);
        setEditContent(res.data.data.content);
        setEditCategoryId(res.data.data.category_id || '');
      } else {
        setError('Article not found.');
      }

      // Also fetch categories for the edit dropdown
      if (canManage) {
        const catRes = await api.get('/api/kb');
        if (catRes.data.success && catRes.data.data.categories) {
          setCategories(catRes.data.data.categories);
        }
      }
    } catch (err) {
      console.warn('Backend API connection check fallback for KB Details. Loading offline seed article.');
      const fallbackArt = DEFAULT_ARTICLES.find(a => String(a.id) === String(id)) || DEFAULT_ARTICLES[0];
      if (fallbackArt) {
        setArticle(fallbackArt);
        setEditTitle(fallbackArt.title);
        setEditContent(fallbackArt.content);
        setEditCategoryId(fallbackArt.category_id);
      } else {
        setError('Failed to fetch article details.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticle();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this Knowledge Base article?')) return;
    try {
      const res = await api.delete(`/api/kb/${id}`);
      if (res.data.success) {
        navigate('/kb');
      }
    } catch (err) {
      setError('Failed to delete article.');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) return;
    setEditLoading(true);
    setError('');
    try {
      const res = await api.put(`/api/kb/${id}`, {
        title: editTitle.trim(),
        content: editContent.trim(),
        category_id: parseInt(editCategoryId) || 1
      });
      if (res.data.success) {
        setSuccessMsg('Article updated successfully!');
        setShowEditModal(false);
        fetchArticle();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update article.');
    } finally {
      setEditLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status"></div>
        <div className="mt-2 text-muted">Loading article guide...</div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="alert alert-danger text-center my-5">
        Knowledge Base article not found. <button className="btn btn-sm btn-link" onClick={() => navigate('/kb')}>Back to Knowledge Base</button>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 850 }}>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate('/kb')}>
          <i className="bi bi-arrow-left me-1"></i> Back to Knowledge Base
        </button>

        {canManage && (
          <div className="d-flex gap-2">
            <button className="btn btn-outline-primary btn-sm" onClick={() => setShowEditModal(true)}>
              <i className="bi bi-pencil me-1"></i> Edit
            </button>
            <button className="btn btn-outline-danger btn-sm" onClick={handleDelete}>
              <i className="bi bi-trash me-1"></i> Delete
            </button>
          </div>
        )}
      </div>

      {successMsg && <div className="alert alert-success py-2 mb-3">{successMsg}</div>}
      {error && <div className="alert alert-danger py-2 mb-3">{error}</div>}

      <div className="card border-0 shadow-sm p-4 p-md-5 mb-4">
        <div className="mb-3">
          <span className="badge bg-light text-primary border me-2">{article.category_name || 'Guide'}</span>
          <span className="text-muted small"><i className="bi bi-calendar3 me-1"></i>Published: {article.created_at}</span>
        </div>

        <h2 className="fw-bold text-dark mb-4">{article.title}</h2>

        <div className="p-3 bg-light rounded mb-4 d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-person-check fs-4 text-primary"></i>
            <div>
              <div className="fw-bold small">{article.author_name || 'IT Support Desk'}</div>
              <small className="text-muted">Verified Technical Solution</small>
            </div>
          </div>
          <span className="badge bg-secondary">Official Article</span>
        </div>

        <div className="lh-lg text-dark fs-6" style={{ whiteSpace: 'pre-wrap' }}>
          {article.content}
        </div>
      </div>

      {/* Edit Article Modal */}
      {showEditModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-primary text-white border-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-pencil-square me-2" />Edit Knowledge Base Article
                </h5>
                <button className="btn-close btn-close-white" onClick={() => setShowEditModal(false)} />
              </div>
              <form onSubmit={handleEdit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Article Title <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      required
                      maxLength={200}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-semibold">Category <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      value={editCategoryId}
                      onChange={e => setEditCategoryId(e.target.value)}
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
                    <label className="form-label fw-semibold">Article Content <span className="text-danger">*</span></label>
                    <textarea
                      className="form-control"
                      rows="12"
                      value={editContent}
                      onChange={e => setEditContent(e.target.value)}
                      required
                      style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.7 }}
                    />
                  </div>
                </div>
                <div className="modal-footer bg-light">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary fw-semibold px-4" disabled={editLoading || !editTitle.trim() || !editContent.trim()}>
                    {editLoading ? (
                      <><span className="spinner-border spinner-border-sm me-2" />Saving…</>
                    ) : (
                      <><i className="bi bi-save me-2" />Save Changes</>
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

export default KbDetailsPage;

