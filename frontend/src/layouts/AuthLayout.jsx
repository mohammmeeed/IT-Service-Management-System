// frontend/src/layouts/AuthLayout.jsx
import React from 'react';
import { Outlet } from 'react-router-dom';

const AuthLayout = () => {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-dark py-5">
      <div className="container" style={{ maxWidth: 460 }}>
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
