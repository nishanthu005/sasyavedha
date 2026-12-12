import React, { useEffect, useState } from 'react';
import { FiCopy, FiEdit2, FiKey, FiPlus, FiSave, FiTrash2, FiX } from 'react-icons/fi';
import { createApiKey, deleteApiKey, getApiKeys, updateApiKey } from '../context/api';
import { M3PageHero } from '../components/M3UI';

const emptyKey = { name: '', key: '', service: 'weather', isActive: true };

export default function ApiManagement() {
  const [apiKeys, setApiKeys] = useState([]);
  const [form, setForm] = useState(emptyKey);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [message, setMessage] = useState('');

  const loadKeys = () => {
    getApiKeys()
      .then(res => setApiKeys(res.data.keys || []))
      .catch(() => setMessage('Only owner or manager roles can view API keys.'));
  };

  useEffect(() => { loadKeys(); }, []);

  const openAdd = () => {
    setEditingKey(null);
    setForm(emptyKey);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingKey(item);
    setForm({ name: item.name, key: item.key, service: item.service, isActive: item.isActive });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingKey) await updateApiKey(editingKey.id, form);
      else await createApiKey(form);
      await loadKeys();
      setModalOpen(false);
      setMessage('API key saved to SQLite.');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Unable to save API key.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteApiKey(id);
      await loadKeys();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Unable to delete API key.');
    }
  };

  const handleToggle = async (item) => {
    try {
      await updateApiKey(item.id, { ...item, isActive: !item.isActive });
      await loadKeys();
    } catch {}
  };

  const maskApiKey = (k) => (k.length <= 8 ? '••••' : `${k.slice(0, 4)}••••${k.slice(-4)}`);

  return (
    <div className="fade-in">
      <M3PageHero
        badge="External Integrations"
        title="API Management"
        subtitle="Store and manage weather, satellite, and IoT integration keys securely in SQLite."
        right={
          <button type="button" className="landing-cta-primary" style={{ padding: '9px 18px', fontSize: '13.5px' }} onClick={openAdd}>
            <FiPlus size={15} /> Add API Key
          </button>
        }
      />

      {message && <div className="m3-alert m3-alert-info">{message}</div>}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Configured Keys</div>
        </div>
        {apiKeys.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
            No API keys configured yet. Click <strong>Add API Key</strong> to store an integration credential.
          </div>
        ) : (
          <div>
            {apiKeys.map((item, i) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '14px 18px',
                  borderBottom: i < apiKeys.length - 1 ? '1px solid #F0F2F0' : 'none',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="icon-chip" style={{ width: '36px', height: '36px', borderRadius: '8px' }}><FiKey size={15} /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{item.name}</div>
                    <div style={{ fontSize: '12.5px', color: 'var(--md-sys-color-on-surface-variant)', fontFamily: 'JetBrains Mono, monospace' }}>
                      {item.service} · {maskApiKey(item.key)}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className={`status-pill ${item.isActive ? 'status-success' : 'status-danger'}`}
                    style={{ border: 'none', cursor: 'pointer' }}
                  >
                    {item.isActive ? 'Active' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '6px 10px', fontSize: '12px' }}
                    onClick={() => { navigator.clipboard?.writeText(item.key); setMessage('Copied API key.'); }}
                  >
                    <FiCopy size={13} />
                  </button>
                  <button type="button" className="btn btn-outline" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => openEdit(item)}>
                    <FiEdit2 size={13} />
                  </button>
                  <button type="button" className="btn btn-outline" style={{ padding: '6px 10px', fontSize: '12px', color: 'var(--md-sys-color-error)' }} onClick={() => handleDelete(item.id)}>
                    <FiTrash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="m3-modal-backdrop" onClick={() => setModalOpen(false)}>
          <form className="m3-modal-dialog" onSubmit={handleSave} onClick={e => e.stopPropagation()} style={{ maxWidth: '480px', padding: '24px' }}>
            <div className="section-title">{editingKey ? 'Edit API Key' : 'Add New API Key'}</div>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label>API Name</label>
                <input className="input" placeholder="e.g. NASA Earth Data" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div>
                <label>Service Type</label>
                <select className="select" value={form.service} onChange={e => setForm(prev => ({ ...prev, service: e.target.value }))}>
                  <option value="weather">Weather</option>
                  <option value="satellite">Satellite</option>
                  <option value="soil">Soil Data</option>
                  <option value="iot">IoT Sensors</option>
                </select>
              </div>
              <div>
                <label>API Key</label>
                <input className="input" type="password" placeholder="Paste key" value={form.key} onChange={e => setForm(prev => ({ ...prev, key: e.target.value }))} required />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}><FiX size={14} /> Cancel</button>
              <button type="submit" className="btn btn-green"><FiSave size={14} /> Save Key</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
