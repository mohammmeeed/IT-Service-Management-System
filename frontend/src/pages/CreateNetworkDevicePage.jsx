// frontend/src/pages/CreateNetworkDevicePage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { networkService } from '../services/networkService';

/* ─── Device type options ──────────────────────────────────────── */
const DEVICE_TYPES = [
  { value: 'ROUTER',       label: 'Router',        icon: 'bi-router'        },
  { value: 'SWITCH',       label: 'Switch',         icon: 'bi-diagram-3'     },
  { value: 'FIREWALL',     label: 'Firewall',       icon: 'bi-shield-lock'   },
  { value: 'ACCESS_POINT', label: 'Access Point',   icon: 'bi-wifi'          },
  { value: 'SERVER',       label: 'Server',         icon: 'bi-server'        },
  { value: 'PC',           label: 'Workstation/PC', icon: 'bi-pc-display'    },
  { value: 'NAS',          label: 'NAS Storage',    icon: 'bi-hdd-network'   },
  { value: 'PRINTER',      label: 'Network Printer',icon: 'bi-printer'       },
];

/* ─── Section card ─────────────────────────────────────────────── */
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
const CreateNetworkDevicePage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    hostname: '',
    ip_address: '',
    mac_address: '',
    device_type: 'ROUTER',
    operating_system: '',
    location: '',
    status: 'ONLINE',
    subnet_mask: '255.255.255.0',
    gateway: '',
    description: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.hostname.trim() || !formData.ip_address.trim()) {
      setError('Hostname and IP address are required.');
      return;
    }

    // Simple IP validation
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(formData.ip_address.trim())) {
      setError('Please enter a valid IPv4 address (e.g. 192.168.1.1).');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const res = await networkService.createDevice({
        ...formData,
        hostname: formData.hostname.trim(),
        ip_address: formData.ip_address.trim()
      });
      if (res.success && res.data) {
        navigate(`/network/${res.data.id}`, {
          state: { successMsg: `Device ${res.data.hostname || res.data.device_name} registered successfully!` }
        });
      } else {
        setError(res.message || 'Failed to register network device.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Server error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectedType = DEVICE_TYPES.find(t => t.value === formData.device_type) || DEVICE_TYPES[0];

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div className="page-header d-flex align-items-start justify-content-between">
        <div>
          <h1 className="page-title">
            <i className="bi bi-plus-circle text-primary me-2" />Register Network Device
          </h1>
          <p className="page-subtitle">Add a new node to the network infrastructure topology.</p>
        </div>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate('/network')}>
          <i className="bi bi-arrow-left me-1" />Back to Network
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

            {/* ── Device Type Selector ── */}
            <Section icon="bi-diagram-3" title="Device Type">
              <div className="row g-2">
                {DEVICE_TYPES.map(t => (
                  <div key={t.value} className="col-6 col-sm-4 col-md-3">
                    <div
                      className={`priority-card-selector ${formData.device_type === t.value ? 'selected' : ''}`}
                      style={formData.device_type === t.value ? {
                        borderColor: '#3b82f6',
                        backgroundColor: '#eff6ff'
                      } : {}}
                      onClick={() => setFormData({ ...formData, device_type: t.value })}
                    >
                      <i
                        className={`bi ${t.icon} fs-4 mb-1 d-block`}
                        style={{ color: formData.device_type === t.value ? '#1d4ed8' : '#94a3b8' }}
                      />
                      <div
                        className="fw-semibold"
                        style={{ fontSize: '0.8rem', color: formData.device_type === t.value ? '#1d4ed8' : '#475569' }}
                      >
                        {t.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {/* ── Identity ── */}
            <Section icon="bi-tag" title="Device Identity">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">
                    Hostname <span className="text-danger">*</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">
                      <i className={`bi ${selectedType.icon} text-primary`} />
                    </span>
                    <input
                      type="text"
                      name="hostname"
                      className="form-control font-monospace"
                      placeholder="core-sw-01, fw-main, ap-floor3…"
                      value={formData.hostname}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Initial Status</label>
                  <select name="status" className="form-select" value={formData.status} onChange={handleChange}>
                    <option value="ONLINE">🟢 Online</option>
                    <option value="OFFLINE">🔴 Offline</option>
                    <option value="MAINTENANCE">🟡 Maintenance</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">
                    IP Address <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    name="ip_address"
                    className="form-control font-monospace"
                    placeholder="192.168.1.1"
                    value={formData.ip_address}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">MAC Address</label>
                  <input
                    type="text"
                    name="mac_address"
                    className="form-control font-monospace"
                    placeholder="AA:BB:CC:DD:EE:FF"
                    value={formData.mac_address}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </Section>

            {/* ── Network Config ── */}
            <Section icon="bi-hdd-network" title="Network Configuration" color="text-warning">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Subnet Mask</label>
                  <input
                    type="text"
                    name="subnet_mask"
                    className="form-control font-monospace"
                    placeholder="255.255.255.0"
                    value={formData.subnet_mask}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Default Gateway</label>
                  <input
                    type="text"
                    name="gateway"
                    className="form-control font-monospace"
                    placeholder="192.168.1.254"
                    value={formData.gateway}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Operating System / Firmware</label>
                  <input
                    type="text"
                    name="operating_system"
                    className="form-control"
                    placeholder="Cisco IOS 16.12.3, pfSense 2.7…"
                    value={formData.operating_system}
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Physical Location</label>
                  <input
                    type="text"
                    name="location"
                    className="form-control"
                    placeholder="Server Room Rack 2, Floor 3 Closet…"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </Section>

            {/* ── Description ── */}
            <Section icon="bi-journal-text" title="Description &amp; Notes" color="text-secondary">
              <textarea
                name="description"
                className="form-control"
                rows="4"
                placeholder="Device purpose, connected segments, managed ports, VLANs, known issues…"
                value={formData.description}
                onChange={handleChange}
                style={{ resize: 'vertical' }}
              />
            </Section>

            {/* ── Actions ── */}
            <div className="d-flex justify-content-end gap-3 mb-4">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={() => navigate('/network')} disabled={loading}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary fw-semibold px-5"
                disabled={loading || !formData.hostname.trim() || !formData.ip_address.trim()}
              >
                {loading ? (
                  <><span className="spinner-border spinner-border-sm me-2" />Registering…</>
                ) : (
                  <><i className="bi bi-check-circle me-2" />Register Device</>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateNetworkDevicePage;
