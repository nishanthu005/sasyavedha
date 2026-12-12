import React, { useState, useEffect } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FiCloudRain, FiDroplet, FiSun } from 'react-icons/fi';
import { deleteModuleHistory, getIrrigation, getModuleHistory } from '../context/api';
import { useLang } from '../context/LanguageContext';
import { useLocation } from '../context/LocationContext';
import { getCropLabel, getLocalizedApiText } from '../context/cropLocalization';
import { M3ChartTooltip, M3ErrorBanner, M3PageHero, ModuleLogsCard } from '../components/M3UI';

const crops = ['Rice', 'Wheat', 'Tomato', 'Maize', 'Cotton'];
const urgencyTag = { HIGH: 'tag-red', MEDIUM: 'tag-orange', LOW: 'tag-green' };

export default function Irrigation() {
  const { t, lang } = useLang();
  const { district, state, defaultCrop } = useLocation();
  const [form, setForm] = useState({
    crop: crops.includes(defaultCrop) ? defaultCrop : 'Rice',
    location: `${district}, ${state}`,
    field_area: 2,
  });
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadLogs = () => getModuleHistory('irrigation').then(r => setLogs(r.data.logs || [])).catch(() => {});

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
      const res = await getIrrigation(form);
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

  return (
    <div className="fade-in">
      <M3PageHero
        badge="Evapotranspiration + 7-Day Forecast"
        title={t.irrigationTitle}
        subtitle={t.irrigationSub}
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
            <input type="number" className="input" value={form.field_area} step={0.1} onChange={e => update('field_area', parseFloat(e.target.value) || 0)} />
          </div>
          <button type="button" className="btn btn-cyan" onClick={submit} disabled={loading} style={{ height: '39px' }}>
            {loading ? <><span className="spinner" /> {t.calculating}</> : t.getAdvice}
          </button>
        </div>
      </div>

      {!result && !loading && (
        <div className="card card-tonal" style={{ textAlign: 'center', padding: '56px 24px' }}>
          <div className="icon-chip" style={{ margin: '0 auto 12px', width: '46px', height: '46px', borderRadius: '12px' }}>
            <FiDroplet size={20} />
          </div>
          <div style={{ fontWeight: 700, fontSize: '15.5px' }}>{t.getAdvice}</div>
          <div style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)', marginTop: '4px' }}>
            Visualizes 7-day rainfall, temperature, and exact field water balance.
          </div>
        </div>
      )}

      {result && (
        <div className="fade-in">
          <div className="tiles-3" style={{ marginBottom: '18px' }}>
            <div className="tonal-tile tonal-sage">
              <div>
                <div style={{ fontSize: '18px', fontWeight: 800 }}>{getLocalizedApiText(result.recommended_time, lang)}</div>
                <div style={{ fontSize: '12px', opacity: 0.72, marginTop: '4px' }}>Action Recommendation</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tonal-icon-box"><FiDroplet size={16} color="#146C2E" /></span>
                <span className={`tag ${urgencyTag[result.urgency] || 'tag-green'}`} style={{ borderRadius: '6px' }}>{result.urgency}</span>
              </div>
            </div>
            <div className="tonal-tile tonal-aqua">
              <div>
                <div className="stat-value" style={{ fontSize: '28px' }}>{result.water_needed_liters} L</div>
                <div style={{ fontSize: '12px', opacity: 0.72, marginTop: '4px' }}>{t.waterNeeded}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tonal-icon-box"><FiCloudRain size={16} color="#006874" /></span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#006874' }}>7-day total</span>
              </div>
            </div>
            <div className="tonal-tile tonal-amber">
              <div>
                <div className="stat-value" style={{ fontSize: '28px' }}>{result.evapotranspiration_mm} mm</div>
                <div style={{ fontSize: '12px', opacity: 0.72, marginTop: '4px' }}>{t.evapotranspiration}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tonal-icon-box"><FiSun size={16} color="#B45309" /></span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#B45309' }}>Daily ET₀</span>
              </div>
            </div>
          </div>

          <div className="card mb-20">
            <div className="section-title">7-Day Rainfall &amp; Temperature Balance</div>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={result.weekly_schedule}>
                <CartesianGrid stroke="#E4E7E4" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: 'var(--md-sys-color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="rain" tick={{ fill: 'var(--md-sys-color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="temp" orientation="right" tick={{ fill: 'var(--md-sys-color-on-surface-variant)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<M3ChartTooltip />} />
                <Bar yAxisId="rain" dataKey="rain" name="Rain (mm)" fill="#006874" radius={[5, 5, 0, 0]} />
                <Line yAxisId="temp" type="monotone" dataKey="temp" name="Temp (°C)" stroke="#D97706" strokeWidth={2.5} dot={{ r: 3.5 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA' }}>
              <div className="section-title" style={{ marginBottom: 0 }}>{t.weeklySchedule}</div>
            </div>
            <div className="schedule-7">
              {result.weekly_schedule.map((day, i) => {
                const statusColor = day.rain > 0
                  ? 'var(--md-sys-color-tertiary)'
                  : day.irrigate
                    ? 'var(--md-sys-color-error)'
                    : 'var(--md-sys-color-primary)';
                return (
                  <div key={i} style={{ background: '#FFFFFF', padding: '14px 8px', textAlign: 'center' }}>
                    <div style={{ fontWeight: 700, fontSize: '12px', color: 'var(--md-sys-color-on-surface-variant)', marginBottom: '6px' }}>{day.date}</div>
                    <div style={{ margin: '6px 0', color: statusColor }}>
                      {day.rain > 0 ? <FiCloudRain size={18} /> : day.irrigate ? <FiDroplet size={18} /> : <FiSun size={18} />}
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{day.temp}°C</div>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, marginTop: '4px', color: statusColor }}>
                      {day.rain > 0 ? `${day.rain} mm` : day.irrigate ? t.irrigate : t.skip}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <ModuleLogsCard
        title="Smart Irrigation Logs"
        logs={logs}
        onSelect={(log) => { if (log.payload?.weekly_schedule) setResult(log.payload); }}
        onDelete={handleDeleteLog}
      />
    </div>
  );
}
