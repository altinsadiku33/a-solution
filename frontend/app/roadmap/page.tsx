'use client';

import { useState, useEffect } from 'react';
import SectionLabel from '@/components/SectionLabel';
import { useAuth } from '@/context/AuthContext';

interface RoadmapItem {
  id: number;
  icon: string;
  title: string;
  description: string;
  tag: string;
  phaseId: number;
  orderIndex: number;
}

interface RoadmapPhase {
  id: number;
  title: string;
  tag: string;
  tagColor: string;
  timeRange: string;
  status: string;
  orderIndex: number;
  items: RoadmapItem[];
}

const tagColors: Record<string, { bg: string; color: string }> = {
  accent: { bg: 'rgba(200,240,96,0.1)', color: 'var(--accent)' },
  blue: { bg: 'rgba(79,158,255,0.1)', color: 'var(--blue)' },
  gray: { bg: 'rgba(255,255,255,0.05)', color: 'var(--muted)' },
  gold: { bg: 'rgba(212,168,67,0.1)', color: 'var(--gold)' },
  coral: { bg: 'rgba(255,107,74,0.1)', color: 'var(--coral)' },
  teal: { bg: 'rgba(45,212,160,0.1)', color: 'var(--teal)' },
};

const dotColors: Record<string, string> = {
  active: 'var(--accent)',
  next: 'var(--blue)',
  future: 'var(--muted2)',
};

