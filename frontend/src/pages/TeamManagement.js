import React, { useEffect, useMemo, useState } from 'react';
import { FiEdit2, FiEye, FiPlus, FiSave, FiShield, FiUserX, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { addTeamMember, getMemberFields, getUsers, updateUserAccess } from '../context/api';
import { M3PageHero } from '../components/M3UI';

const roles = ['owner', 'admin', 'manager', 'supervisor', 'user'];

export default function TeamManagement() {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState({ role: 'user', is_active: true });
  const [addOpen, setAddOpen] = useState(false);
  const [newMember, setNewMember] = useState({ username: '', email: '', password: '', role: 'user' });
  const [inspectData, setInspectData] = useState(null);
  const [message, setMessage] = useState('');
  const canManage = ['owner', 'admin'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  const loadMembers = async () => {
    try {
      const response = await getUsers();
      setMembers(response.data.users || []);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load team members.');
    }
  };

  useEffect(() => { if (canManage) loadMembers(); }, [canManage]);

  const stats = useMemo(() => ({
    total: members.length,
    active: members.filter(member => member.is_active).length,
    farmers: members.filter(member => member.role === 'user').length,
    managers: members.filter(member => ['owner', 'admin', 'manager'].includes(member.role)).length,
  }), [members]);

  const openEdit = (member) => {
    setEditingMember(member);
    setForm({ role: member.role, is_active: member.is_active });
    setMessage('');
  };

  const saveMember = async (event) => {
    event.preventDefault();
    try {
      const response = await updateUserAccess(editingMember.id, form);
      setMembers(prev => prev.map(member => member.id === editingMember.id ? response.data.user : member));
      setEditingMember(null);
      setMessage(`${response.data.user.username}'s access was updated.`);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to update user access.');
    }
  };

  const handleAddMember = async (event) => {
    event.preventDefault();
    try {
      await addTeamMember(newMember);
      setAddOpen(false);
      setNewMember({ username: '', email: '', password: '', role: 'user' });
      setMessage('Account created and assigned.');
      await loadMembers();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to add team member.');
    }
  };

  const handleInspect = async (member) => {
    try {
      const res = await getMemberFields(member.id);
      setInspectData(res.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load farmer fields.');
    }
  };

  if (!canManage) {
    return <RestrictedPage title="Farmers & Team" user={user} />;
  }

  const editableRoles = isAdmin ? roles : ['user', 'supervisor', 'manager'];

  return (
    <div className="fade-in">
      <M3PageHero
        title={isAdmin ? 'System Users & Access' : 'Farmers & Team'}
        subtitle={
          isAdmin
            ? 'Super admin view across all admins, enterprise owners, and farmers.'
            : `Manage farmers and staff assigned to ${user?.organization || 'your enterprise'}.`
        }
        right={
          <button type="button" className="landing-cta-primary" style={{ padding: '9px 18px', fontSize: '13.5px' }} onClick={() => setAddOpen(true)}>
            <FiPlus size={15} /> {isAdmin ? 'Add User' : 'Add Farmer'}
          </button>
        }
      />

      {message && <div className="m3-alert m3-alert-info">{message}</div>}

      <div className="kpi-strip">
        {[
          { label: isAdmin ? 'Total Accounts' : 'Assigned Members', value: stats.total, color: 'var(--md-sys-color-on-surface)' },
          { label: 'Active', value: stats.active, color: 'var(--md-sys-color-primary)' },
          { label: 'Farmers', value: stats.farmers, color: 'var(--md-sys-color-tertiary)' },
          { label: isAdmin ? 'Owners / Admins' : 'Supervisors / Managers', value: stats.managers, color: 'var(--purple)' },
        ].map(k => (
          <div key={k.label} className="kpi-cell">
            <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}>{k.label}</span>
            <div className="stat-value" style={{ fontSize: '28px', color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #EAECEA' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>{isAdmin ? 'All Users' : 'Enterprise Farmers & Staff'}</div>
        </div>
        {members.length === 0 ? (
          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
            No farmers assigned yet. Click <strong>{isAdmin ? 'Add User' : 'Add Farmer'}</strong> to onboard a farmer.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Organization</th>
                  <th>Fields</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map(member => (
                  <tr key={member.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{member.username}</div>
                      <div style={{ fontSize: '12px', color: 'var(--md-sys-color-outline)' }}>{member.email}</div>
                    </td>
                    <td>
                      <span className="tag tag-gray" style={{ borderRadius: '6px', textTransform: 'uppercase' }}>{member.role}</span>
                    </td>
                    <td style={{ fontSize: '12.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                      {member.organization || 'Independent'}
                    </td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {member.field_count ?? 0} ({member.total_area ?? 0} ha)
                    </td>
                    <td>
                      <span className={`status-pill ${member.is_active ? 'status-success' : 'status-danger'}`}>
                        {member.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button type="button" className="btn btn-outline" style={{ padding: '5px 10px', fontSize: '12px', marginRight: '6px' }} onClick={() => handleInspect(member)}>
                        <FiEye size={12} /> Fields
                      </button>
                      <button type="button" className="btn btn-outline" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => openEdit(member)}>
                        <FiEdit2 size={12} /> Access
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addOpen && (
        <div className="m3-modal-backdrop" onClick={() => setAddOpen(false)}>
          <form className="m3-modal-dialog" onSubmit={handleAddMember} onClick={e => e.stopPropagation()} style={{ maxWidth: '460px', padding: '24px' }}>
            <div className="section-title">{isAdmin ? 'Create System User' : 'Add Farmer to Enterprise'}</div>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label>Username</label>
                <input className="input" placeholder="e.g. anil_farmer" value={newMember.username} onChange={e => setNewMember(p => ({ ...p, username: e.target.value }))} required />
              </div>
              <div>
                <label>Email</label>
                <input className="input" type="email" placeholder="anil@sasyavedha.com" value={newMember.email} onChange={e => setNewMember(p => ({ ...p, email: e.target.value }))} required />
              </div>
              <div>
                <label>Password</label>
                <input className="input" type="password" placeholder="6+ characters" value={newMember.password} onChange={e => setNewMember(p => ({ ...p, password: e.target.value }))} required />
              </div>
              <div>
                <label>Role</label>
                <select className="select" value={newMember.role} onChange={e => setNewMember(p => ({ ...p, role: e.target.value }))}>
                  {editableRoles.map(role => <option key={role} value={role}>{role === 'user' ? 'Farmer (user)' : role[0].toUpperCase() + role.slice(1)}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setAddOpen(false)}><FiX size={14} /> Cancel</button>
              <button type="submit" className="btn btn-green"><FiSave size={14} /> Create</button>
            </div>
          </form>
        </div>
      )}

      {editingMember && (
        <div className="m3-modal-backdrop" onClick={() => setEditingMember(null)}>
          <form className="m3-modal-dialog" onSubmit={saveMember} onClick={e => e.stopPropagation()} style={{ maxWidth: '460px', padding: '24px' }}>
            <div className="section-title">Edit {editingMember.username}</div>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label>Role</label>
                <select className="select" value={form.role} onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}>
                  {editableRoles.map(role => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label><FiUserX size={12} style={{ verticalAlign: '-1px', marginRight: '4px' }} /> Account status</label>
                <select className="select" value={String(form.is_active)} onChange={e => setForm(prev => ({ ...prev, is_active: e.target.value === 'true' }))}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setEditingMember(null)}><FiX size={14} /> Cancel</button>
              <button type="submit" className="btn btn-green"><FiSave size={14} /> Save access</button>
            </div>
          </form>
        </div>
      )}

      {inspectData && (
        <div className="m3-modal-backdrop" onClick={() => setInspectData(null)}>
          <div className="m3-modal-dialog" onClick={e => e.stopPropagation()} style={{ maxWidth: '620px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div className="section-title" style={{ marginBottom: '2px' }}>{inspectData.user.username}&apos;s Fields</div>
                <div style={{ fontSize: '12.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>{inspectData.user.email}</div>
              </div>
              <button type="button" className="btn btn-outline" style={{ padding: '6px 10px' }} onClick={() => setInspectData(null)}><FiX size={15} /></button>
            </div>

            {inspectData.fields.length === 0 ? (
              <div style={{ padding: '20px', background: '#F8FAF8', borderRadius: '10px', fontSize: '13.5px', color: 'var(--md-sys-color-on-surface-variant)' }}>
                This farmer has not added any fields yet.
              </div>
            ) : (
              <table className="clean-table">
                <thead>
                  <tr><th>Field</th><th>Crop</th><th>Area</th><th>Moisture</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {inspectData.fields.map(f => (
                    <tr key={f.id}>
                      <td style={{ fontWeight: 700 }}>{f.name}</td>
                      <td>{f.crop}</td>
                      <td>{f.area} ha</td>
                      <td>{f.soil_moisture}%</td>
                      <td><span className={`tag ${f.health === 'Good' ? 'tag-green' : 'tag-orange'}`} style={{ borderRadius: '6px' }}>{f.health}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function RestrictedPage({ title, user }) {
  return (
    <div className="fade-in">
      <M3PageHero title={title} subtitle="Owner or administrator access is required." />
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <FiShield size={26} color="var(--md-sys-color-warning)" />
        <div>
          <div style={{ fontWeight: 700, marginBottom: '2px' }}>Restricted workspace area</div>
          <div style={{ color: 'var(--md-sys-color-on-surface-variant)', fontSize: '13.5px' }}>
            Your current role is <strong>{user?.role || 'user'}</strong>.
          </div>
        </div>
      </div>
    </div>
  );
}
