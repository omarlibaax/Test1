import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-primary)' }}>
        <div className="animate-pulse" style={{ color: 'var(--accent-red)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <i className="fa-solid fa-droplet logo-icon" style={{ fontSize: '2.5rem' }}></i>
          <span style={{ fontFamily: 'Outfit', fontWeight: 600, fontSize: '1.5rem' }}>Loading System...</span>
        </div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;
