import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { GiTestTubes } from 'react-icons/gi';
import { deleteModuleHistory, getFertilizer, getModuleHistory } from '../context/api';
import { useLang } from '../context/LanguageContext';
import { useLocation } from '../context/LocationContext';
import { getCropLabel } from '../context/cropLocalization';
import { M3ChartTooltip, M3ErrorBanner, M3PageHero, ModuleLogsCard } from '../components/M3UI';

const crops = ['Rice', 'Wheat', 'Maize', 'Tomato', 'Cotton'];
const TARGET_NPK = { nitrogen: 140, phosphorus: 60, potassium: 80 };

export default function Fertilizer() {
  const { t, lang } = useLang();
  const { defaultCrop } = useLocation();
  const [form, setForm] = useState({
    crop: crops.includes(defaultCrop) ? defaultCrop : 'Rice',
    nitrogen: 80,
    phosphorus: 35,
    potassium: 45,
    ph: 6.3,
    area: 2,
  });
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = () => getModuleHistory('fertilizer').then(r => setLogs(r.data.logs || [])).catch(() => {});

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
      const res = await getFertilizer(form);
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

  const npkChartData = [
    { nutrient: 'Nitrogen (N)', current: form.nitrogen, target: TARGET_NPK.nitrogen },
    { nutrient: 'Phosphorus (P)', current: form.phosphorus, target: TARGET_NPK.phosphorus },
    { nutrient: 'Potassium (K)', current: form.potassium, target: TARGET_NPK.potassium },
  ];

  const phPct = Math.min(Math.max(((form.ph - 4) / 6) * 100, 0), 100);

  return (
    <div className="fade-in">
      <M3PageHero
        badge="Soil N-P-K Balance"
        title={t.fertilizerTitle}
        subtitle={t.fertilizerSub}
      />

      <M3ErrorBanner message={error} />

      <div className="split-workbench">
        <div className="card">
          <div className="section-title">{t.soilTest}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label>{t.cropType}</label>
              <select className="select" value={form.crop} onChange={e => update('crop', e.target.value)}>
                {crops.map(c => <option key={c} value={c}>{getCropLabel(c, lang)}</option>)}
              </select>
            </div>
            {[
              { key: 'nitrogen', label: t.nitrogen },
              { key: 'phosphorus', label: t.phosphorus },
              { key: 'potassium', label: t.potassium },
              { key: 'ph', label: t.ph, step: 0.1 },
              { key: 'area', label: t.area, step: 0.1 },
            ].map(f => (
              <div key={f.key} style={{ gridColumn: f.key === 'area' ? '1 / -1' : 'span 1' }}>
                <label>{f.label}</label>
                <input
                  type="number"
                  className="input"
                  value={form[f.key]}
                  step={f.step || 1}
                  onChange={e => update(f.key, parseFloat(e.target.value) || 0)}
                />
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-green" onClick={submit} disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" /> {t.fertAnalyzing}</> : t.getRecommendations}
          </button>
        </div>

        <div style={{ display: 'grid', gap: '16px' }}>
          <div className="card">
            <div className="section-title">Soil N-P-K vs Target Range (kg/ha)</div>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={npkChartData} barGap={6}>
                <CartesianGrid stroke="#E4E7E4" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="nutrient" tick={{ fill: 'var(--md-sys-color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--md-sys-color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<M3ChartTooltip unit=" kg/ha" />} cursor={{ fill: 'rgba(20, 108, 46, 0.05)' }} />
                <Legend />
                <Bar dataKey="current" name="Your Soil" fill="#146C2E" radius={[5, 5, 0, 0]} />
                <Bar dataKey="target" name="Target" fill="#94A3B8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>

            <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #EAECEA' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                <span>Soil pH Scale (4.0 – 10.0)</span>
                <span style={{ color: form.ph >= 6 && form.ph <= 7.5 ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-warning)' }}>
                  pH {form.ph}
                </span>
              </div>
              <div style={{ position: 'relative', height: '10px', borderRadius: '9999px', background: 'linear-gradient(90deg, #DC2626 0%, #D97706 25%, #16A34A 45%, #16A34A 60%, #0284C7 100%)' }}>
                <div style={{
                  position: 'absolute',
                  left: `calc(${phPct}% - 7px)`,
                  top: '-3px',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '3px solid #111612',
                }} />
              </div>
            </div>
          </div>

          {!result && !loading && (
            <div className="card card-tonal" style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '18px 20px' }}>
              <div className="icon-chip" style={{ borderRadius: '10px' }}><GiTestTubes size={18} /></div>
              <div style={{ fontSize: '13.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>{t.enterSoilData}</div>
            </div>
          )}

          {result && (
            <div className="card fade-in" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA' }}>
                <div className="section-title" style={{ marginBottom: 0 }}>{t.prescription}</div>
              </div>
              <div>
                {result.prescription && Object.entries(result.prescription).map(([nutrient, advice]) => (
                  <div key={nutrient} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '12px 18px', borderBottom: '1px solid #F0F2F0' }}>
                    <strong style={{ textTransform: 'capitalize', fontSize: '13.5px' }}>{nutrient}</strong>
                    <span style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)' }}>{advice}</span>
                  </div>
                ))}
                <div style={{ padding: '12px 18px', background: '#F8FAF8', fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                  <strong>Organic:</strong> {result.organic_option} · <strong>Schedule:</strong> {result.application_schedule}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ModuleLogsCard
        title="Fertilizer Advisor Logs"
        logs={logs}
        onSelect={(log) => {
          if (log.payload?.prescription) {
            setResult(log.payload);
            if (log.payload.inputs) {
              setForm(f => ({ ...f, crop: log.crop || f.crop, ...log.payload.inputs }));
            }
          }
        }}
        onDelete={handleDeleteLog}
      />
    </div>
  );
}
