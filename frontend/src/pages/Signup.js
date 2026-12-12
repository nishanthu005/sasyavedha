import React, { useState } from 'react';
import { GiPlantRoots } from 'react-icons/gi';
import { useAuth } from '../context/AuthContext';

export default function Signup({ onSwitchToLogin, onBackToLanding }) {
  const { signup } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    accountType: 'farmer',
    organization: '',
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const { username, email, password, confirmPassword, accountType, organization } = formData;

    if (!username.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (accountType === 'enterprise' && !organization.trim()) {
      setError('Please enter your enterprise or estate name');
      return;
    }

    setIsSubmitting(true);
    const result = await signup(username.trim(), email.trim(), password, accountType, organization.trim());
    if (!result.success) setError(result.error || 'Signup failed. Please try again.');
    setIsSubmitting(false);
  };

  return (
    <div className="auth-stage">
      <div className="auth-shell fade-in">
        <div className="auth-visual-panel">
          <div className="auth-visual-beams" aria-hidden="true">
            <span className="beam b1" />
            <span className="beam b2" />
            <span className="beam b3" />
            <span className="beam b4" />
            <span className="beam b5" />
          </div>
          <div className="noise-overlay" aria-hidden="true" />
          <div className="auth-visual-content">
            <h1 className="auth-visual-headline">
              Grow smarter with every season.
            </h1>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-brand-mark">
            <GiPlantRoots size={26} />
          </div>

          <h2 className="auth-title">Get Started</h2>
          <p className="auth-subtitle">Welcome to SasyaVedha — Create your account</p>

          <div className="auth-divider" />

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">Account type</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {[
                  { id: 'farmer', label: 'Farmer' },
                  { id: 'enterprise', label: 'Enterprise Owner' },
                ].map(opt => {
                  const active = formData.accountType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormData(p => ({ ...p, accountType: opt.id }))}
                      style={{
                        padding: '9px 12px',
                        borderRadius: '10px',
                        border: `1px solid ${active ? '#146C2E' : '#E2E6E2'}`,
                        background: active ? '#EAF4ED' : '#FFFFFF',
                        color: active ? '#146C2E' : '#414941',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {formData.accountType === 'enterprise' && (
              <div className="auth-field">
                <label className="auth-label">Enterprise / Estate name</label>
                <input
                  className="auth-input"
                  name="organization"
                  value={formData.organization}
                  onChange={handleChange}
                  placeholder="Sahyadri Agro Estates"
                />
              </div>
            )}

            <div className="auth-field">
              <label className="auth-label">Your name</label>
              <input
                className="auth-input"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Asha Patil"
                autoComplete="username"
              />
            </div>

            <div className="auth-field">
              <label className="auth-label">Your email</label>
              <input
                className="auth-input"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="asha@sasyavedha.com"
                autoComplete="email"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="auth-field">
                <label className="auth-label">Create password</label>
                <input
                  className="auth-input"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="6+ characters"
                  autoComplete="new-password"
                />
              </div>
              <div className="auth-field">
                <label className="auth-label">Confirm password</label>
                <input
                  className="auth-input"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                />
              </div>
            </div>

            {error && <div className="m3-alert m3-alert-error" style={{ marginBottom: 0 }}>{error}</div>}

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create new account'}
            </button>
          </form>

          <p className="auth-footer-text">
            Already have an account?{' '}
            <button type="button" className="auth-link-btn" onClick={onSwitchToLogin}>
              Login
            </button>
            {onBackToLanding && (
              <>
                {' · '}
                <button type="button" className="auth-link-btn" onClick={onBackToLanding}>
                  Overview
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
