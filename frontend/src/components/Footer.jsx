// frontend/src/components/Footer.jsx
import React from 'react';

const Footer = () => {
  return (
    <footer className="footer mt-auto py-3 bg-white border-top text-center text-muted small">
      <div className="container-fluid">
        <span>© {new Date().getFullYear()} Enterprise ITSM System • Service Desk & ITAM Platform</span>
      </div>
    </footer>
  );
};

export default Footer;
