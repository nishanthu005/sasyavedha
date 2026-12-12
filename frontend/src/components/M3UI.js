import React, { useState, useEffect } from 'react';
import { FiAlertCircle, FiClock, FiEye, FiTrash2 } from 'react-icons/fi';

export function M3StatCard({ icon: Icon, label, value, suffix = '', tone = 'primary', hint }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = parseFloat(value);
    if (Number.isNaN(target)) {
      setDisplay(value);
      return;
    }
    let current = 0;
    const step = target / 24;
    const timer = setInterval(() => {
      current += step;
      if ((step >= 0 && current >= target) || (step < 0 && current <= target)) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.round(current * 10) / 10);
      }
    }, 18);
    return () => clearInterval(timer);
  }, [value]);

  const toneMap = {
    primary: { bg: 'var(--md-sys-color-primary-container)', fg: 'var(--md-sys-color-on-primary-container)', accent: 'var(--md-sys-color-primary)' },
    tertiary: { bg: 'var(--md-sys-color-tertiary-container)', fg: 'var(--md-sys-color-on-tertiary-container)', accent: 'var(--md-sys-color-tertiary)' },
    warning: { bg: 'var(--md-sys-color-warning-container)', fg: 'var(--md-sys-color-on-warning-container)', accent: 'var(--md-sys-color-warning)' },
    error: { bg: 'var(--md-sys-color-error-container)', fg: 'var(--md-sys-color-on-error-container)', accent: 'var(--md-sys-color-error)' },
  };
  const palette = toneMap[tone] || toneMap.primary;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: '14px',
          background: palette.bg,
          color: palette.fg,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {Icon && <Icon size={20} />}
        </div>
        {hint && <span className="tag tag-gray">{hint}</span>}
      </div>
      <div>
        <div className="stat-value" style={{ color: palette.accent }}>
          {display}{suffix}
        </div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

export function M3ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#111612',
      color: '#FFFFFF',
      borderRadius: '12px',
      padding: '8px 13px',
      boxShadow: '0 10px 24px rgba(10, 16, 12, 0.24)',
      fontSize: '12px',
    }}>
      <div style={{ color: 'rgba(255,255,255,0.65)', fontWeight: 600, marginBottom: '2px', fontSize: '11px' }}>
        {label}
      </div>
      {payload.map((entry, idx) => (
        <div key={idx} style={{ color: '#FFFFFF', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          {entry.name}: {entry.value}{unit}
        </div>
      ))}
    </div>
  );
}

export function M3PageHero({ title, subtitle, right }) {
  return (
    <div className="page-hero-banner">
      <div className="gaussian-beams" aria-hidden="true">
        <span className="g-beam gb1" />
        <span className="g-beam gb2" />
        <span className="g-beam gb3" />
        <span className="g-beam gb4" />
      </div>
      <div className="noise-overlay" aria-hidden="true" />
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'clamp(22px, 2.8vw, 30px)', fontWeight: 700, letterSpacing: '-0.025em', color: '#FFFFFF', marginBottom: subtitle ? '4px' : 0 }}>
            {title}
          </h1>
          {subtitle && <p style={{ fontSize: '13.5px', color: 'rgba(248, 250, 248, 0.76)' }}>{subtitle}</p>}
        </div>
        {right && <div>{right}</div>}
      </div>
    </div>
  );
}

export function M3ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div className="m3-alert m3-alert-error">
      <FiAlertCircle size={18} style={{ flexShrink: 0 }} />
      <span>{message}</span>
    </div>
  );
}

export function ModuleLogsCard({ title = 'Saved Run Logs', logs = [], onSelect, onDelete, emptyText = 'No saved runs yet. Run an analysis above to log your history.' }) {
  return (
    <div className="card mt-20" style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="section-title" style={{ marginBottom: 0 }}>
          <FiClock size={14} color="var(--md-sys-color-primary)" />
          <span>{title}</span>
        </div>
        <span className="tag tag-gray" style={{ borderRadius: '6px' }}>{logs.length} logs</span>
      </div>

      {!logs.length ? (
        <div style={{ padding: '24px 18px', fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)' }}>
          {emptyText}
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="clean-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Crop</th>
                <th>Summary</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '12px', color: 'var(--md-sys-color-on-surface-variant)', fontVariantNumeric: 'tabular-nums' }}>
                    {log.created_at ? log.created_at.slice(0, 16).replace('T', ' ') : '--'}
                  </td>
                  <td>
                    <span className="tag tag-green" style={{ borderRadius: '6px' }}>{log.crop}</span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{log.summary}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {onSelect && (
                      <button type="button" className="btn btn-outline" style={{ padding: '5px 10px', fontSize: '12px', marginRight: '6px' }} onClick={() => onSelect(log)}>
                        <FiEye size={12} /> View
                      </button>
                    )}
                    {onDelete && (
                      <button type="button" className="btn btn-outline" style={{ padding: '5px 8px', fontSize: '12px', color: 'var(--md-sys-color-error)' }} onClick={() => onDelete(log.id)}>
                        <FiTrash2 size={12} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