export default function Roadmap() {
  const { authFetch } = useAuth();
  const [phases, setPhases] = useState<RoadmapPhase[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingPhase, setAddingPhase] = useState(false);
  const [addingItemPhaseId, setAddingItemPhaseId] = useState<number | null>(null);
  const [phaseForm, setPhaseForm] = useState({ title: '', tag: '', tagColor: 'accent', timeRange: '', status: 'future' });
  const [itemForm, setItemForm] = useState({ icon: '📌', title: '', description: '', tag: '' });
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editItemForm, setEditItemForm] = useState({ icon: '', title: '', description: '', tag: '' });

  const fetchRoadmap = () => {
    authFetch('/api/roadmap')
      .then(r => r.json())
      .then(data => { setPhases(data); setLoading(false); })
      .catch((err) => { console.error('Failed to load roadmap:', err); setLoading(false); });
  };

  useEffect(() => { fetchRoadmap(); }, [authFetch]);

  const addPhase = async () => {
    if (!phaseForm.title.trim()) return;
    await authFetch('/api/roadmap/phases', {
      method: 'POST',
      body: JSON.stringify({ ...phaseForm, orderIndex: phases.length }),
    });
    setAddingPhase(false);
    setPhaseForm({ title: '', tag: '', tagColor: 'accent', timeRange: '', status: 'future' });
    fetchRoadmap();
  };

  const deletePhase = async (id: number) => {
    await authFetch(`/api/roadmap/phases/${id}`, { method: 'DELETE' });
    fetchRoadmap();
  };

  const addItem = async (phaseId: number) => {
    if (!itemForm.title.trim()) return;
    const phase = phases.find(p => p.id === phaseId);
    await authFetch('/api/roadmap/items', {
      method: 'POST',
      body: JSON.stringify({ ...itemForm, phaseId, orderIndex: phase?.items.length ?? 0 }),
    });
    setAddingItemPhaseId(null);
    setItemForm({ icon: '📌', title: '', description: '', tag: '' });
    fetchRoadmap();
  };

  const deleteItem = async (id: number) => {
    await authFetch(`/api/roadmap/items/${id}`, { method: 'DELETE' });
    fetchRoadmap();
  };

  const startEditItem = (item: RoadmapItem) => {
    setEditingItemId(item.id);
    setEditItemForm({ icon: item.icon, title: item.title, description: item.description, tag: item.tag });
  };

  const saveEditItem = async (id: number) => {
    await authFetch(`/api/roadmap/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(editItemForm),
    });
    setEditingItemId(null);
    fetchRoadmap();
  };

  if (loading) {
    return (
      <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
        <SectionLabel num="01" text="3-Phase Timeline" />
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading roadmap...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <SectionLabel num="01" text="3-Phase Timeline" />
        <button onClick={() => setAddingPhase(true)} style={btnPrimary}>+ Add Phase</button>
      </div>

      {addingPhase && (
        <div style={{ ...cardStyle, marginBottom: 24, border: '1px solid var(--accent)' }}>
          <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--accent)' }}>New Phase</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input placeholder="Title" value={phaseForm.title} onChange={e => setPhaseForm({ ...phaseForm, title: e.target.value })} style={inputStyle} />
            <input placeholder="Tag (e.g. Active)" value={phaseForm.tag} onChange={e => setPhaseForm({ ...phaseForm, tag: e.target.value })} style={inputStyle} />
            <input placeholder="Time range" value={phaseForm.timeRange} onChange={e => setPhaseForm({ ...phaseForm, timeRange: e.target.value })} style={inputStyle} />
            <select value={phaseForm.status} onChange={e => setPhaseForm({ ...phaseForm, status: e.target.value })} style={inputStyle}>
              <option value="active">Active</option>
              <option value="next">Up Next</option>
              <option value="future">Future</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button onClick={addPhase} style={btnPrimary}>Create</button>
            <button onClick={() => setAddingPhase(false)} style={btnSecondary}>Cancel</button>
          </div>
        </div>
      )}

      {phases.length === 0 ? (
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>
          No roadmap phases yet. Click "+ Add Phase" to create one.
        </p>
      ) : (
        <div style={{ position: 'relative', paddingLeft: 32 }}>
          <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 1, background: 'var(--border2)' }} />

          {phases.map((phase, i) => {
            const tc = tagColors[phase.tagColor] || tagColors.accent;
            const dc = dotColors[phase.status] || dotColors.future;
            const opacity = phase.status === 'future' ? 0.5 : 1;

            return (
              <div key={phase.id} style={{ position: 'relative', marginBottom: i < phases.length - 1 ? 48 : 0 }}>
                <div
                  style={{
                    position: 'absolute', left: -32, top: 4,
                    width: 16, height: 16, borderRadius: '50%',
                    border: `2px solid ${dc}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: dc }} />
                </div>

                <div style={{ marginBottom: 16, opacity }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                    <h2 style={{ fontSize: 22, fontWeight: 700 }}>{phase.title}</h2>
                    <span style={{
                      display: 'inline-block', fontSize: 10, fontWeight: 500,
                      textTransform: 'uppercase', letterSpacing: '0.08em',
                      padding: '3px 8px', borderRadius: 2,
                      fontFamily: 'DM Mono, monospace',
                      background: tc.bg, color: tc.color,
                    }}>
                      {phase.tag}
                    </span>
                    <button onClick={() => deletePhase(phase.id)} style={tinyBtn} title="Delete phase">🗑️</button>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: 12 }}>{phase.timeRange}</p>
                </div>

                {phase.items.map(item => (
                  <div key={item.id}>
                    {editingItemId === item.id ? (
                      <div style={{ ...itemCardStyle, opacity, border: '1px solid var(--accent)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 8, flex: 1 }}>
                          <input value={editItemForm.icon} onChange={e => setEditItemForm({ ...editItemForm, icon: e.target.value })} style={{ ...inputStyle, width: 48, textAlign: 'center' }} />
                          <input value={editItemForm.title} onChange={e => setEditItemForm({ ...editItemForm, title: e.target.value })} style={inputStyle} />
                          <div />
                          <input value={editItemForm.description} onChange={e => setEditItemForm({ ...editItemForm, description: e.target.value })} style={inputStyle} placeholder="Description" />
                          <div />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input value={editItemForm.tag} onChange={e => setEditItemForm({ ...editItemForm, tag: e.target.value })} style={{ ...inputStyle, flex: 1 }} placeholder="Tag" />
                            <button onClick={() => saveEditItem(item.id)} style={btnPrimary}>Save</button>
                            <button onClick={() => setEditingItemId(null)} style={btnSecondary}>Cancel</button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ ...itemCardStyle, opacity }}>
                        <span style={{ fontSize: 16, minWidth: 20, textAlign: 'center', marginTop: 1 }}>{item.icon}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 500, color: 'var(--text)', marginBottom: 2 }}>{item.title}</div>
                          <div style={{ color: 'var(--muted)', fontSize: 12 }}>{item.description}</div>
                        </div>
                        <span style={{
                          fontSize: 10, fontWeight: 500, textTransform: 'uppercase',
                          letterSpacing: '0.08em', padding: '3px 8px', borderRadius: 2,
                          fontFamily: 'DM Mono, monospace', whiteSpace: 'nowrap',
                          background: tc.bg, color: tc.color,
                        }}>
                          {item.tag}
                        </span>
                        <button onClick={() => startEditItem(item)} style={tinyBtn} title="Edit">✏️</button>
                        <button onClick={() => deleteItem(item.id)} style={tinyBtn} title="Delete">🗑️</button>
                      </div>
                    )}
                  </div>
                ))}

                {addingItemPhaseId === phase.id ? (
                  <div style={{ ...itemCardStyle, border: '1px solid var(--accent)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 8, flex: 1, alignItems: 'center' }}>
                      <input value={itemForm.icon} onChange={e => setItemForm({ ...itemForm, icon: e.target.value })} style={{ ...inputStyle, width: 48, textAlign: 'center' }} />
                      <input placeholder="Title" value={itemForm.title} onChange={e => setItemForm({ ...itemForm, title: e.target.value })} style={inputStyle} />
                      <input placeholder="Tag" value={itemForm.tag} onChange={e => setItemForm({ ...itemForm, tag: e.target.value })} style={{ ...inputStyle, width: 100 }} />
                      <div />
                      <input placeholder="Description" value={itemForm.description} onChange={e => setItemForm({ ...itemForm, description: e.target.value })} style={{ ...inputStyle, gridColumn: '2 / 4' }} />
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button onClick={() => addItem(phase.id)} style={btnPrimary}>Add</button>
                      <button onClick={() => setAddingItemPhaseId(null)} style={btnSecondary}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => { setAddingItemPhaseId(phase.id); setItemForm({ icon: '📌', title: '', description: '', tag: '' }); }}
                    style={{ ...btnSecondary, marginTop: 8, fontSize: 11 }}
                  >
                    + Add item
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: 'var(--surface)', border: '1px solid var(--border)',
  borderRadius: 4, padding: 24,
};

const itemCardStyle: React.CSSProperties = {
  background: 'var(--surface)', border: '1px solid var(--border)',
  borderRadius: 4, padding: '16px 20px', marginBottom: 8,
  display: 'flex', alignItems: 'flex-start', gap: 12,
};

const inputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  fontFamily: 'inherit',
};

const btnPrimary: React.CSSProperties = {
  background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
  padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace', textTransform: 'uppercase', letterSpacing: '0.08em',
};

const btnSecondary: React.CSSProperties = {
  background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border2)',
  borderRadius: 4, padding: '8px 16px', fontSize: 12, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace',
};

const tinyBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 12,
  padding: '2px 4px', opacity: 0.6,
};
