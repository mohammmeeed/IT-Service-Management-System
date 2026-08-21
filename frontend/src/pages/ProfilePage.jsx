// frontend/src/pages/ProfilePage.jsx
import React from 'react';
import { useAuth } from '../hooks/useAuth';

const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <div className="container" style={{ maxWidth: 800 }}>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h3 className="fw-bold mb-0"><i className="bi bi-person-bounding-box text-primary me-2"></i>My Profile & Account</h3>
      </div>

      <div className="card border-0 shadow-sm p-4 mb-4">
        <div className="d-flex align-items-center gap-3 mb-4 pb-3 border-bottom">
          <div className="avatar bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold fs-2" style={{ width: 64, height: 64 }}>
            {user?.first_name ? user.first_name[0] : (user?.username ? user.username[0].toUpperCase() : 'U')}
          </div>
          <div>
            <h4 className="fw-bold mb-1">{user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}</h4>
            <span className={`badge badge-role badge-${user?.role_name?.toLowerCase()}`}>{user?.role_name}</span>
            <span className="text-muted small ms-2">• @{user?.username}</span>
          </div>
        </div>

        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label text-muted small fw-semibold">Corporate Email</label>
            <div className="fw-semibold text-dark p-2 bg-light rounded">{user?.email}</div>
          </div>
          <div className="col-md-6">
            <label className="form-label text-muted small fw-semibold">Department</label>
            <div className="fw-semibold text-dark p-2 bg-light rounded">{user?.department_name || 'Information Technology'}</div>
          </div>
          <div className="col-md-6">
            <label className="form-label text-muted small fw-semibold">Job Title</label>
            <div className="fw-semibold text-dark p-2 bg-light rounded">{user?.job_title || 'IT Staff'}</div>
          </div>
          <div className="col-md-6">
            <label className="form-label text-muted small fw-semibold">Employee Code</label>
            <div className="fw-semibold text-dark p-2 bg-light rounded font-monospace">{user?.employee_code || 'EMP-001'}</div>
          </div>
          <div className="col-md-6">
            <label className="form-label text-muted small fw-semibold">Office Location</label>
            <div className="fw-semibold text-dark p-2 bg-light rounded">{user?.office_location || 'Main Headquarters'}</div>
          </div>
          <div className="col-md-6">
            <label className="form-label text-muted small fw-semibold">Account Status</label>
            <div className="p-2 bg-light rounded"><span className="badge bg-success">ACTIVE ACCOUNT</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
