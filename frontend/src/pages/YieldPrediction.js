import React, { useState, useEffect } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { FiBarChart2, FiCpu, FiTrendingUp } from 'react-icons/fi';
import { deleteModuleHistory, getModuleHistory, predictYield } from '../context/api';
import { useLang } from '../context/LanguageContext';
import { useLocation } from '../context/LocationContext';
import { getCropLabel } from '../context/cropLocalization';
import { M3ChartTooltip, M3ErrorBanner, M3PageHero, ModuleLogsCard } from '../components/M3UI';

const crops = ['Rice', 'Wheat', 'Maize', 'Tomato', 'Cotton', 'Sugarcane', 'Soybean'];

export default function YieldPrediction() {
  const { t, lang } = useLang();
  const { district, state, defaultCrop } = useLocation();
  const [form, setForm] = useState({
    crop: crops.includes(defaultCrop) ? defaultCrop : 'Rice',
    location: `${district}, ${state}`,
    area: 2,
  });
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = () => getModuleHistory('yield').then(r => setLogs(r.data.logs || [])).catch(() => {});

  useEffect(() => { loadLogs(); }, []);

  useEffect(() => {
    if (crops.includes(defaultCrop)) {
      setForm(f => ({ ...f, crop: defaultCrop }));
    }
  }, [defaultCrop]);

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await predictYield(form);
      setResult(res.data);
      loadLogs();
    } catch (err) {
      setError(err?.response?.data?.message || 'Backend not reachable. Run: cd backend && python app.py');
    }
    setLoading(false);
  };

  const handleDeleteLog = async (id) => {
    await deleteModuleHistory(id).catch(() => {});
    loadLogs();
  };

  const importanceData = result
    ? Object.entries(result.feature_importance || {}).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="fade-in">
      <M3PageHero
        badge="Random Forest + Open-Meteo"
        title={t.yieldTitle}
        subtitle={t.yieldSub}
      />

      <M3ErrorBanner message={error} />

      <div className="card mb-20">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', alignItems: 'end' }}>
          <div>
            <label>{t.cropType}</label>
            <select className="select" value={form.crop} onChange={e => update('crop', e.target.value)}>
              {crops.map(c => <option key={c} value={c}>{getCropLabel(c, lang)}</option>)}
            </select>
          </div>
          <div>
            <label>Farm location</label>
            <input type="text" className="input" value={form.location} onChange={e => update('location', e.target.value)} />
          </div>
          <div>
            <label>{t.fieldArea}</label>
            <input type="number" className="input" value={form.area} step={0.1} onChange={e => update('area', parseFloat(e.target.value) || 0)} />
          </div>
          <button type="button" className="btn btn-green" onClick={submit} disabled={loading} style={{ height: '39px' }}>
            {loading ? <><span className="spinner" /> {t.predicting}</> : t.predictBtn}
          </button>
        </div>
      </div>

      {result && (
        <div className="fade-in">
          <div className="tiles-3" style={{ marginBottom: '18px' }}>
            <div className="tonal-tile tonal-aqua">
              <div>
                <div className="stat-value" style={{ fontSize: '28px' }}>{result.predicted_yield_per_ha} {t.tonsPerHa}</div>
                <div style={{ fontSize: '12.5px', opacity: 0.72, marginTop: '3px' }}>{t.yieldPerHa}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tonal-icon-box"><FiTrendingUp size={16} color="#006874" /></span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: result.vs_district_pct >= 0 ? '#146C2E' : '#BA1A1A' }}>
                  {result.vs_district_pct >= 0 ? '+' : ''}{result.vs_district_pct}% vs avg
                </span>
              </div>
            </div>

            <div className="tonal-tile tonal-sage">
              <div>
                <div className="stat-value" style={{ fontSize: '28px' }}>{result.total_yield} t</div>
                <div style={{ fontSize: '12.5px', opacity: 0.72, marginTop: '3px' }}>{t.totalProduction} ({result.area} ha)</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tonal-icon-box"><FiBarChart2 size={16} color="#146C2E" /></span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#146C2E' }}>Est. ₹{(result.total_yield * 18000).toLocaleString()}</span>
              </div>
            </div>

            <div className="tonal-tile tonal-amber">
              <div>
                <div className="stat-value" style={{ fontSize: '28px' }}>{result.weather?.temperature ?? '--'}°C</div>
                <div style={{ fontSize: '12.5px', opacity: 0.72, marginTop: '3px' }}>Live Weather · {result.weather?.forecast_rainfall ?? 0} mm rain</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tonal-icon-box"><FiCpu size={16} color="#B45309" /></span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#B45309' }}>7-Day Outlook</span>
              </div>
            </div>
          </div>

          <div className="bento-dashboard">
            <div className="card bento-full" style={{ background: 'linear-gradient(180deg, #F3F8FA 0%, #FFFFFF 100%)' }}>
              <div className="section-title">{t.monthlyTrend}</div>
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={result.monthly_trend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="yieldTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#006874" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#006874" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fill: '#717970', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#717970', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<M3ChartTooltip unit=" t/ha" />} cursor={{ stroke: '#006874', strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="yield" name="Yield" stroke="#006874" strokeWidth={2.5} fill="url(#yieldTrendGrad)" activeDot={{ r: 5, fill: '#006874', stroke: '#FFFFFF', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card bento-full">
              <div className="section-title">{t.featureImportance}</div>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={importanceData} layout="vertical" margin={{ left: 30, right: 20 }}>
                  <XAxis type="number" tick={{ fill: '#717970', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fill: 'var(--md-sys-color-on-surface)', fontSize: 12.5, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<M3ChartTooltip unit="%" />} cursor={{ fill: 'rgba(20, 108, 46, 0.05)' }} />
                  <Bar dataKey="value" name="Weight" fill="#146C2E" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <ModuleLogsCard
        title="Yield Prediction Logs"
        logs={logs}
        onSelect={(log) => { if (log.payload?.predicted_yield_per_ha) setResult(log.payload); }}
        onDelete={handleDeleteLog}
      />
    </div>
  );
}
