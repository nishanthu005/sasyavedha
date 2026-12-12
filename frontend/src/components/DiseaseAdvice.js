import React, { useState } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiPackage, FiShield } from 'react-icons/fi';

export default function DiseaseAdvice({ result }) {
  const [tab, setTab] = useState('overview');
  const products = result.products || [];

  const tabs = [
    { id: 'overview', label: 'Symptoms', icon: FiAlertTriangle },
    { id: 'measures', label: 'Treatment', icon: FiShield },
    { id: 'products', label: `Products (${products.length})`, icon: FiPackage },
  ];

  return (
    <div className="expr-rise" style={{ display: 'grid', gap: '14px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: '6px',
        background: '#EAEFE8',
        padding: '5px',
        borderRadius: '14px',
      }}>
        {tabs.map(item => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="expr-chip"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                padding: '9px 12px',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '12.5px',
                fontWeight: 700,
                background: active ? '#111612' : 'transparent',
                color: active ? '#FFFFFF' : 'var(--md-sys-color-on-surface-variant)',
              }}
            >
              <Icon size={14} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="expr-rise" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          <div className="card" style={{ padding: '18px' }}>
            <div className="section-title" style={{ marginBottom: '8px' }}>Overview</div>
            <p style={{ color: 'var(--md-sys-color-on-surface)', fontSize: '13.5px', lineHeight: 1.6 }}>
              {result.description || result.symptoms}
            </p>
          </div>
          <div className="card" style={{ padding: '18px' }}>
            <div className="section-title" style={{ marginBottom: '8px' }}>Symptoms Observed</div>
            <p style={{ color: 'var(--md-sys-color-on-surface)', fontSize: '13.5px', lineHeight: 1.6 }}>
              {result.symptoms}
            </p>
          </div>
        </div>
      )}

      {tab === 'measures' && (
        <div className="expr-rise" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          <div className="tonal-tile tonal-sage" style={{ minHeight: 'auto', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <FiCheckCircle size={15} color="#146C2E" />
              <span>Prevention &amp; Organic</span>
            </div>
            <p style={{ fontSize: '13.5px', lineHeight: 1.6 }}>{result.general_measures || result.prevention}</p>
          </div>

          <div className="tonal-tile tonal-amber" style={{ minHeight: 'auto', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <FiShield size={15} color="#B45309" />
              <span>Chemical Guidance</span>
            </div>
            <p style={{ fontSize: '13.5px', lineHeight: 1.6 }}>{result.chemical_treatment || result.treatment}</p>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="card expr-rise" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '12px 18px', borderBottom: '1px solid #EAECEA' }}>
            <div className="section-title" style={{ marginBottom: 0 }}>Recommended Products</div>
          </div>
          {products.length ? (
            <div>
              {products.map((product, i) => (
                <div key={product.name} style={{ padding: '14px 18px', borderBottom: i < products.length - 1 ? '1px solid #F0F2F0' : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <strong style={{ fontSize: '14px' }}>{product.name}</strong>
                    <span className="tag tag-cyan" style={{ borderRadius: '6px' }}>{product.type}</span>
                  </div>
                  <p style={{ color: 'var(--md-sys-color-on-surface-variant)', fontSize: '13px', lineHeight: 1.55 }}>
                    {product.use}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '18px', color: 'var(--md-sys-color-on-surface-variant)', fontSize: '13.5px' }}>
              No chemical or product treatment required.
            </div>
          )}
        </div>
      )}

      <div style={{ fontSize: '11.5px', color: 'var(--md-sys-color-outline)', padding: '0 2px' }}>
        Always follow product label directions, wear protective gear, and verify local agricultural registration.
      </div>
    </div>
  );
}
