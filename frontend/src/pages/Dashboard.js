import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, ReferenceLine } from 'recharts';
import { FiActivity, FiAlertTriangle, FiArrowRight, FiDroplet, FiEdit3, FiMapPin, FiPlus, FiSave, FiTrash2, FiTrendingUp, FiX } from 'react-icons/fi';
import { GiPlantRoots } from 'react-icons/gi';
import { createField, deleteField, getDashboard, getFieldDashboard, seedSampleFields, updateFieldCrop } from '../context/api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { useLocation } from '../context/LocationContext';
import { M3ChartTooltip } from '../components/M3UI';

export default function Dashboard({ setCurrentPage }) {
  const { user } = useAuth();
  const { t } = useLang();
  const { state, district, season, defaultCrop, setDefaultCrop, availableCrops } = useLocation();
  const locationQuery = `${district}, ${state}`;
  const cacheKey = user?.id ? `sasyavedha_dashboard_cache_${user.id}` : null;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedField, setSelectedField] = useState(null);
  const [editingField, setEditingField] = useState(null);
  const [tempCrop, setTempCrop] = useState('');
  const [chartWindow, setChartWindow] = useState('6D');
  const [addOpen, setAddOpen] = useState(false);
  const [newField, setNewField] = useState({ name: '', crop: defaultCrop || 'Rice', area: 1.5, soil_moisture: 58, stage: 'Vegetative' });

  const refreshDashboard = async (fieldId = selectedField) => {
    const response = fieldId
      ? await getFieldDashboard(fieldId, locationQuery, defaultCrop)
      : await getDashboard(locationQuery, defaultCrop);
    setData(response.data);
    if (cacheKey) {
      try { localStorage.setItem(cacheKey, JSON.stringify(response.data)); } catch {}
    }
  };

  const handleCropChange = async (fieldId, newCrop) => {
    try {
      setLoading(true);
      await updateFieldCrop(fieldId, newCrop);
      await refreshDashboard();
      setEditingField(null);
      setTempCrop('');
    } catch {
      setEditingField(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddField = async (e) => {
    e.preventDefault();
    try {
      await createField({ ...newField, area: Number(newField.area), soil_moisture: Number(newField.soil_moisture) });
      setAddOpen(false);
      setNewField({ name: '', crop: defaultCrop || 'Rice', area: 1.5, soil_moisture: 58, stage: 'Vegetative' });
      await refreshDashboard(null);
    } catch {}
  };

  const handleDeleteField = async (fieldId) => {
    try {
      await deleteField(fieldId);
      if (selectedField === fieldId) setSelectedField(null);
      await refreshDashboard(null);
    } catch {}
  };

  const handleSeedSamples = async () => {
    try {
      setLoading(true);
      await seedSampleFields();
      await refreshDashboard(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    if (cacheKey) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          setData(JSON.parse(cached));
          setLoading(false);
        }
      } catch {}
    }

    getDashboard(locationQuery, defaultCrop)
      .then(r => {
        setData(r.data);
        setLoading(false);
        if (cacheKey) {
          try { localStorage.setItem(cacheKey, JSON.stringify(r.data)); } catch {}
        }
      })
      .catch(() => setLoading(false));
  }, [state, district, season, locationQuery, defaultCrop, cacheKey]);

  useEffect(() => {
    if (!selectedField) return;
    setLoading(true);
    getFieldDashboard(selectedField, locationQuery, defaultCrop)
      .then(r => {
        setData(r.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedField, locationQuery, defaultCrop]);

  if (loading && !data) {
    return (
      <div style={{ textAlign: 'center', paddingTop: '80px' }}>
        <div className="spinner" style={{ width: '36px', height: '36px' }} />
      </div>
    );
  }
  if (!data) return <div className="m3-alert m3-alert-error">{t.dashLoadError}</div>;

  const benchmark = data.farm_stats?.district_benchmark;
  const yieldSlice = chartWindow === '3D' ? data.yield_trend.slice(-3) : data.yield_trend;
  const topAlert = data.alerts?.[0];

  return (
    <div className="fade-in">
      <div className="dash-hero-card">
        <div className="gaussian-beams" aria-hidden="true">
          <span className="g-beam gb1" />
          <span className="g-beam gb2" />
          <span className="g-beam gb3" />
          <span className="g-beam gb4" />
        </div>
        <div className="noise-overlay" aria-hidden="true" />
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 700, letterSpacing: '-0.025em', color: '#FFFFFF', marginBottom: '4px' }}>
              {user?.username ? `${user.username}'s Farm Overview` : t.dashTitle}
            </h1>
            <p style={{ fontSize: '13.5px', color: 'rgba(248, 250, 248, 0.75)' }}>
              {district}, {state} · {season} {t.locationSeason}
              {data.fields.length ? ` · ${data.fields.length} fields · ${data.farm_stats.total_area || 0} ha` : ''}
            </p>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '8px 14px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.12)',
            border: '1px solid rgba(255, 255, 255, 0.22)',
            backdropFilter: 'blur(8px)',
          }}>
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{t.defaultCrop}:</span>
            <select
              aria-label={t.defaultCrop}
              value={defaultCrop}
              onChange={(e) => setDefaultCrop(e.target.value)}
              style={{
                width: 'auto',
                background: 'rgba(7, 11, 8, 0.65)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                borderRadius: '8px',
                padding: '5px 10px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {availableCrops.map(c => (
                <option key={c} value={c} style={{ color: '#111612', background: '#FFFFFF' }}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Top Row: Reference-Inspired Portfolio Hero Chart + 3 Soft Tonal Asset Tiles */}
      <div className="split-hero-tiles">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: 'linear-gradient(180deg, #F3F9F4 0%, #FFFFFF 100%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <div className="stat-value" style={{ fontSize: '30px', color: '#111612' }}>
                {data.farm_stats.predicted_yield != null ? `${data.farm_stats.predicted_yield} t/ha` : '--'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--md-sys-color-on-surface-variant)', marginTop: '3px', fontWeight: 500 }}>
                {benchmark != null ? `${t.predictedYield} · Avg ${benchmark} t/ha` : `${t.predictedYield} · Add a field to forecast`}
              </div>
            </div>
            {yieldSlice.length > 0 && (
              <div style={{ display: 'flex', gap: '4px', background: '#FFFFFF', padding: '3px', borderRadius: '8px', border: '1px solid #E3E7E3' }}>
                {['3D', '6D'].map(win => (
                  <button
                    key={win}
                    type="button"
                    onClick={() => setChartWindow(win)}
                    style={{
                      border: 'none',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: chartWindow === win ? '#111612' : 'transparent',
                      color: chartWindow === win ? '#FFFFFF' : 'var(--md-sys-color-on-surface-variant)',
                    }}
                  >
                    {win}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ height: '145px', marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {yieldSlice.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={yieldSlice} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="yieldSpark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#146C2E" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#146C2E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fill: '#717970', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis hide domain={['dataMin - 0.3', 'dataMax + 0.3']} />
                  <Tooltip content={<M3ChartTooltip unit=" t/ha" />} cursor={{ stroke: '#146C2E', strokeDasharray: '3 3' }} />
                  {benchmark && <ReferenceLine y={benchmark} stroke="#D97706" strokeDasharray="3 3" />}
                  <Area type="monotone" dataKey="yield" name={t.predictedYield} stroke="#146C2E" strokeWidth={2.2} fill="url(#yieldSpark)" activeDot={{ r: 5, fill: '#146C2E', stroke: '#FFFFFF', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                No yield data yet — add a field below or open <strong>Yield Prediction</strong>.
              </div>
            )}
          </div>
        </div>

        <div className="tiles-3">
          <div className="tonal-tile tonal-violet">
            <div>
              <div className="stat-value" style={{ fontSize: '24px' }}>
                {data.farm_stats.health_score != null ? `${data.farm_stats.health_score}%` : '--'}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.72, marginTop: '3px' }}>{t.cropHealth}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="tonal-icon-box"><FiActivity size={16} color="#5B21B6" /></span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#5B21B6' }}>{data.fields.length} fields</span>
            </div>
          </div>

          <div className="tonal-tile tonal-sage">
            <div>
              <div className="stat-value" style={{ fontSize: '24px' }}>
                {data.farm_stats.water_saved_pct != null ? `${data.farm_stats.water_saved_pct}%` : '--'}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.72, marginTop: '3px' }}>{t.waterSaved}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="tonal-icon-box"><FiDroplet size={16} color="#146C2E" /></span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#146C2E' }}>Open-Meteo</span>
            </div>
          </div>

          <div className="tonal-tile tonal-amber">
            <div>
              <div className="stat-value" style={{ fontSize: '24px' }}>{data.farm_stats.active_alerts}</div>
              <div style={{ fontSize: '12px', opacity: 0.72, marginTop: '3px' }}>{t.activeAlerts}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="tonal-icon-box"><FiAlertTriangle size={16} color="#B45309" /></span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#B45309' }}>Live check</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Minimal Weather Chart */}
      <div className="card mb-20">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>{t.weeklyWeather} · {district}</div>
          <span className={`tag ${data.weather_source?.includes('Live') ? 'tag-green' : 'tag-gray'}`} style={{ borderRadius: '6px' }}>
            {data.weather_source || 'Forecast'}
          </span>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={data.weather} barGap={6}>
            <XAxis dataKey="day" tick={{ fill: '#717970', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#717970', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<M3ChartTooltip />} cursor={{ fill: 'rgba(20, 108, 46, 0.05)' }} />
            <Bar dataKey="temp" name={t.temp} fill="#D97706" radius={[6, 6, 0, 0]} />
            <Bar dataKey="rain" name={t.moisture} fill="#006874" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Row: Clean Tabular My Fields + Dark Obsidian Noisy Gaussian Alert Callout */}
      <div className="split-table-alerts">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="section-title" style={{ marginBottom: 0 }}>{t.myFields} · {state}</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {data.fields.length === 0 && (
                <button type="button" className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={handleSeedSamples}>
                  Load Sample Fields
                </button>
              )}
              <button type="button" className="btn btn-green" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setAddOpen(true)}>
                <FiPlus size={14} /> Add Field
              </button>
            </div>
          </div>

          {data.fields.length === 0 ? (
            <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
              <div style={{ fontWeight: 700, fontSize: '15px', marginBottom: '4px', color: 'var(--md-sys-color-on-surface)' }}>
                No fields added for {user?.username || 'this account'} yet
              </div>
              <div style={{ fontSize: '13px', marginBottom: '14px' }}>
                Add your own plot or load sample fields to track soil moisture and yield predictions.
              </div>
              <button type="button" className="btn btn-green" onClick={() => setAddOpen(true)}>
                <FiPlus size={14} /> Add Your First Field
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Crop</th>
                    <th>Area</th>
                    <th>Moisture</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.fields.map(f => {
                    const isSelected = selectedField === f.id;
                    const isEditing = editingField === f.id;
                    return (
                      <tr
                        key={f.id}
                        className={isSelected ? 'row-selected' : ''}
                        onClick={() => setSelectedField(isSelected ? null : f.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#111612', color: '#A6F4B9', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <GiPlantRoots size={14} />
                            </span>
                            <div>
                              <div style={{ fontWeight: 700 }}>{f.name}</div>
                              <div style={{ fontSize: '11.5px', color: 'var(--md-sys-color-outline)' }}>{f.stage}</div>
                            </div>
                          </div>
                        </td>
                        <td onClick={e => e.stopPropagation()}>
                          {isEditing ? (
                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                              <select className="select" value={tempCrop} onChange={e => setTempCrop(e.target.value)} style={{ padding: '4px 8px', fontSize: '12px', width: 'auto' }}>
                                {availableCrops.map(c => <option key={c} value={c}>{c}</option>)}
                              </select>
                              <button type="button" className="btn btn-green" style={{ padding: '4px 8px', fontSize: '11px' }} onClick={() => handleCropChange(f.id, tempCrop)}>
                                <FiSave size={12} />
                              </button>
                              <button type="button" className="btn btn-outline" style={{ padding: '4px 7px', fontSize: '11px' }} onClick={() => setEditingField(null)}>
                                <FiX size={12} />
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontWeight: 600 }}>{f.crop}</span>
                          )}
                        </td>
                        <td style={{ fontVariantNumeric: 'tabular-nums' }}>{f.area} ha</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: '68px' }}>
                            <div className="progress-bar" style={{ flex: 1, height: '6px' }}>
                              <div className="progress-fill" style={{ width: `${f.soil_moisture}%`, background: f.soil_moisture < 45 ? '#BA1A1A' : '#146C2E' }} />
                            </div>
                            <span style={{ fontSize: '12px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{f.soil_moisture}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`tag ${f.health === 'Good' ? 'tag-green' : 'tag-orange'}`} style={{ borderRadius: '6px' }}>
                            {f.health}
                          </span>
                        </td>
                        <td onClick={e => e.stopPropagation()} style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button type="button" className="btn btn-outline" style={{ padding: '5px 8px', marginRight: '4px' }} onClick={() => { setEditingField(f.id); setTempCrop(f.crop); }}>
                            <FiEdit3 size={12} />
                          </button>
                          <button type="button" className="btn btn-outline" style={{ padding: '5px 8px', color: 'var(--md-sys-color-error)' }} onClick={() => handleDeleteField(f.id)}>
                            <FiTrash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Dark Noisy Gaussian Smart Alert Callout Card */}
        <div style={{ display: 'grid', gap: '14px' }}>
          {topAlert ? (
            <div className="page-hero-banner" style={{ marginBottom: 0, padding: '24px' }}>
              <div className="gaussian-beams" aria-hidden="true">
                <span className="g-beam gb1" />
                <span className="g-beam gb2" />
                <span className="g-beam gb3" />
              </div>
              <div className="noise-overlay" aria-hidden="true" />
              <div style={{ position: 'relative', zIndex: 2 }}>
                <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#A6F4B9', marginBottom: '8px' }}>
                  {topAlert.category || 'Smart Alert'} · {topAlert.severity}
                </div>
                <h3 style={{ fontSize: '19px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3, marginBottom: '8px' }}>
                  {topAlert.message}
                </h3>
                <p style={{ fontSize: '12.5px', color: 'rgba(248, 250, 248, 0.7)', marginBottom: '18px' }}>
                  {topAlert.time}
                </p>
                {topAlert.action_tab && setCurrentPage && (
                  <button type="button" className="landing-cta-primary" style={{ padding: '9px 18px', fontSize: '13px' }} onClick={() => setCurrentPage(topAlert.action_tab)}>
                    {topAlert.action_label || 'Open Module'} <FiArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="page-hero-banner" style={{ marginBottom: 0, padding: '24px' }}>
              <div className="gaussian-beams" aria-hidden="true">
                <span className="g-beam gb1" />
                <span className="g-beam gb2" />
                <span className="g-beam gb3" />
              </div>
              <div className="noise-overlay" aria-hidden="true" />
              <div style={{ position: 'relative', zIndex: 2 }}>
                <div style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#A6F4B9', marginBottom: '8px' }}>
                  Getting Started
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3, marginBottom: '8px' }}>
                  Start tracking your own farm fields.
                </h3>
                <p style={{ fontSize: '12.5px', color: 'rgba(248, 250, 248, 0.7)', marginBottom: '18px' }}>
                  Alerts, moisture scores, and yield trends appear here as soon as you add a field.
                </p>
                <button type="button" className="landing-cta-primary" style={{ padding: '9px 18px', fontSize: '13px' }} onClick={() => setAddOpen(true)}>
                  Add Field <FiArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {data.alerts.slice(1).map((a, i) => (
            <div key={i} className="card" style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>{a.message}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--md-sys-color-outline)', marginTop: '2px' }}>{a.time}</div>
              </div>
              {a.action_tab && setCurrentPage && (
                <button type="button" className="btn btn-outline" style={{ padding: '6px 10px', fontSize: '11.5px', flexShrink: 0 }} onClick={() => setCurrentPage(a.action_tab)}>
                  {a.action_label || 'Open'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {addOpen && (
        <div className="m3-modal-backdrop" onClick={() => setAddOpen(false)}>
          <form className="m3-modal-dialog" onSubmit={handleAddField} onClick={e => e.stopPropagation()} style={{ maxWidth: '460px', padding: '24px' }}>
            <div className="section-title">Add Field to Your Farm</div>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label>Field Name</label>
                <input className="input" placeholder="e.g. North Paddy Plot" value={newField.name} onChange={e => setNewField(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label>Crop</label>
                  <select className="select" value={newField.crop} onChange={e => setNewField(p => ({ ...p, crop: e.target.value }))}>
                    {availableCrops.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label>Area (ha)</label>
                  <input className="input" type="number" step="0.1" min="0.1" value={newField.area} onChange={e => setNewField(p => ({ ...p, area: e.target.value }))} required />
                </div>
              </div>
              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label>Soil Moisture (%)</label>
                  <input className="input" type="number" min="5" max="100" value={newField.soil_moisture} onChange={e => setNewField(p => ({ ...p, soil_moisture: e.target.value }))} required />
                </div>
                <div>
                  <label>Growth Stage</label>
                  <select className="select" value={newField.stage} onChange={e => setNewField(p => ({ ...p, stage: e.target.value }))}>
                    <option value="Vegetative">Vegetative</option>
                    <option value="Tillering">Tillering</option>
                    <option value="Flowering">Flowering</option>
                    <option value="Harvest">Harvest</option>
                  </select>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setAddOpen(false)}><FiX size={14} /> Cancel</button>
              <button type="submit" className="btn btn-green"><FiSave size={14} /> Save Field</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
