// frontend/src/pages/LoginPage.jsx
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate, Link } from 'react-router-dom';

const LoginPage = () => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await login(username, password);
    setLoading(false);

    if (res.success) {
      navigate('/dashboard');
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="card shadow-lg border-0">
      <div className="card-body p-4 p-md-5">
        <div className="text-center mb-4">
          <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{ width: 64, height: 64 }}>
            <i className="bi bi-shield-check fs-1"></i>
          </div>
          <h3 className="fw-bold text-dark mb-1">Enterprise ITSM</h3>
          <p className="text-muted small">IT Service Management & Support Desk</p>
        </div>

        {error && <div className="alert alert-danger py-2 small mb-3">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Username or Email</label>
            <div className="input-group">
              <span className="input-group-text"><i className="bi bi-person"></i></span>
              <input
                type="text"
                className="form-control"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin or user@company.com"
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label small fw-semibold">Password</label>
            <div className="input-group">
              <span className="input-group-text"><i className="bi bi-lock"></i></span>
              <input
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            <div className="form-text text-end">Default Demo Password: <code>Password123!</code></div>
          </div>

          <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold mb-3" disabled={loading}>
            {loading ? (
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
            ) : (
              <i className="bi bi-box-arrow-in-right me-2"></i>
            )}
            Sign In to Service Desk
          </button>
        </form>

        <div className="text-center mt-3">
          <span className="text-muted small">Don't have an account? </span>
          <Link to="/register" className="fw-semibold text-primary text-decoration-none small">
            Register New Account
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
