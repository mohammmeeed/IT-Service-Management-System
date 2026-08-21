// frontend/src/pages/CreateAssetPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { assetService } from '../services/assetService';

/* ── Status options ── */
const STATUS_OPTIONS = [
  { value: 'AVAILABLE',    label: '🟢 Available (In Stock)' },
  { value: 'ASSIGNED',     label: '🔵 Assigned (Checked Out)' },
  { value: 'MAINTENANCE',  label: '🟡 Maintenance (Under Repair)' },
  { value: 'RETIRED',      label: '⚫ Retired' },
  { value: 'LOST',         label: '🔴 Lost' },
];

/* ── Section card wrapper ── */
const Section = ({ icon, title, color = 'text-primary', children }) => (
  <div className="card border-0 shadow-sm mb-4">
    <div className="card-header bg-white border-bottom py-3">
      <h6 className="fw-bold mb-0 text-dark">
        <i className={`bi ${icon} ${color} me-2`} />{title}
      </h6>
    </div>
    <div className="card-body p-4">{children}</div>
  </div>
);

/* ══════════════════════════════════════════════════════════════════ */
const CreateAssetPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    brand: '',
    model: '',
    serial_number: '',
    purchase_date: '',
    purchase_cost: '',
    warranty_expiration: '',
    status: 'AVAILABLE',
    location: '',
    notes: ''
  });

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    assetService.getCategories().then(res => {
      if (res.success && res.data?.categories) {
        setCategories(res.data.categories);
        if (res.data.categories.length > 0) {
          setFormData(f => ({ ...f, category_id: String(res.data.categories[0].id) }));
        }
      }
    }).catch(() => {}).finally(() => setMetaLoading(false));
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Asset name is required.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...formData,
        category_id: parseInt(formData.category_id) || 1,
        purchase_cost: formData.purchase_cost ? parseFloat(formData.purchase_cost) : null
      };
      const res = await assetService.createAsset(payload);
      if (res.success && res.data) {
        navigate(`/assets/${res.data.id}`, {
          state: { successMsg: `Asset ${res.data.asset_tag} registered successfully!` }
        });
      } else {
        setError(res.message || 'Failed to register IT asset.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error creating asset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header d-flex align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-plus-circle text-primary me-2" />Register New IT Asset
          </h1>
          <p className="page-subtitle">Add a hardware item to the ITAM inventory catalog.</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate('/assets')}>
          <i className="bi bi-arrow-left me-1" />Back to Assets
        </button>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible py-2 mb-4 fade-in">
          <i className="bi bi-exclamation-circle me-2" />{error}
          <button className="btn-close" onClick={() => setError('')} />
        </div>
      )}

      <div className="row justify-content-center">
        <div className="col-12 col-xl-10">
          <form onSubmit={handleSubmit}>

            {/* ── Identity ── */}
            <Section icon="bi-tag" title="Asset Identity">
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Asset Name / Title <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    name="name"
                    className="form-control form-control-lg"
                    placeholder="e.g. MacBook Pro 16-inch M3 Max"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    maxLength={150}
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Category <span className="text-danger">*</span></label>
                  {metaLoading ? (
                    <div className="skeleton" style={{ height: 42 }} />
                  ) : (
                    <select name="category_id" className="form-select" value={formData.category_id} onChange={handleChange} required>
                      {categories.length > 0 ? (
                        categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)
                      ) : (
                        <>
                          <option value="1">Laptops &amp; Workstations</option>
                          <option value="2">Monitors &amp; Displays</option>
                          <option value="3">Enterprise Servers</option>
                          <option value="4">Network Hardware</option>
                          <option value="5">Printers &amp; Scanners</option>
                        </>
                      )}
                    </select>
                  )}
                </div>

                <div className="col-md-6">
                  <label className="form-label">Initial Status</label>
                  <select name="status" className="form-select" value={formData.status} onChange={handleChange}>
                    {STATUS_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </Section>

            {/* ── Hardware Specs ── */}
            <Section icon="bi-cpu" title="Hardware Specification" color="text-warning">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Brand / Manufacturer</label>
                  <input
                    type="text"
                    name="brand"
                    className="form-control"
                    placeholder="Apple, Dell, HP, Cisco…"
                    value={formData.brand}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Model Number</label>
                  <input
                    type="text"
                    name="model"
                    className="form-control"
                    placeholder="MNW93LL/A, OptiPlex 7090…"
                    value={formData.model}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Serial Number</label>
                  <input
                    type="text"
                    name="serial_number"
                    className="form-control font-monospace"
                    placeholder="C02G1234MD6R"
                    value={formData.serial_number}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Physical Location</label>
                  <input
                    type="text"
                    name="location"
                    className="form-control"
                    placeholder="Main Storage – Shelf 3, Floor 2 Office…"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </Section>

            {/* ── Financial & Warranty ── */}
            <Section icon="bi-shield-check" title="Financial &amp; Warranty" color="text-success">
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">Purchase Date</label>
                  <input type="date" name="purchase_date" className="form-control" value={formData.purchase_date} onChange={handleChange} />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Purchase Cost ($)</label>
                  <div className="input-group">
                    <span className="input-group-text">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="purchase_cost"
                      className="form-control"
                      placeholder="2499.00"
                      value={formData.purchase_cost}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Warranty Expiration</label>
                  <input type="date" name="warranty_expiration" className="form-control" value={formData.warranty_expiration} onChange={handleChange} />
                </div>
              </div>
            </Section>

            {/* ── Notes ── */}
            <Section icon="bi-journal-text" title="Additional Notes" color="text-secondary">
              <textarea
                name="notes"
                className="form-control"
                rows="4"
                placeholder="Asset condition, specs (RAM/Storage/CPU), license keys, included accessories…"
                value={formData.notes}
                onChange={handleChange}
                style={{ resize: 'vertical' }}
              />
            </Section>

            {/* ── Actions ── */}
            <div className="d-flex justify-content-end gap-3 mb-4">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={() => navigate('/assets')} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary fw-semibold px-5" disabled={loading || !formData.name.trim()}>
                {loading ? (
                  <><span className="spinner-border spinner-border-sm me-2" />Saving…</>
                ) : (
                  <><i className="bi bi-check-circle me-2" />Save Asset Record</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateAssetPage;
