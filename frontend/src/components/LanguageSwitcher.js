import React, { useState, useRef, useEffect } from 'react';
import { FiCheck, FiChevronDown, FiChevronUp, FiGlobe } from 'react-icons/fi';
import { useLang } from '../context/LanguageContext';

export default function LanguageSwitcher() {
  const { lang, setLang, translations } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = translations[lang];

  return (
    <div ref={ref} style={{ position: 'relative', userSelect: 'none' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--md-sys-color-surface-container-lowest)',
          border: '1px solid var(--md-sys-color-outline-variant)',
          borderRadius: 'var(--radius-pill)',
          padding: '8px 14px',
          color: 'var(--md-sys-color-on-surface)',
          cursor: 'pointer',
          fontSize: '13px',
          fontWeight: 600,
          fontFamily: 'inherit',
        }}
      >
        <FiGlobe size={15} color="var(--md-sys-color-primary)" />
        <span>{current.name}</span>
        {open ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 8px)',
          right: 0,
          background: 'var(--md-sys-color-surface-container-lowest)',
          border: '1px solid var(--md-sys-color-outline-variant)',
          borderRadius: '18px',
          minWidth: '185px',
          padding: '6px',
          boxShadow: 'var(--shadow-3)',
          zIndex: 999,
          animation: 'dropdownIn 0.16s var(--ease-expressive)',
        }}>
          {Object.entries(translations).map(([code, tr]) => {
            const selected = lang === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => { setLang(code); setOpen(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '12px',
                  background: selected ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                  border: 'none',
                  color: selected ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface)',
                  fontSize: '13px',
                  fontWeight: selected ? 700 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit',
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: 800, minWidth: '24px', textTransform: 'uppercase', color: 'var(--md-sys-color-primary)' }}>
                  {code}
                </span>
                <span>{tr.name}</span>
                {selected && <FiCheck style={{ marginLeft: 'auto' }} size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
