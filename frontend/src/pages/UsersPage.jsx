// frontend/src/pages/UsersPage.jsx
import React from 'react';
import { MOCK_USERS } from '../services/api';

const UsersPage = () => {
  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-4">
        <div>
          <h3 className="fw-bold mb-1"><i className="bi bi-people text-primary me-2"></i>Users & IAM Management</h3>
          <p className="text-muted small mb-0">System roles, access control, and employee directory.</p>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Job Title</th>
                <th>Department</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_USERS.map(u => (
                <tr key={u.id}>
                  <td className="fw-bold text-dark">
                    <div className="d-flex align-items-center gap-2">
                      <div className="avatar bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: 32, height: 32 }}>
                        {u.first_name[0]}
                      </div>
                      <div>
                        <div>{u.first_name} {u.last_name}</div>
                        <small className="text-muted font-monospace">@{u.username}</small>
                      </div>
                    </div>
                  </td>
                  <td><small className="text-muted">{u.email}</small></td>
                  <td>
                    <span className={`badge badge-role badge-${u.role_name.toLowerCase()}`}>
                      {u.role_name}
                    </span>
                  </td>
                  <td className="small">{u.job_title}</td>
                  <td className="small"><span className="badge bg-light text-dark border">{u.department_name}</span></td>
                  <td><span className="badge bg-success">Active</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default UsersPage;
