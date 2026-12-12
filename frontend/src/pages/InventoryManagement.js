import React, { useEffect, useMemo, useState } from 'react';
import { FiBox, FiEdit2, FiPlus, FiSave, FiTrash2, FiX } from 'react-icons/fi';
import { createInventoryItem, deleteInventoryItem, getInventory, updateInventory } from '../context/api';
import { M3ErrorBanner, M3PageHero } from '../components/M3UI';

const blankItem = { name: '', category: 'Fertilizers', quantity: '', unit: 'kg', status: 'In Stock' };
const categories = ['Fertilizers', 'Pesticides', 'Equipment', 'Seeds', 'Tools'];

export default function InventoryManagement() {
  const [inventory, setInventory] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(blankItem);
  const [error, setError] = useState('');

  const load = () =>
    getInventory()
      .then(res => setInventory(res.data.items || []))
      .catch(() => setError('Could not load inventory from backend.'));

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => ({
    total: inventory.length,
    inStock: inventory.filter(item => item.status === 'In Stock').length,
    lowStock: inventory.filter(item => item.status === 'Low Stock').length,
    outStock: inventory.filter(item => item.status === 'Out of Stock').length,
  }), [inventory]);

  const openAdd = () => {
    setEditingItem(null);
    setForm(blankItem);
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm(item);
    setFormOpen(true);
  };

  const saveItem = async (event) => {
    event.preventDefault();
    const payload = { ...form, quantity: Number(form.quantity) };
    try {
      if (editingItem) await updateInventory(editingItem.id, payload);
      else await createInventoryItem(payload);
      await load();
      setFormOpen(false);
    } catch {
      setError('Failed to save inventory item.');
    }
  };

  const removeItem = async (itemId) => {
    try {
      await deleteInventoryItem(itemId);
      await load();
    } catch {
      setError('Failed to delete inventory item.');
    }
  };

  const statusClass = (status) => {
    if (status === 'In Stock') return 'status-success';
    if (status === 'Low Stock') return 'status-warning';
    return 'status-danger';
  };

  return (
    <div className="fade-in">
      <M3PageHero
        badge="SQLite Persisted Stock"
        title="Inventory & Resources"
        subtitle="Track seeds, fertilizers, pesticides, and equipment across your enterprise."
        right={
          <button type="button" className="landing-cta-primary" style={{ padding: '9px 18px', fontSize: '13.5px' }} onClick={openAdd}>
            <FiPlus size={15} /> Add Item
          </button>
        }
      />

      <M3ErrorBanner message={error} />

      <div className="kpi-strip">
        {[
          { label: 'Total Items', value: stats.total, color: 'var(--md-sys-color-on-surface)' },
          { label: 'In Stock', value: stats.inStock, color: 'var(--md-sys-color-primary)' },
          { label: 'Low Stock', value: stats.lowStock, color: 'var(--md-sys-color-warning)' },
          { label: 'Out of Stock', value: stats.outStock, color: 'var(--md-sys-color-error)' },
        ].map(k => (
          <div key={k.label} className="kpi-cell">
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}>{k.label}</span>
            <div className="stat-value" style={{ fontSize: '28px', color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Inventory Stock</div>
        </div>
        <div>
          {inventory.map((item, i) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '14px',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: i < inventory.length - 1 ? '1px solid #F0F2F0' : 'none',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="icon-chip" style={{ width: '36px', height: '36px', borderRadius: '8px' }}><FiBox size={16} /></div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>{item.name}</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                    {item.category} · <strong>{item.quantity} {item.unit}</strong> · Updated {item.lastUpdated}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className={`status-pill ${statusClass(item.status)}`}>{item.status}</span>
                <button type="button" className="btn btn-outline" style={{ padding: '6px 10px', fontSize: '12px' }} onClick={() => openEdit(item)}>
                  <FiEdit2 size={13} /> Edit
                </button>
                <button type="button" className="btn btn-outline" style={{ padding: '6px 10px', fontSize: '12px', color: 'var(--md-sys-color-error)' }} onClick={() => removeItem(item.id)}>
                  <FiTrash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {formOpen && (
        <div className="m3-modal-backdrop" onClick={() => setFormOpen(false)}>
          <form className="m3-modal-dialog" onSubmit={saveItem} onClick={e => e.stopPropagation()} style={{ maxWidth: '480px', padding: '24px' }}>
            <div className="section-title">{editingItem ? 'Edit Inventory Item' : 'Add Inventory Item'}</div>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label>Item Name</label>
                <input className="input" placeholder="Item name" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div>
                <label>Category</label>
                <select className="select" value={form.category} onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}>
                  {categories.map(category => <option key={category}>{category}</option>)}
                </select>
              </div>
              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <label>Quantity</label>
                  <input className="input" type="number" min="0" value={form.quantity} onChange={e => setForm(prev => ({ ...prev, quantity: e.target.value }))} required />
                </div>
                <div>
                  <label>Unit</label>
                  <input className="input" value={form.unit} onChange={e => setForm(prev => ({ ...prev, unit: e.target.value }))} required />
                </div>
              </div>
              <div>
                <label>Status</label>
                <select className="select" value={form.status} onChange={e => setForm(prev => ({ ...prev, status: e.target.value }))}>
                  <option>In Stock</option>
                  <option>Low Stock</option>
                  <option>Out of Stock</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}><FiX size={14} /> Cancel</button>
              <button type="submit" className="btn btn-green"><FiSave size={14} /> Save Item</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
