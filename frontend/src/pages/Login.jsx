import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/login', { username, password });
      login(response.data);
      if (rememberMe) {
        localStorage.setItem('remembered_username', username);
      } else {
        localStorage.removeItem('remembered_username');
      }
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Invalid username or password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Left Side: Form */}
        <div className="auth-form-side">
          <div className="auth-header">
            <div className="logo">
              <i className="fa-solid fa-droplet logo-icon"></i>
              <div className="logo-text">
                <h2>BLOOD BANK</h2>
                <p>MANAGEMENT SYSTEM</p>
              </div>
            </div>
          </div>

          <div className="auth-body">
            <h1>Welcome Back</h1>
            <p className="subtitle">Enter your credentials to access the clinical console</p>

            {error && (
              <div style={{
                backgroundColor: 'rgba(230, 57, 70, 0.1)',
                color: 'var(--accent-red)',
                padding: '12px',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '20px',
                fontSize: '0.85rem',
                border: '1px solid rgba(230, 57, 70, 0.2)'
              }}>
                <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '8px' }}></i>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="username">Username</label>
                <div className="input-wrapper">
                  <i className="fa-regular fa-user"></i>
                  <input
                    type="text"
                    id="username"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <i className="fa-solid fa-lock"></i>
                  <input
                    type="password"
                    id="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <label className="checkbox-container">
                  Remember Me
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="checkmark"></span>
                </label>
                <a href="#" className="forgot-link" onClick={() => alert('Please contact the IT administrator to reset your password.')}>
                  Forgot Password?
                </a>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin"></i> Authenticating...
                  </>
                ) : (
                  'Login'
                )}
              </button>
            </form>
          </div>

          <div className="auth-footer">
            Don't have an account? <Link to="/register" className="link-span">Register Here</Link>
          </div>
        </div>

        {/* Right Side: Medical Illustration */}
        <div className="auth-art-side">
          <div className="art-content">
            <svg className="blood-bag-svg animate-pulse" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <path d="M12,30 C6,15 35,5 50,30 C65,5 94,15 88,30 C76,55 50,85 50,85 C50,85 24,55 12,30 Z" fill="none" stroke="var(--accent-red)" strokeWidth="1" strokeDasharray="3,3" opacity="0.3"/>
              <circle cx="50" cy="8" r="3" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5"/>
              <path d="M50,11 L50,16" stroke="var(--text-secondary)" strokeWidth="1.5"/>
              <rect x="35" y="16" width="30" height="50" rx="6" ry="6" fill="var(--bg-secondary)" stroke="var(--text-secondary)" strokeWidth="1.5"/>
              <path d="M36,36 Q50,38 64,36 L64,60 C64,63 61,65 58,65 L42,65 C39,65 36,63 36,60 Z" fill="var(--accent-red)"/>
              <line x1="40" y1="24" x2="60" y2="24" stroke="var(--border-color)" strokeWidth="1"/>
              <line x1="40" y1="30" x2="60" y2="30" stroke="var(--border-color)" strokeWidth="1"/>
              <line x1="45" y1="42" x2="55" y2="42" stroke="white" strokeWidth="1" opacity="0.6"/>
              <line x1="45" y1="48" x2="55" y2="48" stroke="white" strokeWidth="1" opacity="0.6"/>
              <path d="M42,66 L42,75 Q42,85 50,85" fill="none" stroke="var(--text-secondary)" strokeWidth="2"/>
              <path d="M58,66 L58,72 Q58,78 54,80" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5"/>
              <path d="M42,66 L42,75 Q42,85 50,85" fill="none" stroke="var(--accent-red)" strokeWidth="1"/>
              <path d="M10,85 L35,85 L39,78 L43,92 L47,82 L50,88 L53,85 L90,85" fill="none" stroke="var(--accent-red)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2>Lifeline Inventory</h2>
            <p>Real-time blood stock management, hospital requests, and automated donor matching system.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
