import React, { useEffect, useMemo, useState } from 'react';
import { FiBarChart2, FiEdit2, FiLayers, FiPlus, FiSave, FiX } from 'react-icons/fi';
import { createFarm, getFarms, updateFarm } from '../context/api';
import { M3ErrorBanner, M3PageHero } from '../components/M3UI';

const emptyFarm = { name: '', location: '', area: '', fields: '', status: 'Active', crops: '' };

export default function FarmManagement({ setCurrentPage }) {
  const [farms, setFarms] = useState([]);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState(null);
  const [form, setForm] = useState(emptyFarm);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const loadFarms = () =>
    getFarms()
      .then(response => setFarms(response.data.farms))
      .catch(() => setMessage('Could not load farms.'))
      .finally(() => setLoading(false));

  useEffect(() => { loadFarms(); }, []);

  const summary = useMemo(() => ({
    farms: farms.length,
    area: Math.round(farms.reduce((sum, farm) => sum + Number(farm.area), 0) * 10) / 10,
    fields: farms.reduce((sum, farm) => sum + Number(farm.fields), 0),
    active: farms.filter(farm => farm.status === 'Active').length,
  }), [farms]);

  const openAdd = () => {
    setEditingFarm(null);
    setForm(emptyFarm);
    setFormOpen(true);
  };

  const openEdit = (farm) => {
    setEditingFarm(farm);
    setForm({ ...farm, crops: farm.crops.join(', ') });
    setFormOpen(true);
  };

  const saveFarm = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      area: Number(form.area),
      fields: Number(form.fields),
      crops: form.crops.split(',').map(crop => crop.trim()).filter(Boolean),
    };
    try {
      if (editingFarm) await updateFarm(editingFarm.id, payload);
      else await createFarm(payload);
      await loadFarms();
      setMessage(`${payload.name} saved to SQLite.`);
      setFormOpen(false);
      setEditingFarm(null);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Farm could not be saved.');
    }
  };

  return (
    <div className="fade-in">
      <M3PageHero
        badge="Multi-Farm Operations"
        title="Farm Management"
        subtitle="Manage multi-farm properties, field counts, and crop portfolios."
        right={
          <button type="button" className="landing-cta-primary" style={{ padding: '9px 18px', fontSize: '13.5px' }} onClick={openAdd}>
            <FiPlus size={15} /> Add Farm
          </button>
        }
      />

      {message && <div className="m3-alert m3-alert-info">{message}</div>}

      <div className="kpi-strip">
        {[
          { label: 'Total Farms', value: summary.farms, color: 'var(--md-sys-color-primary)' },
          { label: 'Total Area', value: `${summary.area} ha`, color: 'var(--md-sys-color-tertiary)' },
          { label: 'Total Fields', value: summary.fields, color: 'var(--md-sys-color-warning)' },
          { label: 'Active Farms', value: summary.active, color: 'var(--md-sys-color-primary)' },
        ].map(k => (
          <div key={k.label} className="kpi-cell">
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}>{k.label}</span>
            <div className="stat-value" style={{ fontSize: '28px', color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Farm Portfolio</div>
        </div>
        {loading ? (
          <div style={{ padding: '28px', color: 'var(--md-sys-color-on-surface-variant)' }}>Loading saved farms…</div>
        ) : farms.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
            No farms saved yet. Click <strong>Add Farm</strong> to create your first property.
          </div>
        ) : (
          <div>
            {farms.map((farm, i) => {
              const active = selectedFarm === farm.id;
              return (
                <div
                  key={farm.id}
                  style={{
                    padding: '16px 20px',
                    background: active ? '#F4F8F4' : '#FFFFFF',
                    borderBottom: i < farms.length - 1 ? '1px solid #F0F2F0' : 'none',
                    borderLeft: active ? '3px solid var(--md-sys-color-primary)' : '3px solid transparent',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFarm(active ? null : farm.id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--md-sys-color-on-surface)', width: '100%', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '2px' }}>{farm.name}</div>
                        <div style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)', marginBottom: '8px' }}>{farm.location}</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {farm.crops.map(crop => <span key={crop} className="tag tag-gray" style={{ borderRadius: '6px' }}>{crop}</span>)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ textAlign: 'right', fontSize: '12.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                          <div><strong>{farm.area} ha</strong> · {farm.fields} fields</div>
                          <div>Updated {new Date(farm.updated_at).toLocaleDateString()}</div>
                        </div>
                        <span className={`status-pill ${farm.status === 'Active' ? 'status-success' : 'status-warning'}`}>{farm.status}</span>
                      </div>
                    </div>
                  </button>

                  {active && (
                    <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #E4E7E4', display: 'flex', gap: '8px', flexWrap: 'wrap', animation: 'fadeIn 0.18s var(--ease-expressive)' }}>
                      <button type="button" className="btn btn-secondary" onClick={() => setCurrentPage?.('analytics')}><FiBarChart2 size={14} /> View Analytics</button>
                      <button type="button" className="btn btn-secondary" onClick={() => setCurrentPage?.('dashboard')}><FiLayers size={14} /> Open Fields</button>
                      <button type="button" className="btn btn-outline" onClick={() => openEdit(farm)}><FiEdit2 size={14} /> Edit Farm</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {formOpen && (
        <div className="m3-modal-backdrop" onClick={() => setFormOpen(false)}>
          <form className="m3-modal-dialog" onSubmit={saveFarm} onClick={e => e.stopPropagation()} style={{ maxWidth: '520px', padding: '24px' }}>
            <div className="section-title">{editingFarm ? 'Edit Farm' : 'Add New Farm'}</div>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label>Farm Name</label>
                <input className="input" placeholder="e.g. Green Valley Estate" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div>
                <label>Location</label>
                <input className="input" placeholder="e.g. Nashik, Maharashtra" value={form.location} onChange={e => setForm(prev => ({ ...prev, location: e.target.value }))} required />
              </div>
              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label>Area (hectares)</label>
                  <input className="input" type="number" min="0.1" step="0.1" placeholder="12.5" value={form.area} onChange={e => setForm(prev => ({ ...prev, area: e.target.value }))} required />
                </div>
                <div>
                  <label>Number of Fields</label>
                  <input className="input" type="number" min="0" placeholder="4" value={form.fields} onChange={e => setForm(prev => ({ ...prev, fields: e.target.value }))} required />
                </div>
              </div>
              <div>
                <label>Crops (comma separated)</label>
                <input className="input" placeholder="Rice, Tomato, Wheat" value={form.crops} onChange={e => setForm(prev => ({ ...prev, crops: e.target.value }))} required />
              </div>
              <div>
                <label>Status</label>
                <select className="select" value={form.status} onChange={e => setForm(prev => ({ ...prev, status: e.target.value }))}>
                  <option>Active</option>
                  <option>Maintenance</option>
                  <option>Inactive</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}><FiX size={14} /> Cancel</button>
              <button type="submit" className="btn btn-green"><FiSave size={14} /> Save Farm</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
