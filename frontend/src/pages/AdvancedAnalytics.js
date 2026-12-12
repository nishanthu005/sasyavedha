import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { FiDownload } from 'react-icons/fi';
import { getAdvancedAnalytics } from '../context/api';
import { M3ChartTooltip, M3ErrorBanner, M3PageHero } from '../components/M3UI';

export default function AdvancedAnalytics() {
  const [timeRange, setTimeRange] = useState('6months');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const exportReport = () => {
    if (!data) return;
    const content = JSON.stringify({ timeRange, generatedAt: new Date().toISOString(), data }, null, 2);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    link.download = `analytics-${timeRange}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  useEffect(() => {
    setLoading(true);
    getAdvancedAnalytics({ timeRange })
      .then(res => setData(res.data))
      .catch(() => setError('Could not load enterprise analytics from backend.'))
      .finally(() => setLoading(false));
  }, [timeRange]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', paddingTop: '80px' }}>
        <div className="spinner" style={{ width: '36px', height: '36px' }} />
      </div>
    );
  }
  if (error || !data) return <M3ErrorBanner message={error || 'No analytics data available.'} />;

  return (
    <div className="fade-in">
      <M3PageHero
        badge="Portfolio Intelligence"
        title="Advanced Analytics"
        subtitle="Cross-farm efficiency, yield, and cost analytics backed by SQLite records."
        right={
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select
              className="select"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              style={{ width: 'auto', background: 'rgba(7,11,8,0.65)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.25)' }}
            >
              <option value="3months" style={{ color: '#111612', background: '#FFF' }}>Last 3 Months</option>
              <option value="6months" style={{ color: '#111612', background: '#FFF' }}>Last 6 Months</option>
              <option value="1year" style={{ color: '#111612', background: '#FFF' }}>Last Year</option>
            </select>
            <button type="button" className="landing-cta-primary" style={{ padding: '9px 16px', fontSize: '13px' }} onClick={exportReport}>
              <FiDownload size={14} /> Export JSON
            </button>
          </div>
        }
      />

      <div className="bento-dashboard">
        <div className="card bento-full">
          <div className="section-title">Crop Yield Trends (t/ha)</div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.yieldTrend}>
              <CartesianGrid stroke="#E4E7E4" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" stroke="#414941" />
              <YAxis stroke="#414941" />
              <Tooltip content={<M3ChartTooltip unit=" t/ha" />} />
              <Legend />
              <Line type="monotone" dataKey="rice" stroke="#146C2E" strokeWidth={2.5} />
              <Line type="monotone" dataKey="wheat" stroke="#D97706" strokeWidth={2.5} />
              <Line type="monotone" dataKey="cotton" stroke="#006874" strokeWidth={2.5} />
              <Line type="monotone" dataKey="tomato" stroke="#BA1A1A" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="section-title">Resource Efficiency (%)</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data.resourceEfficiency}>
              <CartesianGrid stroke="#E4E7E4" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="category" stroke="#414941" />
              <YAxis stroke="#414941" />
              <Tooltip content={<M3ChartTooltip unit="%" />} />
              <Legend />
              <Bar dataKey="current" fill="#146C2E" name="Current" radius={[4, 4, 0, 0]} />
              <Bar dataKey="target" fill="#006874" name="Target" radius={[4, 4, 0, 0]} />
              <Bar dataKey="benchmark" fill="#D97706" name="Benchmark" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="section-title">Farm Performance Comparison</div>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={data.farmPerformance}>
              <PolarGrid stroke="#C1C9BE" />
              <PolarAngleAxis dataKey="farm" stroke="#414941" />
              <PolarRadiusAxis stroke="#414941" />
              <Radar name="Efficiency" dataKey="efficiency" stroke="#146C2E" fill="#146C2E" fillOpacity={0.35} />
              <Radar name="Sustainability" dataKey="sustainability" stroke="#006874" fill="#006874" fillOpacity={0.28} />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="card bento-full">
          <div className="section-title">Operational Cost Breakdown (₹)</div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={data.costAnalysis}>
              <CartesianGrid stroke="#E4E7E4" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" stroke="#414941" />
              <YAxis stroke="#414941" />
              <Tooltip content={<M3ChartTooltip />} />
              <Legend />
              <Area type="monotone" dataKey="seeds" stackId="1" stroke="#146C2E" fill="#A6F4B9" />
              <Area type="monotone" dataKey="fertilizer" stackId="1" stroke="#D97706" fill="#FDE68A" />
              <Area type="monotone" dataKey="labor" stackId="1" stroke="#006874" fill="#9EEFFD" />
              <Area type="monotone" dataKey="water" stackId="1" stroke="#6D28D9" fill="#DDD6FE" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
