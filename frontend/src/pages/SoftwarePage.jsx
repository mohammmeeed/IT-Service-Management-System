// frontend/src/pages/SoftwarePage.jsx
import React from 'react';
import { MOCK_SOFTWARE } from '../services/api';

const SoftwarePage = () => {
  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div>
          <h3 className="fw-bold mb-1"><i className="bi bi-box-seam text-primary me-2"></i>Software License & Compliance Catalog</h3>
          <p className="text-muted small mb-0">Track corporate software subscriptions, available seats, and annual renewal costs.</p>
        </div>
      </div>

      <div className="row g-4">
        {MOCK_SOFTWARE.map(s => {
          const usedSeats = s.total_licenses - s.available_licenses;
          const percentage = Math.round((usedSeats / s.total_licenses) * 100);

          return (
            <div key={s.id} className="col-12 col-md-6">
              <div className="card border-0 shadow-sm p-4">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <h5 className="fw-bold text-dark mb-1">{s.name}</h5>
                    <span className="badge bg-light text-dark border me-2">{s.vendor}</span>
                    <span className="badge bg-primary text-capitalize">{s.license_type}</span>
                  </div>
                  <strong className="text-success fs-5">${s.cost?.toLocaleString()} / yr</strong>
                </div>

                <div className="my-3">
                  <div className="d-flex justify-content-between small fw-semibold mb-1">
                    <span>License Seats Allocated: {usedSeats} / {s.total_licenses}</span>
                    <span>{percentage}% Used</span>
                  </div>
                  <div className="progress" style={{ height: 8 }}>
                    <div
                      className={`progress-bar ${percentage > 85 ? 'bg-danger' : percentage > 50 ? 'bg-warning' : 'bg-success'}`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center text-muted small pt-2 border-top">
                  <span>Expiration / Renewal: <strong>{s.expiration_date || 'Perpetual License'}</strong></span>
                  <span className="text-primary fw-semibold">{s.available_licenses} Seats Free</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SoftwarePage;
