import React, { useState } from 'react';
import { GiPlantRoots } from 'react-icons/gi';
import { useAuth } from '../context/AuthContext';

export default function Login({ onSwitchToSignup, onBackToLanding }) {
  const { login } = useAuth();
  const [formData, setFormData] = useState({ identifier: '', password: '' });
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
    if (!formData.identifier.trim() || !formData.password) {
      setError('Please fill in all fields');
      return;
    }
    setIsSubmitting(true);
    const result = await login(formData.identifier.trim(), formData.password);
    if (!result.success) setError(result.error || 'Login failed. Please try again.');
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
              Turn field data into thriving harvests.
            </h1>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-brand-mark">
            <GiPlantRoots size={26} />
          </div>

          <h2 className="auth-title">Welcome back</h2>
          <p className="auth-subtitle">Sign in to SasyaVedha — Smart Farming Assistant</p>

          <div className="auth-divider" />

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">Your email or username</label>
              <input
                className="auth-input"
                name="identifier"
                value={formData.identifier}
                onChange={handleChange}
                placeholder="admin@sasyavedha.com"
                autoComplete="username"
              />
            </div>

            <div className="auth-field">
              <label className="auth-label">Password</label>
              <input
                className="auth-input"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••••••"
                autoComplete="current-password"
              />
            </div>

            {error && <div className="m3-alert m3-alert-error" style={{ marginBottom: 0 }}>{error}</div>}

            <button type="submit" className="auth-submit-btn" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="auth-footer-text">
            New to SasyaVedha?{' '}
            <button type="button" className="auth-link-btn" onClick={onSwitchToSignup}>
              Create account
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
