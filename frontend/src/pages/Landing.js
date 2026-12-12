import React from 'react';
import { FiArrowRight, FiBarChart2, FiBriefcase, FiCloudRain, FiDroplet } from 'react-icons/fi';
import { GiPlantRoots, GiTestTubes } from 'react-icons/gi';
import { useLang } from '../context/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import landingTranslations from '../context/landingTranslations';

const featureIcons = [GiPlantRoots, FiBarChart2, FiDroplet, GiTestTubes, FiCloudRain, FiBriefcase];

export default function Landing({ onGoLogin, onGoSignup }) {
  const { lang } = useLang();
  const copy = landingTranslations[lang] || landingTranslations.en;

  return (
    <div className="landing-stage">
      <div className="landing-container fade-in">
        <header className="landing-nav">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="auth-brand-mark" style={{ marginBottom: 0, width: '38px', height: '38px' }}>
              <GiPlantRoots size={20} />
            </div>
            <span style={{ fontWeight: 800, fontSize: '18px', letterSpacing: '-0.02em', color: '#111612' }}>
              SasyaVedha
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <LanguageSwitcher />
            <button type="button" className="btn btn-outline" onClick={onGoLogin} style={{ padding: '9px 18px' }}>
              {copy.signIn}
            </button>
            <button type="button" className="auth-submit-btn" onClick={onGoSignup} style={{ width: 'auto', marginTop: 0, padding: '9px 20px' }}>
              {copy.getStarted}
            </button>
          </div>
        </header>

        <section className="landing-hero-frame">
          <div className="gaussian-hero">
            <div className="gaussian-beams" aria-hidden="true">
              <span className="g-beam gb1" />
              <span className="g-beam gb2" />
              <span className="g-beam gb3" />
              <span className="g-beam gb4" />
              <span className="g-beam gb5" />
            </div>
            <div className="noise-overlay" aria-hidden="true" />

            <div className="gaussian-hero-inner">
              <h1 className="landing-hero-title">{copy.heroTitle}</h1>
              <p className="landing-hero-sub">{copy.heroSub}</p>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '28px' }}>
                <button type="button" className="landing-cta-primary" onClick={onGoSignup}>
                  <span>{copy.getStarted}</span>
                  <FiArrowRight size={16} />
                </button>
                <button type="button" className="landing-cta-ghost" onClick={onGoLogin}>
                  {copy.signIn}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Sticky-Title Left + Scrolling Timeline Right */}
        <section style={{
          marginTop: '64px',
          display: 'grid',
          gridTemplateColumns: 'minmax(260px, 0.9fr) 1.35fr',
          gap: '48px',
          alignItems: 'start',
        }} className="landing-timeline-grid">
          <div style={{ position: 'sticky', top: '32px' }}>
            <h2 style={{ fontSize: 'clamp(26px, 3vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em', color: '#111612', lineHeight: 1.15 }}>
              {copy.whatWeDo}
            </h2>
            <p style={{ fontSize: '15px', color: '#5A635A', marginTop: '12px', lineHeight: 1.65 }}>
              {copy.whatWeDoSub}
            </p>
            <div style={{ marginTop: '24px' }}>
              <button type="button" className="auth-submit-btn" onClick={onGoSignup} style={{ width: 'auto', marginTop: 0 }}>
                {copy.getStarted} <FiArrowRight size={15} style={{ verticalAlign: '-2px', marginLeft: '6px' }} />
              </button>
            </div>
          </div>

          <div style={{ position: 'relative', paddingLeft: '28px', borderLeft: '1px solid #CFD8CF' }}>
            {copy.features.map((feat, idx) => {
              const Icon = featureIcons[idx] || GiPlantRoots;
              const isLast = idx === copy.features.length - 1;
              return (
                <div
                  key={feat.title}
                  style={{
                    position: 'relative',
                    paddingBottom: isLast ? '8px' : '44px',
                  }}
                >
                  <div style={{
                    position: 'absolute',
                    left: '-44px',
                    top: '2px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    border: '1px solid #CFD8CF',
                    color: 'var(--md-sys-color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(16, 24, 16, 0.06)',
                  }}>
                    <Icon size={16} />
                  </div>

                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: 'var(--md-sys-color-primary)', letterSpacing: '0.08em', marginBottom: '4px' }}>
                    0{idx + 1}
                  </div>
                  <h3 style={{ fontSize: '19px', fontWeight: 700, color: '#111612', marginBottom: '6px', letterSpacing: '-0.01em' }}>
                    {feat.title}
                  </h3>
                  <p style={{ fontSize: '14.5px', color: '#5A635A', lineHeight: 1.7, maxWidth: '520px' }}>
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="landing-footer" style={{ marginTop: '64px' }}>
          <span style={{ fontSize: '15px', fontWeight: 600, color: '#111612' }}>{copy.footerCta}</span>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onGoLogin}>{copy.signIn}</button>
            <button type="button" className="auth-submit-btn" onClick={onGoSignup} style={{ width: 'auto', marginTop: 0 }}>
              {copy.getStarted}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
