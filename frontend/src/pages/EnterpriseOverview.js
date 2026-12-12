import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { FiGrid, FiHome, FiMap } from 'react-icons/fi';
import { getEnterpriseOverview } from '../context/api';
import { M3ChartTooltip, M3ErrorBanner, M3PageHero } from '../components/M3UI';

const colours = ['#146C2E', '#006874', '#D97706', '#BA1A1A', '#6D28D9', '#026AA7'];

export default function EnterpriseOverview({ setCurrentPage }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getEnterpriseOverview()
      .then(response => setData(response.data))
      .catch(() => setError('Could not load your farm portfolio. Please try again.'));
  }, []);

  if (!data && !error) {
    return (
      <div style={{ textAlign: 'center', paddingTop: '80px' }}>
        <div className="spinner" style={{ width: '36px', height: '36px' }} />
      </div>
    );
  }
  if (error) return <M3ErrorBanner message={error} />;

  const chartData = data.crop_distribution.map((crop, index) => ({
    ...crop,
    color: colours[index % colours.length],
  }));

  return (
    <div className="fade-in">
      <M3PageHero
        badge="Enterprise Portfolio"
        title="Farm Overview"
        subtitle="Real-time totals calculated from your saved SQLite farm records."
        right={
          setCurrentPage && (
            <button type="button" className="landing-cta-primary" style={{ padding: '9px 16px', fontSize: '13px' }} onClick={() => setCurrentPage('farms')}>
              Manage Farms
            </button>
          )
        }
      />

      <div className="kpi-strip" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {[
          { icon: FiHome, label: 'Saved farms', value: data.total_farms, color: 'var(--md-sys-color-primary)' },
          { icon: FiGrid, label: 'Recorded fields', value: data.total_fields, color: 'var(--md-sys-color-tertiary)' },
          { icon: FiMap, label: 'Recorded area', value: `${data.total_area} ha`, color: 'var(--md-sys-color-warning)' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="kpi-cell">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}>
              <span>{label}</span>
              <Icon size={15} color={color} />
            </div>
            <div className="stat-value" style={{ fontSize: '28px', color }}>{value}</div>
          </div>
        ))}
      </div>

      {!chartData.length ? (
        <div className="card card-tonal" style={{ textAlign: 'center', padding: '48px', color: 'var(--md-sys-color-on-surface-variant)' }}>
          No farm data yet. Add your first farm in Farm Management to see portfolio totals.
        </div>
      ) : (
        <div className="bento-dashboard">
          <div className="card">
            <div className="section-title">Crop Area Distribution</div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value} ha`}
                >
                  {chartData.map(entry => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<M3ChartTooltip unit=" ha" />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="card card-tonal">
            <div className="section-title">Portfolio Status</div>
            <p style={{ color: 'var(--md-sys-color-on-surface-variant)', lineHeight: 1.65, marginBottom: '14px', fontSize: '14px' }}>
              All totals are backed by SQLite farm records. Switch to Field Agronomy modules anytime to run weather-linked predictions.
            </p>
            <div className="tag tag-gray">
              Last updated: {data.last_updated ? new Date(data.last_updated).toLocaleString() : 'Not available'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
